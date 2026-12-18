const router = require("express").Router();
const { db, transaction, log } = require("./database");
const { allow } = require("./auth");
const { emit } = require("./events");
const { z } = require("zod");
const scopes = {
  home: "home",
  genese: "home",
  evenements: "events",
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
  copy: z
    .record(
      z.string().regex(/^[a-zA-Z0-9]{1,40}$/),
      z.string().trim().max(1800),
    )
    .optional(),
  sections: z.string().trim().max(12000).optional(),
  schedule: z.array(text).min(5).max(6),
});
function list(req, res) {
  const key = page.parse(req.params.page);
  const rows = db
    .prepare("SELECT locale,content FROM page_content WHERE page=?")
    .all(key);
  const result = Object.fromEntries(
    rows.map((r) => [r.locale, JSON.parse(r.content)]),
  );
  if (key === "a-propos")
    for (const page of Object.values(result))
      page.schedule = result.fr.schedule;
  res.json(result);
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
  const previous = db
    .prepare("SELECT content FROM page_content WHERE page=? AND locale=?")
    .get(key, lang);
  transaction(() => {
    db.prepare(
      `INSERT INTO page_content(page,locale,content) VALUES(?,?,?) ON CONFLICT(page,locale) DO UPDATE SET content=excluded.content,updated_at=CURRENT_TIMESTAMP`,
    ).run(key, lang, JSON.stringify(data));
    if (key === "a-propos")
      db.prepare(
        "UPDATE page_content SET content=json_set(content,'$.schedule',json(?)) WHERE page='a-propos'",
      ).run(JSON.stringify(data.schedule));
    log(req.admin.id, "pages.publish", key + "/" + lang, "pages");
  });
  if (
    key === "a-propos" &&
    lang === "fr" &&
    JSON.stringify(JSON.parse(previous?.content || "{}").schedule) !==
      JSON.stringify(data.schedule)
  )
    require("./news").notify(
      "services:" + require("node:crypto").randomUUID(),
      "services",
      "Horaires des cultes actualisés",
    );
  emit("pages");
  res.sendStatus(204);
});
module.exports = router;
