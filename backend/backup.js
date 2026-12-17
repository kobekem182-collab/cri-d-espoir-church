process.umask(0o077);
const { DatabaseSync, backup } = require("node:sqlite");
const file = require("./config").path;
const source = new DatabaseSync(file, { readOnly: true });
const target = file + "." + Date.now() + ".backup";
backup(source, target).then(() => {
  const copy = new DatabaseSync(target, { readOnly: true });
  if (
    copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
    copy.prepare("PRAGMA foreign_key_check").all().length
  )
    throw Error("Sauvegarde invalide");
  console.log(target);
});
