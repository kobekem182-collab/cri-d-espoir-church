const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
test("YouTube · contrat local sans accès à Google", async (t) => {
  process.env.NODE_ENV = "test";
  process.env.DATABASE_PATH =
    fs.mkdtempSync(require("node:os").tmpdir() + "/yt-") + "/test.sqlite";
  process.env.YOUTUBE_API_KEY = "fixture";
  const { db } = require("../backend/database");
  const yt = require("../backend/youtube");
  const channel = "UC" + "0".repeat(22),
    id = "0".repeat(11),
    date = new Date().toISOString();
  const video = {
    id,
    snippet: {
      title: "Test",
      channelId: channel,
      description: "",
      publishedAt: date,
      liveBroadcastContent: "live",
      thumbnails: { default: { url: "" } },
    },
    status: { privacyStatus: "public", embeddable: true },
    contentDetails: { duration: "PT2M" },
    liveStreamingDetails: { actualStartTime: date },
  };
  const responses = {
    channels: [
      {
        id: channel,
        snippet: { customUrl: "@cridespoirchurch" },
        contentDetails: { relatedPlaylists: { uploads: "test" } },
      },
    ],
    playlistItems: [],
    search: [{ id: { videoId: id } }],
    videos: [video],
  };
  t.mock.method(global, "fetch", async (url) => ({
    ok: true,
    json: async () => ({
      items: responses[new URL(url).pathname.split("/").pop()],
    }),
  }));
  assert.equal((await yt.sync()).error, "");
  assert.equal(db.prepare("SELECT phase FROM broadcasts").get().phase, "live");
  video.liveStreamingDetails.actualEndTime = date;
  yt.saveVideo(video, channel, null);
  yt.saveVideo(video, channel, null);
  const rows = db.prepare("SELECT * FROM broadcasts").all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].phase, "ready");
  assert.equal(rows[0].duration, 120);
});
