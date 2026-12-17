const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { hash } = require("../backend/password");
test("API, séparation des accès et restauration", async (t) => {
  const dir = fs.mkdtempSync(require("node:os").tmpdir() + "/church-");
  const password = randomUUID();
  Object.assign(process.env, {
    DATABASE_PATH: dir + "/test.sqlite",
    ADMIN_NAME: "test",
    ADMIN_PASSWORD_HASH: await hash(password),
    NODE_ENV: "test",
    PUBLIC_ORIGIN: "http://127.0.0.1:3000",
    VAPID_PUBLIC_KEY: "",
    VAPID_PRIVATE_KEY: "",
    VAPID_SUBJECT: "",
  });
  const server = require("../server").listen(0, "127.0.0.1");
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const root = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  async function call(
    url,
    expected = 200,
    body,
    method = body ? "POST" : "GET",
    origin = process.env.PUBLIC_ORIGIN,
  ) {
    const r = await fetch(root + "/api/v1" + url, {
      method,
      headers: { cookie, origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, expected, url);
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    assert.equal(r.headers.get("cache-control"), "no-store");
    return r.headers.get("content-type")?.includes("json") ? r.json() : null;
  }
  for (const path of [
    "/.env",
    "/backend/database.js",
    "/data/church.sqlite",
    "/package.json",
  ])
    assert.equal((await fetch(root + path)).status, 404);
  assert.equal((await call("/health")).database, "ok");
  const path = "/admin/publications";
  await call(path, 401);
  await call(
    "/auth/login",
    403,
    { name: "test", password },
    "POST",
    "https://invalid.example",
  );
  await call("/auth/login", 401, { name: "test", password: "wrong" });
  await call("/auth/login", 200, { name: "test", password });
  for (const route of [
    "/auth/me",
    "/roles",
    "/administrators",
    "/audit",
    "/admin/stats",
    "/push/key",
  ])
    await call(route);
  await call("/admin/members", 501);
  await call("/admin/modules");
  await call("/push/subscriptions", 503, {});
  await call("/notifications", 503, {});
  const translations = Object.fromEntries(
    ["fr", "en", "zh", "hi"].map((k) => [k, { title: "Essai", body: "Texte" }]),
  );
  const draft = { translations, category: "news", status: "draft" };
  await call(path, 400, { ...draft, media: "javascript:void(0)" });
  await call(path, 400, { ...draft, status: "published", translations: {} });
  const { id } = await call(path, 201, draft);
  assert.equal((await call("/publications")).total, 0);
  const url = path + "/" + id;
  assert.equal((await call(url)).status, "draft");
  const stream = await fetch(root + "/api/v1/events", {
    signal: AbortSignal.timeout(5000),
  });
  const reader = stream.body.getReader();
  await reader.read();
  await call(url, 200, { ...draft, status: "published" }, "PUT");
  assert.match(
    new TextDecoder().decode((await reader.read()).value),
    /publications/,
  );
  await reader.cancel();
  assert.equal(
    (await call("/publications?q=essai&category=news&limit=1")).total,
    1,
  );
  assert.equal((await call("/publications?page=2&limit=1")).items.length, 0);
  await call("/publications?limit=0", 400);
  const saved = execFileSync(process.execPath, ["backend/backup.js"], {
    encoding: "utf8",
  }).trim();
  execFileSync(process.execPath, [
    "backend/restore.js",
    saved,
    dir + "/restored.sqlite",
  ]);
  const copy = new (require("node:sqlite").DatabaseSync)(
    dir + "/restored.sqlite",
    { readOnly: true },
  );
  assert.equal(
    copy.prepare("SELECT count(*) total FROM sessions").get().total,
    0,
  );
  copy.close();
  const restored = execFileSync(
    process.execPath,
    [
      "-e",
      "console.log(require('./backend/database').db.prepare('SELECT id FROM publications').get().id)",
    ],
    {
      env: { ...process.env, DATABASE_PATH: dir + "/restored.sqlite" },
      encoding: "utf8",
    },
  );
  assert.equal(restored.trim(), id);
  await call(url, 200, { ...draft, status: "archived" }, "PUT");
  assert.equal((await call("/publications")).total, 0);
  await call(url, 204, undefined, "DELETE");
  await call(url, 404);
  const staff = "/admin/attendance";
  const visit = {
    person: "Exemple A",
    grade: "Protocole",
    arrival: "2025-01-01T09:15",
  };
  const checkin = await call(staff, 201, visit);
  await call(staff, 409, visit);
  await call(
    staff + "/" + checkin.id,
    400,
    { departure: "2025-01-01T08:30" },
    "PATCH",
  );
  await call(
    staff + "/" + checkin.id,
    200,
    { departure: "2025-01-01T12:10" },
    "PATCH",
  );
  await call(
    staff + "/" + checkin.id,
    409,
    { departure: "2025-01-01T12:30" },
    "PATCH",
  );
  assert.equal(
    (await call(staff + "?date=2025-01-01")).items[0].departure,
    "2025-01-01T12:10",
  );
  await call(staff, 201, {
    ...visit,
    grade: "Ouvriers",
    arrival: "2025-01-01T13:00",
  });
  const { db } = require("../backend/database");
  db.prepare("UPDATE administrators SET role=? WHERE name=?").run(
    "editor",
    "test",
  );
  await call("/audit", 403);
  await call(staff, 403);
  await call("/notifications", 403, {});
  await call(path);
  const old = cookie;
  await call("/auth/logout", 204, {});
  cookie = old;
  await call(path, 401);
});
