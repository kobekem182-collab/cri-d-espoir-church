const webpush = require("web-push");
const { z } = require("zod");
const { db, log } = require("./database");
const { emit } = require("./events");
const {
  VAPID_SUBJECT: subject,
  VAPID_PUBLIC_KEY: key,
  VAPID_PRIVATE_KEY: secret,
} = process.env;
const enabled = Boolean(subject && key && secret);
if (enabled) webpush.setVapidDetails(subject, key, secret);
const endpoint = z
  .string()
  .max(2048)
  .regex(
    /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[^\s#]+$/,
  );
const subscription = z.strictObject({
  endpoint,
  expirationTime: z.number().nullable().optional(),
  keys: z.strictObject({
    auth: z.string().regex(/^[\w-]{22}$/),
    p256dh: z.string().regex(/^[\w-]{87}$/),
  }),
});
function subscribe(req, res) {
  if (!enabled) return res.sendStatus(503);
  const data = subscription.parse(req.body);
  db.prepare(
    `INSERT INTO push_subscriptions(endpoint,keys) VALUES(?,?)
    ON CONFLICT(endpoint) DO UPDATE SET keys=excluded.keys,updated_at=CURRENT_TIMESTAMP`,
  ).run(data.endpoint, JSON.stringify(data.keys));
  res.sendStatus(204);
}
function unsubscribe(req, res) {
  db.prepare("DELETE FROM push_subscriptions WHERE endpoint=?").run(
    endpoint.parse(req.body?.endpoint),
  );
  res.sendStatus(204);
}
async function send(req, res) {
  if (!enabled) return res.sendStatus(503);
  const message = z
    .strictObject({
      topic: z.enum(
        "announcements publications photos events services radio live podcasts youth".split(
          " ",
        ),
      ),
      title: z.string().trim().min(1).max(90),
      body: z.string().trim().min(1).max(300),
    })
    .parse(req.body);

  log(req.admin.id, "notifications.request", message.topic);
  db.prepare("INSERT INTO notifications(topic,title,status) VALUES(?,?,?)").run(
    message.topic,
    message.title,
    "requested",
  );
  emit("notifications");
  if (message.topic === "live") emit("live");
  require("./news").notify(
    "manual:" + require("crypto").randomUUID(),
    message.topic,
    message.title,
    false,
  );
  const result = await deliver(message);
  if (result.accepted)
    log(req.admin.id, "notifications.accepted", String(result.accepted));
  res.json(result);
}
async function deliver(message) {
  const result = { accepted: 0, failed: 0 };
  for (const row of db
    .prepare(
      "SELECT endpoint,keys FROM push_subscriptions s WHERE NOT EXISTS (SELECT 1 FROM notification_preferences p WHERE p.endpoint=s.endpoint AND p.topic=?)",
    )
    .all(message.topic)) {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: JSON.parse(row.keys) },
        JSON.stringify(message),
        { TTL: 3600, timeout: 5000 },
      );
      result.accepted++;
    } catch (error) {
      result.failed++;
      if ([404, 410].includes(error.statusCode))
        db.prepare("DELETE FROM push_subscriptions WHERE endpoint=?").run(
          row.endpoint,
        );
    }
  }
  return result;
}
module.exports = { enabled, key, subscribe, unsubscribe, send, deliver };
