const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const build = require("../scripts/vercel-build");
test("Vercel : isolation, origine et ressources", (t) => {
  const out = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "church-"));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  const root = path.join(out, "static");
  const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
  process.env.VERCEL_ENV = "production";
  assert.throws(() => build(out), /obligatoire/);
  for (const url of [
    "http://origin.invalid",
    "https://user@origin.invalid",
    "https://origin.invalid/path",
  ])
    assert.throws(() => build(out, url));
  process.env.VERCEL_ENV = "preview";
  build(out);
  assert.match(read("pages/inscription.html"), /<form inert/);
  const worker = read("sw.js");
  build(out, "https://origin.invalid");
  assert.notEqual(worker, read("sw.js"));
  assert.doesNotMatch(read("index.html"), /preview-only/);
  const config = JSON.parse(fs.readFileSync(path.join(out, "config.json")));
  for (const url of ["/admin/", "/api/v1/health"]) {
    const route = config.routes.find(
      (r) => r.dest && new RegExp(r.src).test(url),
    );
    assert.equal(
      url.replace(new RegExp(route.src), route.dest),
      "https://origin.invalid" + url,
    );
    assert.match(route.headers["Cache-Control"], /no-store/);
  }
  const missing = [];
  function check(file, link) {
    const url = new URL(link, "https://site.invalid/" + file);
    if (url.hostname !== "site.invalid" || url.pathname.startsWith("/admin"))
      return;
    if (!fs.existsSync(path.join(root, decodeURIComponent(url.pathname))))
      missing.push([file, link]);
  }
  for (const file of fs.readdirSync(root, { recursive: true })) {
    assert.doesNotMatch(
      file,
      /(^|\/)(admin|backend|data|\.env|server\.js|node_modules|\.git)|\.sqlite/,
    );
    if (file.endsWith(".html"))
      for (const m of read(file).matchAll(/\s(?:src|href)=["']([^"']+)["']/gi))
        check(file, m[1]);
    if (file.endsWith(".css"))
      for (const m of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/gi))
        check(file, m[1]);
  }
  for (const icon of JSON.parse(read("manifest.webmanifest")).icons)
    check("", icon.src);
  assert.deepEqual(missing, []);
});
