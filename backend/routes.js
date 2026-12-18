const api = require("express").Router();
const { rateLimit } = require("express-rate-limit");

const { origin } = require("./config");
const { db, log } = require("./database");
const { allow, session, login, logout } = require("./auth");
const pub = require("./publications");
const push = require("./push");
const { stream } = require("./events");

api.use((req, res, next) => {
  if (
    !["GET", "HEAD"].includes(req.method) &&
    ((req.get("origin") !== origin &&
      !(
        !require("./config").production &&
        ["localhost", "127.0.0.1"].some(
          (host) =>
            req.get("host") === host + ":" + require("./config").port &&
            req.get("origin") === "http://" + req.get("host"),
        )
      )) ||
      (!(req.path === "/admin/clips" && req.is("video/mp4")) &&
        !/^application\/json(?:;|$)/i.test(req.get("content-type") || "")))
  )
    return res.sendStatus(403);
  next();
});
api.use(session);
api.use((req, res, next) => {
  if (
    req.admin &&
    !["GET", "HEAD"].includes(req.method) &&
    req.path !== "/auth/login"
  ) {
    const area = req.path.split("/").filter((x) => x && x !== "admin")[0];
    const modules = [
      "administrators",
      "roles",
      "pages",
      "publications",
      "notifications",
      "attendance",
    ];
    if (modules.includes(area))
      res.once("finish", () => {
        if (res.statusCode >= 400)
          log(
            req.admin.id,
            "refused." + req.method,
            String(res.statusCode),
            area,
            "failed",
          );
      });
  }
  next();
});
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
api.use("/auth/security", allow(), require("./security"));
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
api.get("/notifications", allow("notify"), (req, res) =>
  res.json(
    db
      .prepare(
        "SELECT id,title,topic,status,created_at FROM notifications ORDER BY id DESC LIMIT 30",
      )
      .all(),
  ),
);
api.post("/notifications", allow("notify"), push.send);
api.use(require("./news").router);
api.use("/audit", require("./history"));
api.use(require("./accounts"));
api.use(require("./reception"));
api.use(require("./pages"));
api.use(require("./front").router);
api.use(require("./community").router);
api.use(require("./community-final"));
api.use(require("./media"));
api.use(require("./moderation"));
api.use("/admin", allow());
api.get("/admin/stats", allow("read"), pub.stats);
api.use("/admin/publications", allow("read"));
api.get("/admin/publications", pub.list);
api.post("/admin/publications", allow("create"), pub.save);
api.use("/admin/publications/:id", pub.find);
api.get("/admin/publications/:id", (req, res) => res.json(pub.decode(req.row)));
api.put("/admin/publications/:id", allow("edit"), pub.save);
api.delete("/admin/publications/:id", allow("delete"), pub.remove);
api.use("/admin/attendance", require("./attendance"));
require("./modules")(api, allow("audit"));
module.exports = api;
