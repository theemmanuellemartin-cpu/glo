// Lets glo open without a connection. It only keeps copies of the site's own files.
// Online, the newest version is always used; the saved copy is the fallback.
const CACHE = "glo-v2";
// Every script in index.html has to be listed here, or the app won’t start offline.
const FILES = [
  "/",
  "/styles.css",
  "/data.js",
  "/drawings.js",
  "/vendor/netlify-identity.js",
  "/accounts.js",
  "/quiz.js",
  "/member.js",
  "/tryon.js",
  "/runway.js",
  "/game.js",
  "/studio.js",
  "/buy.js",
  "/shades.js",
  "/shop.js",
  "/talks.js",
  "/deals.js",
  "/brands.js",
  "/app.js",
  "/script.js",
  "/fonts/figtree.woff2",
  "/manifest.webmanifest",
  "/icons/icon-1.svg",
  "/icons/icon-192.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== location.origin || !FILES.includes(pathname)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && !response.redirected) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(pathname, copy)));
        }
        return response;
      })
      .catch(async () => (await caches.match(pathname)) || Response.error())
  );
});
