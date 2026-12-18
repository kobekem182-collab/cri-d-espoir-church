const router = require("express").Router();
const { z } = require("zod");
const { randomUUID } = require("node:crypto");
const { db, transaction, log } = require("./database");
const { allow } = require("./auth");
const { hash } = require("./password");
const { category } = require("./validation");
const label = z
  .string()
  .trim()
  .min(2)
  .max(90)
  .regex(/^[\p{L}\p{M}\d .@_'’\-]+$/u);
const password = z
  .string()
  .min(14)
  .max(256)
  .refine((v) => v.trim().length >= 14);
const role = z
  .string()
  .refine((id) => !!db.prepare("SELECT 1 FROM roles WHERE id=?").get(id));
const account = z.strictObject({ name: label, password, role });
const id = z.coerce.number().int().positive();
const stillAllowed = (req) =>
  db
    .prepare(
      "SELECT 1 FROM sessions s JOIN administrators a ON a.id=s.admin WHERE s.digest=? AND a.active AND a.role='admin' AND expires>unixepoch()",
    )
    .get(req.digest);
router.use(["/administrators", "/roles"], allow("manage"), (req, res, next) =>
  req.admin.role === "admin" ? next() : res.sendStatus(403),
);
router.get("/administrators", (req, res) =>
  res.json(
    db
      .prepare(
        `SELECT id,name,role,active,created_at,last_login,
 (SELECT COUNT(*) FROM sessions WHERE admin=a.id AND expires>unixepoch()) sessions FROM administrators a ORDER BY name`,
      )
      .all(),
  ),
);
router.post("/administrators", async (req, res) => {
  const data = account.parse(req.body);
  const digest = await hash(data.password);
  if (!stillAllowed(req)) return res.sendStatus(403);
  transaction(() => {
    const r = db
      .prepare(
        "INSERT OR IGNORE INTO administrators(name,role,password_hash) VALUES(?,?,?)",
      )
      .run(data.name, data.role, digest);
    if (!r.changes) throw Object.assign(Error(), { status: 409 });
    log(req.admin.id, "accounts.create", String(r.lastInsertRowid));
  });
  res.sendStatus(204);
});
router.patch("/administrators/:id", async (req, res) => {
  const target = id.parse(req.params.id);
  const data = z
    .union([
      z.strictObject({ active: z.boolean() }),
      z.strictObject({ role }),
      z.strictObject({ password }),
      z.strictObject({ revoke: z.literal(true) }),
    ])
    .parse(req.body);
  if (target === req.admin.id && !data.revoke) return res.sendStatus(403);
  const digest = data.password ? await hash(data.password) : null;
  if (!stillAllowed(req)) return res.sendStatus(403);
  transaction(() => {
    if (!db.prepare("SELECT 1 FROM administrators WHERE id=?").get(target))
      throw Object.assign(Error(), { status: 404 });
    db.prepare(
      "UPDATE administrators SET active=coalesce(?,active),role=coalesce(?,role),password_hash=coalesce(?,password_hash),updated_at=CURRENT_TIMESTAMP WHERE id=?",
    ).run(
      data.active === undefined ? null : Number(data.active),
      data.role ?? null,
      digest,
      target,
    );
    db.prepare("DELETE FROM sessions WHERE admin=?").run(target);
    log(
      req.admin.id,
      "accounts." +
        (digest
          ? "reset"
          : data.role
            ? "role"
            : data.revoke
              ? "revoke"
              : data.active
                ? "enable"
                : "disable"),
      String(target),
    );
  });
  res.sendStatus(204);
});
router.get("/roles", (req, res) => {
  const roles = db
    .prepare("SELECT * FROM roles")
    .all()
    .map((r) => ({
      ...r,
      permissions: db
        .prepare("SELECT permission FROM grants WHERE role=?")
        .all(r.id)
        .map((x) => x.permission),
      scopes: db
        .prepare("SELECT category FROM scopes WHERE role=?")
        .all(r.id)
        .map((x) => x.category),
    }));
  res.json({
    roles,
    permissions: db
      .prepare("SELECT id FROM permissions WHERE id!='manage'")
      .all()
      .map((r) => r.id),
    categories: category.options,
  });
});
function saveRole(req, res) {
  const key = req.params.key || randomUUID();
  if (key === "admin") return res.sendStatus(403);
  if (req.params.key) role.parse(key);
  const allowed = db
    .prepare("SELECT id FROM permissions WHERE id!='manage'")
    .all()
    .map((x) => x.id);
  const data = z
    .strictObject({
      label,
      permissions: z.array(z.enum(allowed)),
      scopes: z.array(category),
    })
    .parse(req.body);
  transaction(() => {
    db.prepare(
      "INSERT INTO roles VALUES(?,?) ON CONFLICT(id) DO UPDATE SET label=excluded.label",
    ).run(key, data.label);
    db.prepare("DELETE FROM grants WHERE role=?").run(key);
    db.prepare("DELETE FROM scopes WHERE role=?").run(key);
    for (const p of new Set(data.permissions))
      db.prepare("INSERT INTO grants VALUES(?,?)").run(key, p);
    for (const p of new Set(data.scopes))
      db.prepare("INSERT INTO scopes VALUES(?,?)").run(key, p);
    db.prepare(
      "DELETE FROM sessions WHERE admin IN (SELECT id FROM administrators WHERE role=?)",
    ).run(key);
    log(req.admin.id, "roles.permissions", key);
  });
  res.status(200).json({ id: key });
}
router.post("/roles", saveRole);
router.put("/roles/:key", saveRole);
module.exports = router;
