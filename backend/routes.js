const api = require("express").Router();
const { rateLimit } = require("express-rate-limit");
const { z } = require("zod");
const { origin } = require("./config");
const { db } = require("./database");
const { allow, session, login, logout } = require("./auth");
const pub = require("./publications");
const push = require("./push");
const { stream } = require("./events");
const { pagination } = require("./validation");
api.use((req, res, next) => {
  if (
    !["GET", "HEAD"].includes(req.method) &&
    (req.get("origin") !== origin ||
      !/^application\/json(?:;|$)/i.test(req.get("content-type") || ""))
  )
    return res.sendStatus(403);
  next();
});
api.use(session);
api.get("/health", (req, res) => {
  db.prepare("SELECT id FROM publications LIMIT 1").get();
  res.json({
    server: "ok",
    database: "ok",
    webPush: push.enabled ? "configured" : "disabled",
  });
});
api.post(
  "/auth/login",
  rateLimit({ windowMs: 900000, limit: 8, skipSuccessfulRequests: true }),
  login,
);
api.post("/auth/logout", logout);
api.get("/auth/me", allow(), (req, res) => res.json(req.admin));
api.get("/events", stream);
api.get("/publications", (req, res) => {
  req.publicOnly = true;
  pub.list(req, res);
});
api.get("/push/key", (req, res) =>
  res.json({ key: push.enabled ? push.key : null }),
);
api.post(
  "/push/subscriptions",
  rateLimit({ windowMs: 60000, limit: 10 }),
  push.subscribe,
);
api.delete("/push/subscriptions", push.unsubscribe);
api.post("/notifications", allow("notify"), push.send);
api.get("/audit", allow("audit"), (req, res) => {
  const { page, limit } = z.strictObject(pagination).parse(req.query);
  res.json(
    db
      .prepare("SELECT * FROM audit ORDER BY id DESC LIMIT ? OFFSET ?")
      .all(limit, (page - 1) * limit),
  );
});
api.get("/administrators", allow("audit"), (req, res) =>
  res.json(db.prepare("SELECT id,name,role,active FROM administrators").all()),
);
api.get("/roles", allow("audit"), (req, res) =>
  res.json(db.prepare("SELECT * FROM grants").all()),
);
api.use("/admin", allow("publish"));
api.get("/admin/stats", (req, res) =>
  res.json(
    db
      .prepare("SELECT status,count(*) total FROM publications GROUP BY status")
      .all(),
  ),
);
api.get("/admin/publications", pub.list);
api.post("/admin/publications", pub.save);
api.use("/admin/publications/:id", pub.find);
api.get("/admin/publications/:id", (req, res) => res.json(pub.decode(req.row)));
api.put("/admin/publications/:id", pub.save);
api.delete("/admin/publications/:id", pub.remove);
api.use("/admin/attendance", require("./attendance"));
require("./modules")(api, allow("audit"));
module.exports = api;
