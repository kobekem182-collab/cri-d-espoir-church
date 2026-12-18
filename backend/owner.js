process.umask(0o077);
const { db, transaction, log } = require("./database");
const { hash, verify } = require("./password");
async function run() {
  if (process.stdin.isTTY) throw Error("Utiliser npm run access");
  const pass = require("fs").readFileSync(0, "utf8");
  if (pass.trim().length < 14 || pass.length > 256)
    throw Error("14 à 256 caractères requis");
  const digest = await hash(pass);
  transaction(() => {
    let owner = db
      .prepare(
        "SELECT a.* FROM administrators a JOIN owner_access o ON o.admin=a.id",
      )
      .get();
    if (!owner) {
      if (db.prepare("SELECT id FROM administrators LIMIT 1").get())
        throw Error("Propriétaire non identifié");
      const id = db
        .prepare(
          "INSERT INTO administrators(name,role,password_hash) VALUES(?,'admin',?)",
        )
        .run(process.env.ADMIN_NAME || "proprietaire", digest).lastInsertRowid;
      db.prepare("INSERT INTO owner_access VALUES(1,?)").run(id);
      log(id, "accounts.bootstrap");
    } else {
      if (!owner.active || owner.role !== "admin" || owner.mfa_required)
        throw Error("Compte non éligible");
      db.prepare(
        "UPDATE administrators SET password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
      ).run(digest, owner.id);
      db.prepare("DELETE FROM sessions WHERE admin=?").run(owner.id);
      log(null, "accounts.local-recovery", String(owner.id));
    }
  });
  const saved = db.prepare("SELECT a.password_hash FROM administrators a JOIN owner_access o ON o.admin=a.id WHERE a.active=1 AND a.role='admin'").get();
  if (!saved || !await verify(pass, saved.password_hash))
    throw Error("Échec de vérification de l’accès enregistré.");
  console.log(
    "Accès propriétaire enregistré. Laisser l’identifiant individuel vide.",
  );
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
