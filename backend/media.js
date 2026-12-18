const router = require("express").Router();
const { db, log, transaction } = require("./database");
const { allow } = require("./auth");
const { emit } = require("./events");
const { z } = require("zod");
const { randomUUID, createHash } = require("node:crypto");
const { rateLimit } = require("express-rate-limit");
const fs = require("node:fs"),
  path = require("node:path");
const dir = path.resolve(path.dirname(require("./config").path), "broadcasts");
fs.mkdirSync(dir, { recursive: true });
const limit =
  z.coerce
    .number()
    .int()
    .min(1)
    .max(1000000)
    .parse(process.env.AUDIO_STORAGE_MB || 2048) * 1048576;
const capacity = z.coerce
  .number()
  .int()
  .min(1)
  .max(1000)
  .parse(process.env.RADIO_MAX_LISTENERS || 40);
const recordingPath = (id) => path.join(dir, id + ".wav");
const item = (id) => db.prepare("SELECT * FROM broadcasts WHERE id=?").get(id);
const iso = () => new Date().toISOString();
const text = z.string().trim().max(180);
const metadata = z.strictObject({
  title: text.min(1),
  theme: text,
  speaker: text,
  category: text,
  description: z.string().trim().max(4000),
  language: z.enum(["fr", "en", "zh", "hi"]),
  cover: z.union([z.literal(""), require("./validation").photo]),
  date: z.union([z.literal(""), z.iso.datetime()]),
});
const parse = (row) => ({ ...row, meta: JSON.parse(row.meta) });
function publicItem(row) {
  const { owner, recording, bytes, video_file, file, ...data } = parse(row);
  return { ...data, audio: file ? "/api/v1/audio/" + row.id : null };
}
const recent = (kind, req) =>
  db
    .prepare(
      "SELECT * FROM broadcasts WHERE " +
        (kind === "tv" ? "kind='tv'" : "kind!='tv'") +
        " ORDER BY created DESC,rowid DESC LIMIT 21 OFFSET ?",
    )
    .all(
      (z.coerce
        .number()
        .int()
        .min(1)
        .max(100000)
        .parse(req.query.page || 1) -
        1) *
        20,
    )
    .map(parse);
const storage = () => ({
  used: db
    .prepare("SELECT coalesce(sum(bytes),0) n FROM broadcasts WHERE kind!='tv'")
    .get().n,
  limit,
});
const listeners = new Set(),
  imports = new Map();
let active = null;
// Mono 16 kHz. Write only consented samples. Patch the RIFF header on close.
function header(bytes) {
  const b = Buffer.alloc(44);
  b.write("RIFF");
  b.writeUInt32LE(36 + bytes, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(bytes, 40);
  return b;
}
function decode(data) {
  const out = Buffer.alloc(data.length * 2);
  for (let i = 0; i < data.length; i++) {
    const n = ~data[i] & 255;
    const v = (((n & 15) * 8 + 132) << ((n >> 4) & 7)) - 132;
    out.writeInt16LE(n & 128 ? -v : v, i * 2);
  }
  return out;
}
function append(s, data) {
  const bytes = data.length * 2;
  if (storage().used + bytes > limit || s.bytes + bytes > 0x7fffffff)
    throw Error("quota");
  if (!s.bytes) {
    fs.writeFileSync(recordingPath(s.id), header(0), { flag: "wx" });
    db.prepare("UPDATE broadcasts SET recorded_at=? WHERE id=?").run(
      iso(),
      s.id,
    );
  }
  fs.appendFileSync(recordingPath(s.id), decode(data));
  s.bytes += bytes;
  db.prepare("UPDATE broadcasts SET bytes=? WHERE id=?").run(s.bytes, s.id);
}
function finish(s, failure = false) {
  if (active === s) {
    active = null;
    for (const out of listeners) out.end();
    listeners.clear();
  }
  imports.delete(s.id);
  let bytes = s.bytes;
  if (bytes) {
    const fd = fs.openSync(recordingPath(s.id), "r+");
    try {
      fs.writeSync(fd, header(bytes), 0, 44, 0);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
  }
  db.prepare(
    "UPDATE broadcasts SET airtime=?,phase=?,ended=?,recording=?,duration=?,file=?,bytes=?,peak=?,updated=CURRENT_TIMESTAMP WHERE id=?",
  ).run(
    s.samples / 16000,
    failure ? "failed" : bytes ? "ready" : "ended",
    iso(),
    bytes ? "ready" : "off",
    bytes ? bytes / 32000 : s.samples / 16000,
    bytes ? s.id + ".wav" : null,
    bytes,
    s.peak || 0,
    s.id,
  );
  log(s.owner, s.kind + (failure ? ".interrupted" : ".stop"), s.id);
  if (bytes) log(s.owner, "radio.recorded", s.id);
  emit("broadcasts");
}
for (const row of db
  .prepare(
    "SELECT * FROM broadcasts WHERE kind!='tv' AND phase IN ('starting','live','processing')",
  )
  .all()) {
  const file = recordingPath(row.id);
  finish(
    {
      ...row,
      bytes: fs.existsSync(file) ? Math.max(0, fs.statSync(file).size - 44) : 0,
      samples: 0,
    },
    true,
  );
}
setInterval(() => {
  for (const s of [active, ...imports.values()])
    if (s && Date.now() - s.last > (s === active ? 15000 : 120000))
      finish(s, true);
}, 3000).unref();
function live() {
  if (!active || !active.samples) return null;
  return { ...publicItem(item(active.id)), audience: listeners.size };
}
router.get("/broadcasts/live", (req, res) => res.json(live()));
router.get("/broadcasts/listen/:id", (req, res) => {
  if (!active || active.id !== req.params.id || !active.samples)
    return res.sendStatus(404);
  if (listeners.size >= capacity) return res.sendStatus(503);
  res.set({
    "Content-Type": "application/octet-stream",
    "X-Accel-Buffering": "no",
    "Cache-Control": "private, no-store, no-transform",
  });
  res.flushHeaders();
  listeners.add(res);
  active.peak = Math.max(active.peak, listeners.size);
  res.on("close", () => listeners.delete(res));
});
router.get("/broadcasts", (req, res) => {
  const { kind, page, q, language, day, sort, category } = z
    .object({
      category: text.default(""),
      kind: z.enum(["tv", "audio"]).default("audio"),
      page: z.coerce.number().int().min(1).max(100000).default(1),
      q: text.default(""),
      language: text.default(""),
      day: text.default(""),
      sort: text.default(""),
    })
    .parse(req.query);
  const filter =
    kind === "tv" ? "kind='tv'" : "kind!='tv' AND file IS NOT NULL";
  const stamp =
    "coalesce(nullif(json_extract(meta,'$.date'),''),started,created)";
  const rows = db
    .prepare(
      "SELECT * FROM broadcasts WHERE " +
        filter +
        " AND visibility='published' AND phase IN ('ready','live','scheduled','ended') AND (?='' OR id=?) AND (?='' OR json_extract(meta,'$.category')=?) AND instr(lower(meta),lower(?))>0 AND (?='' OR json_extract(meta,'$.language')=?) AND (?='' OR date(" +
        stamp +
        ",'+1 hour')=?) ORDER BY (phase='live') DESC," +
        (sort === "popular"
          ? (kind === "tv" ? "views" : "listens") + " DESC,"
          : "") +
        stamp +
        " DESC LIMIT 21 OFFSET ?",
    )
    .all(
      String(req.query.id || ""),
      String(req.query.id || ""),
      category,
      category,
      q,
      language,
      language,
      day,
      day,
      (page - 1) * 20,
    );
  const categories = db
    .prepare(
      "SELECT DISTINCT json_extract(meta,'$.category') name FROM broadcasts WHERE " +
        filter +
        " AND visibility='published' ORDER BY name LIMIT 100",
    )
    .all()
    .map((r) => r.name)
    .filter(Boolean);
  res.json({
    categories,
    items: rows.slice(0, 20).map(publicItem),
    more: rows.length > 20,
  });
});
router.get("/audio/:id", (req, res) => {
  const row = item(req.params.id);
  if (
    !row?.file ||
    (row.visibility !== "published" &&
      !req.admin?.permissions.includes("radio"))
  )
    return res.sendStatus(404);
  res.sendFile(row.file, { root: dir, cacheControl: false });
});
router.post(
  "/broadcasts/:id/activity",
  rateLimit({ limit: 60, windowMs: 60000 }),
  (req, res) => {
    const row = item(req.params.id);
    if (row?.visibility !== "published") return res.sendStatus(404);
    if (req.body?.action === "listen" && row.file)
      db.prepare("UPDATE broadcasts SET listens=listens+1 WHERE id=?").run(
        row.id,
      );
    else {
      const device = createHash("sha256")
        .update(z.uuid().parse(req.body?.device))
        .digest("hex");
      db.prepare(
        z.boolean().parse(req.body.saved)
          ? "INSERT OR IGNORE INTO media_favorites VALUES(?,?)"
          : "DELETE FROM media_favorites WHERE device=? AND broadcast=?",
      ).run(device, row.id);
    }
    res.sendStatus(204);
  },
);
router.use("/admin/studio", allow("radio"));
router.get("/admin/studio/status", (req, res) =>
  res.json({ storage: storage(), audience: listeners.size }),
);
router.get("/admin/studio", (req, res) =>
  res.json({
    items: recent("audio", req),
    storage: storage(),
    audience: listeners.size,
  }),
);
router.post("/admin/studio", allow("create"), (req, res) => {
  const { mode, meta, record } = z
    .strictObject({
      mode: z.enum(["draft", "live", "import"]),
      meta: metadata,
      record: z.boolean(),
    })
    .parse(req.body);
  if (mode === "live" && !req.admin.permissions.includes("publish"))
    return res.sendStatus(403);
  if (mode === "import" && !record) return res.sendStatus(400);
  if (mode === "live" && active) return res.sendStatus(409);
  if (mode === "import" && imports.size >= 3) return res.sendStatus(429);
  const id = randomUUID(),
    kind = mode === "import" ? "podcast" : "radio",
    owner = req.admin.id;
  const s = {
    id,
    owner,
    kind,
    record,
    bytes: 0,
    last: Date.now(),
    samples: 0,
    sequence: 0,
    digest: req.digest,
  };
  db.prepare(
    "INSERT INTO broadcasts(id,kind,owner,meta,phase,started,recording) VALUES(?,?,?,?,?,?,?)",
  ).run(
    id,
    kind,
    owner,
    JSON.stringify(meta),
    mode === "live" ? "starting" : mode === "import" ? "processing" : "draft",
    mode === "draft" ? null : iso(),
    record ? "recording" : "off",
  );
  if (mode === "live") active = s;
  if (mode === "import") imports.set(id, s);
  log(owner, kind + "." + (mode === "live" ? "prepare" : mode), id);
  res.status(201).json({ id });
});
function source(req, res, next) {
  const s = active?.id === req.params.id ? active : imports.get(req.params.id);
  if (!s || s.digest !== req.digest || s.owner !== req.admin.id)
    return res.sendStatus(409);
  if (s === active && !req.admin.permissions.includes("publish"))
    return res.sendStatus(403);
  req.source = s;
  next();
}
router.post("/admin/studio/:id/packet", source, (req, res) => {
  const s = req.source;
  const { sequence, chunk } = z
    .strictObject({
      sequence: z.number().int().nonnegative(),
      chunk: z.string().min(4).max(200000).base64(),
    })
    .parse(req.body);
  if (sequence === s.sequence - 1) return res.sendStatus(204);
  if (sequence !== s.sequence) return res.sendStatus(409);
  const data = Buffer.from(chunk, "base64");
  if (
    !data.length ||
    (s === active &&
      (data.length > 16000 ||
        s.samples + data.length >
          (Date.now() - (s.base || Date.now())) * 16 + 64000))
  )
    return res.sendStatus(400);
  if (s.record || s.kind === "podcast") {
    try {
      append(s, data);
    } catch {
      finish(s, true);
      return res.sendStatus(507);
    }
  }
  if (s === active) {
    if (!s.samples) {
      s.base = Date.now();
      db.prepare("UPDATE broadcasts SET phase='live',started=? WHERE id=?").run(
        iso(),
        s.id,
      );
      log(s.owner, "radio.start", s.id);
      require("./news").notify(
        "air:" + s.id,
        "radio",
        parse(item(s.id)).meta.title,
      );
    }
    for (const out of listeners)
      if (out.writableLength > 64000) out.destroy();
      else out.write(data);
  }
  s.last = Date.now();
  s.samples += data.length;
  s.sequence++;
  if (s.sequence === 1 && s === active) emit("broadcasts");
  res.sendStatus(204);
});
router.post("/admin/studio/:id/record", source, (req, res) => {
  const s = req.source;
  s.record = z.boolean().parse(req.body?.record);
  db.prepare("UPDATE broadcasts SET recording=? WHERE id=?").run(
    s.record ? "recording" : "paused",
    s.id,
  );
  log(s.owner, s.record ? "radio.record" : "radio.pause", s.id);
  res.sendStatus(204);
});
router.post("/admin/studio/:id/stop", source, (req, res) => {
  finish(req.source, !!req.body?.failed);
  res.json(parse(item(req.params.id)));
});
router.use("/admin/television", allow("tv"));
const youtube = require("./youtube");
router.get("/admin/television", (req, res) =>
  res.json({ items: recent("tv", req), state: youtube.status() }),
);
router.post("/admin/television/sync", allow("publish"), async (req, res) => {
  const state = await youtube.sync(req.admin.id);
  res.json(state);
});
router.post("/admin/television", allow("create"), (req, res) => {
  const meta = metadata.parse(req.body),
    id = randomUUID();
  db.prepare(
    "INSERT INTO broadcasts(id,kind,owner,meta,phase) VALUES(?,'tv',?,?,'draft')",
  ).run(id, req.admin.id, JSON.stringify(meta));
  log(req.admin.id, "tv.draft", id);
  res.status(201).json({ id });
});
router.use("/admin/broadcasts/:id", (req, res, next) => {
  const row = item(req.params.id);
  if (!row) return res.sendStatus(404);
  if (!req.admin?.permissions.includes(row.kind === "tv" ? "tv" : "radio"))
    return res.sendStatus(403);
  if (active?.id === row.id || imports.has(row.id)) return res.sendStatus(409);
  req.broadcast = row;
  next();
});
router.patch("/admin/broadcasts/:id", allow("edit"), (req, res) => {
  const row = req.broadcast;
  const { meta, visibility } = z
    .strictObject({
      meta: metadata.optional(),
      visibility: z
        .enum(["published", "hidden", "archived", "draft"])
        .optional(),
    })
    .parse(req.body);
  if (
    (visibility === "published" || row.visibility === "published") &&
    !req.admin.permissions.includes("publish")
  )
    return res.sendStatus(403);
  if (
    (visibility === "archived" || row.visibility === "archived") &&
    !req.admin.permissions.includes("archive")
  )
    return res.sendStatus(403);
  if (visibility === "published" && !row.file && !row.video_id)
    return res.sendStatus(409);
  const state = visibility || row.visibility;
  transaction(() => {
    db.prepare(
      "UPDATE broadcasts SET meta=?,visibility=?,archived=?,phase=CASE WHEN file IS NOT NULL AND ?='published' THEN 'ready' ELSE phase END,updated=CURRENT_TIMESTAMP WHERE id=?",
    ).run(
      meta
        ? JSON.stringify({ ...JSON.parse(row.meta), ...meta, edited: true })
        : row.meta,
      state,
      state === "archived" ? iso() : null,
      state,
      row.id,
    );
    log(req.admin.id, row.kind + "." + (visibility || "edit"), row.id);
  });
  if (visibility === "published")
    require("./news").notify(
      "replay:" + row.id,
      row.kind === "tv" ? "live" : "podcasts",
      parse(item(row.id)).meta.title,
    );
  emit("broadcasts");
  res.sendStatus(204);
});
router.delete("/admin/broadcasts/:id", allow("delete"), (req, res) => {
  const row = req.broadcast;
  if (row.visibility !== "archived") return res.sendStatus(409);
  if (row.video_id)
    db.prepare("INSERT OR IGNORE INTO excluded_videos VALUES(?)").run(
      row.video_id,
    );
  if (row.file) fs.unlinkSync(recordingPath(row.id));
  db.prepare("DELETE FROM broadcasts WHERE id=?").run(row.id);
  log(req.admin.id, row.kind + ".delete", row.id);
  emit("broadcasts");
  res.sendStatus(204);
});
module.exports = router;
