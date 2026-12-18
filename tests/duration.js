const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const { hash } = require("../backend/password");
test("Stockage audio de deux heures", async (t) => {
  const dir = fs.mkdtempSync(require("node:os").tmpdir() + "/church-");
  const password = randomUUID();
  Object.assign(process.env, {
    YOUTUBE_API_KEY: "",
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
    fs.rmSync(dir, { recursive: true, force: true });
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
  await call("/auth/login", 200, { name: "test", password });
  const { id } = await call("/admin/studio", 201, {
    mode: "import",
    record: true,
    meta: {
      title: "Test",
      theme: "",
      speaker: "",
      category: "",
      description: "",
      language: "fr",
      date: "",
      cover: "",
    },
  });
  const chunk = Buffer.alloc(120000, 255).toString("base64");
  for (let sequence = 0; sequence < 960; sequence++)
    await call("/admin/studio/" + id + "/packet", 204, { sequence, chunk });
  const item = await call("/admin/studio/" + id + "/stop", 200, {});
  assert.equal(item.duration, 7200);
  assert.equal(fs.statSync(dir + "/broadcasts/" + id + ".wav").size, 230400044);
});
