const cacheName = "cri-espoir-public-06-cinema-1";
const pages = [
  "a-propos",
  "notre-pasteur",
  "bibliotheque",
  "boutique",
  "contact",
  "dons",
  "jeunesse",
  "medias",
  "inscription",
];
const shell = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.webmanifest",
  "/pwa.js",
  "/pages/content.js",
  "/pages/cinema.js", "/pages/cinema.css",
  "/pages/community.js",
  "/pages/player.js","/pages/player.css",
  "/pages/edition.css",
  "/pages/globe.js",
  "/pages/land.js",
  "/pages/evenements.html",
  "/pages/genese.html",
  "/pages/radio.html",
  "/pages/television.html",
  "/pages/podcasts.html",
  "/pages/rediffusions.html",
  "/pwa.css",
  "/app.js",
  "/style.css",
  "/design.css",
  "/images/bibliotheque-1.jpeg",
  "/images/bibliotheque-2.jpeg",
  "/images/bibliotheque-3.jpeg",
  "/images/bibliotheque-4.jpeg",
  "/images/boutique-1.jpeg",
  "/images/boutique-2.jpeg",
  "/images/boutique-3.jpeg",
  "/images/boutique-4.jpeg",
  "/images/boutique-5.jpeg",
  "/images/boutique-6.jpeg",
  "/images/boutique-7.jpeg",
  "/images/Couple-pastoral.jpeg",
  "/images/eglise-1.jpeg",
  "/images/eglise-2.jpeg",
  "/images/eglise-3.jpeg",
  "/images/eglise-4.jpeg",
  "/images/eglise-5.jpeg",
  "/images/eglise-6.jpeg",
  "/images/formation-professionnelle.jpg",
  "/images/galerie-jeunesse-1.jpg",
  "/images/galerie-jeunesse-2.jpg",
  "/images/galerie-jeunesse-3.jpg",
  "/images/galerie-jeunesse-4.jpg",
  "/images/galerie-jeunesse-5.jpg",
  "/images/galerie-jeunesse-6.jpg",
  "/images/jeunesse-education.jpg",
  "/images/jeunesse-engagement.jpg",
  "/images/jeunesse-generation.jpg",
  "/images/jeunesse-solidarite.jpg",
  "/images/logo-jeunesse.png",
  "/images/logo.png",
  "/images/medias-audio.jpeg",
  "/images/pasteur.jpeg",
  "/icons/180.png",
  "/icons/192.png",
  "/icons/512.png",
  ...pages.flatMap((page) =>
    ["html", "css", "js"].map((ext) => "/pages/" + page + "." + ext),
  ),
];
const assets = new Set(shell);
const clean = (path) =>
  new Request(new URL(path, self.location.origin), {
    credentials: "omit",
    cache: "reload",
    redirect: "error",
  });
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(shell.map(clean)))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("cri-espoir-public-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== location.origin ||
    url.search ||
    req.headers.has("authorization")
  )
    return;
  const path = url.pathname;
  if (assets.has(path)) {
    event.respondWith(
      caches.open(cacheName).then(async (cache) => {
        if (/\.(?:jpeg|jpg|png)$/.test(path))
          return (await cache.match(path)) || fetch(clean(path));
        try {
          const response = await fetch(clean(path), {
            signal: AbortSignal.timeout(5000),
          });
          if (
            response.ok &&
            !/no-store|private/.test(
              response.headers.get("cache-control") || "",
            )
          )
            await cache.put(path, response.clone());
          return response;
        } catch (error) {
          return (await cache.match(path)) || Response.error();
        }
      }),
    );
  } else if (req.mode === "navigate" && path.startsWith("/pages/")) {
    event.respondWith(fetch(req).catch(() => caches.match("/offline.html")));
  }
});
self.addEventListener("push", (event) => {
  let msg;
  try {
    msg = event.data.json();
  } catch {
    return;
  }
  if (typeof msg?.title !== "string" || typeof msg.body !== "string") return;
  const media = ["radio", "live", "podcasts"].includes(msg.topic);
  const path = media
    ? "/pages/medias.html"
    : msg.topic === "youth"
      ? "/pages/jeunesse.html"
      : "/";
  event.waitUntil(
    self.registration.showNotification(msg.title, {
      body: msg.body,
      icon: "/icons/192.png",
      data: path,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data || "/"));
});
