/* =========================================================================
   audio-resilience.js — المشغل ما يفضلش ساكت لو المصدر وقع
   تطبيق إذاعة القرآن الكريم — ملف مستقل بيتحمّل بعد app.js
   -------------------------------------------------------------------------
   مش بيمس منطق التشغيل الموجود ولا بيعيد كتابته: بيقرا من الجسر
   window.QRA اللي app.js بيصدّره (audio / state / stations / surahNo /
   surahFile / toast / fmtTime)، وبيضيف حواليه بس.

   ١) «جرب مصدر تاني»
      البدائل هنا متحقَّق منها فعليًا (طلب HEAD لكل لينك، ٢٦ ديسمبر ٢٠٢٦):
        • إذاعة القاهرة   → مرايا radiojar: n0a / n0c / n0d (n0b موجود أصلًا في app.js)
        • تلاوات متواصلة  → backup.qurango.net/radio/tarateel
        • التلاوات الستة  → نفس التسجيل بالبايت على cdn.mp3quran.net
                            (٦٨٤ لينك: ٦ قرّاء × ١١٤ سورة، كلها 200، ومقاسات
                             الملفات مطابقة للسيرفرات الأصلية واحد بواحد)
      الزرار ميظهرش لو مفيش بديل متحقَّق (الشارقة ولبنان حاليًا)، و ميظهرش
      كمان وقت «النت فصل» لأن المصدر التاني مش هيفيد والنت واقف.

   ٢) مؤشر جودة الاتصال: ضعيف/متوسط/قوي
      من navigator.connection لو المتصفح بيدعمها، وإلا من قياس التشغيل نفسه
      (وقت أول صوت + عدد التوقفات). مفيش أي طلب شبكة ولا تتبّع ولا إرسال
      بيانات لأي جهة — القياس كله من عنصر الصوت المحلي.

   ٣) رسائل مختلفة لكل حالة + زرار إعادة:
      «النت فصل» · «المصدر مش رادّ» · «الملف مش موجود».

   ٤) استئناف: بيحفظ ثانية التلاوة لحظة القطع، ولما النت يرجع بيكمّل من
      نفس المكان. البث المباشر ملوش مكان، فبيرجع للبث الحي.
   ========================================================================= */
(function () {
  "use strict";

  var B = window.QRA;
  if (!B || !B.audio) return;              /* من غير الجسر: الملف بيسكت وخلاص */

  var audio = B.audio;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- ١) البدائل المتحقَّق منها ---------- */
  var LIVE_ALT = {
    cairo: [
      "https://n0a.radiojar.com/8s5u5tpdtwzuv",
      "https://n0c.radiojar.com/8s5u5tpdtwzuv",
      "https://n0d.radiojar.com/8s5u5tpdtwzuv"
    ],
    tarateel: ["https://backup.qurango.net/radio/tarateel"]
  };
  /* نفس تسجيل كل قارئ على الـCDN التاني — r3 لعبد الباسط هي المرتل
     (r1 عنده مجوّد ومدته مختلفة، فمش بديل لنفس الحاجة) */
  var REC_ALT = {
    afasy: "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/",
    husary: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/",
    minshawi: "https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/",
    maher: "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/",
    basit: "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/",
    sudais: "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/"
  };

  /* ---------- رسائل الحالات ---------- */
  var MSG = {
    offline: { kind: "النت فصل", msg: "رجّع الاتصال وهنكمّل من نفس المكان." },
    unreachable: { kind: "المصدر مش رادّ", msg: "مفيش رد من السيرفر. جرّب تاني." },
    missing: { kind: "الملف مش موجود", msg: "السيرفر رد إن الملف مش موجود. جرّب تاني." }
  };
  function bodyText(kind) {
    var m = (MSG[kind] || MSG.unreachable).msg;
    if (kind === "missing" && isReciter(curStation())) m += " أو غيّر القارئ.";
    return m;
  }

  var STALL_MS = 12000;      /* ثانية من غير تقدّم = المصدر مات وهو شغال */
  var K_RESUME = "qr_ar_resume_v1";

  var S = {
    kind: null,          /* نوع العطل الظاهر دلوقتي */
    at: 0,
    pos: 0,              /* ثانية التلاوة لحظة القطع */
    altIdx: 0,
    pending: null,       /* {key, t} استئناف مستني التحميل */
    playedOnce: false,
    startedAt: 0,
    firstMs: 0,
    stalls: 0,
    samples: 0,
    lastSave: 0,
    attemptAt: 0,
    autoResume: false
  };

  /* ---------- أدوات ---------- */
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(m) { try { B.toast(m); } catch (e) { } }
  function clock(s) { try { return B.fmtTime(s); } catch (e) { return String(Math.floor(s || 0)); } }

  function stations() { try { return B.stations() || []; } catch (e) { return []; } }
  function appState() { try { return B.state || {}; } catch (e) { return {}; } }
  function curStation() {
    var id = appState().station, L = stations();
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    return L[0] || null;
  }
  function isReciter(st) { return !!(st && st.type === "reciter"); }
  function surahNo() { try { return B.surahNo(); } catch (e) { return 1; } }
  function pad3(n) { return ("00" + n).slice(-3); }

  function itemKey() {
    var st = curStation();
    if (!st) return "";
    return st.id + "|" + (isReciter(st) ? surahNo() : "live");
  }

  /* البدائل المتاحة للحاجة اللي شغالة دلوقتي — فاضية = مفيش بديل متحقَّق */
  function altUrls() {
    var st = curStation();
    if (!st) return [];
    if (isReciter(st)) {
      var base = REC_ALT[st.id];
      return base ? [base + pad3(surahNo()) + ".mp3"] : [];
    }
    return (LIVE_ALT[st.id] || []).slice();
  }

  /* ---------- ٢) مؤشر جودة الاتصال ---------- */
  function conn() {
    return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  }
  function apiLevel() {
    var c = conn();
    if (!c) return null;
    var et = c.effectiveType || "", dl = c.downlink;
    if (et === "slow-2g" || et === "2g") return "weak";
    if (et === "3g") return "mid";
    if (et === "4g") return (typeof dl === "number" && dl > 0 && dl < 1.5) ? "mid" : "strong";
    if (typeof dl === "number" && dl > 0) {
      if (dl < 0.6) return "weak";
      if (dl < 2) return "mid";
      return "strong";
    }
    if (c.type === "wifi" || c.type === "ethernet") return "strong";
    if (c.type === "cellular") return "mid";
    return null;
  }
  function playLevel() {
    if (!S.samples) return null;
    if (S.stalls >= 2 || S.firstMs > 7000) return "weak";
    if (S.stalls >= 1 || S.firstMs > 2500) return "mid";
    return "strong";
  }
  var QLABEL = { strong: "الاتصال قوي", mid: "الاتصال متوسط", weak: "الاتصال ضعيف" };
  function paintQuality() {
    var q = $("arQ"), t = $("arQtxt");
    if (!q || !t) return;
    if (navigator.onLine === false) {
      q.hidden = false;
      q.setAttribute("data-lv", "off");
      t.textContent = "مفيش اتصال";
      return;
    }
    var lv = apiLevel() || playLevel();
    if (!lv) { q.hidden = true; return; }     /* مفيش أساس للقياس: منعرضش تخمين */
    q.hidden = false;
    q.setAttribute("data-lv", lv);
    t.textContent = QLABEL[lv];
  }

  /* ---------- بناء الواجهة ---------- */
  var ui = {};
  function buildUI() {
    var retry = $("retryBtn");
    if (!retry || !retry.parentNode) return false;

    var panel = document.createElement("div");
    panel.className = "ar-panel";
    panel.id = "arPanel";
    panel.hidden = true;
    panel.setAttribute("role", "alert");
    panel.innerHTML =
      '<div class="ar-kind" id="arKind"></div>' +
      '<div class="ar-msg" id="arMsg"></div>' +
      '<div class="ar-btns">' +
        '<button class="ar-btn ar-btn-main" id="arRetry" type="button">إعادة المحاولة</button>' +
        '<button class="ar-btn" id="arAlt" type="button" hidden>جرب مصدر تاني</button>' +
      '</div>';
    /* تحت اسم المحطة ورسالة المشغل مباشرة — أقرب مكان لعين المستخدم */
    var anchor = $("status") || retry;
    anchor.parentNode.insertBefore(panel, anchor.nextSibling);

    var q = document.createElement("div");
    q.className = "ar-q";
    q.id = "arQ";
    q.hidden = true;
    q.innerHTML = '<span class="ar-qdot"></span><span class="ar-qtxt" id="arQtxt"></span>';
    var live = $("livePill");
    if (live && live.parentNode) live.parentNode.insertBefore(q, live.nextSibling);

    ui.panel = panel;
    ui.kind = $("arKind");
    ui.msg = $("arMsg");
    ui.retry = $("arRetry");
    ui.alt = $("arAlt");
    ui.q = q;

    ui.retry.addEventListener("click", function () { retryPrimary(); });
    ui.alt.addEventListener("click", function () { tryAlt(); });

    var pb = $("playBtn");
    if (pb) pb.addEventListener("click", function () { hide(); });
    var mb = $("miniBtn");
    if (mb) mb.addEventListener("click", function () { hide(); });

    return true;
  }

  function show(kind) {
    if (!ui.panel) return;
    var m = MSG[kind] || MSG.unreachable;
    ui.kind.textContent = m.kind;
    ui.msg.textContent = bodyText(kind);
    ui.panel.setAttribute("data-kind", kind);
    ui.panel.hidden = false;

    /* البديل ميظهرش والنت واقف */
    var alts = altUrls();
    ui.alt.hidden = !(alts.length && kind !== "offline");

    /* رسالة واحدة واضحة: بنخفي رسالة المشغل القديمة وزراره وقت العطل */
    var st = $("status"); if (st) st.style.display = "none";
    var rb = $("retryBtn"); if (rb) rb.classList.remove("show");

    /* علامة «على الهواء» بتفضل شغالة وهي واقفة؟ لأ: بنطفيها لحد ما يرجع
       الصوت (app.js بيرجّعها لوحده أول ما يشتغل) */
    var pill = $("livePill"); if (pill) pill.classList.remove("on");
    var lt = $("liveText"); if (lt) lt.textContent = "متوقف";

    /* الشريط المصغّر بيقول السبب برضه بدل «جارٍ الاتصال» للأبد */
    var ms = $("miniState"); if (ms) ms.textContent = m.kind;

    S.kind = kind;
  }

  function hide() {
    if (ui.panel) ui.panel.hidden = true;
    var st = $("status"); if (st) st.style.display = "";
    S.kind = null;
  }

  /* ---------- ٤) الاستئناف ---------- */
  function remember() {
    var st = curStation();
    if (!st) return;
    var t = 0;
    try { t = audio.currentTime || 0; } catch (e) { t = 0; }
    if (!(t > 2)) return;
    var rec = lsGet(K_RESUME, {}) || {};
    rec[itemKey()] = { t: Math.floor(t), at: Date.now(), cut: true };
    lsSet(K_RESUME, rec);
  }
  function savedPos(key) {
    var rec = lsGet(K_RESUME, {}) || {};
    var v = rec[key];
    if (!v || !v.cut) return 0;
    if (Date.now() - (v.at || 0) > 12 * 3600 * 1000) return 0;   /* أقدم من ١٢ ساعة: مش استئناف */
    return Number(v.t) || 0;
  }
  function clearSaved(key) {
    var rec = lsGet(K_RESUME, {}) || {};
    if (rec[key]) { delete rec[key]; lsSet(K_RESUME, rec); }
  }

  function armResume() {
    var key = itemKey();
    var t = S.pos > 3 ? S.pos : savedPos(key);
    if (!(t > 3)) return;
    S.pending = { key: key, t: t };
  }
  function applyResume() {
    if (!S.pending) return;
    var p = S.pending;
    S.pending = null;
    if (p.key !== itemKey()) return;
    var st = curStation();
    if (!isReciter(st)) return;              /* البث المباشر ملوش مكان */
    var d = 0;
    try { d = audio.duration; } catch (e) { d = 0; }
    if (isFinite(d) && d > 0 && d <= p.t + 1) return;
    try { audio.currentTime = p.t; } catch (e) { return; }
    clearSaved(p.key);
    toast("كمّلنا من " + clock(p.t));
  }

  /* ---------- محاولات التشغيل ---------- */
  function retryPrimary() {
    S.pos = S.pos || 0;
    armResume();
    hide();
    var rb = $("retryBtn");
    if (rb) rb.click();
    verifySoon();
  }

  function tryAlt() {
    var alts = altUrls();
    if (!alts.length) return;
    var u = alts[S.altIdx % alts.length];
    S.altIdx++;
    armResume();
    hide();
    try { audio.src = u; audio.load(); } catch (e) { }
    var p = audio.play();
    if (p && p.catch) p.catch(function () { });
    verifySoon();
  }

  /* لو المحاولة ماوصلتش لصوت، نرجّع لوحة الخطأ (٨ ثواني مهلة معقولة
     لاتصال موبايل بطيء، ومش بنلمس حاجة لو المستخدم وقف بنفسه) */
  var verifyTimer = null;
  function verifySoon() {
    S.attemptAt = Date.now();
    clearTimeout(verifyTimer);
    verifyTimer = setTimeout(function () {
      if (S.kind) return;
      if (!S.attemptAt || Date.now() - S.attemptAt > 12000) return;
      var url = "";
      try { url = audio.getAttribute("src") || ""; } catch (e) { url = ""; }
      if (!url) return;
      if (!audio.paused) return;
      if (S.playedOnce || audio.readyState < 2) fail(navigator.onLine === false ? "offline" : "unreachable");
    }, 8000);
  }

  /* المتصفح بيبلّغ code=4 (SRC_NOT_SUPPORTED) في حالتين مختلفتين: ملف
     مش موجود 404، أو الشبكة رفضت/قطعت الطلب. عشان نفرّق بينهم بنعمل
     طلب واحد صغير (أول بايتين) على نفس اللينك ونقرا الحالة الحقيقية.
     ده مش تتبّع: نفس السيرفر اللي كنا بنشغّل منه، ووقت العطل بس. */
  function probe(url, cb) {
    var done = false;
    var guard = setTimeout(function () { if (done) return; done = true; cb("unreachable"); }, 4500);
    try {
      var ctl = window.AbortController ? new AbortController() : null;
      /* طلب بسيط من غير هيدرز مخصّصة (مفيش preflight)، وبنقطعه أول ما
         نقرا الحالة عشان ما نحمّلش الملف */
      var opts = { method: "GET", mode: "cors", cache: "no-store", credentials: "omit" };
      if (ctl) opts.signal = ctl.signal;
      var kill = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) { } }, 4000);
      fetch(url, opts).then(function (r) {
        clearTimeout(kill);
        var code = r.status;
        try { if (ctl) ctl.abort(); } catch (e) { }
        if (done) return; done = true; clearTimeout(guard);
        cb((code === 404 || code === 410) ? "missing" : "unreachable");
      }).catch(function () {
        clearTimeout(kill);
        if (done) return; done = true; clearTimeout(guard);
        cb("unreachable");
      });
    } catch (e) {
      if (!done) { done = true; clearTimeout(guard); cb("unreachable"); }
    }
  }

  function decide(code) {
    if (navigator.onLine === false) { fail("offline"); return; }
    var st = curStation();
    var url = "";
    try { url = audio.getAttribute("src") || ""; } catch (e) { url = ""; }
    /* 404 لملف تلاوة بس هو اللي بيستاهل «الملف مش موجود»؛ البث المباشر
       مش ملف، فأي فشل فيه = المصدر مش رادّ */
    if (code !== 4 || !isReciter(st) || !url) { fail("unreachable"); return; }
    probe(url, function (kind) { fail(kind); });
  }

  function fail(kind) {
    if (S.kind === kind && Date.now() - S.at < 1500) return;   /* مش هنكرر نفس الرسالة */
    var t = 0;
    try { t = audio.currentTime || 0; } catch (e) { t = 0; }
    if (t > 3) S.pos = t;
    remember();
    S.at = Date.now();
    S.samples = S.samples || 0;
    if (kind === "unreachable") S.stalls = Math.max(S.stalls, 2);   /* المصدر مش رادّ = اتصال ضعيف */
    paintQuality();
    show(kind);
  }

  /* ---------- رصد الأحداث ---------- */
  audio.addEventListener("pause", function () { S.attemptAt = 0; });

  audio.addEventListener("loadstart", function () {
    S.playedOnce = false;
    S.startedAt = Date.now();
    S.firstMs = 0;
    S.stalls = 0;
    S.altIdx = 0;
    if (S.kind && S.kind !== "offline") hide();
  });

  audio.addEventListener("playing", function () {
    if (!S.playedOnce) {
      S.playedOnce = true;
      S.firstMs = S.startedAt ? Date.now() - S.startedAt : 0;
      S.samples++;
    }
    clearTimeout(verifyTimer);
    hide();
    paintQuality();
    applyResume();
    /* البث المباشر ملوش مكان يكمّل منه، فبنقول للمستخدم إنه رجع (التلاوة
       ليها توست «كمّلنا من …» جوه applyResume) */
    if (S.autoResume) {
      S.autoResume = false;
      if (!isReciter(curStation())) toast("النت رجع — كمّلنا البث");
    }
  });

  audio.addEventListener("waiting", function () {
    if (S.playedOnce) { S.stalls++; paintQuality(); }
  });

  audio.addEventListener("timeupdate", function () {
    var st = curStation();
    if (!isReciter(st)) return;
    var t = 0;
    try { t = audio.currentTime || 0; } catch (e) { return; }
    if (!(t > 3)) return;
    S.pos = t;
    if (Date.now() - S.lastSave < 5000) return;
    S.lastSave = Date.now();
    remember();
  });

  audio.addEventListener("ended", function () {
    clearSaved(itemKey());
    S.pos = 0;
    hide();
  });

  audio.addEventListener("error", function () {
    /* app.js بيسمع الأول وبيدير سلسلة بدائله هو؛ بنقرا النتيجة بعده */
    setTimeout(function () {
      var url = "";
      try { url = audio.getAttribute("src") || ""; } catch (e) { url = ""; }
      if (!url) return;
      if (!audio.paused) return;
      var rb = $("retryBtn");
      var appGaveUp = !!(rb && rb.classList.contains("show"));
      var code = (audio.error && audio.error.code) || 0;
      if (!appGaveUp && !code) return;      /* المشغل لسه بيجرب مصدره الجاي */
      decide(code);
    }, 80);
  });

  /* توقّف ساكت: الصوت كان شغال وبطّل يتقدّم من غير أي error */
  var wdLast = -1, wdAt = 0;
  setInterval(function () {
    if (!S.playedOnce) { wdAt = 0; return; }
    if (audio.paused || audio.ended) { wdAt = 0; wdLast = -1; return; }
    var now = Date.now(), t = -1;
    try { t = audio.currentTime; } catch (e) { return; }
    if (t !== wdLast) { wdLast = t; wdAt = now; return; }
    if (!wdAt) { wdAt = now; return; }
    if (now - wdAt > STALL_MS) { wdAt = 0; fail(navigator.onLine === false ? "offline" : "unreachable"); }
  }, 2000);

  /* ---------- الشبكة ---------- */
  window.addEventListener("offline", function () {
    var url = "";
    try { url = audio.getAttribute("src") || ""; } catch (e) { url = ""; }
    if (!url) return;
    if (!audio.paused) fail("offline");
  });

  window.addEventListener("online", function () {
    paintQuality();
    if (S.kind !== "offline") return;
    /* النت رجع: بنحاول نكمّل لوحدنا، ولو المتصفح رفض نشغّل صوت من غير لمسة
       المستخدم هيلاقي لوحة «إعادة المحاولة» ظاهرة */
    var pos = S.pos;
    S.autoResume = true;          /* عشان نقول للمستخدم إن رجع لوحده */
    armResume();
    S.pos = pos;
    hide();
    var rb = $("retryBtn");
    if (rb) rb.click();
    verifySoon();
  });

  /* الشاشة رجعت للتطبيق: نقيس من جديد */
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { wdAt = 0; wdLast = -1; paintQuality(); }
  });

  /* ---------- التشغيل ---------- */
  var bootTries = 0;
  function boot() {
    if (!buildUI()) {
      if (++bootTries < 20) setTimeout(boot, 300);   /* استنى لحد ما المشغل يتبني */
      return;
    }
    paintQuality();
    var c = conn();
    if (c && c.addEventListener) {
      try { c.addEventListener("change", paintQuality); } catch (e) { }
    }
  }
  boot();

  /* للتجربة والتصوير من برّه */
  window.AR = {
    level: function () { return apiLevel() || playLevel(); },
    alts: altUrls,
    state: function () { return { kind: S.kind, pos: S.pos, pending: S.pending }; },
    fail: fail
  };
})();
