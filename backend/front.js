const router = require("express").Router();
const { db, log } = require("./database");
const { allow } = require("./auth");
const { emit } = require("./events");
const { rateLimit } = require("express-rate-limit");
const { z } = require("zod");
const fs = require("node:fs"),
  path = require("node:path"),
  { randomUUID, createHash } = require("node:crypto");
const dir = path.resolve(path.dirname(require("./config").path), "uploads");
const visible =
  "status='published' AND coalesce(json_extract(details,'$.date'),'')<=strftime('%Y-%m-%dT%H:%M:%fZ','now')";
const slides = () =>
  JSON.parse(
    db.prepare("SELECT slides FROM front_layout").get()?.slides || "null",
  ) ||
  [3, 1, 4, 2, 6, 5].map((name) => ({
    photo: "/images/eglise-" + name + ".jpeg",
    title: "",
    description: "",
    label: "",
    url: "",
  }));
router.get("/slides", (req, res) => res.json(slides()));
const text = z.string().trim().max(160);
router.put(
  "/admin/slides",
  allow("pages"),
  allow("edit"),
  allow("publish"),
  (req, res) => {
    if (!req.admin.scopes.some((x) => ["*", "home"].includes(x)))
      return res.sendStatus(403);
    const data = z
      .array(
        z.strictObject({
          photo: require("./validation").photo,
          playback: z
            .strictObject({
              seconds: z.int().min(3).max(60),
              speed: z.int().min(300).max(3000),
              auto: z.boolean(),
            })
            .optional(),
          title: text.default(""),
          description: text.default(""),
          label: text.default(""),
          url: z
            .union([
              z.literal(""),
              z.url({ protocol: /^https$/ }),
              z
                .string()
                .regex(/^\/[a-z0-9/.#-]+$/i)
                .refine((s) => !s.startsWith("//")),
            ])
            .default(""),
        }),
      )
      .min(1)
      .max(12)
      .parse(req.body);
    db.prepare("INSERT OR REPLACE INTO front_layout VALUES(1,?)").run(
      JSON.stringify(data),
    );
    log(req.admin.id, "slides.update", "home", "pages");
    emit("slides");
    if (req.admin.permissions.includes("audit"))
      data.counts = db
        .prepare(
          "SELECT (SELECT count(*) FROM public_visits) Présences,(SELECT count(*) FROM reactions) Mentions,(SELECT count(*) FROM shares) Partages,(SELECT count(*) FROM bookmarks) Favoris,(SELECT count(*) FROM broadcasts) Médias,(SELECT count(*) FROM audit) Activités",
        )
        .get();
    res.json(data);
  },
);
router.post(
  "/admin/photos",
  allow("create"),
  rateLimit({ windowMs: 60000, limit: 40 }),
  (req, res) => {
    const bytes = Buffer.from(
      z.string().base64().parse(req.body?.jpeg),
      "base64",
    );
    if (
      bytes.length < 40 ||
      bytes.readUIntBE(0, 3) !== 0xffd8ff ||
      bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
    )
      return res.sendStatus(400);
    const id = randomUUID() + ".jpg";
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, id), bytes, { flag: "wx" });
    db.prepare("INSERT INTO uploads(id,owner) VALUES(?,?)").run(
      id,
      req.admin.id,
    );
    log(req.admin.id, "photo.add", id, "publications");
    res.status(201).json({ photo: "/api/v1/photos/" + id });
  },
);
router.get("/photos/:id", (req, res) => {
  const id = req.params.id,
    src = "/api/v1/photos/" + id;
  if (
    !/^[a-f0-9-]{36}\.jpg$/.test(id) ||
    !db.prepare("SELECT id FROM uploads WHERE id=?").get(id)
  )
    return res.sendStatus(404);
  if (
    !db
      .prepare(
        "SELECT 1 FROM broadcasts WHERE (visibility='published' OR phase='live' AND kind='radio') AND json_extract(meta,'$.cover')=?",
      )
      .get(src) &&
    !slides().some((s) => s.photo === src) &&
    !db
      .prepare(
        "SELECT 1 FROM programs,json_each(body,'$.photos') WHERE status='published' AND value=?",
      )
      .get(src) &&
    !db
      .prepare(
        "SELECT 1 FROM publications,json_each(details,'$.photos') WHERE " +
          visible +
          " AND value=?",
      )
      .get(src) &&
    !db
      .prepare("SELECT 1 FROM uploads WHERE id=? AND owner=?")
      .get(id, req.admin?.id ?? null)
  )
    return res.sendStatus(404);
  res.sendFile(id, { root: dir, cacheControl: false });
});
router.post(
  "/publications/:id/:action",
  rateLimit({ windowMs: 60000, limit: 30 }),
  (req, res) => {
    const id = req.params.id,
      row = db
        .prepare("SELECT details FROM publications WHERE id=? AND " + visible)
        .get(id);
    if (!row) return res.sendStatus(404);
    switch (req.params.action) {
      case "comments":
        if (!JSON.parse(row.details).comments) return res.sendStatus(403);
        db.prepare(
          "INSERT INTO comments(publication_id,body,status) VALUES(?,?,'pending')",
        ).run(id, z.string().trim().min(1).max(800).parse(req.body?.body));
        emit("stats");
        return res.sendStatus(204);
      case "like":
      case "favorite": {
        const table = req.params.action === "like" ? "reactions" : "bookmarks";
        const device = createHash("sha256")
          .update(z.uuid().parse(req.body?.device))
          .digest("hex");
        const saved = z.boolean().parse(req.body.saved);
        db.prepare(
          saved
            ? "INSERT OR IGNORE INTO " + table + " VALUES(?,?)"
            : "DELETE FROM " + table + " WHERE device=? AND publication_id=?",
        ).run(device, id);
        emit("interactions");
        return res.json({ saved });
      }
      case "share":
        emit("interactions");
        db.prepare("INSERT INTO shares(publication_id) VALUES(?)").run(id);
        return res.sendStatus(204);
      default:
        return res.sendStatus(404);
    }
  },
);
router.get("/admin/overview", allow(), (req, res) => {
  const data = {};
  if (req.admin.permissions.includes("members")) {
    data.membres = db.prepare("SELECT count(*) n FROM members").get().n;
    data.demandes = db
      .prepare("SELECT kind,count(*) n FROM requests GROUP BY kind")
      .all();
  }
  if (req.admin.permissions.includes("notify"))
    data.notifications = db
      .prepare("SELECT count(*) n FROM notifications")
      .get().n;
  if (req.admin.permissions.includes("manage"))
    data.comments = db
      .prepare("SELECT body,status FROM comments ORDER BY id DESC LIMIT 5")
      .all();
  if (req.admin.permissions.includes("audit"))
    data.counts = db
      .prepare(
        "SELECT (SELECT count(*) FROM public_visits) Présences,(SELECT count(*) FROM reactions) Mentions,(SELECT count(*) FROM shares) Partages,(SELECT count(*) FROM bookmarks) Favoris,(SELECT count(*) FROM broadcasts) Médias,(SELECT count(*) FROM audit) Activités",
      )
      .get();
  res.json(data);
});
module.exports = { router, visible };
