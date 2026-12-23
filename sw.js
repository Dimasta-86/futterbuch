// Offline-Speicher für das Futterbuch.
// Bei jeder neuen Version der App die Nummer erhöhen, damit Handys die neuen Dateien laden.
const VERSION = "futterbuch-v1";
const APP_FILES = [
  "./", "./index.html", "./app.js", "./manifest.webmanifest", "./lib/zxing.min.js", "./fonts/fonts.css",
  "./fonts/saira-condensed-latin-500-normal.woff2", "./fonts/saira-condensed-latin-700-normal.woff2",
  "./fonts/figtree-latin-400-normal.woff2", "./fonts/figtree-latin-500-normal.woff2", "./fonts/figtree-latin-600-normal.woff2",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png",
];

// Alle Dateien einer Version kommen zusammen in den Speicher, damit nie alte und neue gemischt laufen.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(APP_FILES.map((file) => new Request(file, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

// Nur eigene alte Versionen löschen: Auf derselben Adresse liegen noch andere Apps, z. B. das Hantelbuch.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("futterbuch-") && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Erst aus dem Speicher, sonst aus dem Netz und merken. Anfragen an andere Server bleiben unberührt.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const key = request.mode === "navigate" ? "./index.html" : request;
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(key, { ignoreSearch: true });
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && !response.redirected) cache.put(key, response.clone());
      return response;
    })
  );
});
