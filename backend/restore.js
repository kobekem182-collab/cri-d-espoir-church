// Restore to a fresh path only. Never overwrite the running database or its WAL.
process.umask(0o077);
const fs = require("node:fs");
const { DatabaseSync } = require("node:sqlite");
const [source, target] = process.argv.slice(2);
if (!source || !target)
  throw Error("Indiquer la sauvegarde et un nouveau chemin SQLite");
if (
  ["", "-wal", "-shm", "-journal"].some((suffix) =>
    fs.existsSync(target + suffix),
  )
)
  throw Error("Destination déjà utilisée");
const db = new DatabaseSync(source, { readOnly: true });
if (
  db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
  db.prepare("PRAGMA foreign_key_check").all().length ||
  !db.prepare("SELECT name FROM migrations WHERE name='001.sql'").get()
)
  throw Error("Sauvegarde non valide");
db.close();
fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
const restored = new DatabaseSync(target);
restored.exec("DELETE FROM sessions; PRAGMA wal_checkpoint(TRUNCATE);");
restored.close();
console.log("Copie restaurée, sessions invalidées");
