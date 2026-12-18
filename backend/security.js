const router = require("express").Router();
const { z } = require("zod");
const { db, transaction, log } = require("./database");
const { verify, hash } = require("./password");
router.get("/", (req, res) => {
  res.json(
    db
      .prepare(
        "SELECT id,started,last_seen,ended,status,display_name,id=? current,EXISTS(SELECT 1 FROM sessions WHERE connection_id=c.id AND expires>unixepoch()) active FROM connections c WHERE admin=? ORDER BY active DESC,id DESC LIMIT 100",
      )
      .all(req.admin.connection_id, req.admin.id),
  );
});
router.delete("/", (req, res) => {
  db.prepare("DELETE FROM sessions WHERE admin=? AND digest<>?").run(
    req.admin.id,
    req.digest,
  );
  log(req.admin.id, "auth.revoke-others");
  res.sendStatus(204);
});
router.put(
  "/",
  require("express-rate-limit").rateLimit({ limit: 6, windowMs: 900000 }),
  async (req, res) => {
    const { current, password, confirmation } = z
      .strictObject({
        current: z.string().min(1).max(256),
        password: z.string().max(256),
        confirmation: z.string().max(256),
      })
      .parse(req.body);
    if (
      password.trim().length < 14 ||
      password !== confirmation ||
      password === current
    )
      return res.sendStatus(400);
    const id = req.admin.id,
      old = db
        .prepare("SELECT password_hash FROM administrators WHERE id=?")
        .get(id);
    if (!(await verify(current, old.password_hash))) {
      log(id, "auth.change-denied", null, "auth", "failed");
      return res.sendStatus(403);
    }
    const digest = await hash(password);
    const changed = transaction(() => {
      if (
        !db
          .prepare(
            "UPDATE administrators SET password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND active AND password_hash=? AND EXISTS(SELECT 1 FROM sessions WHERE digest=? AND admin=? AND expires>unixepoch())",
          )
          .run(digest, id, old.password_hash, req.digest, id).changes
      )
        return false;
      db.prepare("DELETE FROM sessions WHERE admin=?").run(id);
      log(id, "auth.password-changed");
      return true;
    });
    res.sendStatus(changed ? 204 : 403);
  },
);
module.exports = router;
