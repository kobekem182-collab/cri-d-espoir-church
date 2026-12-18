const router = require("express").Router();
const { z } = require("zod");
const { db, transaction, log } = require("./database");
const { allow } = require("./auth");
const { rateLimit } = require("express-rate-limit");
const { randomBytes, createHash } = require("node:crypto");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const short = z.string().trim().min(2).max(100);
const optional = z.string().trim().max(500).optional();
const phone = z
  .string()
  .trim()
  .regex(/^[+()0-9 .-]{6,30}$/);
const common = {
  fullName: short,
  phone,
  email: z.union([z.literal(""), z.email()]).optional(),
  address: short,
  familyDetails: optional,
  confirmInformation: z.literal("on"),
};
const forms = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("department"),
    fullName: short,
    memberNumber: short,
    department: short,
    skills: optional,
    experience: optional,
    availability: short,
    motivation: z.string().trim().min(1).max(2000),
    confirmInformation: z.literal("on"),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("oldMember"),
    memberNumber: short,
    department: optional,
    function: optional,
    joinDate: z.union([z.literal(""), z.iso.date()]).optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("newMember"),
    birthDate: z.iso.date(),
    firstVisitDate: z.iso.date(),
    invitedBy: optional,
    desiredDepartment: optional,
    motivation: z.string().trim().min(1).max(2000),
  }),
  z.strictObject({
    kind: z.literal("visitor"),
    fullName: short,
    phone: z.union([phone, z.literal("")]).optional(),
    location: optional,
    invitedBy: optional,
    visitType: z.enum(["first", "returning"]),
    followUp: z.enum(["yes", "no"]),
    companions: optional,
  }),
]);
const throttle = rateLimit({ windowMs: 60000, limit: 40 });
router.post("/registrations", throttle, (req, res) => {
  const { kind, fullName, ...details } = forms.parse(req.body);
  transaction(() => {
    const r = db
      .prepare("INSERT INTO requests(kind,person,details) VALUES(?,?,?)")
      .run(kind, fullName, JSON.stringify(details));
    log(null, "requests." + kind, String(r.lastInsertRowid));
  });
  require("./events").emit("stats");
  res.sendStatus(204);
});
router.get("/admin/requests", allow("members"), (req, res) => {
  const { page, kind } = z
    .strictObject({
      page: z.coerce.number().int().positive().max(100000).default(1),
      kind: z
        .enum(["", "visitor", "oldMember", "newMember", "department"])
        .default(""),
    })
    .parse(req.query);
  const rows = db
    .prepare(
      "SELECT * FROM requests WHERE (?='' OR kind=?) ORDER BY id DESC LIMIT 21 OFFSET ?",
    )
    .all(kind, kind, (page - 1) * 20);
  res.json({
    more: rows.length > 20,
    items: rows
      .slice(0, 20)
      .map((r) => ({ ...r, details: JSON.parse(r.details) })),
  });
});
const attendance = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("arrival"),
    person: short,
    kind: z.enum(["newMember", "oldMember", "visitor"]),
    grade: short,
  }),
  z.strictObject({
    action: z.literal("departure"),
    code: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{12}$/i),
  }),
]);
router.post("/attendance", throttle, (req, res) => {
  const input = attendance.parse(req.body);
  const time = db
    .prepare("SELECT strftime('%Y-%m-%dT%H:%M','now','+1 hour') stamp")
    .get().stamp;
  const result = transaction(() => {
    if (input.action === "arrival") {
      const code = randomBytes(6).toString("hex").toUpperCase();
      const r = db
        .prepare(
          "INSERT INTO public_visits(person,kind,grade,arrival,secret) VALUES(?,?,?,?,?)",
        )
        .run(input.person, input.kind, input.grade, time, digest(code));
      log(null, "attendance.arrival", String(r.lastInsertRowid));
      return { time, code };
    }
    const row = db
      .prepare(
        "UPDATE public_visits SET departure=?,secret=NULL WHERE secret=? AND departure IS NULL RETURNING id",
      )
      .get(time, digest(input.code.toUpperCase()));
    log(
      null,
      "attendance.departure",
      row ? String(row.id) : null,
      "attendance",
      row ? "ok" : "failed",
    );
    return row ? { time } : null;
  });
  if (!result) return res.sendStatus(400);
  res.json(result);
});
module.exports = router;
router.post(
  "/admin/requests/:id/identity",
  allow("members"),
  async (req, res) => {
    const entry = db
      .prepare(
        "SELECT * FROM requests WHERE id=? AND kind IN ('newMember','oldMember')",
      )
      .get(req.params.id);
    if (!entry) return res.sendStatus(404);
    const serial = transaction(() => {
      if (entry.member_id)
        return db
          .prepare(
            "SELECT serial FROM identities WHERE member_id=? AND status='active'",
          )
          .get(entry.member_id)?.serial;
      const member = db
        .prepare("INSERT INTO members(full_name,status) VALUES(?,'active')")
        .run(entry.person).lastInsertRowid;
      const serial = randomBytes(18).toString("hex");
      const id = db
        .prepare(
          "INSERT INTO identities(member_id,status,serial) VALUES(?,'active',?)",
        )
        .run(member, serial).lastInsertRowid;
      db.prepare(
        "INSERT INTO qr_codes(identity_id,digest,status) VALUES(?,?,'active')",
      ).run(id, digest(serial));
      db.prepare(
        "UPDATE requests SET status='validated',member_id=? WHERE id=?",
      ).run(member, entry.id);
      log(req.admin.id, "members.validate", String(member));
      return serial;
    });
    if (!serial) return res.sendStatus(409);
    res.json({
      serial,
      qr: await require("qrcode").toDataURL("CEC:" + serial),
    });
  },
);
router.post("/admin/identity", allow("members"), (req, res) => {
  const row = db
    .prepare(
      "SELECT m.id,m.full_name FROM qr_codes q JOIN identities i ON q.identity_id=i.id JOIN members m ON i.member_id=m.id WHERE q.digest=? AND m.status='active' AND i.status='active' AND q.status='active'",
    )
    .get(
      digest(z.string().max(50).parse(req.body.serial).replace(/^CEC:/, "")),
    );
  if (!row) return res.sendStatus(404);
  res.json(row);
});
