// Cache-first service worker. Bump VERSION on every release so old files are dropped.
const VERSION = "v0.1.0";
const CACHE = `udhaarbook-${VERSION}`;
const FILES = [
  "./", "index.html", "styles.css", "app.js", "manifest.webmanifest",
  "src/store.js", "src/ledger.js", "src/money.js", "src/voice.js", "src/numbers.js", "src/upi.js", "src/csv.js",
  "vendor/qrcode.mjs",
  "fonts/fraunces-latin-400-normal.woff2", "fonts/fraunces-latin-600-normal.woff2",
  "fonts/ibm-plex-mono-latin-400-normal.woff2", "fonts/ibm-plex-mono-latin-500-normal.woff2",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => caches.match("index.html"))),
  );
});
