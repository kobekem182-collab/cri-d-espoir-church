// Build Output API v3. No server files or credentials belong in the static tree.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
function build(target, backend) {
  const routes = [];
  if (backend) {
    const url = new URL(backend);
    if (
      url.protocol !== "https:" ||
      url.origin !== backend ||
      url.hostname === process.env.VERCEL_URL
    )
      throw Error(
        "BACKEND_ORIGIN doit être une origine HTTPS distincte, sans chemin ni identifiants",
      );
    routes.push(
      { src: "^/admin$", status: 308, headers: { Location: "/admin/" } },
      {
        src: "^/(admin/.*|api/v1/.*)$",
        dest: backend + "/$1",
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } else {
    if (process.env.VERCEL_ENV === "production")
      throw Error("BACKEND_ORIGIN obligatoire en production");
    console.warn("Aperçu public seul. API et administration indisponibles.");
    routes.push({
      src: "^/(admin|api)(/.*)?$",
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  routes.push(
    {
      src: "^/.*$",
      continue: true,
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; frame-src 'self' https://www.google.com https://www.youtube.com; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      },
    },
    { src: "^/$", dest: "/index.html" },
    { handle: "filesystem" },
    { src: "^/.*$", status: 404 },
  );
  const files = [
    "app.js",
    "style.css",
    "design.css",
    "index.html",
    "offline.html",
    "pwa.js",
    "pwa.css",
    "manifest.webmanifest",
  ];
  for (const dir of ["pages", "icons", "images"]) {
    for (const entry of fs.readdirSync(path.join(root, dir), {
      withFileTypes: true,
    })) {
      const pattern =
        dir === "pages"
          ? /^[a-z0-9-]+\.(html|css|js)$/
          : /^[A-Za-z0-9-]+\.(jpe?g|png)$/;
      if (entry.isFile() && pattern.test(entry.name))
        files.push(dir + "/" + entry.name);
    }
  }
  const hash = crypto.createHash("sha256");
  const tree = path.join(target, "static");
  fs.mkdirSync(tree, { recursive: true });
  const allowed = new Set([...files, "sw.js"]);
  for (const item of fs.readdirSync(tree, {
    recursive: true,
    withFileTypes: true,
  })) {
    const name = path
      .relative(tree, path.join(item.parentPath, item.name))
      .split(path.sep)
      .join("/");
    if (!item.isDirectory() && (!item.isFile() || !allowed.has(name)))
      throw Error("Sortie inattendue : " + name);
  }
  for (const file of files.sort()) {
    let bytes = fs.readFileSync(path.join(root, file));
    if (!backend && file.endsWith(".html")) {
      let html = bytes
        .toString()
        .replace(
          /<body[^>]*>/i,
          '$&<aside id="preview-only" style="background:#ffdc81;color:black;padding:12px;text-align:center">Aperçu public · Administration, inscriptions et présences indisponibles</aside>',
        );
      if (file === "pages/inscription.html")
        html = html.replace(/<form /gi, "<form inert ");
      bytes = Buffer.from(html);
    }
    hash.update(file).update(bytes);
    fs.mkdirSync(path.dirname(path.join(tree, file)), { recursive: true });
    fs.writeFileSync(path.join(tree, file), bytes);
  }
  const worker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const version = hash.update(worker).digest("hex").slice(0, 20);
  fs.writeFileSync(
    path.join(tree, "sw.js"),
    worker.replace(
      /^const cacheName = .*;/,
      'const cacheName = "cri-espoir-public-' + version + '";',
    ),
  );
  fs.writeFileSync(
    path.join(target, "config.json"),
    JSON.stringify({ version: 3, routes }, null, 2),
  );
  console.log(files.length + 1, "fichiers publics, version", version);
}
if (require.main === module)
  build(path.join(root, ".vercel/output"), process.env.BACKEND_ORIGIN);
module.exports = build;
