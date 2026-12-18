const router = require("express").Router();
const { z } = require("zod");
const { db, log } = require("./database");
const { allow } = require("./auth");
const term = z.string().trim().max(100).default("");
const filters = z.strictObject({
  actor: term,
  role: term,
  module: term,
  action: term,
  date: z.iso.date().optional(),
  period: z.enum(["day", "week", "month", "quarter", "year"]).default("day"),
  page: z.coerce.number().int().positive().max(100000).default(1),
});
function period(f) {
  const local = f.date || db.prepare("SELECT date('now','+1 hour') d").get().d;
  const start = new Date(local + "T00:00:00Z");
  if (f.period === "week")
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  if (["month", "quarter", "year"].includes(f.period)) start.setUTCDate(1);
  if (f.period === "quarter")
    start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3);
  if (f.period === "year") start.setUTCMonth(0);
  const end = new Date(start);
  if (["day", "week"].includes(f.period))
    end.setUTCDate(end.getUTCDate() + (f.period === "day" ? 1 : 7));
  else
    end.setUTCMonth(
      end.getUTCMonth() + { month: 1, quarter: 3, year: 12 }[f.period],
    );
  const utc = (d) =>
    new Date(d.getTime() - 3600000)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
  return { start, end, lo: utc(start), hi: utc(end) };
}
function read(req, exporting) {
  const f = filters.parse(req.query);
  const { start, end, lo, hi } = period(f);
  const args = [lo, hi, f.actor, f.role, f.module, f.action];
  const where = ` FROM audit WHERE created_at>=? AND created_at<? AND instr(lower(coalesce(actor,'')||' '||coalesce(display_name,'')),lower(?)) AND instr(lower(coalesce(role,'')),lower(?)) AND instr(lower(module),lower(?)) AND instr(lower(action),lower(?))`;
  const items = db
    .prepare(
      "SELECT *" +
        where +
        " ORDER BY id DESC" +
        (exporting ? "" : " LIMIT 15 OFFSET ?"),
    )
    .all(...args, ...(exporting ? [] : [(f.page - 1) * 15]));
  const stats = db
    .prepare(
      `SELECT count(*) total,count(DISTINCT CASE WHEN result='ok' AND action!='logout' THEN admin END) active,
 count(*) FILTER(WHERE action='login') logins,
 count(*) FILTER(WHERE result='ok' AND admin IS NOT NULL AND module!='auth' AND action NOT LIKE 'status.%') actions,
 count(*) FILTER(WHERE action='publications.create') creations,
 count(*) FILTER(WHERE action='publications.update') modifications,
 count(*) FILTER(WHERE action='comments.moderate') comments,
 count(*) FILTER(WHERE action='notifications.accepted') notifications` + where,
    )
    .get(...args);
  const modules = db
    .prepare("SELECT module,count(*) total" + where + " GROUP BY module")
    .all(...args);
  return {
    items,
    stats,
    modules,
    from: start.toISOString().slice(0, 10),
    until: end.toISOString().slice(0, 10),
  };
}
router.use(allow("audit"));
router.get("/", (req, res) => res.json(read(req, false)));
router.get("/connections", (req, res) => {
  const f = filters.parse(req.query);
  const { actor, role, page } = f;
  const { lo, hi } = period(f);
  const limited = Boolean(f.date || req.query.period);
  res.json(
    db
      .prepare(
        `SELECT id,actor,display_name,admin,role,started,last_seen,coalesce(ended,CASE WHEN expires<=unixepoch() THEN datetime(expires,'unixepoch') END) ended,
 CASE WHEN status='active' AND expires<=unixepoch() THEN 'expired' ELSE status END status FROM connections
 WHERE (?=0 OR (started>=? AND started<?)) AND instr(lower(coalesce(actor,'')||' '||coalesce(display_name,'')),lower(?)) AND instr(lower(coalesce(role,'')),lower(?)) ORDER BY id DESC LIMIT 15 OFFSET ?`,
      )
      .all(Number(limited), lo, hi, actor, role, (page - 1) * 15),
  );
});
router.get("/export", allow("export"), (req, res) => {
  const { items, stats, modules, from, until } = read(req, true);
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^\s*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const rows = [
    ["Du", from, "Au (exclu)", until],
    ...Object.entries(stats),
    ...modules.map((m) => [m.module, m.total]),
    [],
    [
      "ID",
      "Kinshasa",
      "Compte",
      "Affichage",
      "Nom",
      "Rôle",
      "Module",
      "Action",
      "Référence",
      "Résultat",
    ],
    ...items.map((i) => [
      i.id,
      new Date(Date.parse(i.created_at.replace(" ", "T") + "Z") + 3600000)
        .toISOString()
        .slice(0, 19),
      i.admin,
      i.display_name,
      i.actor,
      i.role,
      i.module,
      i.action,
      i.target,
      i.result,
    ]),
  ];
  log(req.admin.id, "history.export");
  res
    .attachment("historique.csv")
    .type("text/csv")
    .send("\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n"));
});
module.exports = router;
