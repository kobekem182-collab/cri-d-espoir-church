const router = require("express").Router();
const { db, transaction, log } = require("./database");
const { allow } = require("./auth");
const { emit } = require("./events");
const { z } = require("zod");
const scopes = {
  home: "home",
  "a-propos": "home",
  "notre-pasteur": "pastor",
  medias: "videos",
  jeunesse: "youth",
  bibliotheque: "library",
  contact: "home",
  dons: "home",
  inscription: "home",
  boutique: "home",
};
const page = z.enum(Object.keys(scopes));
const locale = z.enum(["fr", "en", "zh", "hi"]);
const link = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(1500)]);
const text = z.string().trim().max(160);
const fields = z.strictObject({
  title: text,
  description: z.string().trim().max(1800),
  photo: link,
  video: link,
  contact: text,
  phones: z
    .array(z.string().regex(/^(?:\+[1-9]\d{7,14})?$/))
    .length(3)
    .optional(),
  schedule: z.array(text).min(5).max(6),
});
function list(req, res) {
  const key = page.parse(req.params.page);
  const rows = db
    .prepare("SELECT locale,content FROM page_content WHERE page=?")
    .all(key);
  res.json(
    Object.fromEntries(rows.map((r) => [r.locale, JSON.parse(r.content)])),
  );
}
router.get("/pages/:page", list);
router.use("/admin/pages", allow("pages"), allow("publish"));
router.put("/admin/pages/:page/:locale", allow("edit"), (req, res) => {
  const key = page.parse(req.params.page);
  const lang = locale.parse(req.params.locale);
  if (
    !req.admin.scopes.includes("*") &&
    !req.admin.scopes.includes(scopes[key])
  )
    return res.sendStatus(403);
  const data = fields.parse(req.body);
  transaction(() => {
    db.prepare(
      `INSERT INTO page_content(page,locale,content) VALUES(?,?,?) ON CONFLICT(page,locale) DO UPDATE SET content=excluded.content,updated_at=CURRENT_TIMESTAMP`,
    ).run(key, lang, JSON.stringify(data));
    log(req.admin.id, "pages.publish", key + "/" + lang, "pages");
  });
  emit("pages");
  res.sendStatus(204);
});
module.exports = router;
