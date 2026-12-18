const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { hash } = require("../backend/password");
test("API, séparation des accès et restauration", async (t) => {
  const dir = fs.mkdtempSync(require("node:os").tmpdir() + "/church-");
  const password = randomUUID();
  Object.assign(process.env, {
    DATABASE_PATH: dir + "/test.sqlite",
    ADMIN_NAME: "test",
    ADMIN_PASSWORD_HASH: await hash(password),
    NODE_ENV: "test",
    PUBLIC_ORIGIN: "http://127.0.0.1:3000",
    VAPID_PUBLIC_KEY: "",
    VAPID_PRIVATE_KEY: "",
    VAPID_SUBJECT: "",
  });
  const server = require("../server").listen(0, "127.0.0.1");
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const root = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  async function call(
    url,
    expected = 200,
    body,
    method = body ? "POST" : "GET",
    origin = process.env.PUBLIC_ORIGIN,
  ) {
    const r = await fetch(root + "/api/v1" + url, {
      method,
      headers: { cookie, origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, expected, url);
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    assert.equal(r.headers.get("cache-control"), "no-store");
    return r.headers.get("content-type")?.includes("json") ? r.json() : null;
  }
  for (const path of [
    "/.env",
    "/backend/database.js",
    "/data/church.sqlite",
    "/package.json",
  ])
    assert.equal((await fetch(root + path)).status, 404);
  assert.equal((await call("/health")).database, "ok");
  const path = "/admin/publications";
  await call(path, 401);
  await call("/admin/inbox/appointments", 401);
  await call("/admin/photos", 401, {});
  await call("/admin/slides", 401, [], "PUT");
  await call(
    "/auth/login",
    403,
    { name: "test", password },
    "POST",
    "https://invalid.example",
  );
  for (const route of ["studio", "television", "moderation"])
    await call("/admin/" + route, 401);
  await call("/auth/login", 401, { name: "test", password: "wrong" });
  await call("/auth/login", 200, { name: "test", password });
  for (const route of [
    "/auth/me",
    "/roles",
    "/administrators",
    "/audit",
    "/admin/stats",
    "/push/key",
  ])
    await call(route);
  await call("/admin/members", 501);
  await call("/admin/modules");
  await call("/push/subscriptions", 503, {});
  await call("/notifications", 503, {});
  const translations = Object.fromEntries(
    ["fr", "en", "zh", "hi"].map((k) => [k, { title: "Essai", body: "Texte" }]),
  );
  const draft = { translations, category: "news", status: "draft" };
  await call(path, 400, { ...draft, media: "javascript:void(0)" });
  await call(path, 400, { ...draft, status: "published", translations: {} });
  const { id } = await call(path, 201, draft);
  assert.equal((await call("/publications")).total, 0);
  const url = path + "/" + id;
  assert.equal((await call(url)).status, "draft");
  const stream = await fetch(root + "/api/v1/events", {
    signal: AbortSignal.timeout(5000),
  });
  const reader = stream.body.getReader();
  await reader.read();
  await call(url, 200, { ...draft, status: "published" }, "PUT");
  assert.match(
    new TextDecoder().decode((await reader.read()).value),
    /publications/,
  );
  await reader.cancel();
  assert.equal(
    (await call("/publications?q=essai&category=news&limit=1")).total,
    1,
  );
  assert.equal((await call("/publications?page=2&limit=1")).items.length, 0);
  await call("/publications?limit=0", 400);
  const slides = await call("/slides");
  assert.equal(slides.length, 6);
  await call("/admin/slides", 200, slides.reverse(), "PUT");
  assert.deepEqual(await call("/slides"), slides);
  await call(
    "/admin/slides",
    400,
    [{ ...slides[0], url: "javascript:void(0)" }],
    "PUT",
  );
  await call(
    "/admin/slides",
    400,
    [
      {
        photo: slides[0].photo,
        playback: { seconds: 0, speed: 900, auto: true },
      },
    ],
    "PUT",
  );
  await call("/admin/slides", 200, [{ photo: slides[0].photo }], "PUT");
  assert.equal((await call("/slides")).length, 1);
  await call("/admin/slides", 200, slides, "PUT");
  const scheduled = {
    ...draft,
    status: "published",
    details: {
      date: new Date(Date.now() + 86400000).toISOString(),
      comments: true,
    },
  };
  await call(url, 200, scheduled, "PUT");
  assert.equal((await call("/publications")).total, 0);
  const action = "/publications/" + id;
  await call(action + "/comments", 404, { body: "test" });
  scheduled.details.date = "";
  await call(url, 200, scheduled, "PUT");
  await call(action + "/comments", 204, { body: "test" });
  assert.equal((await call("/publications")).items[0].commentCount, 0);
  const comment = (await call("/admin/moderation"))[0];
  const moderate = (state) =>
    call("/admin/moderation/" + comment.id, 204, { state }, "PATCH");
  await moderate("published");
  assert.equal((await call(action + "/comments"))[0].body, "test");
  await call("/comments/" + comment.id + "/report", 204, {});
  assert.equal((await call("/admin/moderation"))[0].flagged, 1);
  await moderate("hidden");
  assert.deepEqual(await call(action + "/comments"), []);
  await moderate("deleted");
  const device = randomUUID();
  for (const saved of [true, false])
    assert.deepEqual(await call(action + "/favorite", 200, { device, saved }), {
      saved,
    });
  await call(action + "/share", 204, {});
  for (let i = 0; i < 2; i++)
    await call(action + "/like", 200, { device, saved: true });
  const post = (await call("/publications")).items[0];
  assert.equal(post.likes, 1);
  assert.equal(post.shares, 1);
  assert.ok((await call("/news")).length);
  await call(action + "/like", 200, { device, saved: false });
  const saved = execFileSync(process.execPath, ["backend/backup.js"], {
    encoding: "utf8",
  }).trim();
  execFileSync(process.execPath, [
    "backend/restore.js",
    saved,
    dir + "/restored.sqlite",
  ]);
  const copy = new (require("node:sqlite").DatabaseSync)(
    dir + "/restored.sqlite",
    { readOnly: true },
  );
  assert.equal(
    copy.prepare("SELECT count(*) total FROM sessions").get().total,
    0,
  );
  copy.close();
  const restored = execFileSync(
    process.execPath,
    [
      "-e",
      "console.log(require('./backend/database').db.prepare('SELECT id FROM publications').get().id)",
    ],
    {
      env: { ...process.env, DATABASE_PATH: dir + "/restored.sqlite" },
      encoding: "utf8",
    },
  );
  assert.equal(restored.trim(), id);
  await call(url, 200, { ...draft, status: "archived" }, "PUT");
  assert.equal((await call("/publications")).total, 0);
  await call(url, 204, undefined, "DELETE");
  await call(url, 404);
  const staff = "/admin/attendance";
  const checkin = await call("/attendance", 200, {
    action: "arrival",
    kind: "visitor",
    grade: "Protocole",
    person: "Visiteur test",
  });
  assert.match(checkin.code, /^[0-9A-F]{12}$/);
  const departure = { action: "departure", code: checkin.code };
  await call("/attendance", 200, departure);
  await call("/attendance", 400, departure);
  assert.ok((await call(staff)).items[0].departure);
  await call(staff, 404, {});
  await call("/registrations", 204, {
    kind: "visitor",
    fullName: "Exemple Test",
    visitType: "first",
    followUp: "no",
  });
  assert.equal((await call("/admin/requests")).items.length, 1);
  await call("/registrations", 204, {
    kind: "department",
    memberNumber: "CEC1",
    fullName: "Test CEC",
    department: "Musique",
    availability: "Samedi",
    motivation: "Chant",
    confirmInformation: "on",
  });
  await call("/registrations", 204, {
    kind: "newMember",
    fullName: "Test CEC",
    phone: "00000000",
    address: "Kinshasa",
    birthDate: "1980-12-12",
    firstVisitDate: "2026-05-02",
    motivation: "Test",
    confirmInformation: "on",
  });
  await call("/registrations", 204, {
    kind: "oldMember",
    fullName: "Test CEC",
    phone: "00000000",
    address: "Kinshasa",
    memberNumber: "CEC1",
    confirmInformation: "on",
  });
  const entry = (await call("/admin/requests?kind=newMember")).items[0];
  const qr = await call("/admin/requests/" + entry.id + "/identity", 200, {});
  assert.ok(qr.qr.startsWith("data:image/png"));
  assert.equal(
    (await call("/admin/requests/" + entry.id + "/identity", 200, {})).serial,
    qr.serial,
  );
  assert.equal(
    (await call("/admin/identity", 200, { serial: "CEC:" + qr.serial }))
      .full_name,
    "Test CEC",
  );
  await call("/admin/identity", 404, { serial: "inconnu" });
  await call("/orders", 204, {
    name: "Commande test",
    book: "book-6",
    quantity: 1,
    country: "CD",
    phone: "00000000",
    city: "Kinshasa",
    payment: "Test",
    address: "",
    email: "",
    comment: "",
  });
  const page = {
    title: "Titre",
    description: "Description",
    photo: "",
    video: "",
    schedule: ["", "", "", "", ""],
    contact: "",
  };
  await call("/admin/pages/home/fr", 204, page, "PUT");
  assert.deepEqual((await call("/pages/home")).fr, page);
  const { occurrence } = require("../backend/community");
  for (const [frequency, date] of [
    ["weekly", "2028-02-07"],
    ["monthly", "2028-02-29"],
    ["quarterly", "2028-04-30"],
    ["annual", "2029-01-31"],
  ]) {
    const slot = occurrence(
      { day: "2028-01-31", start: "10:00", end: "12:00", frequency },
      Date.parse("2028-02-01T11:00:00Z"),
    );
    assert.equal(slot.date, date);
  }
  for (const [hour, phase] of [
    ["08", "upcoming"],
    ["09", "current"],
    ["11", "past"],
  ]) {
    assert.equal(
      occurrence(
        { day: "2028-01-31", start: "10:00", end: "12:00", frequency: "once" },
        Date.parse("2028-01-31T" + hour + ":00:00Z"),
      ).phase,
      phase,
    );
  }
  const oldHash = require("node:crypto").scryptSync(
    password,
    "a".repeat(32),
    64,
    { N: 65536, maxmem: 96 * 1024 * 1024 },
  );
  assert.ok(
    await require("../backend/password").verify(
      password,
      "a".repeat(32) + ":" + oldHash.toString("hex"),
    ),
  );
  assert.match(process.env.ADMIN_PASSWORD_HASH, /^argon2id:/);
  const authDb = require("../backend/database").db;
  authDb
    .prepare("UPDATE administrators SET password_hash=? WHERE name='test'")
    .run("a".repeat(32) + ":" + oldHash.toString("hex"));
  await call("/auth/login", 200, { name: "test", password });
  assert.match(
    authDb
      .prepare("SELECT password_hash FROM administrators WHERE name='test'")
      .get().password_hash,
    /^argon2id:/,
  );
  await call("/admin/profile", 204, { name: "Équipe locale" }, "PUT");
  assert.equal((await call("/auth/me")).display_name, "Équipe locale");
  assert.equal((await call("/auth/me")).name, "test");
  const programs = "/admin/programs";
  assert.equal((await call("/programs")).length, 6);
  const body = {
    title: "Test",
    description: "Local",
    frequency: "monthly",
    day: "",
    start: "",
    end: "",
    place: "",
    speakers: "",
    zoom: "",
    photos: [],
    registration: true,
    reminder: 0,
    status: "draft",
  };
  await call(programs, 400, { ...body, zoom: "https://zoom.us.invalid/test" });
  await call(programs, 400, { ...body, start: "10:00" });
  const program = (await call(programs, 201, body)).id;
  const endpoint = programs + "/" + program;
  const visitor = { name: "Test", email: "test@example.org" };
  await call("/inbox/programs", 404, { ...visitor, program });
  await call(
    endpoint,
    200,
    { ...body, status: "published", zoom: "https://zoom.us/j/123" },
    "PUT",
  );
  assert.equal((await call("/programs")).length, 7);
  await call("/inbox/programs", 201, { ...visitor, program });
  assert.equal((await call("/admin/inbox/programs"))[0].body.title, "Test");
  await call(endpoint, 409, undefined, "DELETE");
  await call(endpoint, 200, { ...body, status: "archived" }, "PUT");
  assert.equal((await call("/programs")).length, 6);
  await call(endpoint, 204, undefined, "DELETE");
  const appointment = {
    ...visitor,
    subject: "Test",
    message: "Message",
    requestType: "appointment",
    preferredDate: "2099-12-01",
    preferredTime: "10:00",
    phone: "",
  };
  await call("/inbox/appointments", 201, appointment);
  const route =
    "/admin/inbox/appointments/" +
    (await call("/admin/inbox/appointments"))[0].id;
  for (const state of ["accepted", "rescheduled", "refused"]) {
    await call(route, 204, { state, replacement: "2099-12-02T11:00" }, "PATCH");
    assert.equal((await call("/admin/inbox/appointments"))[0].state, state);
  }
  await call(
    "/admin/locations/AO",
    204,
    { confirmed: true, note: "Test" },
    "PUT",
  );
  assert.equal(
    (await call("/locations")).find((r) => r.code === "AO").confirmed,
    1,
  );
  const hours = {
    ...page,
    copy: { identityParagraph1: "Église" },
    schedule: ["A", "B", "C", "D", "E", "F"],
  };
  await call("/admin/pages/a-propos/en", 204, hours, "PUT");
  assert.deepEqual((await call("/pages/a-propos")).fr.schedule, hours.schedule);
  const newRole = await call("/roles", 200, {
    label: "Relecture",
    permissions: ["read"],
    scopes: ["news"],
  });
  await call(
    "/roles/" + newRole.id,
    200,
    { label: "Lecture", permissions: ["read"], scopes: ["news"] },
    "PUT",
  );
  await call("/roles", 400, {
    label: "Essai",
    permissions: ["manage"],
    scopes: [],
  });
  const privateDraft = await call(path, 201, { ...draft, category: "youth" });
  const first = cookie;
  const other = { name: "Compte temporaire", password: randomUUID() };
  await call("/administrators", 204, { ...other, role: newRole.id });
  const accounts = await call("/administrators");
  assert.ok(!JSON.stringify(accounts).includes("password"));
  const target =
    "/administrators/" + accounts.find((a) => a.name === other.name).id;
  cookie = "";
  assert.ok(
    !(await (await fetch(root + "/admin/")).text()).includes(
      "section-dashboard",
    ),
  );
  await call(staff, 401);
  await call("/auth/login", 200, other);
  await call(path);
  assert.equal(
    (await call(path)).items.some((row) => row.id === privateDraft.id),
    false,
  );
  await call(path + "/" + privateDraft.id, 404);
  await call(path, 403, draft);
  await call("/admin/pages/home/fr", 403, page, "PUT");
  await call("/administrators", 403);
  await call("/admin/requests", 403);
  for (const key of [
    "programs",
    "inbox/mailbox",
    "inbox/appointments",
    "inbox/programs",
  ])
    await call("/admin/" + key, 403);
  await call("/admin/locations/JP", 403, { confirmed: true, note: "" }, "PUT");
  await call("/audit/export", 403);
  const second = cookie;
  cookie = first;
  await call(target, 204, { revoke: true }, "PATCH");
  cookie = second;
  await call("/auth/me", 401);
  cookie = first;
  await call(target, 204, { role: "protocol" }, "PATCH");
  cookie = ""; // Separate browser for the protocol account.
  await call("/auth/login", 200, other);
  await call(staff);
  await call("/admin/requests");
  await call(path, 403);
  await call("/audit", 403);
  const protocolSession = cookie;
  cookie = first;
  await call(target, 204, { active: false }, "PATCH");
  cookie = protocolSession;
  await call("/auth/me", 401);
  cookie = first;
  await call("/auth/login", 401, other);
  await call(target, 204, { password: randomUUID() }, "PATCH");
  assert.ok(
    (await call("/audit/connections")).some((c) => c.status === "revoked"),
  );
  for (const period of ["day", "week", "month", "quarter", "year"]) {
    const report = await call(
      "/audit?module=accounts&actor=test&role=admin&action=create&period=" +
        period,
    );
    assert.equal(report.stats.total, 1);
  }
  const csv = await fetch(root + "/api/v1/audit/export", {
    headers: { cookie },
  });
  assert.match(await csv.text(), /accounts.create/);
  const { db } = require("../backend/database");
  const recovery = randomUUID();
  execFileSync(process.execPath, ["backend/recover.js", "test"], {
    input: recovery,
  });
  await call("/auth/me", 401);
  await call("/auth/login", 200, { name: "test", password: recovery });
  db.prepare("UPDATE sessions SET expires=unixepoch()-1").run();
  await call("/auth/me", 401);
  await call("/auth/login", 200, { name: "test", password: recovery });
  assert.ok(
    (await call("/audit/connections")).some((c) => c.status === "expired"),
  );
  await call(
    "/administrators/" + accounts.find((a) => a.name === "test").id,
    403,
    { active: false },
    "PATCH",
  );
  await call("/auth/logout", 403, {}, "POST", "https://invalid.example");
  assert.throws(() => db.exec("DELETE FROM audit"));
  assert.throws(() => db.exec("UPDATE audit SET actor=NULL"));
  assert.equal((await call("/audit/connections?date=2000-01-01")).length, 0);
  assert.equal((await call("/audit?date=2000-01-01")).stats.total, 0);
  db.prepare("UPDATE administrators SET role=? WHERE name=?").run(
    "editor",
    "test",
  );
  await call("/audit", 403);
  await call(staff, 403);
  await call("/notifications", 403, {});
  await call(path);
  const old = cookie;
  await call("/auth/logout", 204, {});
  cookie = old;
  await call(path, 401);
  await call("/admin/photos", 401, {});
  await call("/admin/slides", 401, [], "PUT");
  for (let i = 0; i < 6; i++)
    await call("/auth/login", 401, { name: "test", password: "incorrect" });
  await call("/auth/login", 429, { name: "test", password: "incorrect" });
});
