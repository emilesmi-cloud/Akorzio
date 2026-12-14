const CACHE_NAME = "akorzio-pwa-v12";
const CORE_ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./intro-poster.jpg", "./confidentialite.html", "./conditions.html"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("akorzio-pwa-") && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-first for pages (users always get the latest version, offline falls back to cache);
// cache-first for static assets. Video / Range requests are left to the browser.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith(".mp4")) return;

  const isPage = request.mode === "navigate" || url.pathname.endsWith(".html");
  if (isPage) {
    const isHome = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
    const key = isHome ? "./index.html" : request;
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((c) => c.put(key, copy));
          }
          return response;
        })
        .catch(() => caches.match(key).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((c) => c.put(request, copy));
      }
      return response;
    }))
  );
});
