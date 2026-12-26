/* إذاعة القرآن الكريم — service worker v3 */
const CACHE = "quran-radio-v218";
const AUDIO = "quran-radio-audio-v1";
const SHELL = [
  "./",
  "./index.html",
  "./mfx.css",
  "./mfx.js",
  "./lock.css",
  "./lock.js",
  "./img/stations/cairo.webp",
  "./img/stations/sharjah.webp",
  "./img/stations/lebanon.webp",
  "./img/stations/tarateel.webp",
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
  "./path21-data.js",
  "./path21.js",
  "./path21.css",
  "./worship-extra.css",
  "./worship-extra.js",
  "./deep-extra.css",
  "./deep-extra.js",
  "./p27.css",
  "./p27.js",
  "./whatsnew.js",
  "./whatsnew.css",
  "./deep-en.json",
  "./deep-waqf.json",
  "./aqsa-theme.css",
  "./aqsa-theme.js",
  "./p28-qibla-ar.css",
  "./p28-qibla-ar.js",
  "./radar.css",
  "./radar-ui.js",
  "./radar.js",
  "./p25.css",
  "./p25-ui.js",
  "./p25-home.js",
  "./p25-mushaf.js",
  "./p26.css",
  "./p26-data.js",
  "./p26.js",
  "./about.js",
  "./about.css",
  "./audio-resilience.js",
  "./audio-resilience.css",
  "./badges.js",
  "./badges.css",
  "./quiz.js",
  "./quiz.css",
  "./quiz-bank.json",
  "./playlists.js",
  "./playlists.css",
  "./sira.js",
  "./tajweed-data.js",
  "./tajweed.js",
  "./path11.css",
  "./path11.js",
  "./v177.css",
  "./v177.js",
];

const OFFLINE = "qr-offline-v1";
const P21_MAP = {
  "server8.mp3quran.net": "cdn.mp3quran.net/audio/mishary-alafasy/r1",
  "server13.mp3quran.net": "cdn.mp3quran.net/audio/mahmoud-husary/r1",
  "server10.mp3quran.net": "cdn.mp3quran.net/audio/muhammad-minshawi/r1",
  "server12.mp3quran.net": "cdn.mp3quran.net/audio/maher-muaiqly/r1",
  "server7.mp3quran.net": "cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3",
  "server11.mp3quran.net": "cdn.mp3quran.net/audio/abdulrahman-sudais/r1"
};
function p21Key(url) {
  const base = P21_MAP[url.hostname];
  if (base) return "https://" + base + "/" + url.pathname.split("/").pop();
  if (url.hostname === "cdn.mp3quran.net" && /\.mp3$/.test(url.pathname)) return url.origin + url.pathname;
  return null;
}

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

  // مسار ٢١: التلاوة المحمّلة تتقدّم من الكاش (أوفلاين + سيك برضه)
  const offKey = p21Key(url);
  if (offKey) {
    e.respondWith(caches.open(OFFLINE).then((c) => c.match(offKey)).then((hit) => {
      if (!hit) return fetch(req);
      const rng = req.headers.get("range");
      if (!rng) return hit;
      return hit.blob().then((b) => {
        const m = /bytes=(\d+)-(\d*)/.exec(rng);
        let start = m ? +m[1] : 0, end = m && m[2] ? +m[2] : b.size - 1;
        if (end > b.size - 1) end = b.size - 1;
        if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + b.size } });
        const part = b.slice(start, end + 1);
        return new Response(part, { status: 206, statusText: "Partial Content", headers: {
          "Content-Type": "audio/mpeg",
          "Content-Range": "bytes " + start + "-" + end + "/" + b.size,
          "Content-Length": String(part.size),
          "Accept-Ranges": "bytes"
        }});
      });
    }));
    return;
  }

  // قصص الأنبياء: تحميل-عند-الطلب — الصوت بيتخزّن أول مرة يتشغّل بس،
  // والطلب اللي فيه Range (تقديم/تأخير) بيروح للشبكة زي ما هو عشان الـseek ميتكسرش.
  if (url.origin === location.origin && /\/audio\/stories\/[^/]+\.mp3$/.test(url.pathname)) {
    const ranged = req.headers.get("range");
    e.respondWith(
      (ranged ? Promise.resolve(null) : caches.open(AUDIO).then((c) => c.match(req))).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (!ranged && res && res.status === 200) {
            const copy = res.clone();
            caches.open(AUDIO).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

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
