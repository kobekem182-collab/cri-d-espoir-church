import express from 'express';
import QRCode from 'qrcode';
import nodemailer from 'nodemailer';
import { dataPath, openDatabase, verifyPassword } from './accounts.mjs';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, appendFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const media = path.join(dataPath, 'media');
mkdirSync(media, { recursive: true, mode: 0o700 });
const db = openDatabase();
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS publications (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS registrations (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, token TEXT UNIQUE NOT NULL,
    payload TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, team TEXT NOT NULL,
    starts TEXT NOT NULL, ends TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS attendance (
    service TEXT REFERENCES services(id), member TEXT REFERENCES registrations(id),
    arrival TEXT NOT NULL, departure TEXT, PRIMARY KEY (service, member)
  );
  DROP TABLE IF EXISTS sessions;
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, publication TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
    author TEXT NOT NULL, body TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS comments_publication ON comments(publication, approved, id DESC);
  CREATE INDEX IF NOT EXISTS comments_moderation ON comments(approved, id DESC);
  CREATE INDEX IF NOT EXISTS commentable_publications ON publications(json_extract(payload, '$.category'), json_extract(payload, '$.status'));
  CREATE INDEX IF NOT EXISTS publication_media ON publications(json_extract(payload, '$.media'), json_extract(payload, '$.status'));
  CREATE TABLE IF NOT EXISTS site_settings (id INTEGER PRIMARY KEY CHECK(id = 1), contact TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS replays (id TEXT PRIMARY KEY, title TEXT NOT NULL, created_at TEXT NOT NULL);
`);

const app = express();
app.disable('x-powered-by');
app.enable('case sensitive routing');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set({ 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()' });
  if (req.path.startsWith('/api/') || /^\/admin(?:\/|$)/.test(req.path)) res.set('Cache-Control', 'no-store');
  if (/^\/admin(?:\/|$)/.test(req.path)) res.set('Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (['POST', 'PUT', 'DELETE'].includes(req.method) && req.headers.origin) {
    const origin = URL.parse(req.headers.origin);
    if (!origin || (origin.host !== req.headers.host && origin.origin !== process.env.CHURCH_ORIGIN)) {
      return res.status(403).json({ error: 'Origine non autorisée.' });
    }
  }
  next();
});
app.use('/api/admin/photos', staffOnly, express.json({ limit: '11mb' }));
app.use(express.json({ limit: '100kb' }));
const clean = (value, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const now = () => new Date().toISOString();
const hash = value => createHash('sha256').update(value).digest('hex');
const fail = (res, status, error) => res.status(status).json({ error });
const sessionCookie = 'church_session';
const languages = ['fr', 'en', 'zh', 'hi'];
const categories = ['library', 'podcasts', 'videos', 'youth', 'news', 'events', 'pastor', 'testimonies', 'departments', 'home', 'gallery', 'about', 'youth-vision', 'youth-gallery'];
const statuses = ['draft', 'review', 'published', 'archived'];
const publicationList = () => db.prepare('SELECT payload FROM publications ORDER BY rowid DESC').all().map(row => JSON.parse(row.payload));

const publicationById = id => db.prepare('SELECT payload FROM publications WHERE id = ?').get(id);
const youthCategories = ['youth', 'youth-vision', 'youth-gallery'];
const managedPhoto = /^\/media\/[a-f0-9-]+\.(jpg|png|webp)$/;
function releasePhoto(url) {
  if (!managedPhoto.test(url || '') ||
      db.prepare("SELECT id FROM publications WHERE json_extract(payload, '$.media') = ? LIMIT 1").get(url)) return;
  try { unlinkSync(path.join(media, path.basename(url))); }
  catch (error) { if (error.code !== 'ENOENT') console.error('Impossible de retirer une photo', error.code); }
}
const canEdit = (staff, category) => staff.role === 'central' || youthCategories.includes(category);
function session(req) {
  const token = req.headers.cookie?.split(/;\s*/).find(cookie => cookie.startsWith(sessionCookie + '='))?.split('=')[1];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return db.prepare(`SELECT staff_sessions.id, staff.name, staff.role FROM staff_sessions
    JOIN staff ON staff.name = staff_sessions.name WHERE staff_sessions.id = ? AND expires > ?`).get(hash(token), Date.now());
}
function staffOnly(req, res, next) {
  const staff = session(req);
  if (!staff) return fail(res, 401, 'Connectez-vous pour accéder à cette rubrique.');
  req.staff = staff;
  req.adminSession = staff.id;
  next();
}
function admin(req, res, next) {
  staffOnly(req, res, () => req.staff.role === 'central' ? next() : fail(res, 403, 'Accès réservé à l’administration centrale.'));
}

function limit(max) {
  const attempts = new Map();
  return (req, res, next) => {
    const time = Date.now();
    for (const [key, value] of attempts) if (value.until <= time) attempts.delete(key);
    const entry = attempts.get(req.ip) || { count: 0, until: time + 600000 };
    attempts.set(req.ip, entry);
    if (++entry.count > max) return fail(res, 429, 'Réessayez dans quelques minutes.');
    next();
  };
}

const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: process.env.CHURCH_SECURE_COOKIE === '1' };
app.post('/api/login', limit(12), (req, res) => {
  const name = clean(req.body?.name, 100);
  const password = req.body?.password;
  const account = db.prepare('SELECT * FROM staff WHERE name = ?').get(name);
  if (typeof password !== 'string' || password.length > 256 ||
      !verifyPassword(password, account?.secret) || !account) return fail(res, 401, 'Identifiants incorrects.');
  const token = randomBytes(32).toString('hex');
  const maxAge = 8 * 3600000;
  db.prepare('DELETE FROM staff_sessions WHERE expires <= ? OR id = ?').run(Date.now(), session(req)?.id || '');
  db.prepare('INSERT INTO staff_sessions VALUES (?, ?, ?)').run(hash(token), account.name, Date.now() + maxAge);
  db.prepare('INSERT INTO staff_logins (name, role, logged_at) VALUES (?, ?, ?)').run(account.name, account.role, now());
  res.cookie(sessionCookie, token, { ...cookieOptions, maxAge }).json({ ok: true });
});
app.post('/api/logout', staffOnly, (req, res) => {
  db.prepare('DELETE FROM staff_sessions WHERE id = ?').run(req.adminSession);
  res.clearCookie(sessionCookie, cookieOptions).json({ ok: true });
});
app.get('/api/admin/me', staffOnly, (req, res) => res.json({ name: req.staff.name, role: req.staff.role }));
app.get('/api/admin/logins', staffOnly, (req, res) => {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  res.json(db.prepare(`SELECT name, role, logged_at FROM staff_logins
    WHERE logged_at >= ? AND (? = 'central' OR role = 'youth') ORDER BY id DESC LIMIT 200`).all(since, req.staff.role));
});
app.post('/api/admin/translate', staffOnly, limit(20), async (req, res) => {
  const endpoint = process.env.CHURCH_TRANSLATION_URL;
  if (!endpoint) return fail(res, 503, 'La traduction automatique doit être configurée sur le serveur.');
  const source = req.body?.source;
  const title = clean(req.body?.title);
  const body = clean(req.body?.body, 12000);
  if (!languages.includes(source) || !title || !body) return fail(res, 400, 'Saisissez un titre et une description dans la langue source.');
  async function translate(target) {
    const result = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: [title, body], source, target, format: 'text', api_key: process.env.CHURCH_TRANSLATION_KEY }),
      signal: AbortSignal.timeout(15000)
    });
    if (!result.ok) throw new Error('Translation provider error');
    const { translatedText } = await result.json();
    if (!Array.isArray(translatedText) || !translatedText.every(text => typeof text === 'string' && text.trim()) ||
        translatedText.length !== 2) throw new Error('Translation provider response invalid');
    return [target, { title: translatedText[0], body: translatedText[1] }];
  }
  try {
    res.json(Object.fromEntries(await Promise.all(languages.filter(lang => lang !== source).map(translate))));
  } catch {
    fail(res, 502, 'Service de traduction indisponible. Réessayez ou complétez les langues manuellement.');
  }
});
app.get('/api/admin/publications', staffOnly, (req, res) => res.json(publicationList().filter(item => canEdit(req.staff, item.category))));
app.get('/api/publications', (req, res) => res.json(publicationList().filter(item => item.status === 'published')));
app.put('/api/admin/publications/:id', staffOnly, (req, res) => {
  const { category, status, translations, mediaType } = req.body || {};
  if (!categories.includes(category) || !statuses.includes(status)) return fail(res, 400, 'Rubrique ou statut invalide.');
  const content = Object.fromEntries(languages.map(lang => [lang, {
    title: clean(translations?.[lang]?.title), body: clean(translations?.[lang]?.body, 12000)
  }]));
  if (!content.fr.title || !content.fr.body ||
      (status === 'published' && languages.some(lang => !content[lang].title || !content[lang].body))) {
    return fail(res, 400, 'Complétez le titre et le texte des langues requises.');
  }
  const link = clean(req.body.media, 2048);
  if (link && !/^https?:\/\/[^\s]+$|^\/media\/[a-f0-9-]+\.(jpg|png|webp)$/.test(link)) {
    return fail(res, 400, 'Lien média invalide.');
  }
  if (['gallery', 'youth-gallery'].includes(category) && status === 'published' && (mediaType !== 'image' || !link)) {
    return fail(res, 400, 'Ajoutez une photo avant de publier dans la galerie.');
  }
  const id = clean(req.params.id);
  const old = publicationById(id);
  if (!canEdit(req.staff, category) || (old && !canEdit(req.staff, JSON.parse(old.payload).category))) {
    return fail(res, 403, 'Cette rubrique est réservée à son équipe.');
  }
  const item = { id, category, status, translations: content, media: link,
    mediaType: ['image', 'audio', 'video'].includes(mediaType) ? mediaType : 'link',
    createdAt: old ? JSON.parse(old.payload).createdAt : now(), updatedAt: now() };
  db.prepare('INSERT INTO publications VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload').run(id, JSON.stringify(item));
  const previousMedia = old && JSON.parse(old.payload).media;
  if (previousMedia !== item.media) releasePhoto(previousMedia);
  res.json(item);
});
app.delete('/api/admin/publications/:id', staffOnly, (req, res) => {
  const item = publicationById(req.params.id);
  if (item && !canEdit(req.staff, JSON.parse(item.payload).category)) return fail(res, 403, 'Cette rubrique est réservée à son équipe.');
  db.prepare('DELETE FROM publications WHERE id = ?').run(req.params.id);
  if (item) releasePhoto(JSON.parse(item.payload).media);
  res.json({ ok: true });
});
app.post('/api/admin/photos', (req, res) => {
  const bytes = Buffer.from(clean(req.body?.base64, 11 * 1024 * 1024), 'base64');
  const ext = bytes.subarray(0, 3).equals(Buffer.from([255,216,255])) ? 'jpg' :
    bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png' :
    bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP' ? 'webp' : '';
  if (!ext || bytes.length > 8 * 1024 * 1024) return fail(res, 400, 'Choisissez une image JPG, PNG ou WebP de 8 Mo maximum.');
  const filename = randomUUID() + '.' + ext;
  writeFileSync(path.join(media, filename), bytes, { flag: 'wx' });
  res.status(201).json({ url: '/media/' + filename });
});
app.get('/media/:filename', (req, res) => {
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(req.params.filename)) return res.sendStatus(404);
  const url = '/media/' + req.params.filename;
  const staff = session(req);
  const items = db.prepare("SELECT payload FROM publications WHERE json_extract(payload, '$.media') = ?").all(url);
  if (!items.some(row => {
    const item = JSON.parse(row.payload);
    return item.status === 'published' || (staff && canEdit(staff, item.category));
  })) return res.sendStatus(404);
  res.sendFile(path.join(media, req.params.filename), { cacheControl: false, headers: { 'Cache-Control': 'no-store' } });
});

const published = id => {
  const row = publicationById(id);
  return row && JSON.parse(row.payload).status === 'published';
};
app.get('/api/publications/:id/comments', (req, res) => {
  if (!published(req.params.id)) return fail(res, 404, 'Publication introuvable.');
  const before = Number(req.query.before || Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1) return fail(res, 400, 'Page invalide.');
  const rows = db.prepare(`SELECT id, author, body, created_at FROM comments
    WHERE publication = ? AND approved = 1 AND id < ? ORDER BY id DESC LIMIT 21`).all(req.params.id, before);
  const items = rows.slice(0, 20);
  res.json({ items, next: rows.length > 20 ? items.at(-1).id : null });
});
app.post('/api/publications/:id/comments', limit(12), (req, res) => {
  if (!published(req.params.id)) return fail(res, 404, 'Publication introuvable.');
  const author = clean(req.body?.author, 60);
  const body = clean(req.body?.body, 1200);
  if (!author || !body) return fail(res, 400, 'Saisissez votre nom et votre commentaire.');
  const pending = db.prepare('SELECT id FROM comments WHERE publication = ? AND approved = 0 LIMIT 1 OFFSET 199').get(req.params.id);
  if (pending) return fail(res, 429, 'La file de modération est pleine.');
  db.prepare('INSERT INTO comments (publication, author, body, created_at) VALUES (?, ?, ?, ?)').run(req.params.id, author, body, now());
  res.status(201).json({ ok: true });
});
app.get('/api/admin/comments', staffOnly, (req, res) => {
  const approved = req.query.status === 'approved' ? 1 : 0;
  const before = Number(req.query.before || Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1) return fail(res, 400, 'Page invalide.');
  const rows = db.prepare(`SELECT comments.*, json_extract(publications.payload, '$.translations.fr.title') AS title
    FROM comments JOIN publications ON publications.id = comments.publication
    WHERE approved = ? AND comments.id < ? AND (? = 'central' OR json_extract(publications.payload, '$.category') IN ('youth','youth-vision','youth-gallery'))
    ORDER BY comments.id DESC LIMIT 51`).all(approved, before, req.staff.role);
  const items = rows.slice(0, 50);
  res.json({ items, next: rows.length > 50 ? items.at(-1).id : null });
});
function moderateComment(req, res, next) {
  const row = db.prepare(`SELECT json_extract(publications.payload, '$.category') AS category
    FROM comments JOIN publications ON publications.id = comments.publication WHERE comments.id = ?`).get(req.params.id);
  if (!row) return fail(res, 404, 'Commentaire introuvable.');
  if (!canEdit(req.staff, row.category)) return fail(res, 403, 'Accès réservé à son équipe.');
  next();
}
app.put('/api/admin/comments/:id', staffOnly, moderateComment, (req, res) => {
  db.prepare('UPDATE comments SET approved = 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
app.delete('/api/admin/comments/:id', staffOnly, moderateComment, (req, res) => {
  db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
app.get('/api/contact', (req, res) => {
  const row = db.prepare('SELECT contact FROM site_settings WHERE id = 1').get();
  res.json(row ? JSON.parse(row.contact) : { email: '', phones: ['+243813400802', '+243972630608', '+243980019620'] });
});
app.put('/api/admin/contact', admin, (req, res) => {
  const email = clean(req.body?.email, 150);
  const phones = [1, 2, 3].map(index => clean(req.body?.['phone' + index], 35));
  if ((email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) ||
      phones.some(phone => phone && !/^\+[1-9][\d .()-]{6,30}$/.test(phone))) {
    return fail(res, 400, 'Vérifiez le courriel et les numéros au format international.');
  }
  const contact = { email, phones };
  db.prepare('INSERT INTO site_settings VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET contact = excluded.contact').run(JSON.stringify(contact));
  res.json(contact);
});

const mailer = process.env.CHURCH_SMTP_URL && process.env.CHURCH_QR_FROM
  ? nodemailer.createTransport(process.env.CHURCH_SMTP_URL, {
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000
    })
  : null;
const qrMailText = {
  fr: ['Votre QR membre · Cri d’Espoir Church', 'Présentez ce code lors de votre pointage. Votre code membre est '],
  en: ['Your membership QR · Cri d’Espoir Church', 'Use this code to check in. Your membership code is '],
  zh: ['您的会员二维码 · Cri d’Espoir Church', '请在签到时出示此码。您的会员代码为 '],
  hi: ['आपका सदस्य QR · Cri d’Espoir Church', 'उपस्थिति दर्ज करते समय यह कोड दिखाएँ। आपका सदस्य कोड है ']
};
async function sendMemberQr(email, qr, token, language) {
  if (!mailer || !qr || !/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(email || '')) return;
  const [subject, text] = qrMailText[language] || qrMailText.fr;
  try {
    const result = await mailer.sendMail({
      from: process.env.CHURCH_QR_FROM,
      to: email,
      subject,
      text: text + token + '.',
      attachments: [{ filename: 'cri-espoir-qr.png', content: qr.split(',')[1], encoding: 'base64', contentType: 'image/png' }]
    });
    return result.accepted.length > 0;
  } catch {
    return false;
  }
}

const visitorFields = ['fullName', 'phone', 'location', 'visitType', 'followUp', 'function', 'returnIntent'];
const memberFields = ['fullName', 'phone', 'email', 'address', 'commune', 'gender', 'memberNumber', 'birthDate',
  'joinDate', 'firstVisitDate', 'invitedBy', 'department', 'desiredDepartment', 'function', 'familyDetails', 'familyCount', 'motivation', 'goals'];
const departmentFields = ['fullName', 'memberNumber', 'department', 'skills', 'experience', 'availability', 'motivation'];
const registrationFields = { oldMember: memberFields, newMember: memberFields, visitor: visitorFields, department: departmentFields };
const sms = {
  account: process.env.CHURCH_SMS_ACCOUNT_SID,
  secret: process.env.CHURCH_SMS_AUTH_TOKEN,
  service: process.env.CHURCH_SMS_VERIFY_SID
};
const smsEnabled = /^AC[a-f0-9]{32}$/i.test(sms.account) && /^VA[a-f0-9]{32}$/i.test(sms.service) && Boolean(sms.secret);
const phoneForSms = phone => clean(phone, 40).replace(/[\s().-]/g, '');
async function verifySms(action, fields) {
  const response = await fetch('https://verify.twilio.com/v2/Services/' + sms.service + '/' + action, {
    method: 'POST',
    body: new URLSearchParams(fields),
    headers: { Authorization: 'Basic ' + Buffer.from(sms.account + ':' + sms.secret).toString('base64') },
    signal: AbortSignal.timeout(12000)
  });
  if ([400, 404, 429].includes(response.status)) return null;
  if (!response.ok) throw new Error('SMS provider unavailable');
  return response.json();
}
app.get('/api/registration-options', (req, res) => res.json({ smsVerification: smsEnabled }));
app.post('/api/registrations/visitor/sms', limit(6), async (req, res) => {
  if (!smsEnabled) return fail(res, 503, 'Le service SMS est indisponible.');
  const phone = phoneForSms(req.body?.phone);
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) return fail(res, 400, 'Saisissez un téléphone au format international.');
  try {
    if (!(await verifySms('Verifications', { To: phone, Channel: 'sms' }))) return fail(res, 429, 'Envoi indisponible pour ce numéro.');
    res.json({ ok: true });
  } catch {
    fail(res, 502, 'Le service SMS est temporairement indisponible.');
  }
});
app.post('/api/registrations/:kind', limit(35), async (req, res) => {
  const kind = req.params.kind;
  const fields = Object.hasOwn(registrationFields, kind) && registrationFields[kind];
  if (!fields) return fail(res, 400, 'Type d’inscription invalide.');
  const details = Object.fromEntries(fields.map(key => [key, clean(req.body?.[key], 1500)]));
  if (!details.fullName || (kind !== 'department' && !/^[+\d\s().-]{6,30}$/.test(details.phone)) ||
      (kind === 'department' && !details.availability)) return fail(res, 400, 'Vérifiez les informations obligatoires.');
  if (kind === 'visitor' && smsEnabled) {
    const code = clean(req.body?.smsCode);
    if (!/^\d{4,10}$/.test(code)) return fail(res, 400, 'Saisissez le code reçu par SMS.');
    try {
      const check = await verifySms('VerificationCheck', { To: phoneForSms(details.phone), Code: code });
      if (check?.status !== 'approved') return fail(res, 400, 'Le code SMS est invalide ou expiré.');
      details.phoneVerified = true;
    } catch {
      return fail(res, 502, 'Le service SMS est temporairement indisponible.');
    }
  }
  const token = randomBytes(kind === 'visitor' ? 8 : 18).toString('hex').toUpperCase();
  const qr = ['oldMember', 'newMember'].includes(kind) ? await QRCode.toDataURL(token, { width: 280, margin: 2 }) : undefined;
  db.prepare('INSERT INTO registrations VALUES (?, ?, ?, ?, ?)').run(randomUUID(), kind, token, JSON.stringify(details), now());
  const language = languages.includes(req.body?.language) ? req.body.language : "fr";
  const emailSent = await sendMemberQr(details.email, qr, token, language);
  res.status(201).json({ token, qr, emailSent });
});

const registrationView = ({ payload, ...row }) => ({ ...row, details: JSON.parse(payload) });
const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
app.get('/api/admin/registrations', admin, (req, res) => {
  const query = normalize(clean(req.query.q));
  const kind = clean(req.query.kind);
  const rows = db.prepare('SELECT * FROM registrations ORDER BY created_at DESC').all().map(registrationView);
  res.json(rows.filter(row => (!kind || row.kind === kind) && (!query || row.token.toLowerCase() === query ||
    ['fullName', 'phone', 'commune', 'memberNumber'].some(key => normalize(row.details[key] || '').includes(query)))).slice(0, 100));
});
app.get('/api/services', (req, res) => res.json(db.prepare('SELECT * FROM services WHERE ends >= ? ORDER BY starts LIMIT 100').all(now())));
app.get('/api/admin/services', admin, (req, res) => res.json(db.prepare(`
  SELECT services.*, COUNT(attendance.member) AS arrivals, COUNT(attendance.departure) AS departures
  FROM services LEFT JOIN attendance ON services.id = attendance.service
  GROUP BY services.id ORDER BY services.starts DESC LIMIT 100
`).all()));
app.post('/api/admin/services', admin, (req, res) => {
  const title = clean(req.body?.title);
  const team = clean(req.body?.team);
  const starts = new Date(req.body?.starts);
  const ends = new Date(req.body?.ends);
  if (!title || !team || !(ends > starts)) return fail(res, 400, 'Vérifiez le groupe et les horaires du culte.');
  const item = { id: randomUUID(), title, team, starts: starts.toISOString(), ends: ends.toISOString() };
  const overlap = db.prepare('SELECT 1 FROM services WHERE team = ? COLLATE NOCASE AND starts < ? AND ends > ?')
    .get(team, item.ends, item.starts);
  if (overlap) return fail(res, 409, 'Ce groupe est déjà planifié sur ce créneau.');
  db.prepare('INSERT INTO services VALUES (?, ?, ?, ?, ?)').run(item.id, title, team, item.starts, item.ends);
  res.status(201).json(item);
});
app.get('/api/admin/services/:id/attendance', admin, (req, res) => {
  res.json(db.prepare(`
    SELECT json_extract(registrations.payload, '$.fullName') AS fullName, arrival, departure
    FROM attendance JOIN registrations ON attendance.member = registrations.id
    WHERE attendance.service = ? ORDER BY arrival
  `).all(req.params.id));
});
app.post('/api/attendance', limit(60), (req, res) => {
  const { service, token, action } = req.body || {};
  const member = db.prepare("SELECT id FROM registrations WHERE token = ? AND kind IN ('oldMember','newMember')").get(clean(token).toUpperCase());
  const meeting = db.prepare('SELECT * FROM services WHERE id = ?').get(clean(service));
  if (!member || !meeting || !['arrival', 'departure'].includes(action)) return fail(res, 400, 'Vérifiez le culte et le code membre.');
  const time = now();
  if (session(req)?.role !== "central" && (time < meeting.starts || time > meeting.ends)) return fail(res, 409, 'Le pointage de ce culte est fermé.');
  if (action === 'arrival') {
    db.prepare('INSERT OR IGNORE INTO attendance (service, member, arrival) VALUES (?, ?, ?)').run(meeting.id, member.id, time);
  } else {
    const result = db.prepare('UPDATE attendance SET departure = COALESCE(departure, ?) WHERE service = ? AND member = ?').run(time, meeting.id, member.id);
    if (!result.changes) return fail(res, 409, 'Enregistrez une arrivée avant le départ.');
  }
  res.json({ ok: true });
});

let broadcast;
function stopBroadcast() {
  if (!broadcast) return;
  clearTimeout(broadcast.timer);
  for (const listener of broadcast.listeners) listener.end();
  if (broadcast.header) db.prepare('INSERT INTO replays VALUES (?, ?, ?)').run(broadcast.id, broadcast.title, now());
  broadcast = undefined;
}
function armBroadcastTimeout() {
  clearTimeout(broadcast.timer);
  broadcast.timer = setTimeout(stopBroadcast, 20000);
}
app.get('/api/radio', (req, res) => res.json({
  live: broadcast?.header ? { id: broadcast.id, title: broadcast.title } : null,
  replays: db.prepare('SELECT * FROM replays ORDER BY created_at DESC LIMIT 30').all()
}));
app.post('/api/admin/radio', admin, (req, res) => {
  if (broadcast) return fail(res, 409, 'Une émission est déjà en cours.');
  const title = clean(req.body?.title);
  if (!title) return fail(res, 400, 'Indiquez le titre de l’émission.');
  broadcast = { id: randomUUID(), title, owner: req.adminSession, listeners: new Set(), bytes: 0 };
  armBroadcastTimeout();
  res.status(201).json({ id: broadcast.id });
});
app.post('/api/admin/radio/:id/chunk', admin, express.raw({ type: 'audio/webm', limit: '512kb' }), (req, res) => {
  if (!broadcast || broadcast.id !== req.params.id || broadcast.owner !== req.adminSession) return fail(res, 409, 'Cette émission est fermée.');
  if (!Buffer.isBuffer(req.body) || !req.body.length) return fail(res, 400, 'Segment audio manquant.');
  if (broadcast.bytes + req.body.length > 250 * 1024 * 1024) {
    stopBroadcast();
    return fail(res, 413, 'Taille maximale de l’émission atteinte.');
  }
  const cluster = req.body.indexOf(Buffer.from([0x1f, 0x43, 0xb6, 0x75]));
  if (!broadcast.header) {
    broadcast.pending = Buffer.concat([broadcast.pending || Buffer.alloc(0), req.body]);
    const firstCluster = broadcast.pending.indexOf(Buffer.from([0x1f, 0x43, 0xb6, 0x75]));
    if (firstCluster > 0) {
      broadcast.header = broadcast.pending.subarray(0, firstCluster);
      broadcast.recent = broadcast.pending.subarray(firstCluster);
    }
    if (broadcast.pending.length > 1024 * 1024 && !broadcast.header) {
      stopBroadcast();
      return fail(res, 400, 'Flux WebM invalide.');
    }
    if (broadcast.header) delete broadcast.pending;
  }
  appendFileSync(path.join(media, broadcast.id + '.webm'), req.body);
  broadcast.bytes += req.body.length;
  if (cluster >= 0) broadcast.recent = req.body.subarray(cluster);
  else if (broadcast.recent) broadcast.recent = Buffer.concat([broadcast.recent, req.body]);
  if (broadcast.recent?.length > 512 * 1024) broadcast.recent = null;
  for (const listener of broadcast.listeners) {
    if (listener.waitingForCluster && cluster < 0) continue;
    const chunk = listener.waitingForCluster ? req.body.subarray(cluster) : req.body;
    listener.waitingForCluster = false;
    if (!listener.write(chunk) && listener.writableLength > 512 * 1024) listener.end();
  }
  armBroadcastTimeout();
  res.json({ ok: true });
});
app.delete('/api/admin/radio/:id', admin, (req, res) => {
  if (broadcast?.id === req.params.id && broadcast.owner === req.adminSession) stopBroadcast();
  res.json({ ok: true });
});
app.get('/api/radio/live', (req, res) => {
  if (!broadcast?.header) return res.sendStatus(404);
  const { listeners, header } = broadcast;
  res.set({ 'Content-Type': 'audio/webm', 'X-Accel-Buffering': 'no' });
  res.write(header);
  if (broadcast.recent) res.write(broadcast.recent);
  res.waitingForCluster = !broadcast.recent;
  listeners.add(res);
  res.on('close', () => listeners.delete(res));
});
app.get('/api/radio/replays/:id', (req, res) => {
  if (!db.prepare('SELECT id FROM replays WHERE id = ?').get(req.params.id)) return res.sendStatus(404);
  res.sendFile(path.join(media, req.params.id + '.webm'));
});

app.get('/vendor/jsqr.js', (req, res) => res.sendFile(path.join(root, 'node_modules/jsqr/dist/jsQR.js')));
for (const directory of ['admin', 'pages', 'images', 'public']) {
  app.use('/' + directory, express.static(path.join(root, directory)));
}
const entryPoints = new Set(['index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'sw.js']);
app.get('/', (req, res) => res.sendFile(path.join(root, 'index.html')));
app.get('/:file', (req, res, next) => entryPoints.has(req.params.file) ? res.sendFile(path.join(root, req.params.file)) : next());
app.use((req, res) => fail(res, 404, 'Page introuvable.'));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status === 413) return fail(res, 413, 'Fichier ou requête trop volumineuse.');
  if (error.status === 400) return fail(res, 400, 'Requête invalide.');
  console.error(error.message);
  fail(res, 500, 'Erreur temporaire du serveur.');
});
const port = Number(process.env.PORT || 3000);
const server = app.listen(port, process.env.HOST || '0.0.0.0', () => {
  console.log('Cri d’Espoir Church · port ' + server.address().port);
});
