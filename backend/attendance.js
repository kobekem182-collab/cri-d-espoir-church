const router = require("express").Router();
const { z } = require("zod");
const { db } = require("./database");
const { allow } = require("./auth");
router.use(allow("attendance"));
const day = z.iso.date();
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
      `SELECT id,person,grade,arrival,departure,'staff' kind FROM staff_shifts WHERE arrival BETWEEN ? AND ?
 UNION ALL SELECT id,person,grade,arrival,departure,kind FROM public_visits
 WHERE arrival BETWEEN ? AND ? ORDER BY arrival DESC,id DESC`,
    )
    .all(date + "T00:00", date + "T23:59", date + "T00:00", date + "T23:59");
  const grades = db
    .prepare(
      "SELECT DISTINCT grade FROM staff_shifts UNION SELECT grade FROM public_visits ORDER BY grade",
    )
    .all()
    .map((r) => r.grade);
  res.json({ date, now, grades, items });
});
module.exports = router;
