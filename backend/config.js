const env = process.env;
const port = Number(env.PORT || 3000);
const production = env.NODE_ENV === "production";
const origin = env.PUBLIC_ORIGIN || "http://127.0.0.1:" + port;
if (
  new URL(origin).origin !== origin ||
  (production && !origin.startsWith("https://"))
) {
  throw Error("PUBLIC_ORIGIN invalide. HTTPS requis en production.");
}
module.exports = {
  port,
  production,
  origin,
  path: env.DATABASE_PATH || "data/church.sqlite",
};
