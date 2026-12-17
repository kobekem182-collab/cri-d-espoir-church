// Only authenticated administrators can inspect the roadmap.
const planned = {
  users: "users",
  members: "members",
  visitors: "visitors",
  departments: "departments",
  attendance: "attendance",
  identities: "identities",
  "qr-codes": "qr_codes",
  announcements: "announcements",
  comments: "comments",
  favorites: "favorites",
  events: "events",
  "service-times": "service_times",
  gallery: "albums",
  youth: "youth_content",
  radio: "radio_shows",
  podcasts: "podcasts",
  television: "videos",
  live: "live_streams",
  replays: "replays",
  library: "library",
  pastor: "pastor_info",
  church: "church_info",
  donations: "donations",
  contacts: "contacts",
  translations: "translations",
  settings: "settings",
};
module.exports = function register(api, guard) {
  api.get("/admin/modules", guard, (req, res) =>
    res.json({ planned: Object.keys(planned) }),
  );
  for (const module of Object.keys(planned)) {
    api.use("/admin/" + module, guard, (req, res) =>
      res.status(501).json({ module, error: "Module en préparation" }),
    );
  }
};
