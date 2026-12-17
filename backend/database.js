const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");
const file = require("./config").path;
fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(file);
db.exec(
  "PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;",
);
function transaction(work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
const dir = path.join(__dirname, "migrations");
db.exec(
  "CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, applied TEXT DEFAULT CURRENT_TIMESTAMP)",
);
for (const name of fs.readdirSync(dir).sort()) {
  if (db.prepare("SELECT name FROM migrations WHERE name=?").get(name))
    continue;
  transaction(() => {
    db.exec(fs.readFileSync(path.join(dir, name), "utf8"));
    db.prepare("INSERT INTO migrations(name) VALUES(?)").run(name);
  });
}
function log(
  admin,
  action,
  target = null,
  module = action.split(".")[0],
  result = "ok",
) {
  const who = admin
    ? db
        .prepare("SELECT name,role,display_name FROM administrators WHERE id=?")
        .get(admin)
    : null;
  db.prepare(
    "INSERT INTO audit(admin,actor,role,module,action,target,result,display_name) VALUES(?,?,?,?,?,?,?,?)",
  ).run(
    admin,
    who?.name ?? null,
    who?.role ?? null,
    module,
    action,
    target,
    result,
    who?.display_name ?? who?.name ?? null,
  );
}
function purge() {
  db.exec(`DELETE FROM sessions WHERE expires<=unixepoch();
    DELETE FROM connections WHERE started < datetime('now','-400 days');
    DELETE FROM public_visits WHERE created_at < datetime('now','-90 days');
    DELETE FROM requests WHERE created_at < datetime('now','-90 days');
    DELETE FROM inbox WHERE updated_at < datetime('now','-90 days') AND state IN ('resolved','refused','accepted');
    DELETE FROM audit WHERE created_at < datetime('now','-400 days');
    DELETE FROM push_subscriptions WHERE updated_at < datetime('now','-365 days')`);
}
purge();
setInterval(purge, 3600000).unref();
module.exports = { db, transaction, log };
