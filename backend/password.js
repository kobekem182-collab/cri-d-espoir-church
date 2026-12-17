const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
const argon = require("node:util").promisify(require("node:crypto").argon2);
async function hash(password, salt = randomBytes(16).toString("hex")) {
  const key = await argon("argon2id", {
    message: password,
    nonce: Buffer.from(salt, "hex"),
    memory: 32768,
    passes: 3,
    parallelism: 1,
    tagLength: 32,
  });
  return "argon2id:" + salt + ":" + key.toString("hex");
}
async function legacy(password, salt) {
  const key = await derive(password, salt, 64, {
    N: 65536,
    maxmem: 96 * 1024 * 1024,
  });
  return salt + ":" + key.toString("hex");
}
async function verify(password, stored) {
  const expected =
    stored || "argon2id:" + "0".repeat(32) + ":" + "0".repeat(64);
  const parts = expected.split(":");
  const actual =
    parts.length === 3
      ? await hash(password, parts[1])
      : await legacy(password, parts[0]);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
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
