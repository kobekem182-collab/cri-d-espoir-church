const router = require("express").Router();
const { z } = require("zod");
const { db, transaction, log } = require("./database");
const { allow } = require("./auth");
router.use(allow("attendance"));
const day = z.iso.date();
const stamp = z.iso
  .datetime({ local: true, precision: -1 })
  .refine((s) => s.length === 16);
const name = z
  .string()
  .trim()
  .min(2)
  .max(90)
  .transform((s) => s.normalize().replace(/\s+/gu, " "));
const entry = z.strictObject({
  person: name,
  grade: name,
  arrival: stamp,
  departure: stamp.optional(),
});
const clock = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Africa/Kinshasa",
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(new Date())
    .replace(" ", "T");
router.get("/", (req, res) => {
  const now = clock();
  const date = day.parse(req.query.date ?? now.slice(0, 10));
  const items = db
    .prepare(
      `SELECT id,person,grade,arrival,departure FROM staff_shifts
 WHERE arrival BETWEEN ? AND ? ORDER BY arrival DESC,id DESC`,
    )
    .all(date + "T00:00", date + "T23:59");
  const grades = db
    .prepare("SELECT DISTINCT grade FROM staff_shifts ORDER BY grade")
    .all()
    .map((r) => r.grade);
  res.json({ date, now, grades, items });
});
function record(req, res, shift, id = null) {
  const { person, grade, arrival, departure = null } = shift;
  const key = person.toLocaleLowerCase("fr");
  if (
    arrival > clock() ||
    (departure && (departure < arrival || departure > clock()))
  )
    return res
      .status(400)
      .json({ error: "Vérifiez les heures et les dates du pointage." });
  const admin = req.admin.id;
  const saved = transaction(() => {
    if (
      db
        .prepare(
          `SELECT 1 FROM staff_shifts WHERE person_key=? AND id!=?
   AND (departure IS NULL OR departure>?) AND (? IS NULL OR arrival<?)`,
        )
        .get(key, id || 0, arrival, departure, departure)
    )
      return null;
    if (id) {
      if (
        !db
          .prepare(
            "UPDATE staff_shifts SET departure=?,checked_out_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND departure IS NULL",
          )
          .run(departure, admin, id).changes
      )
        return null;
    } else {
      id = db
        .prepare(
          "INSERT INTO staff_shifts(person,person_key,grade,arrival,departure,checked_in_by,checked_out_by) VALUES(?,?,?,?,?,?,?)",
        )
        .run(
          person,
          key,
          grade,
          arrival,
          departure,
          admin,
          departure ? admin : null,
        ).lastInsertRowid;
    }
    log(
      admin,
      req.method === "POST" ? "staff.arrival" : "staff.departure",
      String(id),
    );
    return id;
  });
  if (!saved)
    return res.status(409).json({
      error:
        "Pointage déjà fermé ou chevauchement avec une présence existante.",
    });
  res.status(req.method === "POST" ? 201 : 200).json({ id: saved });
}
router.post("/", (req, res) => record(req, res, entry.parse(req.body)));
router.patch("/:id", (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const row = db
    .prepare("SELECT person,grade,arrival FROM staff_shifts WHERE id=?")
    .get(id);
  if (!row) return res.sendStatus(404);
  record(
    req,
    res,
    { ...row, ...z.strictObject({ departure: stamp }).parse(req.body) },
    id,
  );
});
module.exports = router;
