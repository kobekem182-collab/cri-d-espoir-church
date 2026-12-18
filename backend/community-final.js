const router = require("express").Router();
const { db, log, transaction } = require("./database");
const { emit } = require("./events");
const { allow } = require("./auth");
const { visible } = require("./front");
const { z } = require("zod");
const { randomUUID } = require("node:crypto");
const { rateLimit } = require("express-rate-limit");
const fs = require("node:fs"),
  path = require("node:path");
const exec = require("node:util").promisify(
  require("node:child_process").execFile,
);
const dir = path.resolve(path.dirname(require("./config").path), "clips");
const short = z.string().trim().min(1).max(160);
const limit = rateLimit({ windowMs: 600000, limit: 10 });
router.post("/testimonies", limit, (req, res) => {
  const data = z
    .strictObject({
      consent: z.literal(true),
      title: short,
      author: z.string().trim().max(100),
      body: z.string().trim().min(1).max(4000),
      language: z.enum(["fr", "en", "zh", "hi"]),
      type: z.enum(["text", "photo", "audio", "video"]),
      url: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(1500)]),
    })
    .parse(req.body);
  if ((data.type === "text") !== !data.url) return res.sendStatus(400);
  const id = randomUUID(),
    now = new Date().toISOString();
  const translations = Object.fromEntries(
    ["fr", "en", "zh", "hi"].map((l) => [
      l,
      l === data.language
        ? { title: data.title, body: data.body }
        : { title: "", body: "" },
    ]),
  );
  const details = {
    author: data.author,
    photos: data.type === "photo" ? [data.url] : [],
    destinations: ["home"],
    format: "Témoignage",
    comments: false,
  };
  transaction(() => {
    db.prepare(
      "INSERT INTO publications(id,category,status,media,translations,details,createdAt,updatedAt) VALUES(?,'testimonies','review',?,?,?,?,?)",
    ).run(
      id,
      ["audio", "video"].includes(data.type) ? data.url : "",
      JSON.stringify(translations),
      JSON.stringify(details),
      now,
      now,
    );
    log(null, "testimonies.consent", id);
  });
  emit("publications");
  emit("stats");
  res.sendStatus(204);
});
router.post("/orders", limit, (req, res) => {
  const data = z
    .strictObject({
      book: z.string().regex(/^book-[1-6]$/),
      payment: short,
      quantity: z.coerce.number().int().min(1).max(100),
      name: short,
      phone: z.string().regex(/^[+0-9() .-]{6,30}$/),
      email: z.union([z.email(), z.literal("")]),
      country: short,
      city: short,
      address: z.string().max(500),
      comment: z.string().max(1000),
    })
    .parse(req.body);
  const { name, email, book, ...fields } = data;
  db.prepare("INSERT INTO inbox(area,body) VALUES('mailbox',?)").run(
    JSON.stringify({
      name,
      email,
      subject: "Commande · " + book,
      message: Object.entries(fields)
        .map(([k, v]) => k + " · " + v)
        .join("\n"),
    }),
  );
  emit("stats");
  res.sendStatus(204);
});
router.post(
  "/admin/clips",
  allow("create"),
  limit,
  require("express").raw({ type: "video/mp4", limit: "24mb" }),
  async (req, res) => {
    if (
      !Buffer.isBuffer(req.body) ||
      req.body.toString("ascii", 4, 8) !== "ftyp"
    )
      return res.sendStatus(400);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const id = randomUUID(),
      target = path.join(dir, id + ".mp4"),
      input = target + ".tmp";
    await fs.promises.writeFile(input, req.body, { flag: "wx", mode: 0o600 });
    try {
      const options = { timeout: 30000, maxBuffer: 100000 };
      const args = ["-v", "error", "-protocol_whitelist", "file", "-f", "mov"];
      const probe = async (file) =>
        JSON.parse(
          (
            await exec(
              "ffprobe",
              [
                ...args,
                "-show_entries",
                "format=duration:stream=codec_type,duration",
                "-of",
                "json",
                file,
              ],
              options,
            )
          ).stdout,
        );
      const check = (info) =>
        info.streams.some((x) => x.codec_type === "video") &&
        Number(info.format.duration) > 0 &&
        Number(info.format.duration) <= 30 &&
        !info.streams.some((s) => Number(s.duration) > 30);
      if (!check(await probe(input))) return res.sendStatus(422);
      await exec(
        "ffmpeg",
        [
          ...args,
          "-i",
          input,
          "-map",
          "0:v:0",
          "-map",
          "0:a:0?",
          "-c",
          "copy",
          "-t",
          "30",
          "-map_metadata",
          "-1",
          "-movflags",
          "+faststart",
          target,
        ],
        options,
      );
      const info = await probe(target);
      if (!check(info)) throw Error();
      db.prepare("INSERT INTO clips(id,owner,seconds) VALUES(?,?,?)").run(
        id,
        req.admin.id,
        Number(info.format.duration),
      );
      log(req.admin.id, "clips.add", id);
      res.status(201).json({ id });
    } catch (e) {
      fs.rmSync(target, { force: true });
      res.sendStatus(e.code === "ENOENT" ? 503 : 422);
    } finally {
      fs.rmSync(input, { force: true });
    }
  },
);
router.get("/clips/:id", (req, res) => {
  const id = z.uuid().parse(req.params.id);
  if (
    !db
      .prepare(
        "SELECT id FROM publications WHERE " +
          visible +
          " AND json_extract(details,'$.clip')=?",
      )
      .get(id) &&
    !db
      .prepare("SELECT id FROM clips WHERE owner=? AND id=?")
      .get(req.admin?.id ?? null, id)
  )
    return res.sendStatus(404);
  res.sendFile(id + ".mp4", { root: dir, cacheControl: false });
});
router.get("/admin/air-history", allow("audit"), (req, res) => {
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .parse(req.query.page || 1);
  res.json(
    db
      .prepare(
        "SELECT id,kind,phase,visibility,started,ended,duration,airtime,peak,listens,views,spectators,video_id,recording,json_extract(meta,'$.title') title,json_extract(meta,'$.theme') theme,json_extract(meta,'$.speaker') speaker FROM broadcasts ORDER BY created DESC,rowid DESC LIMIT 21 OFFSET ?",
      )
      .all((page - 1) * 20),
  );
});
module.exports = router;
