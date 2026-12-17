process.umask(0o077);
const express = require("express");
const helmet = require("helmet");
const { ZodError } = require("zod");
const { production, port } = require("./backend/config");
const api = require("./backend/routes");
const app = express();
app.set("trust proxy", process.env.TRUSTED_PROXY || "loopback");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "https:", "blob:"],
        "frame-src": [
          "'self'",
          "https://www.google.com",
          "https://www.youtube.com",
        ],
        "upgrade-insecure-requests": production ? [] : null,
      },
    },
    strictTransportSecurity: production ? undefined : false,
  }),
);
app.use((req, res, next) => {
  if (production && !req.secure) return res.sendStatus(403);
  res.set(
    "Cache-Control",
    /^\/(api|admin)(\/|$)/i.test(req.path) ? "no-store" : "no-cache",
  );
  next();
});
app.use("/api/v1/admin/photos", express.json({ limit: "3mb" }));
app.use("/api/v1", express.json({ limit: "256kb" }), api);
const { session } = require("./backend/auth");
app.use("/admin", session, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.originalUrl.split("?")[0] === "/admin")
    return res.redirect("/admin/");
  if (
    req.admin ||
    ["/style.css", "/login.js", "/login.html"].includes(req.path)
  )
    return next();
  if (["/", "/index.html"].includes(req.path))
    return res.sendFile("admin/login.html", { root: __dirname });
  return res.sendStatus(401);
});
for (const dir of ["admin", "pages", "images", "icons"]) {
  app.use(
    "/" + dir,
    express.static(require("node:path").join(__dirname, dir), {
      cacheControl: false,
      setHeaders(res) {
        if (dir === "admin") res.setHeader("Cache-Control", "no-store");
      },
    }),
  );
}
app.get("/", (req, res) => res.sendFile("index.html", { root: __dirname }));
for (const file of [
  "index.html",
  "app.js",
  "style.css",
  "design.css",
  "pwa.js",
  "pwa.css",
  "sw.js",
  "manifest.webmanifest",
  "offline.html",
]) {
  app.get("/" + file, (req, res) => res.sendFile(file, { root: __dirname }));
}
app.use((req, res) => res.sendStatus(404));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const code = err instanceof ZodError ? 400 : err.status || 500;
  if (code >= 500) console.error(err.code || err.name);
  res
    .status(code)
    .json({ error: code >= 500 ? "Service indisponible" : "Requête invalide" });
});
if (require.main === module)
  app.listen(port, process.env.HOST || "127.0.0.1", () =>
    console.log("Serveur actif", port),
  );
module.exports = app;
