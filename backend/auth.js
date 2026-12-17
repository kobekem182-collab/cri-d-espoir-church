const { randomBytes, createHash } = require("node:crypto");
const { z } = require("zod");
const { db, log, transaction } = require("./database");
const { verify } = require("./password");
const { production } = require("./config");
const { ADMIN_NAME: name, ADMIN_PASSWORD_HASH: hash } = process.env;
if (name || hash) {
  if (!name || name.length > 100 || !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash))
    throw Error("Configuration administrateur incomplète");
  transaction(() => {
    const user = db
      .prepare("SELECT * FROM administrators WHERE name=?")
      .get(name);
    if (!user)
      db.prepare(
        "INSERT INTO administrators(name,password_hash,role) VALUES(?,?,'admin')",
      ).run(name, hash);
    else if (user.password_hash !== hash) {
      db.prepare("DELETE FROM sessions WHERE admin=?").run(user.id);
      db.prepare(
        "UPDATE administrators SET password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
      ).run(hash, user.id);
      log(user.id, "password-rotation");
    }
  });
}
const cookie = production ? "__Host-church" : "church";
const options = {
  httpOnly: true,
  secure: production,
  sameSite: "strict",
  path: "/",
};
const digest = (value) => createHash("sha256").update(value).digest("hex");
function session(req, res, next) {
  const token = (req.headers.cookie || "")
    .split(/; */)
    .find((v) => v.startsWith(cookie + "="));
  if (token) {
    req.digest = digest(token.slice(cookie.length + 1));
    req.admin = db
      .prepare(
        `SELECT a.id,a.name,a.role FROM administrators a JOIN sessions s ON a.id=s.admin
      WHERE s.digest=? AND s.expires>unixepoch() AND a.active=1`,
      )
      .get(req.digest);
  }
  next();
}
const allow = (permission) => (req, res, next) => {
  if (!req.admin) return res.sendStatus(401);
  if (
    permission &&
    !db
      .prepare("SELECT 1 FROM grants WHERE role=? AND permission=?")
      .get(req.admin.role, permission)
  )
    return res.sendStatus(403);
  next();
};
async function login(req, res) {
  const input = z
    .strictObject({
      name: z.string().max(100),
      password: z.string().min(1).max(256),
    })
    .parse(req.body);
  const user = db
    .prepare("SELECT * FROM administrators WHERE name=? AND active=1")
    .get(input.name);
  if (!(await verify(input.password, user?.password_hash)) || !user) {
    log(user?.id || null, "denied");
    return res.sendStatus(401);
  }
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions VALUES(?,?,unixepoch()+28800)").run(
    digest(token),
    user.id,
  );
  log(user.id, "login");
  res
    .cookie(cookie, token, { ...options, maxAge: 28800000 })
    .json({ name: user.name, role: user.role });
}
function logout(req, res) {
  if (req.admin) {
    db.prepare("DELETE FROM sessions WHERE digest=?").run(req.digest);
    log(req.admin.id, "logout");
  }
  res.clearCookie(cookie, options).sendStatus(204);
}
module.exports = { session, allow, login, logout };
