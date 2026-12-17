// Exercise the compiled static files with the real isolated Express backend.
const express = require("express");
const app = express();
const { routes } = require("../.vercel/output/config.json");
app.use((req, res, next) => {
  if (/^\/(admin|api)(\/|$)/.test(req.path)) return next();
  res.set(routes.find((r) => r.continue).headers);
  express.static(".vercel/output/static", { fallthrough: false })(
    req,
    res,
    next,
  );
});
app.use(require("../server"));
app.listen(Number(process.env.PORT), "127.0.0.1");
