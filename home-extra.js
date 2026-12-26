/* ============================================================================
   home-extra.js — مسار ٢: الرئيسية والتنقل (وظيفة ومنطق فقط)

   مفيش أي ستايل جديد في الملف ده. كل عنصر بيستخدم أصناف موجودة في التطبيق:
     .v2-strip / .hero / .hsearch / .contcard + .crow / .duo + .dcard + .ditem
     .s-home-verse (كارت آية اليوم) / .nav + .lbl / .morelist

   اللي بيعمله:
     1) ترتيب الرئيسية: المواقيت → الصلاة الجاية → «استكمل آخر حاجة» → البث المباشر → الباقي
     2) «استكمل آخر حاجة»: بيعيد استخدام كارت #contCard بتاع التطبيق (صفحة/سورة/إذاعة)
        وبيضيف عليه صف «قصة» من localStorage — والكارت بيختفي لو مفيش حاجة.
     3) «الأكثر استماعاً»: عدّاد تشغيل محلي (localStorage) تحت «مؤخرًا».
     4) «ذكر اليوم»: بيقرا نص الذكر من ملف الأذكار اللي جوه app.js نفسه (مفيش نص مكتوب هنا).
     5) التنقل السفلي: البث · المصحف · الأذكار · المواقيت · المزيد
     6) «المزيد» مرتب حسب الاستخدام المحلي، والإعدادات آخر حاجة دايماً.
     7) مدخل بحث فوق كل الشاشات الرئيسية (بصفحة البحث الموحّد الموجودة).

   الربط: window.QR (حالة/تنقّل/فتح سورة) و window.QRA (عناصر الصوت) — قراءة وتسجيل عدّاد بس.
   ============================================================================ */
(function () {
  "use strict";
  if (window.__hn) return;
  window.__hn = 1;

  var W = window;
  var QR = W.QR || {};
  var QRA = W.QRA || {};

  function $(id) { return document.getElementById(id); }
  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function mk(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function n2(x) { return String(x == null ? "" : x).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }); }

  /* ---------------- جسور app.js ---------------- */
  function stateObj() { try { return QR.state ? QR.state() : null; } catch (e) { return null; } }
  function S() { var s = stateObj(); return s && s.S ? s.S : null; }
  function saveS() { try { if (QR.save) QR.save(); } catch (e) { } }
  function showView(v, k) { try { return QR.showView ? QR.showView(v, k) : null; } catch (e) { } }
  function surahName(n) { try { return QR.surahName ? QR.surahName(n) : String(n); } catch (e) { return String(n); } }
  function openSurah(n, a) { try { if (QR.openSurah) return QR.openSurah(n, a); } catch (e) { } }
  function stations() { try { return (QRA.stations && QRA.stations()) || []; } catch (e) { return []; } }
  function stationById(id) {
    var arr = stations();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function activeView() {
    var v = document.querySelector(".view.active");
    return v ? v.id.replace("view-", "") : "home";
  }

  /* ---------------- تخزين محلي ---------------- */
  var KEY = "qr_hn_v1";
  var D = (function () {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { }
    if (!d || typeof d !== "object") d = {};
    if (!d.plays || typeof d.plays !== "object") d.plays = {};
    if (!d.more || typeof d.more !== "object") d.more = {};
    return d;
  })();
  function saveD() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } }

  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function times(n) {
    if (n === 1) return "مرة واحدة";
    if (n === 2) return "مرتين";
    if (n >= 3 && n <= 10) return n + " مرات";
    return n + " مرة";
  }
  function relTime(ts) {
    if (!ts) return "";
    var m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return " · دلوقتي";
    if (m < 60) return " · من " + m + " دقيقة";
    var h = Math.floor(m / 60);
    if (h < 24) return " · من " + h + " ساعة";
    var d = Math.floor(h / 24);
    if (d === 1) return " · امبارح";
    if (d < 30) return " · من " + d + " يوم";
    return "";
  }

  var IC = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.6v12.8L19 12z"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.6c3-1 6-1 8 .8 2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8-2-1.8-5-1.8-8-.8z"/><path d="M12 6.4v13.4"/></svg>',
    radio: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>',
    story: '<svg viewBox="0 0 24 24"><path d="M4 6.4h16v9.2H13l-4 3.4v-3.4H4z"/></svg>'
  };

  /* ==========================================================================
     ١) ترتيب الرئيسية
     ========================================================================== */
  function isBefore(a, b) {
    var n = a.nextSibling;
    while (n) { if (n === b) return true; n = n.nextSibling; }
    return false;
  }
  function orderHome() {
    var home = $("view-home");
    if (!home) return;
    var strip = home.querySelector(".v2-strip");
    var cont = $("contCard");
    var hero = home.querySelector("section.hero");
    var search = $("homeSearchBtn");
    var verse = $("sHomeVerse");
    var dhikr = $("hnDhikr");
    var duo = home.querySelector(".duo");
    var most = $("hnMost");
    var tiles = home.querySelector(".v2-tiles");
    var secttl = home.querySelector(".secttl");
    var stlist = home.querySelector(".stlist");

    /* لو حاجة منهم مش موجودة (عنصر مقفول/متشال) بنكمل بالباقي من غير فراغ */
    var seq = [strip, cont, hero, search, verse, dhikr, duo, most, tiles, secttl, stlist].filter(function (x) {
      return !!x;
    });
    for (var i = 0; i < seq.length - 1; i++) {
      var a = seq[i], b = seq[i + 1];
      if (!a || !b || a === b || a.parentNode !== home) continue;
      if (!isBefore(a, b)) home.insertBefore(a, b);
    }
    /* أي حاجة معروفة اتشالت من الصفحة (زي آية اليوم لو النص مش موجود) */
    [verse, dhikr].forEach(function (el) {
      if (el && !el.parentNode) el.style.display = "none";
    });
  }

  /* ==========================================================================
     ٢) «استكمل آخر حاجة» — بيعيد استخدام #contCard + صف القصة
     ========================================================================== */
  var syncing = false;
  function storyRow() {
    var box = $("contCard"), host = $("contRows");
    if (!box || !host) return;
    var wrap = $("hnStoryRow");
    if (!wrap) {
      wrap = mk("div");
      wrap.id = "hnStoryRow";
      if (host.nextSibling) host.parentNode.insertBefore(wrap, host.nextSibling);
      else host.parentNode.appendChild(wrap);
    }
    var s = S(), l = (s && s.last) || {};
    if (!l.story || !l.storyTs) { wrap.innerHTML = ""; syncResume(); return; }
    wrap.innerHTML =
      '<button class="crow" id="hnStoryBtn" type="button">' +
      '<span class="cic">' + IC.story + '</span>' +
      '<span class="ctxt"><b>' + esc(l.storyName || "قصة") + '</b>' +
      '<span>قصة' + relTime(l.storyTs) + '</span></span>' +
      '<span class="cgo">كمّل</span>' +
      '</button>';
    on($("hnStoryBtn"), "click", function () { openStoryById(l.story, l.storySeries); });
    syncResume();
  }
  function syncResume() {
    if (syncing) return;
    var box = $("contCard"), host = $("contRows"), wrap = $("hnStoryRow");
    if (!box) return;
    var appRows = host ? host.children.length : 0;
    var myRows = wrap ? wrap.children.length : 0;
    var want = (appRows + myRows) ? "block" : "none";
    if (box.style.display !== want) {
      syncing = true;
      box.style.display = want;
      syncing = false;
    }
  }
  function bindResumeWatch() {
    var box = $("contCard"), host = $("contRows");
    if (!box) return;
    if (window.MutationObserver) {
      new MutationObserver(syncResume).observe(box, { attributes: true, attributeFilter: ["style"] });
      if (host) new MutationObserver(function () { storyRow(); labelContinue(); }).observe(host, { childList: true });
    }
    var head = box.querySelector(".conthd span");
    if (head) head.textContent = "استكمل آخر حاجة";
    storyRow();
    labelContinue();
  }
  /* صفوف التطبيق (صفحة/سورة/إذاعة) تاخد نفس زرار «كمّل» بتاع صف القصة */
  function labelContinue() {
    var host = $("contRows");
    if (!host) return;
    all(".crow .cgo", host).forEach(function (c) {
      if (c.textContent !== "كمّل") c.textContent = "كمّل";
    });
  }

  function openStoryById(id, series) {
    if (!id) return;
    showView("stories");
    setTimeout(function () {
      var key = series || String(id).replace(/-\d+$/, "");
      /* القصص بترسم على دفعات (بند ١٣٣): نرسم لحد الصف المطلوب قبل ما ندوس عليه */
      if (window.QRLazy) QRLazy.ensureKey($("storyList"), key);
      var el = document.querySelector('#storyList [data-story="' + key + '"]');
      if (el) { el.click(); return; }
      if (window.QRLazy) QRLazy.ensureKey($("storyList"), id);
      el = document.querySelector('#storyList [data-story="' + id + '"]');
      if (el) el.click();
    }, 140);
  }

  /* ==========================================================================
     ٣) «الأكثر استماعاً» — عدّاد تشغيل محلي
     ========================================================================== */
  function playKey(p) { return p.kind + ":" + p.id + (p.sub ? ":" + p.sub : ""); }
  function countPlay(info) {
    if (!info || !info.id) return;
    var k = playKey(info);
    var p = D.plays[k];
    if (!p) p = D.plays[k] = { n: 0 };
    p.n = (p.n || 0) + 1;
    p.ts = Date.now();
    p.name = info.name;
    p.kind = info.kind;
    p.id = info.id;
    if (info.sub) p.sub = info.sub;
    if (info.series) p.series = info.series;
    saveD();
    renderMost();
  }
  var lastPlayed = {};
  function hookAudio(audioEl, slot, resolve) {
    if (!audioEl || audioEl.__hnHooked) return;
    audioEl.__hnHooked = 1;
    on(audioEl, "play", function () {
      var info = null;
      try { info = resolve(); } catch (e) { info = null; }
      if (!info) return;
      var k = playKey(info);
      if (lastPlayed[slot] === k) return;   /* نفس العنصر شغال بالفعل — مش تشغيل جديد */
      lastPlayed[slot] = k;
      countPlay(info);
    });
  }
  function radioInfo() {
    var s = S();
    if (!s || !s.station) return null;
    var st = stationById(s.station);
    if (!st) return null;
    if (st.type === "reciter") {
      var stt = stateObj();
      var sn = (stt && stt.surah) ? stt.surah : 1;
      return { kind: "reciter", id: st.id, sub: String(sn), name: st.name + " — سورة " + surahName(sn) };
    }
    return { kind: "radio", id: st.id, name: st.name };
  }
  function quranInfo() {
    var stt = stateObj();
    if (!stt || !stt.surah) return null;
    return { kind: "quran", id: String(stt.surah), name: "سورة " + surahName(stt.surah) };
  }
  function storyInfo() {
    var box = $("storyText");
    var id = box ? box.getAttribute("data-story") : "";
    if (!id) return null;
    var t = box.querySelector(".stitle");
    var name = t ? t.textContent.replace(/\s+/g, " ").trim() : "";
    return { kind: "story", id: id, series: String(id).replace(/-\d+$/, ""), name: name || "قصة" };
  }
  function hookPlays() {
    try { hookAudio(QRA.audio, "radio", radioInfo); } catch (e) { }
    try { hookAudio(QRA.qAudio, "quran", quranInfo); } catch (e) { }
    try { hookAudio(QRA.storyAudio && QRA.storyAudio(), "story", storyInfo); } catch (e) { }

    /* «آخر قصة» لكارت استكمل آخر حاجة */
    var sa = null;
    try { sa = QRA.storyAudio && QRA.storyAudio(); } catch (e) { }
    if (sa && !sa.__hnStoryLast) {
      sa.__hnStoryLast = 1;
      on(sa, "play", function () {
        var info = storyInfo();
        var s = S();
        if (!info || !s) return;
        if (!s.last) s.last = {};
        s.last.story = info.id;
        s.last.storySeries = info.series;
        s.last.storyName = info.name;
        s.last.storyTs = Date.now();
        saveS();
        storyRow();
      });
    }
  }

  function kindWord(p) {
    if (p.kind === "radio") return "إذاعة";
    if (p.kind === "reciter") return "تلاوة";
    if (p.kind === "quran") return "مصحف";
    if (p.kind === "story") return "قصة";
    return "تشغيل";
  }
  function renderMost() {
    var home = $("view-home");
    var duo = home ? home.querySelector(".duo") : null;
    if (!home || !duo) return;
    var host = $("hnMost");
    if (!host) {
      host = mk("div", "dcard");
      host.id = "hnMost";
      host.innerHTML = '<div class="dh"><b>الأكثر استماعاً</b><span></span></div><div id="hnMostRows"></div>';
      duo.parentNode.insertBefore(host, duo.nextSibling);
    }
    var rows = $("hnMostRows");
    if (!rows) return;
    var arr = [];
    for (var k in D.plays) {
      var p = D.plays[k];
      if (p && p.n > 0 && p.name) arr.push(p);
    }
    arr.sort(function (a, b) { return (b.n - a.n) || ((b.ts || 0) - (a.ts || 0)); });
    arr = arr.slice(0, 4);
    if (!arr.length) {
      host.style.display = "none";
      rows.innerHTML = "";
      return;
    }
    host.style.display = "";
    var html = "";
    arr.forEach(function (p) {
      html += '<div class="ditem" data-hn="' + esc(playKey(p)) + '">' +
        '<div class="dt"><b>' + esc(p.name) + '</b>' +
        '<span>' + kindWord(p) + ' · اتشغّلت ' + times(p.n) + '</span></div></div>';
    });
    rows.innerHTML = html;
    all("[data-hn]", rows).forEach(function (el) {
      on(el, "click", function () { openPlayed(el.getAttribute("data-hn")); });
    });
    orderHome();
  }
  function openPlayed(key) {
    var p = D.plays[key];
    if (!p) return;
    if (p.kind === "radio" || p.kind === "reciter") { openStation(p.id); return; }
    if (p.kind === "quran") {
      showView("quran");
      setTimeout(function () { openSurah(Number(p.id) || 1); }, 120);
      return;
    }
    if (p.kind === "story") { openStoryById(p.id, p.series); return; }
  }
  function openStation(id) {
    var st = stationById(id);
    showView("radio");
    setTimeout(function () {
      var playing = QRA.audio && !QRA.audio.paused;
      var s = S();
      if (s && s.station === id && playing) return;   /* شغال بالفعل — مانقلبش التشغيل */
      var rows = all("#stationList .srow");
      for (var i = 0; i < rows.length; i++) {
        var nm = rows[i].querySelector(".nm");
        if (nm && st && nm.textContent.trim() === st.name) {
          var grp = rows[i].closest(".stgroup");
          var head = grp ? grp.querySelector(".compseasonshead") : null;
          var body = grp ? grp.querySelector(".compbody") : null;
          if (head && body && body.style.display === "none") head.click();
          rows[i].click();
          return;
        }
      }
    }, 120);
  }

  /* ==========================================================================
     ٤) «ذكر اليوم» — النص بيتقرا من أذكار التطبيق نفسها (app.js)
     ========================================================================== */
  var ADH = null;
  function parseAdhkar(src) {
    var i = src.indexOf("var ADHKAR");
    if (i < 0) return null;
    var s = src.indexOf("{", i), depth = 0, q = 0, end = -1;
    for (var k = s; k < src.length; k++) {
      var c = src.charAt(k);
      if (q) {
        if (c === "\\") { k++; continue; }
        if (c === q) q = 0;
        continue;
      }
      if (c === '"' || c === "'") { q = c; continue; }
      if (c === "{") depth++;
      else if (c === "}") { depth--; if (!depth) { end = k; break; } }
    }
    if (end < 0) return null;
    var obj = null;
    try { obj = (new Function("return (" + src.slice(s, end + 1) + ");"))(); } catch (e) { return null; }
    if (!obj || !obj.morning || !obj.evening) return null;
    return obj;
  }
  function loadAdhkar(cb) {
    var tag = document.querySelector('script[src*="app.js"]');
    var url = tag ? tag.getAttribute("src") : "./app.js";
    fetch(url).then(function (r) { return r.text(); }).then(function (t) {
      var obj = parseAdhkar(t);
      if (obj) cb(obj);
    }).catch(function () { });
  }
  function dhikrPeriod() {
    var h = new Date().getHours();
    return (h >= 16 || h < 4) ? "evening" : "morning";
  }
  function pickDhikr(list, seed) {
    var h = 0;
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 1000003;
    return list[h % list.length];
  }
  function renderDhikr() {
    if (!ADH) return;
    var per = dhikrPeriod();
    var list = ADH[per] || [];
    if (!list.length) return;
    var item = pickDhikr(list, dayKey());
    var home = $("view-home");
    if (!home) return;
    var host = $("hnDhikr");
    if (!host) {
      host = mk("button", "s-home-verse");
      host.id = "hnDhikr";
      host.type = "button";
      host.innerHTML = '<div class="s-hv-top"><b>ذكر اليوم</b><span id="hnDhikrTag"></span></div>' +
        '<div class="s-hv-txt" id="hnDhikrTxt"></div>' +
        '<div class="s-hv-ref" id="hnDhikrRef"></div>';
      on(host, "click", function () { showView("adhkar"); });
      var verse = $("sHomeVerse"), search = $("homeSearchBtn");
      var anchor = verse || search;
      if (anchor && anchor.parentNode === home) home.insertBefore(host, anchor.nextSibling);
      else home.appendChild(host);
    }
    var txt = $("hnDhikrTxt");
    if (txt) txt.textContent = item.t;
    var tag = $("hnDhikrTag");
    if (tag) tag.textContent = (per === "morning" ? "الصباح" : "المساء");
    var ref = $("hnDhikrRef");
    if (ref) ref.textContent = (item.n > 1 ? "×" + n2(item.n) : "مرة واحدة") + " · من أذكار التطبيق";
    orderHome();
  }

  /* ==========================================================================
     ٥) التنقل السفلي
     ========================================================================== */
  var NAV = [
    { key: "radio", label: "البث", attr: 'data-view="radio"', svg: '<circle cx="12" cy="12" r="2.9"/><path d="M4 20V8.4L16.6 4v4.2M4 8.4h16V20z"/>' },
    { key: "quran", label: "المصحف", attr: 'data-view="quran"', svg: '<path d="M4 5.6c3-1 6-1 8 .8 2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8-2-1.8-5-1.8-8-.8z"/><path d="M12 6.4v13.4"/>' },
    { key: "adhkar", label: "الأذكار", attr: 'data-view="adhkar"', svg: '<path d="M12 3.6c3.2 3.6 5.4 6.4 5.4 9.1a5.4 5.4 0 0 1-10.8 0c0-2.7 2.2-5.5 5.4-9.1z"/>' },
    { key: "prayer", label: "المواقيت", attr: 'data-view="prayer" data-nav="prayer"', svg: '<path fill-rule="evenodd" d="M12 3.4a8.6 8.6 0 1 1 0 17.2 8.6 8.6 0 0 1 0-17.2zm0 2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2z"/><path d="M11.1 7.3h1.8v5.3l3.1 1.8-.9 1.5-4-2.3z"/>' },
    { key: "more", label: "المزيد", attr: 'data-view="more"', svg: '<circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/>' }
  ];
  var pinnedNav = null;

  function buildNav() {
    var nav = document.querySelector("nav.nav");
    if (!nav) return;
    var html = "";
    NAV.forEach(function (it) {
      html += '<button ' + it.attr + ' aria-label="' + it.label + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + it.svg + '</svg>' +
        '<span class="lbl">' + it.label + '</span></button>';
    });
    nav.innerHTML = html;
    all("button", nav).forEach(function (b) {
      on(b, "click", function () {
        var v = b.getAttribute("data-view");
        if (v === "prayer") { pinnedNav = "prayer"; gotoPrayer(); return; }
        pinnedNav = null;
        showView(v, b.getAttribute("data-nav"));
        syncNav(v);
      });
    });
  }
  /* مدخل «الرئيسية» — التنقل السفلي بقى بالترتيب المطلوب من غير زرار رئيسية،
     فاسم التطبيق فوق بيرجّع للرئيسية (من غير أي ستايل جديد). */
  function bindHomeBrand() {
    var brand = document.querySelector(".top .brand");
    if (!brand || brand.getAttribute("data-hn-home")) return;
    brand.setAttribute("data-hn-home", "1");
    brand.setAttribute("role", "button");
    brand.setAttribute("aria-label", "الرئيسية");
    brand.style.cursor = "pointer";
    on(brand, "click", function () { showView("home"); });
  }
  function gotoPrayer() {
    showView("radio", "prayer");
    syncNav("prayer");
    setTimeout(function () {
      var mark = $("prayerPlace");
      var card = mark && mark.closest ? mark.closest(".card") : null;
      if (!card) return;
      var y = card.getBoundingClientRect().top + (window.pageYOffset || 0) - 70;
      window.scrollTo(0, y);
    }, 240);
  }
  var lastNav = "";
  function syncNav(force) {
    var nav = document.querySelector("nav.nav");
    if (!nav) return;
    var active = activeView();
    var key = force || active;
    if (!force) {
      if (active === "radio" && pinnedNav) key = pinnedNav;
      else if (active !== "radio") pinnedNav = null;
    }
    var sig = key + "|" + active;
    if (sig === lastNav) return;
    lastNav = sig;
    all("button", nav).forEach(function (b) {
      var k = b.getAttribute("data-nav") || b.getAttribute("data-view");
      b.classList.toggle("on", k === key);
    });
    paintSearch();
  }
  function watchViews() {
    if (!window.MutationObserver) return;
    var wrap = document.querySelector(".wrap") || document.body;
    var obs = new MutationObserver(function () { syncNav(); });
    obs.observe(wrap, { subtree: true, attributes: true, attributeFilter: ["class"] });
    syncNav();
  }

  /* ==========================================================================
     ٦) «المزيد» مرتب حسب الاستخدام
     ========================================================================== */
  var moreGuard = false;
  function moreKey(b) {
    var v = b.getAttribute("data-view"); if (v) return "v:" + v;
    var g = b.getAttribute("data-sgo"); if (g) return "sgo:" + g;
    var a = b.getAttribute("data-axgo"); if (a) return "ax:" + a;
    if (b.hasAttribute("data-px-cal")) return "cal";
    if (b.hasAttribute("data-px-names")) return "names";
    var sx = b.getAttribute("data-sx"); if (sx && sx !== "1") return "sx:" + sx;
    return "t:" + (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 24);
  }
  function sortMore() {
    var list = document.querySelector("#view-more .morelist");
    if (!list) return;
    /* «المزيد» متقسّم أقسام من settings-extra.js (مسار ٢٣): عناوين .secttl
       مربوطة بسطورها. ترتيب الأزرار هنا بيكسرها، فبنسيبه لأصحابه. */
    if (list.querySelector(".secttl[data-sx-sec]")) return;
    var btns = all("button", list);
    if (btns.length < 2) return;
    var arr = btns.map(function (b, i) {
      var k = moreKey(b);
      return { b: b, i: i, n: (D.more[k] && D.more[k].n) || 0, set: b.getAttribute("data-view") === "settings" ? 1 : 0 };
    });
    arr.sort(function (a, b) {
      if (a.set !== b.set) return a.set - b.set;
      if (b.n !== a.n) return b.n - a.n;
      return a.i - b.i;
    });
    var same = true;
    for (var j = 0; j < arr.length; j++) if (arr[j].i !== j) { same = false; break; }
    if (same) return;
    moreGuard = true;
    arr.forEach(function (x) { list.appendChild(x.b); });
    setTimeout(function () { moreGuard = false; }, 0);
  }
  function bindMore() {
    var list = document.querySelector("#view-more .morelist");
    if (!list) return;
    on(list, "click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!b || !list.contains(b)) return;
      var k = moreKey(b);
      if (!D.more[k]) D.more[k] = { n: 0 };
      D.more[k].n = (D.more[k].n || 0) + 1;
      D.more[k].ts = Date.now();
      saveD();
      setTimeout(sortMore, 260);
    }, true);
    if (window.MutationObserver) {
      new MutationObserver(function () { if (!moreGuard) sortMore(); }).observe(list, { childList: true });
    }
    sortMore();
  }

  /* ==========================================================================
     ٧) البحث فوق الشاشات الرئيسية
     ========================================================================== */
  var SEARCH_HTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.4 20.4"/></svg>' +
    '<span>دوّر على سورة، آية، قارئ، ذكر أو قصة…</span>';
  var SEARCH_HOSTS = [
    { view: "view-radio", after: ".viewhead" },
    { view: "view-quran", after: ".viewhead" },
    { view: "view-adhkar", after: ".v2-phead" },
    { view: "view-more", after: ".vhead" }
  ];
  function addSearchBars() {
    SEARCH_HOSTS.forEach(function (h) {
      var view = $(h.view);
      if (!view) return;
      if (view.querySelector("[data-hn-search]")) return;
      var b = mk("button", "hsearch hsearch-stick", SEARCH_HTML);
      b.setAttribute("data-hn-search", "1");
      b.type = "button";
      b.setAttribute("aria-label", "بحث");
      on(b, "click", function () { showView("search"); });
      var anchor = h.after ? view.querySelector(h.after) : null;
      if (anchor && anchor.parentNode === view) view.insertBefore(b, anchor.nextSibling);
      else view.insertBefore(b, view.firstChild);
    });
  }
  function quranReading() {
    var rd = $("readerView");
    var v = $("view-quran");
    return !!((rd && rd.style.display !== "none") || (v && v.classList.contains("reading")));
  }
  /* البحث ثابت فوق — الكلاس جاي من مسار ١ (design-system.css)، ولو لسه مش موجود مش بيحصل حاجة */
  function stickyHome() {
    var bars = all("[data-hn-search]");
    var home = $("homeSearchBtn");
    if (home && bars.indexOf(home) < 0) bars.push(home);
    bars.forEach(function (b) {
      if (b.className.indexOf("hsearch-stick") < 0) b.className += " hsearch-stick";
    });
    guardTopEdge(bars);
  }
  /* شريط «مفيش نت» (#offbar) قاعد فوق بـ z-index 95 وظلّه بينزل على أول ~34px من الصفحة حتى
     وهو مسحوب بره الشاشة، فبيتقصّ على شريط البحث لما يلتصق. البار مش قادر يغطّيه برفع z-index
     لأن #view-home عليها transform (stacking context)، فبنخفي الشريط وظلّه وقت ما بار البحث
     لاصق فوق بس، وأول ما الشريط يظهر (.on) أو البار يرجع مكانه بنرجّع كل حاجة زي ما كانت. */
  function guardTopEdge(bars) {
    var off = $("offbar");
    if (!off || !bars.length) return;
    var sync = function () {
      var shown = !!(off.classList && off.classList.contains("on"));
      var stuck = false;
      for (var i = 0; i < bars.length; i++) {
        var r = bars[i].getBoundingClientRect();
        if (r.height > 0 && r.top <= 0.5 && r.bottom > 0) { stuck = true; break; }
      }
      var v = (!shown && stuck) ? "hidden" : "";
      if (off.style.visibility !== v) off.style.visibility = v;
    };
    sync();
    on(window, "scroll", sync, { passive: true });
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(off, { attributes: true, attributeFilter: ["class"] });
    }
  }
  function paintSearch() {
    var kids = document.documentElement.classList.contains("kids-on");
    var focus = document.body.classList.contains("m22-focus");
    var reading = quranReading();
    all("[data-hn-search]").forEach(function (b) {
      var inQuran = b.closest ? !!b.closest("#view-quran") : false;
      var hide = kids || focus || (inQuran && reading);
      var want = hide ? "none" : "";
      if (b.style.display !== want) b.style.display = want;
    });
  }
  function watchSearch() {
    if (!window.MutationObserver) return;
    var obs = new MutationObserver(paintSearch);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    var rd = $("readerView");
    if (rd) obs.observe(rd, { attributes: true, attributeFilter: ["style", "class"] });
    paintSearch();
  }

  /* ==========================================================================
     تشغيل
     ========================================================================== */
  function init() {
    buildNav();
    bindHomeBrand();
    orderHome();
    bindResumeWatch();
    hookPlays();
    renderMost();
    addSearchBars();
    stickyHome();
    watchSearch();
    bindMore();
    watchViews();
    loadAdhkar(function (obj) { ADH = obj; renderDhikr(); });
    /* إعادة ترتيب بعد أي كارت بيتحط متأخر (زي آية اليوم) */
    var tries = 0;
    var t = setInterval(function () {
      orderHome();
      if (++tries > 12) clearInterval(t);
    }, 500);
    orderHome();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
