const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
async function hash(password, salt = randomBytes(16).toString("hex")) {
  const key = await derive(password, salt, 64, {
    N: 65536,
    maxmem: 96 * 1024 * 1024,
  });
  return salt + ":" + key.toString("hex");
}
async function verify(password, stored) {
  const expected = stored || "0".repeat(32) + ":" + "0".repeat(128);
  return timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(await hash(password, expected.split(":")[0])),
  );
}
if (require.main === module) {
  const password = require("node:fs")
    .readFileSync(0, "utf8")
    .replace(/\r?\n$/, "");
  if (password.trim().length < 14 || password.length > 256)
    throw Error("14 à 256 caractères requis");
  hash(password).then(console.log);
}
module.exports = { hash, verify };
