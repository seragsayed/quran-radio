/* ================================================================
   tech-extra.js — المسار ٧ (تقني وتحسينات)
   ٣١ iOS Safari · ٣٢ البطارية · ٣٣ RTL · ٣٤ الاختصارات

   بيتحمّل **قبل** app.js عن قصد: أول حاجة فيه بتحط «حاكم مؤقتات» على
   window.setInterval، فبيشوف كل المؤقتات اللي app.js وfeatures.js
   وvf.js بيعملوها بعد كده.

   app.js ملف مغلق (IIFE) ومفيش منه غير window.QR، فكل الشغل هنا
   بيمشي على حاجتين: QR، وعناصر الصفحة نفسها (أزرار ومشغّلات).
   مفيش أي تعديل في app.js.
   ================================================================ */
(function () {
  "use strict";

  var TECH = window.TECH = window.TECH || { version: 1, calls: 0, savedCalls: 0, started: 0 };

  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function mk(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(m) { try { if (window.QR && QR.toast) QR.toast(m); } catch (e) { } }
  function arN(n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }
  function qrState() { try { return QR.state(); } catch (e) { return null; } }

  var IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function standalone() {
    return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }

  /* ================================================================
     ٣٢) البطارية — حاكم المؤقتات
     app.js بيعمل ٧ مؤقتات (اتنين كل ثانية: واحد منهم بيعيد رسم
     الرئيسية، وواحد لمؤقت الإيقاف)، vf.js بيعمل ٢. كلهم بيفضلوا
     شغالين والشاشة مقفولة والتطبيق في الخلفية.
     هنا: بنسجّل كل مؤقت، ولما الصفحة تختفي بنوقف كل مؤقت دورته أقل
     من ٥ ثواني (الرسم والعدّادات)، وبنسيب المواقيت والتنبيهات
     (٣٠/٦٠ ثانية)، ومؤقت واحد خفيف بيتولّى «مؤقت الإيقاف» نفسه.
     ================================================================ */
  var nativeSet = window.setInterval.bind(window);
  var nativeClear = window.clearInterval.bind(window);
  var REG = [];
  var hiddenTicker = null;
  var UI_DELAY = 5000;
  var pausedHidden = false;

  window.setInterval = function (fn, delay) {
    if (typeof fn !== "function") return nativeSet(fn, delay);
    var rec = { fn: fn, delay: Number(delay) || 0, id: 0, live: true, pausedByTech: false };
    rec.id = nativeSet(function () { TECH.calls++; fn(); }, rec.delay);
    REG.push(rec);
    return rec.id;
  };
  window.clearInterval = function (id) {
    REG.forEach(function (r) { if (r.id === id) { r.live = false; r.dead = true; } });
    return nativeClear(id);
  };

  TECH.timers = function () {
    return {
      total: REG.length,
      live: REG.filter(function (r) { return r.live; }).length,
      paused: REG.filter(function (r) { return r.pausedByTech; }).length,
      byDelay: REG.reduce(function (m, r) { var k = r.delay; m[k] = (m[k] || 0) + 1; return m; }, {}),
      calls: TECH.calls,
      saved: TECH.savedCalls
    };
  };

  function sleepEnd() { var s = qrState(); return (s && s.S && s.S.sleepEnd) || 0; }

  /* مؤقت الإيقاف: app.js بيعدّه من مؤقت كل ثانية، وإحنا وقفناه في
     الخلفية. فبنتولّاه هنا: أول ما الوقت يخلص، بنوقف المشغّلات
     وبنصفّر المؤقت — نفس اللي sleepFire بيعمله. */
  function fireSleepIfDue() {
    var end = sleepEnd();
    if (!end || Date.now() < end) return;
    try {
      ["audio", "qAudio"].forEach(function (id) { var a = $(id); if (a) { a.pause(); } });
      var s = qrState();
      if (s && s.S) { s.S.sleepEnd = 0; s.S.sleepMin = 0; if (window.QR.save) QR.save(); }
      toast("خلص المؤقت — الصوت وقف");
    } catch (e) { }
  }
  function armHiddenTicker() {
    if (hiddenTicker) { nativeClear(hiddenTicker); hiddenTicker = null; }
    var delay = sleepEnd() ? 5000 : 15000;
    hiddenTicker = nativeSet(function () {
      fireSleepIfDue();
      var want = sleepEnd() ? 5000 : 15000;
      if (want !== delay) { delay = want; armHiddenTicker(); }
    }, delay);
  }
  function stopHiddenTicker() { if (hiddenTicker) { nativeClear(hiddenTicker); hiddenTicker = null; } }

  function pauseForBackground() {
    if (pausedHidden) return;
    pausedHidden = true;
    REG.forEach(function (r) {
      if (!r.live || r.delay >= UI_DELAY) return;
      nativeClear(r.id);
      r.live = false; r.pausedByTech = true;
    });
    armHiddenTicker();
  }
  function resumeFromBackground() {
    if (!pausedHidden) return;
    pausedHidden = false;
    stopHiddenTicker();
    REG.forEach(function (r) {
      if (!r.pausedByTech || r.dead) return;
      r.id = nativeSet(function () { TECH.calls++; r.fn(); }, r.delay);
      r.live = true; r.pausedByTech = false;
    });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pauseForBackground(); else resumeFromBackground();
  }, { passive: true });
  window.addEventListener("pagehide", pauseForBackground);
  window.addEventListener("pageshow", function () { if (!document.hidden) resumeFromBackground(); });

  /* ================================================================
     ٣١) iOS Safari
     ================================================================ */

  /* --- قفل الشاشة ---
     app.js بيظبط الميتاداتا وأزرار mediaSession مرة واحدة عند التحميل.
     iOS بيمسح الأزرار لما الصفحة ترجع من الخلفية أو المشغّل يتغيّر،
     وساعتها أزرار شاشة القفل بتختفي. هنا بنعيد التسجيل على كل تشغيل
     حقيقي، وبنربط التحكم بالمشغّل الشغال نفسه. */
  var lastEl = null;
  function activeEl() {
    var ids = ["audio", "qAudio", "storyAudio"];
    for (var i = 0; i < ids.length; i++) {
      var a = $(ids[i]);
      if (a && a.getAttribute("src") && !a.paused) return a;
    }
    return lastEl;
  }
  function msRegister() {
    if (!("mediaSession" in navigator) || !navigator.mediaSession.setActionHandler) return;
    var safe = function (n, fn) { try { navigator.mediaSession.setActionHandler(n, fn); } catch (e) { } };
    safe("play", function () { var a = activeEl(); if (a) { var p = a.play(); if (p && p.catch) p.catch(function () { }); } });
    safe("pause", function () { var a = activeEl(); if (a) a.pause(); });
    safe("seekbackward", function (d) { var a = activeEl(); if (a) { a.currentTime = Math.max(0, a.currentTime - ((d && d.seekOffset) || 10)); } });
    safe("seekforward", function (d) { var a = activeEl(); if (a) { var to = a.currentTime + ((d && d.seekOffset) || 10); a.currentTime = isFinite(a.duration) ? Math.min(a.duration, to) : to; } });
    safe("seekto", function (d) { var a = activeEl(); if (a && d && typeof d.seekTime === "number") a.currentTime = d.seekTime; });
  }
  function msMeta() {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    var md = navigator.mediaSession.metadata;
    /* لو app.js ظبّط اسم حقيقي، ما نلمسوش. بنكمّل بس لو فاضي أو «—» */
    if (md && md.title && md.title !== "—") return;
    var t = ($("miniName") && $("miniName").textContent) || ($("homeNowName") && $("homeNowName").textContent) || document.title;
    var base = location.href.replace(/[^/]*$/, "");
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: (t || "").trim() || "إذاعة القرآن الكريم",
        artist: "إذاعة القرآن الكريم",
        album: "القرآن الكريم",
        artwork: [{ src: base + "icon-512.png", sizes: "512x512", type: "image/png" },
        { src: base + "icon-192.png", sizes: "192x192", type: "image/png" }]
      });
    } catch (e) { }
  }
  document.addEventListener("play", function (e) {
    var el = e.target;
    if (!el || !el.tagName || el.tagName.toLowerCase() !== "audio") return;
    lastEl = el;
    msMeta(); msRegister();
  }, true);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) setTimeout(function () { msMeta(); msRegister(); }, 300);
  }, { passive: true });

  /* --- شبكة أمان للبث ---
     iOS بيقطع البث بصمت بعد مكالمة أو انقطاع شبكة، والتطبيق بيعرض
     زر «إعادة المحاولة». بنضغطه بدل المستخدم (٣ محاولات في ٩٠ ثانية). */
  var retries = [];
  function pressRetry() {
    var b = $("retryBtn");
    if (!b || !b.classList.contains("show")) return;
    var now = Date.now();
    retries = retries.filter(function (t) { return now - t < 90000; });
    if (retries.length >= 3) return;
    retries.push(now);
    setTimeout(function () {
      var bb = $("retryBtn");
      if (bb && bb.classList.contains("show")) bb.click();
    }, 1500 + retries.length * 1000);
  }
  function watchStream() {
    var a = $("audio");
    if (!a) return;
    ["error", "stalled", "abort"].forEach(function (ev) { a.addEventListener(ev, pressRetry, { passive: true }); });
    a.addEventListener("pause", function () {
      if (!a.ended) setTimeout(pressRetry, 2500);
    }, { passive: true });
    /* زر إعادة المحاولة بيظهر بـclass — نراقبه ونضغطه لوحدنا */
    var b = $("retryBtn");
    if (b && window.MutationObserver) {
      new MutationObserver(function () { if (b.classList.contains("show")) pressRetry(); })
        .observe(b, { attributes: true, attributeFilter: ["class"] });
    }
  }

  /* --- الإشعارات ---
     new Notification() من الصفحة بيرمي استثناء على أندرويد كروم.
     registration.showNotification هو الطريق الرسمي، وشغال على
     الديسكتوب وعلى آيفون 16.4+ (تطبيق مثبّت). */
  function swNotify(title, opts) {
    return navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg || !reg.showNotification) throw new Error("no sw");
      return reg.showNotification(title, opts || {});
    });
  }
  function techNotify(title, opts) {
    var base = { icon: "./icon-192.png", badge: "./icon-192.png", dir: "rtl", lang: "ar" };
    var o = opts || {};
    for (var k in o) base[k] = o[k];
    if ("serviceWorker" in navigator) {
      swNotify(title, base).catch(function () { try { new OrigNotification(title, base); } catch (e) { } });
      return;
    }
    try { new OrigNotification(title, base); } catch (e) { }
  }
  var OrigNotification = window.Notification;
  if (OrigNotification) {
    var TechNotification = function (title, opts) { techNotify(title, opts); };
    Object.defineProperty(TechNotification, "permission", {
      get: function () { try { return OrigNotification.permission; } catch (e) { return "default"; } }
    });
    TechNotification.requestPermission = function () { try { return OrigNotification.requestPermission(); } catch (e) { return Promise.resolve("denied"); } };
    TechNotification.maxActions = OrigNotification.maxActions;
    window.Notification = TechNotification;
  }

  /* زر «تشغيل التنبيهات» على آيفون: شرح صريح بدل «مش مدعومة» */
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("#notifyBtn") : null;
    if (!b) return;
    if (!("Notification" in window)) {
      e.stopPropagation(); e.preventDefault();
      toast(IS_IOS ? "على الآيفون: ضيف التطبيق للشاشة الرئيسية وافتحه من الأيقونة — بعدها الإشعارات تشتغل (iOS 16.4+)" : "المتصفح ده مش بيدعم الإشعارات");
      iosCard(true);
      return;
    }
    if (IS_IOS && !standalone()) {
      e.stopPropagation(); e.preventDefault();
      toast("افتح التطبيق من أيقونته على الشاشة الرئيسية عشان تسمح بالإشعارات");
      iosCard(true);
    }
  }, true);

  /* --- كارت حدود الويب على الآيفون --- */
  var LIMITS = [
    ["قفل الشاشة ومركز التحكم", "بيشتغلوا: تشغيل/إيقاف، اللي بعده، اللي قبله، وتقديم/تأخير ١٠ ثواني، واسم السورة والقارئ على الشاشة. من iOS 15 وطالع.", 1],
    ["الإشعارات", "متصفح الآيفون مابيبعتش إشعارات خالص. لازم تضيف التطبيق للشاشة الرئيسية وتفتحه من الأيقونة، وساعتها بس (iOS 16.4+) الإشعارات تبقى متاحة."],
    ["تنبيه قبل الأذان", "بيشتغل والتطبيق مفتوح — قدامك أو في الخلفية طالما الصفحة لسه عايشة. لو التطبيق مقفول تمامًا مفيش تنبيه: الويب مش بيصحّي نفسه."],
    ["مفتاح الصامت", "لو المفتاح الجانبي على الصامت، صوت الويب بيتقفل على الآيفون. ده من النظام مش من التطبيق."],
    ["التشغيل في الخلفية", "الصوت بيكمل والشاشة مقفولة طالما البث شغال. لو iOS قتل الصفحة (ذاكرة ضيقة) بيتوقف، وأول ما تفتح التطبيق تاني بيرجع."],
    ["إضافة للشاشة الرئيسية", "زر المشاركة ← «إضافة إلى الشاشة الرئيسية». بعدها بيفتح ملء الشاشة زي أي تطبيق."]
  ];
  function iosCard(highlight) {
    var card = $("techIosCard");
    if (!card) return;
    if (highlight) {
      card.classList.add("tech-flash");
      setTimeout(function () { card.classList.remove("tech-flash"); }, 1800);
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
  function buildIosCard() {
    var host = $("view-settings");
    if (!host || $("techIosCard")) return;
    var card = mk("div", "card tech-card");
    card.id = "techIosCard";
    var head = mk("div", "shead");
    head.appendChild(mk("div", "stitle", "الآيفون — إيه اللي بيشتغل وإيه اللي لأ"));
    head.appendChild(mk("div", "smeta", IS_IOS ? (standalone() ? "مثبّت" : "من المتصفح") : "مش آيفون"));
    card.appendChild(head);
    card.appendChild(mk("div", "slead", "التطبيق ويب، فالنظام بيسمح للمتصفح بحاجات ويمنع حاجات. دي القائمة الصريحة:"));
    var list = mk("div", "tech-limits");
    LIMITS.forEach(function (row) {
      var it = mk("div", "tech-limit" + (row[2] ? " good" : ""));
      it.appendChild(mk("b", null, row[0]));
      it.appendChild(mk("span", null, row[1]));
      list.appendChild(it);
    });
    card.appendChild(list);
    if (IS_IOS && !standalone()) {
      card.appendChild(mk("div", "tech-hint", "إنت فاتح التطبيق من المتصفح دلوقتي. ضيفه للشاشة الرئيسية عشان الإشعارات تشتغل والشكل يبقى أنضف."));
    }
    var f = host.querySelector("footer");
    if (f) host.insertBefore(card, f); else host.appendChild(card);
  }

  /* ================================================================
     ٣٣) RTL
     التطبيق عربي و dir=rtl من الأول. اللي فاضل هو التسريبات: نصوص
     لاتينية أو أرقام جوّه جملة عربية بتلخبط ترتيبها، وعناصر بتتحسب
     من الشمال. التصليحات البصرية في tech-extra.css، وهنا العزل
     الاتجاهي للنصوص اللي جاية من المستخدم أو من الشبكة.
     ================================================================ */
  function rtlFix() {
    var html = document.documentElement;
    if (html.getAttribute("dir") !== "rtl") html.setAttribute("dir", "rtl");
    if (html.getAttribute("lang") !== "ar") html.setAttribute("lang", "ar");
    setTimeout(isolate, 1200);
    setTimeout(isolate, 4000);
  }
  function isolate() {
    /* العناصر اللي بتعرض أرقام/أوقات/نص لاتيني: عزل اتجاهي عشان
       ما تتقلبش ولا تقلب السطر اللي جنبها */
    ["#countdown", "#homeAfter", "#elapsed", "#totalTime", "#hijri", "#homeHijri",
      "#miniSleep", "#homeNextTime", "#nextTime", "#techStats", "#searchEmptyQ"].forEach(function (sel) {
        all(sel).forEach(function (el) {
          if (!el.hasAttribute("data-bidi")) { el.setAttribute("data-bidi", "1"); el.style.unicodeBidi = "isolate"; }
        });
      });
    /* نتيجة البحث بكلمة لاتينية: عزل الاتجاه على النص المدخل */
    all("#view-search .q, #view-search .qres, .toast").forEach(function (el) {
      if (!el.hasAttribute("data-bidi-auto")) { el.setAttribute("data-bidi-auto", "1"); el.classList.add("tech-bidi-auto"); }
    });
  }

  /* ================================================================
     ٣٤) الاختصارات
     ================================================================ */
  var SHORTCUTS = [
    { id: "home", name: "الرئيسية", icon: "⌂" },
    { id: "quran", name: "المصحف", icon: "۩" },
    { id: "radio", name: "إذاعة مباشرة", icon: "◉" },
    { id: "adhkar", name: "الأذكار", icon: "❁" },
    { id: "qibla", name: "القبلة", icon: "✧" },
    { id: "search", name: "بحث", icon: "⌕" },
    { id: "stories", name: "قصص الأنبياء", icon: "★" },
    { id: "favorites", name: "المفضلة", icon: "♥" }
  ];
  function baseUrl() { return (location.origin + location.pathname).replace(/index\.html$/, ""); }
  function goShortcut(id) {
    var ok = SHORTCUTS.some(function (s) { return s.id === id; });
    if (!ok) return false;
    try { QR.showView(id); } catch (e) { }
    return true;
  }
  function playRadio() {
    var a = $("audio");
    if (a && !a.paused) return;
    var b = $("homePlayBtn") || $("playBtn");
    if (b) b.click();
  }
  function handleDeepLink() {
    var q = location.search || "", h = (location.hash || "").replace(/^#/, "");
    var m = q.match(/[?&]go=([a-z]+)/i);
    if (m) goShortcut(m[1].toLowerCase());
    if (/[?&]play=(radio|1|on)/i.test(q) || h === "play" || h === "listen") {
      if (h === "play" || h === "listen") { try { QR.showView("radio"); } catch (e) { } }
      setTimeout(function () {
        playRadio();
        setTimeout(function () {
          var a = $("audio");
          if (a && a.paused) toast("اضغط زر التشغيل — الآيفون بيمنع التشغيل التلقائي من لينك");
        }, 1400);
      }, 800);
    }
  }
  function copy(txt) {
    var done = function () { toast("اتنسخ الرابط"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt, done); });
    } else fallbackCopy(txt, done);
  }
  function fallbackCopy(txt, done) {
    var ta = mk("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { }
    document.body.removeChild(ta);
  }
  function buildSheet() {
    if ($("techSheet")) return;
    var wrap = mk("div", "tech-sheet");
    wrap.id = "techSheet";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-label", "الاختصارات");
    var box = mk("div", "tech-sheet-box");
    var head = mk("div", "tech-sheet-head");
    head.appendChild(mk("b", null, "اختصارات التطبيق"));
    var close = mk("button", "tech-x", "✕");
    close.setAttribute("aria-label", "إغلاق");
    close.addEventListener("click", function () { wrap.classList.remove("show"); });
    head.appendChild(close);
    box.appendChild(head);
    box.appendChild(mk("div", "tech-sheet-sub", "روابط تفتح على الشاشة المطلوبة من برّه التطبيق. اضغط أي واحد ينسخ، وحطه في تطبيق «الاختصارات»."));
    var grid = mk("div", "tech-sc-grid");
    SHORTCUTS.forEach(function (s) {
      var row = mk("button", "tech-sc");
      row.appendChild(mk("span", "tech-sc-ic", s.icon));
      row.appendChild(mk("span", "tech-sc-nm", s.name));
      row.appendChild(mk("span", "tech-sc-url", baseUrl() + "#" + s.id));
      row.addEventListener("click", function () { copy(baseUrl() + "#" + s.id); });
      grid.appendChild(row);
    });
    box.appendChild(grid);
    var kb = mk("div", "tech-kb");
    kb.appendChild(mk("b", null, "على الكمبيوتر"));
    var keys = mk("div", "tech-kb-rows");
    [["/", "بحث"], ["مسافة", "تشغيل/إيقاف"], ["h", "الرئيسية"], ["q", "المصحف"],
    ["a", "الأذكار"], ["b", "القبلة"], ["r", "الإذاعة"], ["f", "المفضلة"], ["?", "القائمة دي"]].forEach(function (k) {
      var r = mk("div", "tech-kb-row");
      r.appendChild(mk("kbd", null, k[0]));
      r.appendChild(mk("span", null, k[1]));
      keys.appendChild(r);
    });
    kb.appendChild(keys);
    box.appendChild(kb);
    box.appendChild(mk("div", "tech-sheet-note", IS_IOS
      ? "على الآيفون: تطبيق «الاختصارات» ← اختصار جديد ← إضافة إجراء ← «فتح روابط في Safari» ← الصق الرابط. وتقدر تناديه بصوتك: «يا سيري، القبلة»."
      : "على أندرويد: الاختصارات دي بتظهر تحت أيقونة التطبيق بعد التثبيت."));
    wrap.appendChild(box);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.classList.remove("show"); });
    document.body.appendChild(wrap);
  }
  function openSheet() { buildSheet(); $("techSheet").classList.add("show"); }
  TECH.openShortcuts = openSheet;

  function bindKeys() {
    document.addEventListener("keydown", function (e) {
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key;
      if (k === "Escape") { var sh = $("techSheet"); if (sh) sh.classList.remove("show"); return; }
      if (k === "?") { e.preventDefault(); openSheet(); return; }
      if (k === " " || k === "Spacebar") {
        e.preventDefault();
        var a = activeEl();
        if (a && !a.paused) a.pause(); else playRadio();
        return;
      }
      var map = { "/": "search", h: "home", q: "quran", a: "adhkar", b: "qibla", r: "radio", f: "favorites", s: "stories" };
      var id = map[k] || map[(k || "").toLowerCase()];
      if (id) { e.preventDefault(); goShortcut(id); }
    });
  }

  function buildShortcutCard() {
    var host = $("view-settings");
    if (!host || $("techScCard")) return;
    var card = mk("div", "card tech-card");
    card.id = "techScCard";
    var head = mk("div", "shead");
    head.appendChild(mk("div", "stitle", "الاختصارات"));
    head.appendChild(mk("div", "smeta", "٨ اختصارات"));
    card.appendChild(head);
    card.appendChild(mk("div", "slead", "روابط سريعة تفتح على الشاشة اللي إنت عايزها، وزرار واحد لكل حاجة."));
    var btn = mk("button", "btn gold", "افتح قائمة الاختصارات");
    btn.addEventListener("click", openSheet);
    card.appendChild(btn);
    card.appendChild(mk("div", "noterow", "على الآيفون أيقونة الشاشة الرئيسية مابتاخدش اختصارات من الويب، فبنستخدم تطبيق «الاختصارات» مع الروابط دي. على أندرويد بتظهر تحت الأيقونة بعد التثبيت."));
    var f = host.querySelector("footer");
    if (f) host.insertBefore(card, f); else host.appendChild(card);
  }

  /* ================================================================
     وضع توفير الطاقة
     ================================================================ */
  function liteOn() { return !!read("qr_tech_lite", false); }
  function applyLite(on) {
    document.documentElement.classList.toggle("tech-lite", !!on);
    write("qr_tech_lite", !!on);
    var b = $("techLiteBtn");
    if (b) b.textContent = "توفير الطاقة: " + (on ? "مفعّل" : "مقفول");
    var m = $("techPowerMeta");
    if (m) m.textContent = on ? "مفعّل" : "مقفول";
  }
  function buildPowerCard() {
    var host = $("view-settings");
    if (!host || $("techPowerCard")) return;
    var card = mk("div", "card tech-card");
    card.id = "techPowerCard";
    var head = mk("div", "shead");
    head.appendChild(mk("div", "stitle", "البطارية والأداء"));
    var meta = mk("div", "smeta", "—"); meta.id = "techPowerMeta";
    head.appendChild(meta);
    card.appendChild(head);
    var btn = mk("button", "btn", "توفير الطاقة: مقفول");
    btn.id = "techLiteBtn";
    btn.addEventListener("click", function () {
      var on = !liteOn();
      applyLite(on);
      toast(on ? "وضع توفير الطاقة اتفعّل" : "وضع توفير الطاقة اتقفل");
    });
    card.appendChild(btn);
    card.appendChild(mk("div", "noterow", "بيشيل البلور والظلال والحركات — شغل أقل للبروسيسور وصرف أقل للبطارية، والشكل يفضل زي ما هو."));
    var st = mk("div", "tech-stats");
    st.id = "techStats";
    card.appendChild(st);
    var f = host.querySelector("footer");
    if (f) host.insertBefore(card, f); else host.appendChild(card);
    applyLite(liteOn());
    setInterval(function () {
      var t = TECH.timers();
      st.textContent = "مؤقتات شغالة: " + arN(t.live) + " من " + arN(t.total) +
        (t.paused ? " · موقوفة في الخلفية: " + arN(t.paused) : "") +
        " · نداءات المؤقتات: " + arN(t.calls);
    }, 2000);
  }

  /* ================================================================
     التشغيل
     ================================================================ */
  function boot() {
    if (TECH.started) return;
    TECH.started = 1;
    watchStream();
    rtlFix();
    buildIosCard();
    buildShortcutCard();
    buildPowerCard();
    bindKeys();
    setTimeout(handleDeepLink, 300);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else setTimeout(boot, 0);
})();
