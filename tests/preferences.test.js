const { test } = require("node:test");
const assert = require("node:assert/strict");
const webpush = require("web-push");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
test("Web Push · préférences et abonnement expiré, transport isolé", async (t) => {
  const keys = webpush.generateVAPIDKeys();
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_PATH: fs.mkdtempSync(require("os").tmpdir() + "/notif-") + "/db",
    VAPID_SUBJECT: "mailto:test@example.org",
    VAPID_PUBLIC_KEY: keys.publicKey,
    VAPID_PRIVATE_KEY: keys.privateKey,
    YOUTUBE_API_KEY: "",
    ADMIN_NAME: "",
    ADMIN_PASSWORD_HASH: "",
    PUBLIC_ORIGIN: "http://127.0.0.1:3000",
  });
  const transport = t.mock.fn(async()=>({statusCode:201}));
  const moduleEntry=require.cache[require.resolve("web-push")];
  moduleEntry.exports={...webpush,sendNotification:transport};
  t.after(()=>{moduleEntry.exports=webpush});
  const server = require("../server").listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const endpoint =
    "https://fcm.googleapis.com/isolated-" + randomBytes(18).toString("hex");
  async function send(path, body, method = "POST") {
    const result = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/v1/push/" + path,
      {
        method,
        headers: {
          "content-type": "application/json",
          origin: process.env.PUBLIC_ORIGIN,
        },
        body: JSON.stringify(body),
      },
    );
    assert.equal(result.status, 204);
  }
  const { deliver } = require("../backend/push");
  await send("subscriptions", {
    endpoint,
    keys: {
      auth: randomBytes(16).toString("base64url"),
      p256dh: keys.publicKey,
    },
  });
  await send("preferences", { endpoint, excluded: ["radio"] }, "PUT");
  assert.equal((await deliver({ topic: "radio" })).accepted, 0);
  assert.equal((await deliver({ topic: "events" })).accepted, 1);
  assert.equal(transport.mock.callCount(), 1);
  transport.mock.mockImplementation(async () => {
    throw Object.assign(new Error(), { statusCode: 410 });
  });
  assert.equal((await deliver({ topic: "live" })).failed, 1);
  assert.equal((await deliver({ topic: "live" })).failed, 0);
});
