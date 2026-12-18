const router = require("express").Router();
const { z } = require("zod");
const { rateLimit } = require("express-rate-limit");
const { db, log, transaction } = require("./database");
const { allow } = require("./auth");
const { emit } = require("./events");
const { photo } = require("./validation");
const text = z.string().trim().max(180);
const short = text.min(1);
const message = z.string().trim().min(1).max(4000);
const id = z.coerce.number().int().positive();
const optionalDate = z.union([z.literal(""), z.iso.date()]);
const time = z.union([z.literal(""), z.iso.time({ precision: -1 })]);
const schema = z
  .strictObject({
    translations: z
      .partialRecord(
        z.enum(["en", "zh", "hi"]),
        z.strictObject({
          title: text,
          description: z.string().trim().max(4000),
        }),
      )
      .optional(),
    title: short,
    description: message,
    frequency: z.enum(["once", "weekly", "monthly", "quarterly", "annual"]),
    day: optionalDate,
    start: time,
    end: time,
    place: text,
    speakers: text,
    zoom: z.union([
      z.literal(""),
      z
        .url({ protocol: /^https$/, hostname: /(^|\.)zoom\.(us|com)$/i })
        .max(1200),
    ]),
    photos: z.array(photo).max(8),
    registration: z.boolean(),
    reminder: z.number().int().min(0).max(43200),
    status: z.enum(["draft", "published", "archived"]),
  })
  .refine(
    (p) =>
      (!p.start || p.day) &&
      (!p.end || (p.start && p.end > p.start)) &&
      (!p.reminder || p.start),
  );
function occurrence(p, now = Date.now()) {
  if (!p.day) return { phase: "pending" };
  const [year, month, day] = p.day.split("-").map(Number);
  const today = new Date(now + 3600000);
  const step = { monthly: 1, quarterly: 3, annual: 12 }[p.frequency];
  const weekly = p.frequency === "weekly";
  let i = weekly
    ? Math.floor((now - Date.parse(p.day + "T00:00:00+01:00")) / 604800000)
    : step
      ? Math.floor(
          ((today.getUTCFullYear() - year) * 12 +
            today.getUTCMonth() -
            month +
            1) /
            step,
        )
      : 0;
  i = Math.max(0, i);
  function slot(n) {
    const m = month - 1 + (step || 0) * n;
    const date = new Date(
      Date.UTC(
        year,
        m,
        weekly
          ? day + n * 7
          : Math.min(day, new Date(Date.UTC(year, m + 1, 0)).getUTCDate()),
      ),
    )
      .toISOString()
      .slice(0, 10);
    const start = Date.parse(date + "T" + (p.start || "00:00") + ":00+01:00");
    const end = p.end
      ? Date.parse(date + "T" + p.end + ":00+01:00")
      : Date.parse(date + "T23:59:59+01:00") + 1000;
    return {
      date,
      start,
      end,
      phase: now < start ? "upcoming" : now >= end ? "past" : "current",
    };
  }
  let result = slot(i);
  if (result.phase === "past" && (step || weekly)) result = slot(++i);
  return result;
}
function record({ id, body, status }) {
  const p = JSON.parse(body);
  return { ...p, id, status, slot: occurrence(p) };
}
router.get("/programs", (req, res) =>
  res.json(
    db
      .prepare("SELECT * FROM programs WHERE status='published'")
      .all()
      .map(record),
  ),
);
router.get("/admin/programs", allow("programs"), (req, res) =>
  res.json(
    db.prepare("SELECT * FROM programs ORDER BY id DESC").all().map(record),
  ),
);
function save(req, res) {
  const old =
    req.params.id &&
    db
      .prepare("SELECT * FROM programs WHERE id=?")
      .get(id.parse(req.params.id));
  if (req.params.id && !old) return res.sendStatus(404);
  const { status, ...data } = schema.parse(req.body);
  for (const [state, permission] of [
    ["published", "publish"],
    ["archived", "archive"],
  ])
    if (
      [old?.status, status].includes(state) &&
      !req.admin.permissions.includes(permission)
    )
      return res.sendStatus(403);
  const key = transaction(() => {
    const json = JSON.stringify(data);
    const key = old
      ? old.id
      : db
          .prepare("INSERT INTO programs(status,body) VALUES(?,?)")
          .run(status, json).lastInsertRowid;
    if (old)
      db.prepare(
        "UPDATE programs SET body=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
      ).run(json, status, key);
    log(
      req.admin.id,
      "programs." + (old ? "update" : "create") + "." + status,
      String(key),
    );
    return key;
  });
  if (status === "published")
    require("./news").notify("event:" + key, "events", data.title);
  emit("programs");
  res.status(old ? 200 : 201).json({ id: key });
}
router.post("/admin/programs", allow("programs"), allow("create"), save);
router.put("/admin/programs/:id", allow("programs"), allow("edit"), save);
router.delete(
  "/admin/programs/:id",
  allow("programs"),
  allow("delete"),
  (req, res) => {
    const key = id.parse(req.params.id);
    if (
      !db
        .prepare("DELETE FROM programs WHERE id=? AND status='archived'")
        .run(key).changes
    )
      return res.sendStatus(409);
    log(req.admin.id, "programs.delete", String(key));
    emit("programs");
    res.sendStatus(204);
  },
);
router.get("/locations", (req, res) =>
  res.json(db.prepare("SELECT * FROM locations").all()),
);
router.put(
  "/admin/locations/:code",
  allow("locations"),
  allow("edit"),
  allow("publish"),
  (req, res) => {
    const data = z
      .strictObject({ confirmed: z.boolean(), note: text })
      .parse(req.body);
    if (
      !db
        .prepare("UPDATE locations SET confirmed=?,note=? WHERE code=?")
        .run(+data.confirmed, data.note, req.params.code).changes
    )
      return res.sendStatus(404);
    log(req.admin.id, "locations.update", req.params.code);
    emit("locations");
    res.sendStatus(204);
  },
);
const common = { name: short, email: z.email().max(254) };
const forms = {
  mailbox: z.strictObject({ ...common, subject: short, message }),
  appointments: z
    .strictObject({
      ...common,
      subject: short,
      message,
      phone: text,
      requestType: z.enum([
        "appointment",
        "preaching",
        "conference",
        "spiritual",
        "partnership",
        "other",
      ]),
      preferredDate: optionalDate,
      preferredTime: time,
    })
    .refine(
      (d) =>
        d.requestType !== "appointment" ||
        (d.preferredDate >=
          new Date(Date.now() + 3600000).toISOString().slice(0, 10) &&
          /^(09|1[0-4]):00$/.test(d.preferredTime)),
    ),
  programs: z.strictObject({ ...common, program: id }),
};
router.post(
  "/inbox/:area",
  rateLimit({ limit: 12, windowMs: 60000 }),
  (req, res) => {
    const area = z.enum(Object.keys(forms)).parse(req.params.area);
    const data = forms[area].parse(req.body);
    if (data.program) {
      const item = db
        .prepare("SELECT * FROM programs WHERE id=? AND status='published'")
        .get(data.program);
      if (!item) return res.sendStatus(404);
      const p = record(item);
      if (!p.registration || p.slot.phase === "past")
        return res.sendStatus(409);
      data.title = p.title;
      data.date = p.slot.date || "";
    }
    db.prepare("INSERT INTO inbox(area,program,body) VALUES(?,?,?)").run(
      area,
      data.program || null,
      JSON.stringify(data),
    );
    res.sendStatus(201);
  },
);
function access(req, res, next) {
  const area = z.enum(Object.keys(forms)).parse(req.params.area);
  return allow(area)(req, res, next);
}
router.get("/admin/inbox/:area", access, (req, res) => {
  const page = id.parse(req.query.page || 1);
  res.json(
    db
      .prepare(
        "SELECT * FROM inbox WHERE area=? ORDER BY id DESC LIMIT 21 OFFSET ?",
      )
      .all(req.params.area, (page - 1) * 20)
      .map((row) => ({ ...row, body: JSON.parse(row.body) })),
  );
});
router.patch("/admin/inbox/:area/:id", access, allow("edit"), (req, res) => {
  const area = req.params.area;
  const state = z
    .enum(
      area === "mailbox"
        ? ["pending", "read", "resolved"]
        : ["pending", "accepted", "rescheduled", "refused"],
    )
    .parse(req.body?.state);
  const replacement =
    state === "rescheduled"
      ? z.iso
          .datetime({ local: true, precision: -1 })
          .parse(req.body.replacement)
      : null;
  if (replacement && !(Date.parse(replacement + "+01:00") > Date.now()))
    return res.sendStatus(400);
  const key = id.parse(req.params.id);
  if (
    !db
      .prepare(
        "UPDATE inbox SET state=?,replacement=?,updated_at=CURRENT_TIMESTAMP WHERE area=? AND id=?",
      )
      .run(state, replacement, area, key).changes
  )
    return res.sendStatus(404);
  log(req.admin.id, area + "." + state, String(key));
  res.sendStatus(204);
});
router.put("/admin/profile", allow(), (req, res) => {
  const name = short.max(70).parse(req.body?.name);
  db.prepare("UPDATE administrators SET display_name=? WHERE id=?").run(
    name,
    req.admin.id,
  );
  log(req.admin.id, "accounts.display", String(req.admin.id));
  res.sendStatus(204);
});
module.exports = { router, occurrence };
