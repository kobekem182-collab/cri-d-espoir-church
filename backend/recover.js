// Local operator recovery. Only an existing, active super-administrator can be reset.
process.umask(0o077);
const { db, transaction, log } = require("./database");
const { hash } = require("./password");
const fs = require("node:fs");
async function recover() {
  if (process.stdin.isTTY) throw Error("Entrée protégée requise");
  const password = fs.readFileSync(0, "utf8").replace(/\r?\n$/, "");
  if (password.trim().length < 14 || password.length > 256)
    throw Error("Longueur invalide");
  const digest = await hash(password);
  transaction(() => {
    const admin = db
      .prepare(
        "SELECT id FROM administrators WHERE active AND role='admin' AND name=?",
      )
      .get(process.argv[2] || "");
    if (!admin) throw Error("Compte non éligible");
    db.prepare(
      "UPDATE administrators SET password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
    ).run(digest, admin.id);
    db.prepare("DELETE FROM sessions WHERE admin=?").run(admin.id);
    log(null, "accounts.local-recovery", String(admin.id));
  });
}
recover();
