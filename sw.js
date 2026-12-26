/* إذاعة القرآن الكريم — service worker v3 */
const CACHE = "quran-radio-v136";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./v2.css",
  "./v3.css",
  "./v4.css",
  "./v5.css",
  "./v6.css",
  "./v7.css",
  "./v8.css",
  "./v9.css",
  "./b10.css",
  "./stories.js",
  "./audio/stories/adam.mp3",
  "./quran/pages.json",
  "./app.js",
  "./audio-extra.js",
  "./audio-extra.css",
  "./reciters-data.js",
  "./tech-extra.js",
  "./social-extra.js",
  "./social-extra.css",
  "./tech-extra.css",
  "./prayer-extra.js",
  "./adhkar-extra.js",
  "./names-extra.js",
  "./fonts/cairo-arabic.woff2",
  "./fonts/cairo-latin.woff2",
  "./fonts/amiri-quran-arabic.woff2",
  "./quran/surahs.json",
  "./quran/text/uthmani.json",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./teal-identity.css",
  "./mushaf-extra.js",
  "./mushaf-extra.css",
  "./design-system.css",
  "./settings-extra.js",
  "./settings-hub.js",
  "./design-system.js",
  "./player-extra.js",
  "./home-extra.js",
  "./duas-data.js",
  "./path24.js",
  "./path24.css",
  "./aqsa-theme.css",
  "./aqsa-theme.js",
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
      url.hostname.indexOf("alquran.cloud") > -1 || url.hostname.indexOf("quran.com") > -1 || url.hostname.indexOf("itworkscdn") > -1 ||
      url.hostname.indexOf("osina.cloud") > -1 || /\.(mp3|aac|m3u8|ogg)$/.test(url.pathname)) {
    return;
  }

  // app shell: network first, cache as offline fallback (so updates land immediately)
  const isShell = req.mode === "navigate" || /\.(html|css|js|json|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/");
  if (isShell) {
    e.respondWith(
      fetch(req, { cache: "no-store" }).then((res) => {
        if (res && res.status === 200 && url.origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.status === 200 && url.origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});

/* ---- push groundwork: harmless until a provider subscription exists ---- */
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) { data = { body: e.data ? e.data.text() : "" }; }
  const title = data.title || "إذاعة القرآن الكريم";
  const body = data.body || "حان وقت الصلاة";
  e.waitUntil(self.registration.showNotification(title, {
    body: body,
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    dir: "rtl",
    lang: "ar",
    data: { url: data.url || "./" }
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) { c.navigate(target); return c.focus(); } }
      return clients.openWindow(target);
    })
  );
});
