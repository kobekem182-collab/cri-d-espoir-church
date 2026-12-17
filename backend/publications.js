const { randomUUID } = require("node:crypto");
const { db, transaction, log } = require("./database");
const { publication, query } = require("./validation");
const { emit } = require("./events");
function decode({ author, ...row }) {
  return { ...row, translations: JSON.parse(row.translations) };
}
function list(req, res) {
  const { page, limit, q, status, category } = query.parse(req.query);
  const filter =
    " FROM publications WHERE (? IS NULL OR status=?) AND (? IS NULL OR category=?) AND instr(lower(translations),lower(?))>0";
  const state = req.publicOnly ? "published" : status || null;
  const args = [state, state, category || null, category || null, q];
  const items = db
    .prepare(
      "SELECT *" + filter + " ORDER BY updatedAt DESC,id LIMIT ? OFFSET ?",
    )
    .all(...args, limit, (page - 1) * limit);
  const { total } = db.prepare("SELECT count(*) total" + filter).get(...args);
  res.json({ items: items.map(decode), total, page, limit });
}
function find(req, res, next) {
  req.row = db
    .prepare("SELECT * FROM publications WHERE id=?")
    .get(req.params.id);
  if (!req.row) return res.sendStatus(404);
  next();
}
function save(req, res) {
  const old = req.row;
  const data = publication.parse(req.body);
  const id = old?.id || randomUUID();
  const now = new Date().toISOString();
  transaction(() => {
    db.prepare(
      `INSERT INTO publications(id,author,category,status,media,translations,createdAt,updatedAt)
      VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category=excluded.category,
      status=excluded.status,media=excluded.media,translations=excluded.translations,updatedAt=excluded.updatedAt`,
    ).run(
      id,
      req.admin.id,
      data.category,
      data.status,
      data.media,
      JSON.stringify(data.translations),
      now,
      now,
    );
    log(req.admin.id, old ? "update" : "create", id);
  });
  emit("publications");
  emit("stats");
  res
    .status(old ? 200 : 201)
    .json({ id, ...data, createdAt: old?.createdAt || now, updatedAt: now });
}
function remove(req, res) {
  transaction(() => {
    db.prepare("DELETE FROM publications WHERE id=?").run(req.row.id);
    log(req.admin.id, "delete", req.row.id);
  });
  emit("publications");
  emit("stats");
  res.sendStatus(204);
}
module.exports = { list, find, save, remove, decode };
