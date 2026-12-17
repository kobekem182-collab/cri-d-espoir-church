const router = require("express").Router();
const { z } = require("zod");
const { db, log, transaction } = require("./database");
const { emit } = require("./events");
const { allow } = require("./auth");
const { rateLimit } = require("express-rate-limit");
const visible = require("./front").visible;
router.get("/publications/:id/comments", (req, res) => {
  const row = db
    .prepare(
      "SELECT 1 FROM publications WHERE " +
        visible +
        " AND id=? AND json_extract(details,'$.comments')=1",
    )
    .get(req.params.id);
  if (!row) return res.sendStatus(404);
  res.json(
    db
      .prepare(
        "SELECT id,body,created_at FROM comments WHERE publication_id=? AND status='published' ORDER BY id DESC LIMIT 100",
      )
      .all(req.params.id),
  );
});
router.post(
  "/comments/:id/report",
  rateLimit({ windowMs: 60000, limit: 12 }),
  (req, res) => {
    const row = db
      .prepare(
        "SELECT c.id FROM comments c JOIN publications p ON p.id=c.publication_id WHERE c.id=? AND c.status='published' AND json_extract(details,'$.comments')=1 AND " +
          visible.replace("status", "p.status"),
      )
      .get(req.params.id);
    if (!row) return res.sendStatus(404);
    db.prepare(
      "INSERT INTO reports(comment_id,status) SELECT ?,'pending' WHERE NOT EXISTS(SELECT 1 FROM reports WHERE comment_id=? AND status='pending')",
    ).run(row.id, row.id);
    res.sendStatus(204);
  },
);
router.use("/admin/moderation", allow("moderate"));
router.get("/admin/moderation", (req, res) => {
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .parse(req.query.page || 1);
  res.json(
    db
      .prepare(
        "SELECT c.*,p.translations,EXISTS(SELECT 1 FROM reports WHERE comment_id=c.id AND status='pending') flagged FROM comments c JOIN publications p ON p.id=c.publication_id ORDER BY flagged DESC,c.id DESC LIMIT 26 OFFSET ?",
      )
      .all((page - 1) * 25)
      .map(({ translations, ...c }) => ({
        ...c,
        title: Object.values(JSON.parse(translations)).find((e) => e.title)
          ?.title,
      })),
  );
});
router.patch("/admin/moderation/:id", (req, res) => {
  const state = z
    .enum(["published", "hidden", "reported", "deleted", "disabled"])
    .parse(req.body?.state);
  const c = db.prepare("SELECT * FROM comments WHERE id=?").get(req.params.id);
  if (!c) return res.sendStatus(404);
  transaction(() => {
    if (state === "deleted") {
      db.prepare("DELETE FROM reports WHERE comment_id=?").run(c.id);
      db.prepare("DELETE FROM comments WHERE id=?").run(c.id);
    } else if (state === "disabled") {
      db.prepare(
        "UPDATE publications SET details=json_set(details,'$.comments',json('false')) WHERE id=?",
      ).run(c.publication_id);
    } else {
      db.prepare("UPDATE reports SET status='closed' WHERE comment_id=?").run(
        c.id,
      );
      db.prepare("UPDATE comments SET status=? WHERE id=?").run(state, c.id);
    }
    log(req.admin.id, "comments.moderate", c.id + ":" + state);
  });
  emit("publications");
  emit("stats");
  res.sendStatus(204);
});
module.exports = router;
