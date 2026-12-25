/* ================================================================
   settings-hub.js — مسار ٥: الإعدادات (تنظيم + وظائف)
   ----------------------------------------------------------------
   ملف مستقل. مفيش أي تعديل في index.html ولا sw.js ولا app.js.
   بيبني على settings-extra.js (مسار ٢٣) من غير ما يعيد بناء حاجة فيه:
   وضع الأطفال والمسبحة وآخر ٥ آيات و«حول» بتاعته زي ما هي.

   اللي بيعمله:
     ١) يقسّم شاشة الإعدادات لستة أقسام: المظهر · الصوت · التنبيهات ·
        البيانات · الخصوصية · حول — بترتيب ثابت، وبيحط سطر شرح تحت كل إعداد.
     ٢) إعادة تعيين لكل قسم لوحده.
     ٣) إدارة التخزين: حجم المحفوظات والكاش + مسح الكاش.
     ٤) وضع توفير البيانات (جودة آيات 64 بدل 128).
     ٥) تصدير/استيراد الإعدادات كملف JSON — محلي بالكامل، مفيش أي سيرفر.
     ٦) مشاركة التطبيق · الإبلاغ عن مشكلة (واتساب/إيميل) · تقييم مؤقت.
     ٧) إعادة تعيين التطبيق كله بتأكيد مزدوج.
     ٨) وضع بسيط: الأساسيات بس (البث، المصحف، المواقيت).

   ستايل: مفيش أي ستايل بصري جديد. الكلاسّات كلها موجودة أصلاً
   (.card .shead .stitle .smeta .slead .srow2 .sw .btn .btn.gold .chip
    .secttl .noterow .sx-* من settings-extra.js). الـCSS الوحيد هنا
   قواعد إظهار/إخفاء للوضع البسيط — مفيش ألوان ولا ظلال ولا مسافات.

   أرقام لاتينية في الواجهة كلها. الذهبي مش مستخدم هنا (var(--gold) في
   هوية التيل = #14706A).
   ================================================================ */
(function () {
  "use strict";

  var QR = window.QR || {};
  var APP = "quran-radio";
  var K_SIMPLE = "qr_x_simple";
  var K_SAVE = "qr_x_datasave";

  /* وجهة الإبلاغ — فاضية معناها إن التطبيق بيسيب المستخدم يختار المحادثة
     بنفسه (واتساب: اختيار جهة الاتصال / إيميل: خانة «إلى» فاضية).
     لو عايز التقارير تروح لرقم أو إيميل ثابت، املاها هنا وبس. */
  var REPORT_TO = { wa: "", mail: "" };

  /* ---------------- أدوات ---------------- */
  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function rd(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return (v === null || v === undefined) ? d : v; }
    catch (e) { return d; }
  }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function rm(k) { try { localStorage.removeItem(k); } catch (e) { } }
  function rawGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function rawSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function toast(m) { try { if (QR.toast) QR.toast(m); } catch (e) { } }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
  function S() { try { var s = QR.state ? QR.state() : null; return s ? s.S : null; } catch (e) { return null; } }
  function saveApp() { try { if (QR.save) QR.save(); } catch (e) { } }
  function go(name) { try { if (QR.showView) QR.showView(name); } catch (e) { } }
  function isObj(v) { return !!v && typeof v === "object" && Object.prototype.toString.call(v) !== "[object Array]"; }

  function appUrl() {
    var u = location.href.split("#")[0].split("?")[0];
    if (/index\.html$/.test(u)) u = u.replace(/index\.html$/, "");
    if (u.charAt(u.length - 1) !== "/") u += "/";
    return u;
  }
  function appVersion() {
    var ss = document.getElementsByTagName("script");
    for (var i = 0; i < ss.length; i++) {
      var m = String(ss[i].getAttribute("src") || "").match(/app\.js\?v=(\d+)/);
      if (m) return m[1];
    }
    return "—";
  }
  function deviceLine() {
    var ua = navigator.userAgent || "";
    var os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" :
      /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" :
        /Windows/.test(ua) ? "Windows" : "جهاز تاني";
    var br = /EdgiOS|Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" :
      /FxiOS|Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "متصفح";
    var inst = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    return os + " · " + br + " · " + (window.innerWidth || 0) + "×" + (window.innerHeight || 0) + (inst ? " · مثبّت" : " · في المتصفح");
  }
  function copyText(txt, ok, bad) {
    function done(f) { toast(f ? ok : bad); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { legacy(); });
      return;
    }
    legacy();
    function legacy() {
      try {
        var ta = mk("textarea");
        ta.value = txt;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, txt.length);
        var okc = document.execCommand("copy");
        document.body.removeChild(ta);
        done(!!okc);
      } catch (e) { done(false); }
    }
  }
  function fmtBytes(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + " بايت";
    if (b < 1048576) return (Math.round(b / 1024)) + " كيلو";
    if (b < 1073741824) return (Math.round(b / 104857.6) / 10) + " ميجا";
    return (Math.round(b / 107374182.4) / 10) + " جيجا";
  }

  /* ---------------- CSS: إظهار/إخفاء بس ----------------
     مفيش ألوان ولا ظلال ولا مسافات ولا خطوط. الوضع البسيط بيخفي، وخلاص. */
  function css() {
    if ($("shCss")) return;
    var s = mk("style");
    s.id = "shCss";
    s.textContent = [
      "html.sh-simple .v2-tiles,html.sh-simple .duo,html.sh-simple #homeSearchBtn,",
      "html.sh-simple #contCard,html.sh-simple .hsearch,html.sh-simple #sHomeVerse{display:none!important}",
      "html.sh-simple .nav button[data-view=\"favorites\"]{display:none!important}",
      "html.sh-simple #view-more .morelist button:not([data-view=\"settings\"]){display:none!important}",
      "html.sh-simple #view-more .morelist .secttl{display:none!important}",
      "html.sh-simple #view-settings > .card:not(.sh-simple-card),",
      "html.sh-simple #view-settings > .secttl,html.sh-simple #view-settings > .slead,",
      "html.sh-simple #view-settings > #shNav{display:none!important}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------------- شيت — بنفس كلاسّات settings-extra.js ---------------- */
  var sheetEl = null;
  function openSheet(title, build) {
    closeSheet();
    var wrap = mk("div", "sx-sheet");
    wrap.id = "shSheet";
    var box = mk("div", "sx-box");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    var head = mk("div", "sx-h");
    head.appendChild(mk("b", null, title));
    var x = mk("button", "sx-x", "✕");
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", closeSheet);
    head.appendChild(x);
    box.appendChild(head);
    wrap.appendChild(box);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) closeSheet(); });
    document.body.appendChild(wrap);
    sheetEl = wrap;
    requestAnimationFrame(function () { wrap.classList.add("show"); });
    build(box);
    return box;
  }
  function closeSheet() {
    if (!sheetEl) return;
    var el = sheetEl;
    sheetEl = null;
    el.classList.remove("show");
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 140);
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

  function row2(label, ctrl) {
    var r = mk("div", "srow2");
    r.appendChild(mk("label", null, label));
    r.appendChild(ctrl);
    return r;
  }
  function switchEl(on, onToggle) {
    var b = mk("button", "sw" + (on ? " on" : ""));
    b.type = "button";
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", on ? "true" : "false");
    b.appendChild(mk("i"));
    b.addEventListener("click", function () {
      var next = !b.classList.contains("on");
      b.classList.toggle("on", next);
      b.setAttribute("aria-checked", next ? "true" : "false");
      buzz(10);
      onToggle(next);
    });
    return b;
  }
  function card(title, meta) {
    var c = mk("div", "card");
    var h = mk("div", "shead");
    h.appendChild(mk("div", "stitle", title));
    if (meta) h.appendChild(mk("div", "smeta", meta));
    c.appendChild(h);
    return c;
  }
  function desc(text) { return mk("div", "noterow", text); }

  /* ================================================================
     الأقسام
     ================================================================ */
  var SECTIONS = [
    { id: "look", t: "المظهر", d: "الشكل والوضع الليلي والأداء." },
    { id: "sound", t: "الصوت", d: "جودة الصوت وسلوك التشغيل." },
    { id: "notify", t: "التنبيهات", d: "المدينة والمواقيت والتنبيه قبل الأذان." },
    { id: "data", t: "البيانات", d: "المحفوظات والتخزين والنسخة الاحتياطية." },
    { id: "privacy", t: "الخصوصية", d: "إيه اللي بيتحفظ فين، ومين بيوصله." },
    { id: "about", t: "حول", d: "النسخة والمشاركة والإبلاغ." }
  ];
  /* ترتيب أولوية المطابقة — أول قسم يطابق عنوان الكارت بياخده */
  var RULES = [
    { sec: "look", m: ["وضع بسيط", "المظهر", "الوضع الليلي", "ثيمات زيادة", "خط المصحف",
                       "خلفية زخرفية", "البطارية والأداء"] },
    { sec: "sound", m: ["توفير البيانات", "صوت التقليب"] },
    { sec: "notify", m: ["المدينة وطريقة الحساب", "تنبيه قبل الأذان", "إشعارات من برّه"] },
    { sec: "data", m: ["إحصائيات القراءة", "القراءة", "التخزين", "نسخة احتياطية",
                       "علاماتي", "ملاحظاتي", "وضع الحفظ", "مسح البيانات", "البيانات"] },
    { sec: "privacy", m: ["بياناتك فين", "قفل التطبيق", "وضع الخصوصية"] },
    { sec: "about", m: ["حول ومشاركة", "النص القرآني", "الاختصارات", "الآيفون"] }
  ];
  /* كروت المستوى الأول — بعض الإضافات بتحط كروتها جوه div عادي */
  function topCards(view) {
    return all(".card", view).filter(function (c) {
      var p = c.parentNode;
      return !(p && p.closest && p.closest(".card"));
    });
  }
  function cardTitle(c) {
    var t = c.querySelector(".shead .stitle");
    if (t) return (t.textContent || "").trim();
    var t2 = c.querySelector(".stitle");
    return t2 ? (t2.textContent || "").trim() : (c.textContent || "").trim().slice(0, 40);
  }
  function secOf(c) {
    var own = c.getAttribute("data-sh-sec");
    if (own) return own;
    var t = cardTitle(c);
    for (var i = 0; i < RULES.length; i++) {
      for (var j = 0; j < RULES[i].m.length; j++) {
        if (t.indexOf(RULES[i].m[j]) === 0) return RULES[i].sec;
      }
    }
    return "data";
  }

  /* ================================================================
     كروت جديدة
     ================================================================ */
  var SIMPLE = !!rd(K_SIMPLE, false);
  var SAVER = !!rd(K_SAVE, false);

  function applySimple() {
    document.documentElement.classList.toggle("sh-simple", !!SIMPLE);
  }

  /* --- وضع بسيط --- */
  function buildSimpleCard() {
    var c = card("وضع بسيط");
    c.classList.add("sh-simple-card");
    c.setAttribute("data-sh-sec", "look");
    var badge = mk("span", "sx-chipst", SIMPLE ? "مفعّل" : "مقفول");
    var sw = switchEl(SIMPLE, function (on) {
      SIMPLE = on;
      wr(K_SIMPLE, on);
      applySimple();
      badge.textContent = on ? "مفعّل" : "مقفول";
      toast(on ? "الوضع البسيط اتفعّل — الأساسيات بس" : "الوضع البسيط اتقفل");
    });
    var lb = mk("label", null, "الأساسيات بس");
    lb.appendChild(badge);
    var r = mk("div", "srow2");
    r.appendChild(lb);
    r.appendChild(sw);
    c.appendChild(r);
    c.appendChild(desc("بيخفي المفضلة والبحث والقصص والأذكار والقبلة والإعدادات المتقدمة. بيسيب: مواقيت الصلاة، البث، والمصحف."));
    return c;
  }

  /* --- توفير البيانات --- */
  var SAVER_EDITIONS = ["ar.alafasy", "ar.husary", "ar.mahermuaiqly", "ar.abdulbasitmurattal",
    "ar.abdurrahmaansudais", "ar.shaatree", "ar.saoodshuraym", "ar.hudhaify", "ar.ahmedajamy", "ar.hanirifai"];
  var patched = false;
  function rewriteAudio(u) {
    if (!SAVER || typeof u !== "string") return u;
    var m = u.match(/^https?:\/\/cdn\.islamic\.network\/quran\/audio\/128\/(ar\.[a-z]+)\//);
    if (!m) return u;
    if (SAVER_EDITIONS.indexOf(m[1]) < 0) return u;
    return u.replace("/audio/128/", "/audio/64/");
  }
  function patchMedia() {
    if (patched || !window.HTMLMediaElement) return;
    var proto = HTMLMediaElement.prototype;
    var d = Object.getOwnPropertyDescriptor(proto, "src");
    if (d && d.set && d.configurable) {
      Object.defineProperty(proto, "src", {
        configurable: true,
        enumerable: d.enumerable,
        get: function () { return d.get.call(this); },
        set: function (v) { return d.set.call(this, rewriteAudio(v)); }
      });
    }
    var setAttr = proto.setAttribute;
    if (setAttr) {
      proto.setAttribute = function (name, value) {
        if (String(name).toLowerCase() === "src") value = rewriteAudio(String(value));
        return setAttr.call(this, name, value);
      };
    }
    /* لو نسخة 64 مش موجودة لقارئ معيّن: نرجع لـ128 تاني بدل ما الصوت يقطع */
    document.addEventListener("error", function (e) {
      var el = e.target;
      if (!el || !el.currentSrc && !el.src) return;
      if (!SAVER) return;
      var src = String(el.currentSrc || el.src || "");
      if (src.indexOf("/quran/audio/64/") < 0) return;
      var back = src.replace("/audio/64/", "/audio/128/");
      if (back === src) return;
      var t = 0;
      try { t = el.currentTime || 0; } catch (err) { }
      try {
        el.setAttribute("data-sh-retry", "1");
        el.src = back;
        el.load();
        if (t > 0) el.addEventListener("loadedmetadata", function () { try { el.currentTime = t; } catch (err) { } }, { once: true });
      } catch (err) { }
    }, true);
    patched = true;
  }
  function applySaver() {
    document.documentElement.classList.toggle("sh-datasave", !!SAVER);
    if (SAVER) patchMedia();
  }
  function buildSaverCard() {
    var c = card("توفير البيانات");
    c.setAttribute("data-sh-sec", "sound");
    var badge = mk("span", "sx-chipst", SAVER ? "مفعّل" : "مقفول");
    var sw = switchEl(SAVER, function (on) {
      SAVER = on;
      wr(K_SAVE, on);
      applySaver();
      badge.textContent = on ? "مفعّل" : "مقفول";
      toast(on ? "توفير البيانات اتفعّل — جودة الآيات 64" : "توفير البيانات اتقفل — جودة الآيات 128");
    });
    var lb = mk("label", null, "جودة أقل للصوت");
    lb.appendChild(badge);
    var r = mk("div", "srow2");
    r.appendChild(lb);
    r.appendChild(sw);
    c.appendChild(r);
    c.appendChild(desc("تلاوة الآيات بتشتغل بجودة 64 كيلوبت بدل 128 — نص استهلاك النت تقريبًا. الإذاعات المباشرة زي ما هي."));
    return c;
  }

  /* --- التخزين --- */
  function lsSize() {
    var n = 0, ch = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        n++;
        ch += (k || "").length + (localStorage.getItem(k) || "").length;
      }
    } catch (e) { }
    return { keys: n, bytes: ch * 2 };
  }
  function cacheSize() {
    if (!window.caches || !caches.keys) return Promise.resolve({ names: 0, bytes: 0 });
    return caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) {
        return caches.open(k).then(function (c) {
          return c.keys().then(function (reqs) {
            return Promise.all(reqs.slice(0, 400).map(function (r) {
              return c.match(r).then(function (res) {
                if (!res) return 0;
                var cl = res.headers.get("content-length");
                if (cl) return Number(cl) || 0;
                return res.clone().blob().then(function (b) { return b.size; }).catch(function () { return 0; });
              });
            })).then(function (arr) { return arr.reduce(function (a, b) { return a + b; }, 0); });
          });
        }).catch(function () { return 0; });
      })).then(function (sizes) {
        return { names: ks.length, bytes: sizes.reduce(function (a, b) { return a + b; }, 0) };
      });
    }).catch(function () { return { names: 0, bytes: 0 }; });
  }
  function buildStorageCard() {
    var c = card("التخزين", "جارٍ الحساب…");
    c.setAttribute("data-sh-sec", "data");
    c.id = "shStorageCard";
    var host = mk("div");
    host.id = "shStorageRows";
    c.appendChild(host);
    var btn = mk("button", "btn", "مسح الكاش (الملفات المحفوظة)");
    btn.addEventListener("click", clearCache);
    c.appendChild(btn);
    c.appendChild(desc("الكاش هو نسخة التطبيق المحفوظة للعمل بدون نت. مسحه مش بيمسح إعداداتك ولا المفضلة، بس التطبيق محتاج نت أول مرة بعد المسح."));
    return c;
  }
  function renderStorage() {
    var host = $("shStorageRows");
    var cardEl = $("shStorageCard");
    if (!host || !cardEl) return;
    var ls = lsSize();
    host.innerHTML = "";
    var r1 = mk("div", "srow2");
    r1.appendChild(mk("label", null, "إعداداتك وبياناتك"));
    var b1 = mk("b", null, fmtBytes(ls.bytes) + " · " + ls.keys + " مفتاح");
    r1.appendChild(b1);
    host.appendChild(r1);
    var r2 = mk("div", "srow2");
    r2.appendChild(mk("label", null, "ملفات التطبيق (الكاش)"));
    var b2 = mk("b", null, "…");
    r2.appendChild(b2);
    host.appendChild(r2);
    var r3 = mk("div", "srow2");
    r3.appendChild(mk("label", null, "المتاح على الجهاز"));
    var b3 = mk("b", null, "…");
    r3.appendChild(b3);
    host.appendChild(r3);
    cacheSize().then(function (cs) {
      b2.textContent = fmtBytes(cs.bytes) + (cs.names ? " · " + cs.names + " مخزن" : "");
      var m = cardEl.querySelector(".smeta");
      if (m) m.textContent = fmtBytes(ls.bytes + cs.bytes) + " إجمالي";
    });
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(function (e) {
        b3.textContent = fmtBytes(e.quota || 0);
      }).catch(function () { b3.textContent = "—"; });
    } else { b3.textContent = "—"; }
  }
  function clearCache() {
    openSheet("مسح الكاش", function (box) {
      box.appendChild(mk("div", "sx-p", "هيتشال نسخة التطبيق المحفوظة للعمل بدون نت. إعداداتك والمفضلة وآخر موضع مش هيتلمسوا."));
      box.appendChild(mk("div", "sx-p", "بعد المسح، أول فتحة للتطبيق محتاجة نت عشان يحمّل الملفات من جديد."));
      var row = mk("div", "sx-row");
      var no = mk("button", "btn", "إلغاء");
      no.addEventListener("click", closeSheet);
      var yes = mk("button", "btn gold", "امسح الكاش");
      yes.addEventListener("click", function () {
        closeSheet();
        if (!window.caches || !caches.keys) { toast("المتصفح ده مش بيحفظ كاش"); return; }
        caches.keys().then(function (ks) {
          return Promise.all(ks.map(function (k) { return caches.delete(k); }));
        }).then(function () {
          toast("الكاش اتمسح");
          renderStorage();
        }).catch(function () { toast("مش عارف أمسح الكاش"); });
      });
      row.appendChild(no); row.appendChild(yes);
      box.appendChild(row);
    });
  }

  /* --- نسخة احتياطية: تصدير/استيراد --- */
  var EXPORT_PREFIX = ["qr_", "vf_"];
  var SKIP_KEYS = ["qr_reloaded"];

  function backupKeys() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || SKIP_KEYS.indexOf(k) > -1) continue;
        var ok = false;
        for (var j = 0; j < EXPORT_PREFIX.length; j++) if (k.indexOf(EXPORT_PREFIX[j]) === 0) ok = true;
        if (ok) out.push(k);
      }
    } catch (e) { }
    return out.sort();
  }
  function buildExport() {
    var keys = backupKeys(), data = {};
    keys.forEach(function (k) { data[k] = rawGet(k); });
    var S = parseMaybe(rawGet("qr_v2")) || (window.QR && QR.state ? QR.state().S : null);
    return {
      app: APP,
      kind: "settings-backup",
      v: 1,
      at: new Date().toISOString(),
      exportedAt: new Date().toISOString(),
      build: appVersion(),
      device: deviceLine(),
      count: keys.length,
      data: S || {},              /* نفس شكل نسخة vf.js — أي ملف من التطبيق يفتح هنا */
      keys: data                  /* كل المفاتيح المحفوظة على الجهاز */
    };
  }
  function exportJson() { return JSON.stringify(buildExport(), null, 2); }
  function fileName() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return "quran-settings-" + d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + ".json";
  }
  function downloadText(txt, name) {
    try {
      var blob = new Blob([txt], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) { }
      }, 1500);
      return true;
    } catch (e) { return false; }
  }
  function mergeDeep(a, b) {
    if (!isObj(a) || !isObj(b)) return b;
    var out = {}, k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (k in b) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) continue;
      out[k] = (isObj(out[k]) && isObj(b[k])) ? mergeDeep(out[k], b[k]) : b[k];
    }
    return out;
  }
  function parseMaybe(raw) {
    if (raw == null) return null;
    try { return JSON.parse(raw); } catch (e) { return undefined; }
  }
  function checkBackup(obj) {
    if (!obj || !isObj(obj)) return { ok: false, why: "الملف مش JSON صالح" };
    var hasData = isObj(obj.data), hasKeys = isObj(obj.keys);
    if (!hasData && !hasKeys) return { ok: false, why: "الملف مش نسخة احتياطية من التطبيق" };
    if (obj.app && obj.app !== APP) return { ok: false, why: "الملف بتاع تطبيق تاني" };
    var d = hasData ? obj.data : {};
    var days = 0, pages = 0, k;
    if (isObj(d.stats) && isObj(d.stats.days)) {
      for (k in d.stats.days) {
        days++;
        pages += (((d.stats.days[k] || {}).pages) || []).length;
      }
    }
    return {
      ok: true, hasData: hasData, hasKeys: hasKeys,
      count: hasKeys ? Object.keys(obj.keys).length : 0,
      at: obj.at || obj.exportedAt || "", build: obj.build || "",
      days: days, pages: pages,
      favs: (d.favs || []).length,
      pos: (d.quran && (d.quran.page || d.quran.surah)) ? (d.quran.page ? ("صفحة " + d.quran.page) : ("سورة " + d.quran.surah)) : "مش محدد"
    };
  }
  function applyBackup(obj) {
    var info = checkBackup(obj);
    if (!info.ok) return { ok: false, why: info.why };
    var data = obj.keys;
    var wrote = 0, merged = 0;
    /* ١) الحالة الأساسية: دمج مش استبدال — أي إعداد مش في الملف بيفضل زي ما هو */
    if (isObj(obj.data)) {
      var curS = parseMaybe(rawGet("qr_v2"));
      var nextS = isObj(curS) ? mergeDeep(curS, obj.data) : obj.data;
      rawSet("qr_v2", JSON.stringify(nextS));
      wrote++; merged++;
    }
    if (!isObj(data)) return { ok: true, wrote: wrote, merged: merged };
    Object.keys(data).forEach(function (k) {
      if (SKIP_KEYS.indexOf(k) > -1) return;
      var okPrefix = false;
      for (var j = 0; j < EXPORT_PREFIX.length; j++) if (k.indexOf(EXPORT_PREFIX[j]) === 0) okPrefix = true;
      if (!okPrefix) return;
      var incomingRaw = data[k];
      if (incomingRaw == null) return;
      var incoming = parseMaybe(incomingRaw);
      var cur = parseMaybe(rawGet(k));
      if (incoming !== undefined && isObj(cur) && isObj(incoming)) {
        rawSet(k, JSON.stringify(mergeDeep(cur, incoming)));
        merged++;
      } else {
        rawSet(k, String(incomingRaw));
      }
      wrote++;
    });
    return { ok: wrote > 0, wrote: wrote, merged: merged, why: wrote ? "" : "الملف مفيهوش أي مفتاح يخص التطبيق" };
  }
  function readFile(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var obj = null;
      try { obj = JSON.parse(String(fr.result || "")); } catch (e) { obj = null; }
      cb(obj);
    };
    fr.onerror = function () { cb(null); };
    fr.readAsText(file);
  }
  function exportSheet() {
    var txt = exportJson();
    var info = buildExport();
    openSheet("تصدير الإعدادات", function (box) {
      box.appendChild(mk("div", "sx-p", "الملف فيه كل حاجة محفوظة على الجهاز: الإعدادات، المفضلة، إحصائيات القراءة، آخر موضع، المسبحة، وضع الأطفال، وأي إعداد من الإضافات."));
      var pre = mk("div", "sx-pre", "المفاتيح: " + info.count + "\nالنسخة: " + info.build + "\nالحجم: " + fmtBytes(txt.length * 2));
      box.appendChild(pre);
      box.appendChild(mk("div", "sx-p", "الملف بيتحفظ على جهازك بس. مفيش أي بيانات بتطلع لأي سيرفر."));
      var row = mk("div", "sx-row");
      var copy = mk("button", "btn", "نسخ JSON");
      copy.addEventListener("click", function () { copyText(txt, "اتنسخ الملف", "مش عارف أنسخ — جرّب التنزيل"); });
      var dl = mk("button", "btn gold", "تنزيل الملف");
      dl.addEventListener("click", function () {
        if (downloadText(txt, fileName())) toast("الملف اتنزّل");
        else { copyText(txt, "اتنسخ بدل التنزيل", "مش عارف أنزّل الملف"); }
      });
      row.appendChild(copy); row.appendChild(dl);
      box.appendChild(row);
    });
  }
  function importSheet() {
    openSheet("استيراد الإعدادات", function (box) {
      box.appendChild(mk("div", "sx-p", "اختار ملف النسخة الاحتياطية اللي صدّرته من التطبيق. اللي مش موجود في الملف هيفضل زي ما هو — الاستيراد مش بيدمر إعداداتك الحالية."));
      var inp = mk("input", "sx-in");
      inp.type = "file";
      inp.accept = ".json,application/json";
      box.appendChild(inp);
      var pre = mk("div", "sx-pre", "لسه مفيش ملف");
      box.appendChild(pre);
      var row = mk("div", "sx-row");
      var cancel = mk("button", "btn", "إلغاء");
      cancel.addEventListener("click", closeSheet);
      var ok = mk("button", "btn gold", "استورد");
      ok.disabled = true;
      var picked = null;
      inp.addEventListener("change", function () {
        picked = inp.files && inp.files[0] ? inp.files[0] : null;
        if (!picked) { pre.textContent = "لسه مفيش ملف"; ok.disabled = true; return; }
        readFile(picked, function (obj) {
          var info = checkBackup(obj);
          if (!info.ok) {
            pre.textContent = info.why;
            picked = null; ok.disabled = true;
            return;
          }
          pre.textContent = "الملف: " + picked.name +
            "\nالمفاتيح: " + (info.count || "—") +
            "\nاتصدّر: " + (info.at ? String(info.at).slice(0, 10) : "—") +
            "\nالنسخة: " + (info.build || "—") +
            "\nإحصائيات: " + info.days + " يوم · " + info.pages + " صفحة" +
            "\nالمفضلة: " + info.favs +
            "\nآخر موضع: " + info.pos +
            "\n\nاللي مش موجود في الملف هيفضل زي ما هو.";
          ok.disabled = false;
        });
      });
      ok.addEventListener("click", function () {
        if (!picked) return;
        readFile(picked, function (obj) {
          var res = applyBackup(obj);
          if (!res.ok) { toast(res.why || "الملف مش صالح"); return; }
          closeSheet();
          toast("اتستورد " + res.wrote + " مفتاح — هيتحدّث التطبيق");
          setTimeout(function () { location.reload(); }, 900);
        });
      });
      row.appendChild(cancel); row.appendChild(ok);
      box.appendChild(row);
      box.appendChild(mk("div", "sx-p", "بعد الاستيراد التطبيق بيعيد تحميل نفسه عشان الإعدادات الجديدة تظهر."));
    });
  }
  /* --- النسخة الاحتياطية: بنستخدم كارت vf.js الموجود (#vfBackupCard) ---
     مفيش كارت تاني — التصدير والاستيراد هنا بيدعموا كل مفاتيح الجهاز
     وبيعملوا دمج مش استبدال. */
  function hookBackup() {
    var view = $("view-settings");
    if (!view || view.__shBk) return;
    view.__shBk = true;
    view.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      if (t.closest("#vfExp")) {
        e.preventDefault(); e.stopPropagation();
        exportSheet();
      } else if (t.closest("#vfImp")) {
        e.preventDefault(); e.stopPropagation();
        importSheet();
      }
    }, true);
  }

  /* --- إعادة تعيين قسم قسم --- */
  var RESETS = {
    look: {
      name: "المظهر",
      what: "الثيم، الوضع الليلي، حجم خط المصحف، توفير الطاقة، والوضع البسيط",
      run: function (S) {
        S.theme = "teal"; S.dark = "auto";
        if (S.quran) S.quran.fontSize = 21;
        rm("qr_tech_lite"); rm(K_SIMPLE);
      }
    },
    sound: {
      name: "الصوت",
      what: "مستوى الصوت، سرعة التلاوة، صوت التقليب، وتوفير البيانات",
      run: function (S) {
        S.vol = 80; S.rate = 1; S.flipSound = true;
        rm(K_SAVE);
      }
    },
    notify: {
      name: "التنبيهات",
      what: "المدينة، طريقة الحساب، وقت التنبيه، والتنبيهات المفعّلة",
      run: function (S) {
        S.settings = { city: "benisuef", method: 5, minutesBefore: 10, notify: { Fajr: true, Dhuhr: true, Asr: false, Maghrib: true, Isha: false } };
        rm("qr_x_prayer_ann"); rm("qr_x_ev_ann"); rm("qr_x_timings");
        var del = [];
        try {
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k && k.indexOf("qr_prayer_") === 0) del.push(k);
          }
        } catch (e) { }
        del.forEach(rm);
      }
    },
    data: {
      name: "البيانات",
      what: "المفضلة، إحصائيات القراءة، آخر موضع، المسبحة، الملاحظات، والأذكار المحفوظة",
      run: function (S) {
        S.favs = [];
        S.stats = { days: {} };
        S.wird = { days: {}, target: 20 };
        S.adhkar = {}; S.notified = {}; S.last = {};
        if (S.quran) { S.quran.surah = 1; S.quran.ayah = 0; }
        ["qr_resume_v1", "qr_x_tasbih", "qr_x_last5", "qr_f_marks", "qr_f_notes", "qr_f_memo",
          "qr_f_quarters", "qr_f_prefs", "qr_s_chal", "qr_s_verse", "qr_axq_v1", "qr_axcmp_v1",
          "qr_axrate_v1", "qr_axsleep_v1"].forEach(rm);
      }
    }
  };
  function resetSection(id) {
    var r = RESETS[id];
    if (!r) return;
    openSheet("إعادة تعيين " + r.name, function (box) {
      box.appendChild(mk("div", "sx-p", "هيرجع لطبيعته: " + r.what + "."));
      box.appendChild(mk("div", "sx-p", "باقي الأقسام مش هتتأثر."));
      var row = mk("div", "sx-row");
      var no = mk("button", "btn", "إلغاء");
      no.addEventListener("click", closeSheet);
      var yes = mk("button", "btn sx-warn", "إعادة تعيين");
      yes.addEventListener("click", function () {
        /* لازم نلمس حالة التطبيق الحيّة (مش نسخة مقروءة من التخزين)،
           عشان save() بتكتب الحالة اللي في الذاكرة */
        var live = null;
        try { live = window.QR && QR.state ? QR.state().S : null; } catch (e) { live = null; }
        var target = live || parseMaybe(rawGet("qr_v2"));
        if (!target) { toast("مش عارف أوصل للإعدادات"); return; }
        r.run(target);
        if (live) saveApp(); else rawSet("qr_v2", JSON.stringify(target));
        closeSheet();
        toast("اتعملت إعادة تعيين " + r.name + " — هيتحدّث التطبيق");
        setTimeout(function () { location.reload(); }, 900);
      });
      row.appendChild(no); row.appendChild(yes);
      box.appendChild(row);
    });
  }
  function buildResetCard(id) {
    var r = RESETS[id];
    var c = card("إعادة تعيين " + r.name, "القسم ده بس");
    c.setAttribute("data-sh-sec", id);
    c.setAttribute("data-sh-reset", id);
    var b = mk("button", "btn", "إعادة تعيين " + r.name);
    b.addEventListener("click", function () { resetSection(id); });
    c.appendChild(b);
    c.appendChild(desc("بيرجّع " + r.what + " للحالة الأصلية. باقي الأقسام مش هتتأثر."));
    return c;
  }

  /* --- صوت التقليب (الزر بتاع app.js بيتنقل هنا) --- */
  function buildFlipCard() {
    var c = card("صوت التقليب", "تحكم سريع");
    c.setAttribute("data-sh-sec", "sound");
    c.id = "shFlipCard";
    return c;
  }

  /* --- الخصوصية --- */
  function buildPrivacyCard() {
    var c = card("بياناتك فين", "على جهازك بس");
    c.setAttribute("data-sh-sec", "privacy");
    var rows = [
      ["محفوظ على الجهاز", "الإعدادات، المفضلة، إحصائيات القراءة، آخر موضع، المسبحة. كله في تخزين المتصفح — مفيش حساب ومفيش سيرفر للتطبيق."],
      ["مش بنجمعه", "مفيش تتبّع، مفيش إعلانات، مفيش تحليلات، ومفيش رفع لأي بيانات."],
      ["بيطلع من الجهاز", "طلبات الصوت للمصدر (mp3quran و islamic.network) وطلبات المواقيت (aladhan.com). دي بتشوف عنوان الـIP زي أي موقع بتفتحه."],
      ["النسخة الاحتياطية", "الملف اللي بتصدّره بيتحفظ على جهازك. مفيش أي حاجة بتترفع منه."]
    ];
    rows.forEach(function (r) {
      var d = mk("div", "srow2");
      var box = mk("div");
      var lb = mk("label", null, r[0]);
      lb.style.display = "block";
      box.appendChild(lb);
      var sp = mk("div", "noterow", r[1]);
      sp.style.marginTop = "4px";
      box.appendChild(sp);
      d.appendChild(box);
      c.appendChild(d);
    });
    return c;
  }

  /* --- الإبلاغ عن مشكلة --- */
  var KINDS = ["مشكلة في التشغيل أو الصوت", "مشكلة في المصحف أو القراءة", "مشكلة في المواقيت أو الأذان",
    "مشكلة في الشكل أو الواجهة", "مشكلة في الإعدادات", "حاجة تانية"];
  function reportBody(kind, descTxt) {
    return "إبلاغ عن مشكلة — إذاعة القرآن الكريم\n" +
      "النسخة: " + appVersion() + "\n" +
      "الجهاز: " + deviceLine() + "\n" +
      "النوع: " + kind + "\n" +
      "الوصف: " + (descTxt || "—");
  }
  function reportSheet() {
    openSheet("الإبلاغ عن مشكلة", function (box) {
      box.appendChild(mk("div", "sx-p", "قول إيه اللي حصل. الرسالة بتتجهّز لوحدها وفيها نسخة التطبيق ونوع الجهاز."));
      box.appendChild(mk("label", "sx-lbl", "نوع المشكلة"));
      var sel = mk("select", "sx-sel");
      KINDS.forEach(function (k, i) {
        var o = mk("option", null, k);
        o.value = String(i);
        sel.appendChild(o);
      });
      box.appendChild(sel);
      box.appendChild(mk("label", "sx-lbl", "الوصف"));
      var ta = mk("textarea", "sx-ta");
      ta.setAttribute("placeholder", "مثال: الصوت بيفصل لما أفتح المصحف");
      box.appendChild(ta);
      box.appendChild(mk("label", "sx-lbl", "الرسالة"));
      var pre = mk("div", "sx-pre");
      box.appendChild(pre);
      function refresh() { pre.textContent = reportBody(KINDS[Number(sel.value)] || KINDS[0], ta.value.trim()); }
      sel.addEventListener("change", refresh);
      ta.addEventListener("input", refresh);
      refresh();

      var r1 = mk("div", "sx-row");
      var wa = mk("button", "btn gold", "واتساب");
      wa.addEventListener("click", function () {
        var t = encodeURIComponent(pre.textContent);
        var url = REPORT_TO.wa ? ("https://wa.me/" + REPORT_TO.wa + "?text=" + t) : ("https://wa.me/?text=" + t);
        window.open(url, "_blank", "noopener");
      });
      var ml = mk("button", "btn", "إيميل");
      ml.addEventListener("click", function () {
        var sub = encodeURIComponent("إبلاغ عن مشكلة — إذاعة القرآن");
        var body = encodeURIComponent(pre.textContent);
        location.href = "mailto:" + (REPORT_TO.mail || "") + "?subject=" + sub + "&body=" + body;
      });
      r1.appendChild(wa); r1.appendChild(ml);
      box.appendChild(r1);

      var r2 = mk("div", "sx-row");
      var close = mk("button", "btn", "إغلاق");
      close.addEventListener("click", closeSheet);
      var cp = mk("button", "btn", "نسخ الرسالة");
      cp.addEventListener("click", function () { copyText(pre.textContent, "اتنسخت الرسالة", "مش عارف أنسخ — حدد النص بإيدك"); });
      r2.appendChild(close); r2.appendChild(cp);
      box.appendChild(r2);
      if (!REPORT_TO.wa && !REPORT_TO.mail) {
        box.appendChild(mk("div", "sx-p", "واتساب هيسألك تختار المحادثة اللي تبعتها فيها، والإيميل هيطلب منك تكتب «إلى»."));
      }
    });
  }

  /* --- مشاركة وتقييم --- */
  function shareApp() {
    var data = {
      title: "إذاعة القرآن الكريم",
      text: "إذاعة القرآن الكريم — بث مباشر، مصحف بالصوت، أذكار، قبلة، ومواقيت الصلاة. بيشتغل من غير حساب.",
      url: appUrl()
    };
    if (window.SX && SX.share) { SX.share(); return; }
    if (navigator.share) { navigator.share(data).catch(function () { }); return; }
    copyText(data.url, "اتنسخ رابط التطبيق", "مش عارف أشارك من المتصفح ده");
  }
  function rateSheet() {
    openSheet("تقييم التطبيق — مؤقت", function (box) {
      box.appendChild(mk("div", "sx-p", "التطبيق لسه مش على App Store ولا Google Play، فمفيش لينك تقييم رسمي دلوقتي."));
      box.appendChild(mk("div", "sx-p", "لحد ما ينزل، التقييم بيتبعت كرسالة فيها لينك التطبيق. أول ما ينزل هيتغيّر الزر للينك المتجر الرسمي."));
      var row = mk("div", "sx-row");
      var close = mk("button", "btn", "إغلاق");
      close.addEventListener("click", closeSheet);
      var send = mk("button", "btn gold", "ابعت تقييمك");
      send.addEventListener("click", function () {
        var data = {
          title: "إذاعة القرآن الكريم",
          text: "التطبيق ده بسمع عليه القرآن كل يوم: إذاعة مباشرة ومصحف وأذكار ومواقيت. جرّبه وقولّي رأيك.",
          url: appUrl()
        };
        if (navigator.share) { navigator.share(data).catch(function () { }); closeSheet(); return; }
        copyText(data.text + "\n" + data.url, "اتنسخ نص التقييم", "مش عارف أنسخ");
        closeSheet();
      });
      row.appendChild(close); row.appendChild(send);
      box.appendChild(row);
    });
  }
  function buildAboutCard() {
    var c = card("حول ومشاركة", "v" + appVersion());
    c.setAttribute("data-sh-sec", "about");
    var r2 = mk("div", "srow2");
    r2.appendChild(mk("label", null, "لينك المتجر"));
    var badge = mk("b", null, "مؤقت — لسه مش منشور");
    badge.style.fontWeight = "400";
    r2.appendChild(badge);
    c.appendChild(r2);
    var sh = mk("button", "btn gold", "مشاركة التطبيق");
    sh.addEventListener("click", shareApp);
    c.appendChild(sh);
    var rt = mk("button", "btn", "تقييم التطبيق (مؤقت)");
    rt.addEventListener("click", rateSheet);
    c.appendChild(rt);
    var rp = mk("button", "btn", "الإبلاغ عن مشكلة");
    rp.addEventListener("click", reportSheet);
    c.appendChild(rp);
    var ab = mk("button", "btn", "حول التطبيق والتراخيص");
    ab.addEventListener("click", function () { go("about"); });
    c.appendChild(ab);
    c.appendChild(desc("التقييم مؤقت لحد ما التطبيق ينزل على متجر. المشاركة بتبعت لينك التطبيق زي ما هو."));
    return c;
  }

  /* --- إعادة تعيين التطبيق كله — تأكيد مزدوج --- */
  var WIPE_WORD = "مسح";
  function wipeAll() {
    try { localStorage.clear(); } catch (e) { }
    try { sessionStorage.clear(); } catch (e) { }
    var jobs = [];
    if (window.caches && caches.keys) {
      jobs.push(caches.keys().then(function (ks) {
        return Promise.all(ks.map(function (k) { return caches.delete(k); }));
      }).catch(function () { }));
    }
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
        return Promise.all(rs.map(function (r) { return r.unregister(); }));
      }).catch(function () { }));
    }
    Promise.all(jobs).then(function () { location.reload(); }, function () { location.reload(); });
  }
  function fullResetSheet() {
    openSheet("إعادة تعيين التطبيق", function (box) {
      box.appendChild(mk("div", "sx-p", "الخطوة 1 من 2 — هيتشال كل حاجة:"));
      box.appendChild(mk("div", "sx-pre",
        "• المظهر والوضع الليلي والوضع البسيط\n" +
        "• المدينة وطريقة الحساب والتنبيهات\n" +
        "• المفضلة وإحصائيات القراءة وآخر موضع\n" +
        "• المسبحة وآخر ٥ آيات والملاحظات\n" +
        "• وضع الأطفال والرقم السري\n" +
        "• الكاش والنسخة المحفوظة"));
      var r1 = mk("div", "sx-row");
      var no = mk("button", "btn", "إلغاء");
      no.addEventListener("click", closeSheet);
      var next = mk("button", "btn sx-warn", "متابعة");
      r1.appendChild(no); r1.appendChild(next);
      box.appendChild(r1);

      var step2 = mk("div");
      step2.style.display = "none";
      box.appendChild(step2);
      next.addEventListener("click", function () {
        step2.style.display = "";
        box.appendChild(mk("div", "sx-p", "الخطوة 2 من 2 — للتأكيد اكتب كلمة «" + WIPE_WORD + "» في الخانة. مش هينفع ترجع اللي اتمسح."));
        var inp = mk("input", "sx-in");
        inp.setAttribute("placeholder", WIPE_WORD);
        inp.setAttribute("autocomplete", "off");
        step2.appendChild(inp);
        var r2 = mk("div", "sx-row");
        var cancel2 = mk("button", "btn", "إلغاء");
        cancel2.addEventListener("click", closeSheet);
        var yes = mk("button", "btn sx-warn", "امسح كل حاجة");
        yes.disabled = true;
        yes.style.opacity = ".55";
        inp.addEventListener("input", function () {
          var ok = inp.value.trim() === WIPE_WORD;
          yes.disabled = !ok;
          yes.style.opacity = ok ? "1" : ".55";
        });
        yes.addEventListener("click", function () {
          if (inp.value.trim() !== WIPE_WORD) { buzz(30); return; }
          closeSheet();
          toast("جارٍ إعادة التعيين…");
          wipeAll();
        });
        r2.appendChild(cancel2); r2.appendChild(yes);
        step2.appendChild(r2);
        inp.focus();
      });
    });
  }

  /* ================================================================
     الترتيب
     ================================================================ */
  function navChips() {
    var wrap = mk("div", "sx-chips");
    wrap.id = "shNav";
    /* ٣ + ٣: تخطيط بس — المسافات من .sx-chips زي ما هي */
    wrap.style.display = "grid";
    wrap.style.gridTemplateColumns = "repeat(3,1fr)";
    SECTIONS.forEach(function (s) {
      var b = mk("button", "chip", s.t);
      b.type = "button";
      b.addEventListener("click", function () {
        var t = document.getElementById("shSec-" + s.id);
        if (t && t.scrollIntoView) t.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      wrap.appendChild(b);
    });
    return wrap;
  }
  var calls = 0, writes = 0;
  function organize() {
    calls++;
    var view = $("view-settings");
    if (!view) return;
    var cards = topCards(view);
    if (!cards.length) return;

    /* كروت جديدة بتتبني مرة واحدة */
    var navEl = $("shNav");
    if (!navEl) {
      navEl = navChips();
      var firstCard = view.querySelector(".card");
      if (firstCard) view.insertBefore(navEl, firstCard); else view.insertBefore(navEl, view.firstChild);
    }
    var mine = {
      simple: $("shSimpleCard"),
      saver: $("shSaverCard"),
      flip: $("shFlipCard"),
      storage: $("shStorageCard"),
      privacy: $("shPrivacyCard"),
      about: $("shAboutCard")
    };
    if (!mine.simple) { mine.simple = buildSimpleCard(); mine.simple.id = "shSimpleCard"; }
    if (!mine.saver) { mine.saver = buildSaverCard(); mine.saver.id = "shSaverCard"; }
    if (!mine.flip) { mine.flip = buildFlipCard(); }
    if (!mine.storage) { mine.storage = buildStorageCard(); }
    if (!mine.privacy) { mine.privacy = buildPrivacyCard(); mine.privacy.id = "shPrivacyCard"; }
    if (!mine.about) { mine.about = buildAboutCard(); mine.about.id = "shAboutCard"; }

    /* كل كارت بيتحط في قسمه */
    var buckets = {};
    SECTIONS.forEach(function (s) { buckets[s.id] = []; });

    cards.forEach(function (c) {
      if (c.getAttribute("data-sh-reset")) return;             /* كروت إعادة التعيين بتتبني تحت */
      if (c.id === "shSimpleCard" || c.id === "shSaverCard" || c.id === "shFlipCard" ||
        c.id === "shStorageCard" || c.id === "shPrivacyCard" || c.id === "shAboutCard") return;
      buckets[secOf(c)].push(c);
    });

    /* ترتيب مقصود جوه كل قسم */
    function pull(list, titleStart) {
      for (var i = 0; i < list.length; i++) {
        if (cardTitle(list[i]).indexOf(titleStart) === 0) return list.splice(i, 1)[0];
      }
      return null;
    }
    var look = [mine.simple, pull(buckets.look, "المظهر"), pull(buckets.look, "الوضع الليلي"), pull(buckets.look, "البطارية والأداء")]
      .filter(Boolean).concat(buckets.look);
    var sound = [mine.saver, mine.flip].filter(Boolean).concat(buckets.sound);
    var notify = [pull(buckets.notify, "المدينة وطريقة الحساب"), pull(buckets.notify, "تنبيه قبل الأذان"), pull(buckets.notify, "إشعارات من برّه")]
      .filter(Boolean).concat(buckets.notify);
    var data = [pull(buckets.data, "إحصائيات القراءة"), pull(buckets.data, "القراءة"), mine.storage,
      pull(buckets.data, "نسخة احتياطية"), pull(buckets.data, "علاماتي"), pull(buckets.data, "ملاحظاتي"),
      pull(buckets.data, "وضع الحفظ"), pull(buckets.data, "مسح البيانات"), pull(buckets.data, "البيانات")]
      .filter(Boolean).concat(buckets.data);
    var privacy = [mine.privacy, pull(buckets.privacy, "قفل التطبيق"), pull(buckets.privacy, "وضع الخصوصية")]
      .filter(Boolean).concat(buckets.privacy);
    var about = [mine.about, pull(buckets.about, "النص القرآني"), pull(buckets.about, "الاختصارات"), pull(buckets.about, "الآيفون")]
      .filter(Boolean).concat(buckets.about);

    var map = { look: look, sound: sound, notify: notify, data: data, privacy: privacy, about: about };

    /* ننقل زر «صوت التقليب» من كارت «القراءة» لكارت الصوت */
    var flip = $("flipSoundBtn");
    if (flip && mine.flip && flip.parentNode !== mine.flip) {
      mine.flip.appendChild(flip);
      flip.style.marginTop = "8px";
    }
    if (mine.flip && !mine.flip.querySelector(".noterow")) {
      mine.flip.appendChild(desc("صوت ورقي خفيف مع تقليب صفحة المصحف — بيقف لوحده لو الصوت مقفول."));
    }

    /* إعادة ترتيب الـDOM — بنحسب الترتيب المطلوب الأول، ولو هو نفسه
       اللي على الشاشة مش بنلمس حاجة (كده مفيش لوب: كل تحريك بيعمل mutation) */
    var seq = [];
    var vhead = view.querySelector(":scope > .viewhead");
    if (vhead) seq.push(vhead);
    if (navEl && navEl.parentNode === view) seq.push(navEl);

    SECTIONS.forEach(function (s) {
      var titleId = "shSec-" + s.id;
      var head = document.getElementById(titleId);
      if (!head) { head = mk("div", "secttl", s.t); head.id = titleId; }
      if (s.id !== "look") head.setAttribute("data-sx-adv", "");
      else head.removeAttribute("data-sx-adv");
      seq.push(head);

      var d = document.getElementById("shSecD-" + s.id);
      if (!d) { d = mk("div", "slead", s.d); d.id = "shSecD-" + s.id; }
      if (s.id !== "look") d.setAttribute("data-sx-adv", "");
      else d.removeAttribute("data-sx-adv");
      seq.push(d);

      map[s.id].forEach(function (c) { if (c) seq.push(c); });

      if (RESETS[s.id]) {
        var rc = document.getElementById("shReset-" + s.id);
        if (!rc) { rc = buildResetCard(s.id); rc.id = "shReset-" + s.id; }
        seq.push(rc);
      }
    });

    var f = view.querySelector("footer");
    if (f) seq.push(f);

    /* نشيل أي div فاضي كان شايل كروت (زي حاوية vf.js) */
    all(":scope > div", view).forEach(function (d) {
      if (d.id || d.className) return;
      if (!d.children.length && !(d.textContent || "").trim()) d.parentNode.removeChild(d);
    });

    var cur = Array.prototype.slice.call(view.children);
    var same = cur.length === seq.length && seq.every(function (el, i) { return cur[i] === el; });
    if (!same) {
      writes++;
      seq.forEach(function (el) { view.appendChild(el); });
    }

    renderStorage();
  }

  /* اعتراض «إعادة تعيين التطبيق» اللي عملها مسار ٢٣: نفس الزر، تأكيد مزدوج */
  function hookFullReset() {
    var view = $("view-settings");
    if (!view || view.__shHooked) return;
    view.__shHooked = true;
    view.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("#sxResetBtn") : null;
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      fullResetSheet();
    }, true);
  }

  /* أي كارت بيتضاف للإعدادات بعد كده (مسار ١، الإضافات) بيتحط في مكانه */
  function watch() {
    var view = $("view-settings");
    if (!view || !window.MutationObserver) return;
    var t = null;
    var mo = new MutationObserver(function () {
      if (t) clearTimeout(t);
      t = setTimeout(function () { organize(); hookFullReset(); hookBackup(); }, 120);
    });
    mo.observe(view, { childList: true });
  }

  function init() {
    css();
    applySimple();
    applySaver();
    organize();
    hookFullReset();
    hookBackup();
    watch();
    setTimeout(function () { organize(); hookFullReset(); hookBackup(); }, 600);
    setTimeout(function () { organize(); hookFullReset(); hookBackup(); }, 1600);
    setTimeout(function () { organize(); hookFullReset(); hookBackup(); }, 3200);
  }

  /* للتجربة والتصوير من برّه */
  window.SH = {
    organize: organize, sections: SECTIONS,
    stats: function () { return { calls: calls, writes: writes }; },
    simple: function () { return SIMPLE; },
    saver: function () { return SAVER; },
    exportJson: exportJson, buildExport: buildExport, applyBackup: applyBackup, checkBackup: checkBackup,
    report: reportSheet, rate: rateSheet, share: shareApp,
    fullReset: fullResetSheet, resetSection: resetSection,
    clearCache: clearCache, renderStorage: renderStorage,
    exportSheet: exportSheet, importSheet: importSheet,
    rewriteAudio: rewriteAudio
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
