const { db } = require("./database");
const { emit } = require("./events");
const { enabled, deliver } = require("./push");
const { visible } = require("./front");
const { z } = require("zod");
const router = require("express").Router();
const topics = [
  "announcements",
  "publications",
  "photos",
  "services",
  "events",
  "testimonies",
  "radio",
  "live",
  "podcasts",
  "youth",
];
function notify(source, topic, title, send = true) {
  const inserted = db
    .prepare(
      "INSERT OR IGNORE INTO announcements_log(source,topic,title) VALUES(?,?,?)",
    )
    .run(source, topic, title);
  if (!inserted.changes) return;
  emit("notifications");
  if (send && enabled)
    deliver({
      topic,
      title,
      body: "Centre Missionnaire Cri d’Espoir Church",
    }).catch(() => console.error("Échec Web Push"));
}
function publications() {
  const posts = db
    .prepare(
      "SELECT * FROM publications WHERE " +
        visible +
        " AND NOT EXISTS (SELECT 1 FROM announcements_log n WHERE n.source='post:'||publications.id)",
    )
    .all();
  for (const row of posts) {
    const d = JSON.parse(row.details),
      text = Object.values(JSON.parse(row.translations)).find(
        (t) => t.title && t.body,
      );
    if (text)
      notify(
        "post:" + row.id,
        topics.includes(row.category)
          ? row.category
          : d.photos?.length
            ? "photos"
            : "publications",
        text.title,
        !!d.notify,
      );
  }
}
router.get("/news", (req, res) => {
  const rows = db
    .prepare("SELECT * FROM announcements_log ORDER BY id DESC LIMIT 100")
    .all();
  res.json(
    rows
      .filter((r) => {
        const [kind, id] = r.source.split(":");
        if (kind === "post") {
          const post = db
            .prepare(
              "SELECT translations FROM publications WHERE id=? AND " + visible,
            )
            .get(id);
          if (!post) return false;
          r.title = Object.values(JSON.parse(post.translations)).find(
            (t) => t.title && t.body,
          )?.title;
          return !!r.title;
        }
        if (kind === "event")
          return db
            .prepare("SELECT 1 FROM programs WHERE id=? AND status='published'")
            .get(id);
        if (["air", "replay"].includes(kind))
          return db
            .prepare(
              "SELECT 1 FROM broadcasts WHERE id=? AND (visibility='published' OR kind='radio' AND phase='live')",
            )
            .get(id);
        return true;
      })
      .slice(0, 30)
      .map(({ source, ...r }) => r),
  );
});
router.put("/push/preferences", (req, res) => {
  const data = z
    .strictObject({
      endpoint: z.string().max(2048),
      excluded: z.array(z.enum(topics)).max(10),
    })
    .parse(req.body);
  if (
    !db
      .prepare("SELECT 1 FROM push_subscriptions WHERE endpoint=?")
      .get(data.endpoint)
  )
    return res.sendStatus(404);
  require("./database").transaction(() => {
    db.prepare("DELETE FROM notification_preferences WHERE endpoint=?").run(
      data.endpoint,
    );
    for (const topic of new Set(data.excluded))
      db.prepare("INSERT INTO notification_preferences VALUES(?,?)").run(
        data.endpoint,
        topic,
      );
  });
  res.sendStatus(204);
});
setInterval(publications, 30000).unref();
module.exports = { notify, publications, router };
