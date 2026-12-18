// Public Data API only. OAuth and an encoder are required for remote control.
const { db, transaction, log } = require("./database");
const { emit } = require("./events");
const { randomUUID } = require("node:crypto");
const key = process.env.YOUTUBE_API_KEY,
  handle = "@cridespoirchurch";
const interval =
  Math.max(300, Number(process.env.YOUTUBE_POLL_SECONDS) || 300) * 1000;
let lastSearch = 0,
  lastRun = 0,
  task,
  error = "";
const status = () => ({
  handle,
  configured: !!key,
  error,
  channel:
    db
      .prepare("SELECT * FROM youtube_state ORDER BY checked DESC LIMIT 1")
      .get() || null,
});
async function get(resource, query) {
  const r = await fetch(
    "https://www.googleapis.com/youtube/v3/" +
      resource +
      "?" +
      new URLSearchParams(query),
    {
      headers: { "X-Goog-Api-Key": key },
      signal: AbortSignal.timeout(12000),
      redirect: "error",
    },
  );
  if (!r.ok) throw Error("api");
  return (await r.json()).items || [];
}
function saveVideo(v, channel, owner) {
  if (
    v.snippet.channelId !== channel ||
    v.status.privacyStatus !== "public" ||
    !/^[-_a-zA-Z0-9]{11}$/.test(v.id)
  )
    return;
  if (db.prepare("SELECT 1 FROM excluded_videos WHERE video_id=?").get(v.id))
    return;
  const old = db.prepare("SELECT * FROM broadcasts WHERE video_id=?").get(v.id);
  const info = v.liveStreamingDetails || {},
    sn = v.snippet;
  const phase = info.actualEndTime
    ? "ready"
    : sn.liveBroadcastContent === "live" && info.actualStartTime
      ? "live"
      : sn.liveBroadcastContent === "upcoming"
        ? "scheduled"
        : "ready";
  const duration = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(
    v.contentDetails.duration,
  );
  const seconds = duration
    ? Number(duration[1] || 0) * 3600 +
      Number(duration[2] || 0) * 60 +
      Number(duration[3] || 0)
    : null;
  const id = old?.id || randomUUID(),
    url = "https://www.youtube.com/watch?v=" + v.id;
  const meta = {
    title: sn.title,
    theme: "",
    speaker: "",
    category: info.actualEndTime ? "Rediffusions" : "Vidéos",
    description: sn.description.slice(0, 4000),
    language: ["fr", "en", "hi", "zh"].includes(sn.defaultLanguage)
      ? sn.defaultLanguage
      : "fr",
    cover: sn.thumbnails.medium?.url || sn.thumbnails.default.url,
    date: info.scheduledStartTime || sn.publishedAt,
  };
  const stored = old && JSON.parse(old.meta);
  if (stored?.edited) Object.assign(meta, stored);
  meta.embed = !!v.status.embeddable;
  db.prepare(
    `INSERT INTO broadcasts(id,kind,owner,meta,phase,visibility,started,ended,duration,video_id,channel_id,live_url,replay_url,views,spectators)
 VALUES(?,'tv',?,?,?,'published',?,?,?,?,?,?,?,?,?) ON CONFLICT(video_id) DO UPDATE SET
 phase=excluded.phase,meta=excluded.meta,started=excluded.started,ended=excluded.ended,duration=excluded.duration,
 replay_url=excluded.replay_url,views=excluded.views,spectators=excluded.spectators,updated=CURRENT_TIMESTAMP`,
  ).run(
    id,
    owner,
    JSON.stringify(meta),
    phase,
    info.actualStartTime || sn.publishedAt,
    info.actualEndTime || null,
    seconds,
    v.id,
    channel,
    url,
    phase === "ready" ? url : null,
    v.statistics?.viewCount == null ? null : Number(v.statistics.viewCount),
    phase === "live" && info.concurrentViewers != null
      ? Number(info.concurrentViewers)
      : null,
  );
  if (phase !== old?.phase) log(owner, "tv." + phase, id);
}
function expire() {
  const channel = status().channel;
  if (!key || !channel || Date.now() - channel.checked > interval * 2) {
    const changed = db
      .prepare(
        "UPDATE broadcasts SET phase='ended',spectators=NULL WHERE kind='tv' AND phase='live'",
      )
      .run();
    if (changed.changes) emit("broadcasts");
  }
}
async function update(owner) {
  lastRun = Date.now();
  try {
    const [channel] = await get("channels", {
      part: "snippet,contentDetails",
      forHandle: handle,
    });
    if (
      channel?.snippet?.customUrl?.toLowerCase() !== handle ||
      !/^UC[\w-]{22}$/.test(channel.id) ||
      (status().channel && status().channel.channel !== channel.id)
    )
      throw Error("identity");
    const uploads = await get("playlistItems", {
      part: "contentDetails",
      playlistId: channel.contentDetails.relatedPlaylists.uploads,
      maxResults: 25,
    });
    const ids = new Set(
      db
        .prepare(
          "SELECT video_id FROM broadcasts WHERE kind='tv' AND phase IN ('scheduled','live','ended') AND video_id IS NOT NULL LIMIT 20",
        )
        .all()
        .map((r) => r.video_id),
    );
    if (Date.now() - lastSearch >= 1800000) {
      lastSearch = Date.now();
      const live = await get("search", {
        part: "id",
        channelId: channel.id,
        type: "video",
        eventType: "live",
        maxResults: 5,
      });
      for (const v of live) ids.add(v.id.videoId);
    }
    for (const v of uploads) ids.add(v.contentDetails.videoId);
    const videos = ids.size
      ? await get("videos", {
          part: "snippet,status,liveStreamingDetails,contentDetails,statistics",
          id: [...ids].join(","),
        })
      : [];
    transaction(() => {
      for (const v of videos) saveVideo(v, channel.id, owner);
      for (const id of ids)
        if (
          !videos.some(
            (v) =>
              v.id === id &&
              v.status.privacyStatus === "public" &&
              v.snippet.channelId === channel.id,
          )
        )
          db.prepare(
            "UPDATE broadcasts SET visibility='hidden',phase='ended',spectators=NULL WHERE video_id=? AND visibility='published'",
          ).run(id);
      db.prepare("INSERT OR REPLACE INTO youtube_state VALUES(?,?)").run(
        channel.id,
        Date.now(),
      );
      if (owner) log(owner, "tv.sync", channel.id);
    });
    error = "";
    for (const r of db
      .prepare(
        "SELECT * FROM broadcasts WHERE kind='tv' AND visibility='published' AND (phase='live' OR (phase='ready' AND ended IS NOT NULL AND julianday('now')-julianday(ended)<1))",
      )
      .all())
      require("./news").notify(
        (r.phase === "live" ? "air:" : "replay:") + r.id,
        "live",
        JSON.parse(r.meta).title,
      );
    emit("broadcasts");
  } catch (e) {
    error =
      e.message === "identity"
        ? "Identité de chaîne non vérifiée"
        : "API indisponible · vérifier la clé et le quota";
    expire();
  }
  return status();
}
function sync(owner = null) {
  if (task) return task;
  if (!key || Date.now() - lastRun < 60000) return Promise.resolve(status());
  task = update(owner).finally(() => (task = null));
  return task;
}
expire();
if (key && process.env.NODE_ENV !== "test") {
  sync();
  setInterval(sync, interval).unref();
  setInterval(expire, 60000).unref();
}
module.exports = { status, sync, saveVideo };
