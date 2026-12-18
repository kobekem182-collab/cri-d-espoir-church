const { randomUUID } = require("node:crypto");
const { db, transaction, log } = require("./database");
const { publication, query } = require("./validation");
const { emit } = require("./events");
function decode({ author, details, ...row }) {
  return {
    ...row,
    details: JSON.parse(details),
    translations: JSON.parse(row.translations),
  };
}
function scope(req) {
  return req.publicOnly || req.admin.scopes.includes("*")
    ? null
    : JSON.stringify(req.admin.scopes);
}
function allowed(req, category) {
  return !scope(req) || req.admin.scopes.includes(category);
}
function stats(req, res) {
  const filter = scope(req);
  res.json(
    db
      .prepare(
        "SELECT status,count(*) total FROM publications WHERE (? IS NULL OR category IN (SELECT value FROM json_each(?))) GROUP BY status",
      )
      .all(filter, filter),
  );
}
function list(req, res) {
  const { page, limit, q, status, category } = query.parse(req.query);
  let filter =
    " FROM publications WHERE (? IS NULL OR category IN (SELECT value FROM json_each(?))) AND (? IS NULL OR status=?) AND (? IS NULL OR category=?) AND instr(lower(translations),lower(?))>0";
  if (req.publicOnly) filter += " AND " + require("./front").visible;
  const state = req.publicOnly ? "published" : status || null;
  const args = [
    scope(req),
    scope(req),
    state,
    state,
    category || null,
    category || null,
    q,
  ];
  const items = db
    .prepare(
      "SELECT *, (SELECT count(*) FROM reactions WHERE publication_id=publications.id) likes,(SELECT count(*) FROM bookmarks WHERE publication_id=publications.id) favorites,(SELECT count(*) FROM shares WHERE publication_id=publications.id) shares, (SELECT count(*) FROM comments WHERE publication_id=publications.id AND status='published') commentCount" +
        filter +
        " ORDER BY coalesce(json_extract(details,'$.pinned'),0) DESC, coalesce(nullif(json_extract(details,'$.date'),''),updatedAt) DESC,id LIMIT ? OFFSET ?",
    )
    .all(...args, limit, (page - 1) * limit);
  const { total } = db.prepare("SELECT count(*) total" + filter).get(...args);
  res.json({ items: items.map(decode), total, page, limit });
}
function find(req, res, next) {
  req.row = db
    .prepare("SELECT * FROM publications WHERE id=?")
    .get(req.params.id);
  if (!req.row || !allowed(req, req.row.category)) return res.sendStatus(404);
  next();
}
function save(req, res) {
  const old = req.row;
  const data = publication.parse(req.body);
  const has = (p) => req.admin.permissions.includes(p);
  if (
    !allowed(req, data.category) ||
    ([data.status, old?.status].includes("published") && !has("publish")) ||
    ([data.status, old?.status].includes("archived") && !has("archive"))
  )
    return res.sendStatus(403);
  data.details ??= JSON.parse(old?.details || "{}");
  if (data.details.notify && !has("notify")) return res.sendStatus(403);
  if (
    data.details.clip &&
    data.details.clip !== JSON.parse(old?.details || "{}").clip &&
    !db
      .prepare("SELECT id FROM clips WHERE id=? AND owner=?")
      .get(data.details.clip, req.admin.id)
  )
    return res.sendStatus(403);
  const targets = {
    boutique: "home",
    dons: "home",
    genese: "home",
    pastor: "pastor",
    events: "events",
    youth: "youth",
    library: "library",
    media: "videos",
    news: "news",
  };
  if (
    data.details.destinations?.some(
      (d) =>
        targets[d] &&
        !allowed(req, targets[d]) &&
        !(d === "media" && allowed(req, "podcasts")),
    )
  )
    return res.sendStatus(403);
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
    db.prepare("UPDATE publications SET details=? WHERE id=?").run(
      JSON.stringify(data.details),
      id,
    );
    log(
      req.admin.id,
      old ? "publications.update" : "publications.create",
      id,
      data.category,
    );
    if (old?.status !== data.status)
      log(req.admin.id, "status." + data.status, id, data.category);
  });
  require("./news").publications();
  emit("publications");
  emit("stats");
  if (data.details.notify && data.status === "published")
    emit("notification-request");
  res
    .status(old ? 200 : 201)
    .json({ id, ...data, createdAt: old?.createdAt || now, updatedAt: now });
}
function remove(req, res) {
  if (
    req.row.status === "published" &&
    !req.admin.permissions.includes("publish")
  )
    return res.sendStatus(403);
  transaction(() => {
    db.prepare(
      "DELETE FROM reports WHERE comment_id IN (SELECT id FROM comments WHERE publication_id=?)",
    ).run(req.row.id);
    db.prepare("DELETE FROM publications WHERE id=?").run(req.row.id);
    log(req.admin.id, "delete", req.row.id);
  });
  emit("publications");
  emit("stats");
  res.sendStatus(204);
}
module.exports = { stats, list, find, save, remove, decode };
