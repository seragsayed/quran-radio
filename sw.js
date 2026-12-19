/* إذاعة القرآن الكريم — service worker v2 */
const CACHE = "quran-radio-v2";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // never intercept live streams, quran audio or API data
  if (url.hostname.indexOf("radiojar") > -1 || url.hostname.indexOf("qurango") > -1 ||
      url.hostname.indexOf("aladhan") > -1 || url.hostname.indexOf("islamic.network") > -1 ||
      url.hostname.indexOf("alquran.cloud") > -1 || url.hostname.indexOf("itworkscdn") > -1 ||
      url.hostname.indexOf("osina.cloud") > -1 || /\.(mp3|aac|m3u8|ogg)$/.test(url.pathname)) {
    return;
  }

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("./index.html")));
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && url.origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
    })
  );
});
