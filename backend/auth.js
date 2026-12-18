const { randomBytes, createHash } = require("node:crypto");
const { z } = require("zod");
const { db, log, transaction } = require("./database");
const { verify } = require("./password");
const { production } = require("./config");
const { ADMIN_NAME: name, ADMIN_PASSWORD_HASH: hash } = process.env;
if (
  (name || hash) &&
  !db.prepare("SELECT id FROM administrators LIMIT 1").get()
) {
  if (
    !name ||
    name.length > 100 ||
    !/^(?:argon2id:[a-f0-9]{32}:[a-f0-9]{64}|[a-f0-9]{32}:[a-f0-9]{128})$/.test(
      hash,
    )
  )
    throw Error("Configuration administrateur incomplète");
  transaction(() => {
    if (!db.prepare("SELECT 1 FROM administrators LIMIT 1").get()) {
      const account = db
        .prepare(
          "INSERT INTO administrators(name,password_hash,role) VALUES(?,?,'admin')",
        )
        .run(name, hash);
      db.prepare("INSERT INTO owner_access VALUES(1,?)").run(
        account.lastInsertRowid,
      );
      log(account.lastInsertRowid, "accounts.bootstrap");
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
        `SELECT a.id,a.name,a.display_name,a.role,s.connection_id FROM administrators a JOIN sessions s ON a.id=s.admin
      WHERE s.digest=? AND s.expires>unixepoch() AND a.active=1`,
      )
      .get(req.digest);
    if (req.admin) {
      const a = req.admin;
      a.permissions = db
        .prepare("SELECT permission FROM grants WHERE role=?")
        .all(a.role)
        .map((x) => x.permission);
      a.scopes = db
        .prepare("SELECT category FROM scopes WHERE role=?")
        .all(a.role)
        .map((x) => x.category);
      a.label = db
        .prepare("SELECT label FROM roles WHERE id=?")
        .get(a.role).label;
      if (
        !["/events", "/publications", "/health", "/push/key"].includes(req.path)
      )
        db.prepare(
          "UPDATE connections SET last_seen=CURRENT_TIMESTAMP WHERE id=?",
        ).run(a.connection_id);
    }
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
      display: z.string().trim().min(1).max(70).optional(),
      password: z.string().min(1).max(256),
    })
    .parse(req.body);
  const user =
    !input.name && input.display
      ? db
          .prepare(
            "SELECT a.* FROM administrators a JOIN owner_access o ON a.id=o.admin WHERE role='admin'",
          )
          .get()
      : db.prepare("SELECT * FROM administrators WHERE name=?").get(input.name);
  if (
    !(await verify(input.password, user?.password_hash)) ||
    !user?.active ||
    user.mfa_required ||
    !db
      .prepare(
        "SELECT id FROM administrators WHERE id=? AND active=1 AND password_hash=?",
      )
      .get(user.id, user.password_hash)
  ) {
    db.prepare(
      "INSERT INTO connections(admin,actor,role,status,ended) VALUES(?,?,?,'failed',CURRENT_TIMESTAMP)",
    ).run(user?.id ?? null, user?.name ?? null, user?.role ?? null);
    log(user?.id ?? null, "denied", null, "auth", "failed");
    return res.sendStatus(401);
  }
  if (!user.password_hash.startsWith("argon2id:")) {
    const replacement = await require("./password").hash(input.password);
    const changed = db
      .prepare(
        "UPDATE administrators SET password_hash=? WHERE id=? AND password_hash=? AND active=1 AND mfa_required=0 AND role=?",
      )
      .run(replacement, user.id, user.password_hash, user.role);
    if (!changed.changes) return res.sendStatus(401);
  }
  const token = randomBytes(32).toString("hex");
  transaction(() => {
    if (input.display) {
      user.display_name = input.display;
      db.prepare("UPDATE administrators SET display_name=? WHERE id=?").run(
        input.display,
        user.id,
      );
    }
    if (req.digest)
      db.prepare("DELETE FROM sessions WHERE digest=?").run(req.digest);
    const c = db
      .prepare(
        "INSERT INTO connections(admin,actor,role,status,expires,display_name) VALUES(?,?,?,'active',unixepoch()+28800,?)",
      )
      .run(user.id, user.name, user.role, user.display_name || user.name);
    db.prepare(
      "INSERT INTO sessions(digest,admin,expires,connection_id) VALUES(?,?,unixepoch()+28800,?)",
    ).run(digest(token), user.id, c.lastInsertRowid);
    db.prepare(
      "UPDATE administrators SET last_login=CURRENT_TIMESTAMP WHERE id=?",
    ).run(user.id);
    log(user.id, "login", String(c.lastInsertRowid), "auth");
  });
  res
    .cookie(cookie, token, { ...options, maxAge: 28800000 })
    .json({ name: user.name, role: user.role });
}
function logout(req, res) {
  if (req.admin) {
    db.prepare(
      "UPDATE connections SET ended=CURRENT_TIMESTAMP,status='logout' WHERE id=?",
    ).run(req.admin.connection_id);
    db.prepare("DELETE FROM sessions WHERE digest=?").run(req.digest);
    log(req.admin.id, "logout", String(req.admin.connection_id), "auth");
  }
  res.clearCookie(cookie, options).sendStatus(204);
}
module.exports = { session, allow, login, logout };
