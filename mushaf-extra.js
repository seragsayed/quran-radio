/* ================================================================
   mushaf-extra.js — المسار ٢٢: إضافات المصحف
   تطبيق إذاعة القرآن الكريم — ملف مستقل بيتحمّل من index.html بعد app.js
   الجسور مع app.js: window.QR فقط (openSurah / surahName / showView / toast / state)
   مفيش أي تعديل في app.js ولا في vf.js ولا في شكل صفحة المصحف نفسها.

   البنود:
    ٢٢-١  آية عشوائية
    ٢٢-٢  آخر ٥ آيات قرأتها (قايمة في «المزيد»، محفوظة محليًا)
    ٢٢-٣  وضع التركيز (يخفي كل حاجة إلا صفحة المصحف)
    ٢٢-٤  مسبحة (العدّاد محفوظ)
    ٢٢-٥  مشاركة الصفحة كصورة
   الأربعة الأول/الرابع/الخامس بيتفتحوا من زرار «أدوات» جوه شريط أدوات
   الصفحة الموجود — مفيش صف جديد، ومقاس صفحة المصحف مبيتغيرش.

   نص القرآن كله بيتقرا من quran/text/uthmani.json و quran/qcf — مفيش آية
   مكتوبة بإيد هنا، ولا حتى جزء منها.
   ================================================================ */
(function () {
  "use strict";

  var QR = window.QR || {};
  var K_RECENT = "qr22_recent";     /* آخر ٥ آيات */
  var K_TASBIH = "qr22_tasbih";     /* عدّاد المسبحة */

  /* ---------------- أدوات صغيرة ---------------- */
  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function num(n) { return String(n); }          /* كل الأرقام لاتينية */
  function toast(m) { try { if (QR.toast) QR.toast(m); } catch (e) { } }
  function readJSON(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return (v === null || v === undefined) ? d : v; }
    catch (e) { return d; }
  }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function appState() { try { return QR.state() || {}; } catch (e) { return {}; } }
  function sName(n) {
    try { var t = QR.surahName(+n); if (t) return t.indexOf("سورة") === 0 ? t : "سورة " + t; } catch (e) { }
    return "سورة " + num(n);
  }
  function relTime(ts) {
    if (!ts) return "";
    var m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return "دلوقتي";
    if (m < 60) return "من " + num(m) + " دقيقة";
    var h = Math.floor(m / 60);
    if (h < 24) return "من " + num(h) + " ساعة";
    var d = Math.floor(h / 24);
    if (d === 1) return "امبارح";
    if (d < 30) return "من " + num(d) + " يوم";
    return "";
  }

  /* ---------------- نص المصحف (نفس ملف التطبيق) ---------------- */
  var TEXT = null, TEXT_WAIT = [], TEXT_ASKED = false, TOTAL = 0, CUM = [];
  function loadText(cb) {
    if (TEXT) { cb(TEXT); return; }
    TEXT_WAIT.push(cb);
    if (TEXT_ASKED) return;
    TEXT_ASKED = true;
    fetch("quran/text/uthmani.json").then(function (r) { return r.json(); }).then(function (j) {
      TEXT = (j && j.surahs) ? j.surahs : {};
      TOTAL = 0; CUM = [];
      for (var s = 1; s <= 114; s++) {
        var vs = TEXT[s] && TEXT[s].verses;
        if (!vs || !vs.length) continue;
        CUM.push({ s: s, start: TOTAL, n: vs.length });
        TOTAL += vs.length;
      }
      TEXT_ASKED = false;
      var w = TEXT_WAIT; TEXT_WAIT = [];
      w.forEach(function (f) { try { f(TEXT); } catch (e) { } });
    }).catch(function () {
      TEXT_ASKED = false;
      var w = TEXT_WAIT; TEXT_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }
  function verseOf(key) {
    var p = String(key || "0:0").split(":"), s = +p[0], a = +p[1];
    var vs = TEXT && TEXT[s] && TEXT[s].verses;
    if (!vs) return "";
    for (var i = 0; i < vs.length; i++) {
      var n = +String(vs[i].verse_key || "").split(":")[1] || (i + 1);
      if (n === a) return String(vs[i].text_uthmani || "").replace(/^\uFEFF/, "");
    }
    return "";
  }
  function ayahCountOf(s) {
    var vs = TEXT && TEXT[s] && TEXT[s].verses;
    return vs ? vs.length : 0;
  }

  /* ---------------- بدايات الصفحات (عشان نعرف أول آية في كل صفحة) ---------------- */
  var PAGES = null, PAGES_WAIT = [], PAGES_ASKED = false;
  function loadPages(cb) {
    if (PAGES) { cb(PAGES); return; }
    PAGES_WAIT.push(cb);
    if (PAGES_ASKED) return;
    PAGES_ASKED = true;
    fetch("quran/pages.json").then(function (r) { return r.json(); }).then(function (j) {
      PAGES = (j && j.starts) ? j.starts : [];
      PAGES_ASKED = false;
      var w = PAGES_WAIT; PAGES_WAIT = [];
      w.forEach(function (f) { try { f(PAGES); } catch (e) { } });
    }).catch(function () {
      PAGES_ASKED = false;
      var w = PAGES_WAIT; PAGES_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }

  /* ================================================================
     ٢٢-٢) آخر ٥ آيات قرأتها
     ================================================================ */
  function recentList() {
    var l = readJSON(K_RECENT, []);
    if (!Array.isArray(l)) return [];
    return l.filter(function (e) { return e && /^\d+:\d+$/.test(String(e.k || "")); }).slice(0, 5);
  }
  /* remember: بنسجّل الآية ونرفعها لفوق. لو كانت آخر حاجة مسجّلة هي أول آية
     في نفس الصفحة اللي المستخدم لمس آية فيها، بنشيلها عشان القايمة متتكررش. */
  function remember(key, replaceKey) {
    if (!/^\d+:\d+$/.test(String(key || ""))) return;
    var pg = pageOfAyah(key);
    var list = recentList();
    if (replaceKey && list.length && list[0].k === replaceKey && replaceKey !== key) list.shift();
    list = list.filter(function (e) { return e.k !== key; });
    list.unshift({ k: key, ts: Date.now(), p: pg });
    if (list.length > 5) list.length = 5;
    writeJSON(K_RECENT, list);
    renderRecent();
  }

  /* صفحة الآية من بدايات الصفحات (نفس quran/pages.json) */
  function pageOfAyah(key) {
    if (!PAGES || !PAGES.length) return 0;
    var p = String(key).split(":"), s = +p[0], a = +p[1];
    var lo = 0, hi = PAGES.length - 1, best = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, st = PAGES[mid];
      if (st[0] < s || (st[0] === s && st[1] <= a)) { best = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    return best + 1;
  }

  var lastPage = 0, curPageStart = "";
  function pageWatch() {
    var st = appState();
    var p = Number(st.page) || 0;
    if (!p || p === lastPage) return;
    lastPage = p;
    loadPages(function (starts) {
      var s = starts && starts[p - 1];
      if (!s) return;
      curPageStart = s[0] + ":" + s[1];
      /* لو آخر آية مسجّلة على نفس الصفحة (المستخدم دخلها بضغطة على آية)،
         مش بنسجّل بداية الصفحة — الآية الأدق هي اللي تفضل فوق. */
      var top = recentList()[0];
      if (top && Number(top.p) === p) return;
      remember(curPageStart, "");
    });
  }

  var recentView = null;
  function buildRecentView() {
    if (recentView) return;
    var v = mk("div", "view"); v.id = "view-recent";
    var head = mk("div", "vhead");
    head.innerHTML = '<button class="vback" id="m22RecentBack" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><b>آخر ٥ آيات</b><span class="vsp"></span>';
    v.appendChild(head);
    var hero = mk("div", "s-hero");
    hero.innerHTML = '<h2>آخر ٥ آيات قرأتها</h2><p>بتتسجّل محليًا على الجهاز أول ما تفتح صفحة أو تلمس آية. اضغط على أي آية تفتحها في المصحف.</p>';
    v.appendChild(hero);
    var list = mk("div"); list.id = "m22RecentList";
    v.appendChild(list);
    document.querySelector(".wrap").appendChild(v);
    recentView = v;
    if ($("m22RecentBack")) $("m22RecentBack").addEventListener("click", function () { go("more"); });
    loadText(function () { renderRecent(); });
    renderRecent();
  }
  function renderRecent() {
    var list = $("m22RecentList");
    if (!list) return;
    var items = recentList();
    list.innerHTML = "";
    if (!items.length) {
      list.appendChild(mk("div", "m22-empty", "لسه مفيش آيات مسجّلة. افتح المصحف واقرا صفحة، وهتلاقيها هنا."));
      return;
    }
    items.forEach(function (it) {
      var p = it.k.split(":"), s = +p[0], a = +p[1];
      var b = mk("button", "m22-row");
      b.type = "button";
      b.setAttribute("aria-label", sName(s) + " — آية " + num(a));
      var rh = mk("div", "m22-rh");
      var t = mk("b", null, sName(s) + " · آية " + num(a));
      rh.appendChild(t);
      var ts = relTime(it.ts);
      if (ts) rh.appendChild(mk("span", "m22-rs", ts));
      b.appendChild(rh);
      var tx = mk("div", "m22-rx", verseOf(it.k) || "…");
      b.appendChild(tx);
      b.addEventListener("click", function () { openAyah(s, a); });
      list.appendChild(b);
    });
  }

  /* ================================================================
     ٢٢-١) آية عشوائية
     ================================================================ */
  /* الآية اللي اتقفز ليها بتتعلم بإطار (نفس تعليم التطبيق للآية الحالية) */
  function markAyah(key, tries) {
    var host = $("qtext");
    var els = host ? host.querySelectorAll('[data-ayah="' + key + '"]') : [];
    if (els.length) {
      for (var i = 0; i < els.length; i++) els[i].classList.add("cur");
      return;
    }
    if ((tries || 0) > 24) return;
    setTimeout(function () { markAyah(key, (tries || 0) + 1); }, 120);
  }
  function openAyah(s, a) {
    var key = s + ":" + a;
    try {
      if (QR.openSurah) QR.openSurah(s, a);
      remember(key, curPageStart);
      markAyah(key, 0);
      /* الصفحة بتترسم وورا app.js فيه sizePage متأخر بيقيس بنسبة ١.٦٢ ويسيب
         الصفحة أقصر من مقاسها — رجة resize بتخلي طبقة الوفاء تعيد ضبطها
         على نسبتها ١.٨٩ زي أي صفحة بتتفتح عادي. */
      setTimeout(function () {
        try { window.dispatchEvent(new Event("resize")); } catch (e) { }
      }, 650);
    } catch (e) { toast("مقدرتش أفتح الآية"); }
  }
  function randomAyah() {
    loadText(function (t) {
      if (!t || !TOTAL) { toast("نص المصحف لسه بيتحمّل — جرّب تاني"); return; }
      var idx = Math.floor(Math.random() * TOTAL);
      var pick = null;
      for (var i = 0; i < CUM.length; i++) {
        if (idx >= CUM[i].start && idx < CUM[i].start + CUM[i].n) { pick = CUM[i]; break; }
      }
      if (!pick) return;
      var s = pick.s, a = idx - pick.start + 1;
      openAyah(s, a);
      toast(sName(s) + " · آية " + num(a));
    });
  }

  /* ================================================================
     ٢٢-٣) وضع التركيز
     ================================================================ */
  function focusOn() {
    var st = appState();
    if (!st.page) { toast("افتح صفحة من المصحف الأول"); return; }
    document.body.classList.add("m22-focus");
    toast("وضع التركيز — زرار ✕ فوق للخروج");
  }
  function focusOff() { document.body.classList.remove("m22-focus"); }
  function focusToggle() {
    if (document.body.classList.contains("m22-focus")) focusOff();
    else focusOn();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.body.classList.contains("m22-focus")) focusOff();
  });

  /* ================================================================
     شيت عام (مسبحة / مشاركة الصفحة)
     ================================================================ */
  var back = null, sheet = null, sheetOnClose = null;
  function sheetEl() {
    if (sheet) return sheet;
    back = mk("div", "m22-back");
    back.addEventListener("click", closeSheet);
    sheet = mk("div", "m22-sheet");
    document.body.appendChild(back);
    document.body.appendChild(sheet);
    return sheet;
  }
  function openSheet(title, build) {
    var el = sheetEl();
    sheetOnClose = null;
    el.innerHTML = "";
    var hd = mk("div", "m22-hd");
    hd.appendChild(mk("b", null, title));
    var x = mk("button", "m22-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", closeSheet);
    hd.appendChild(x);
    el.appendChild(hd);
    var body = mk("div", "m22-body");
    el.appendChild(body);
    build(body);
    back.classList.add("on");
    el.classList.add("on");
  }
  function closeSheet() {
    if (back) back.classList.remove("on");
    if (sheet) sheet.classList.remove("on");
    var f = sheetOnClose; sheetOnClose = null;
    if (f) { try { f(); } catch (e) { } }
  }

  /* ================================================================
     ٢٢-٤) المسبحة
     ================================================================ */
  function tasbihGet() {
    var v = readJSON(K_TASBIH, null);
    var n = v && typeof v.n === "number" ? v.n : 0;
    return { n: Math.max(0, Math.floor(n)) };
  }
  function tasbihSet(n) { writeJSON(K_TASBIH, { n: Math.max(0, Math.floor(n)) }); }

  function openTasbih() {
    openSheet("مسبحة", function (body) {
      var count = tasbihGet().n;
      var big = mk("button", "m22-count");
      big.type = "button";
      big.setAttribute("aria-label", "عدّ التسبيح");
      var nEl = mk("b", null, num(count));
      var hint = mk("span", null, "اضغط للتسبيح");
      big.appendChild(nEl);
      big.appendChild(hint);
      var saveT = null;
      function paint() { nEl.textContent = num(count); }
      big.addEventListener("click", function () {
        count++;
        paint();
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { }
        clearTimeout(saveT);
        saveT = setTimeout(function () { tasbihSet(count); }, 250);
      });
      body.appendChild(big);

      var row = mk("div", "m22-btnrow");
      var reset = mk("button", "m22-btn", "تصفير");
      reset.type = "button";
      reset.addEventListener("click", function () {
        count = 0;
        paint();
        tasbihSet(0);
        toast("العدّاد اتصفّر");
      });
      row.appendChild(reset);
      body.appendChild(row);
      body.appendChild(mk("div", "m22-note", "العدد محفوظ على الجهاز — بيفضل زي ما هو لما تقفل التطبيق وتفتحه تاني."));

      /* الحفظ عند القفل: مستمع واحد بيتشال مع الشيت — مش مستمع لكل فتحة */
      var onHide = function () { if (document.visibilityState === "hidden") { clearTimeout(saveT); tasbihSet(count); } };
      document.addEventListener("visibilitychange", onHide);
      sheetOnClose = function () {
        clearTimeout(saveT);
        tasbihSet(count);
        document.removeEventListener("visibilitychange", onHide);
      };
    });
  }

  /* ================================================================
     ٢٢-٥) مشاركة الصفحة كصورة
     ================================================================ */
  var FONT_SEEN = {};
  function pad3(n) { return ("000" + n).slice(-3); }
  function ensureFont(name) {
    if (!name) return Promise.resolve(false);
    if (FONT_SEEN[name]) return FONT_SEEN[name];
    var file = name === "QCF4_QBSML" ? "QCF4_QBSML.woff2" : name + "_W.woff2";
    var st = document.createElement("style");
    st.textContent = '@font-face{font-family:"' + name + '";src:url("fonts/qcf/' + file + '") format("woff2");font-display:block;}';
    document.head.appendChild(st);
    var p;
    try { p = document.fonts.load('80px "' + name + '"', "\u0627"); } catch (e) { p = Promise.resolve(); }
    FONT_SEEN[name] = p.then(function () { return true; }, function () { return false; });
    return FONT_SEEN[name];
  }
  function cssVar(name) {
    return (getComputedStyle(document.documentElement).getPropertyValue(name) || "").trim();
  }
  function cardPaper() {
    var c = document.querySelector("#readerView > .card") || document.querySelector("#qtext .vf-frame");
    var col = c ? getComputedStyle(c).backgroundColor : "";
    if (!col || col === "rgba(0, 0, 0, 0)" || col === "transparent") col = cssVar("--bg");
    return col || "#fbf7ee";
  }
  function pageInk() {
    var el = document.querySelector("#qtext .qrun") || document.querySelector("#qtext .mline");
    var col = el ? getComputedStyle(el).color : "";
    return col || cssVar("--text");
  }
  function wordWidth(g, w, F) {
    g.font = F.toFixed(2) + 'px "' + w.font + '", serif';
    return g.measureText(w.char || "").width;
  }
  function lineWidth(g, ln, F) {
    var t = 0, ws = ln.words || [];
    for (var i = 0; i < ws.length; i++) t += wordWidth(g, ws[i], F);
    return t;
  }

  /* صفحة المصحف كصورة: نفس جليفات خط الصفحة اللي في quran/qcf، بنرسمها على
     كانفاس بنفس نسبة الصفحة ١.٨٩ — مفيش نص مكتوب بإيد. */
  function drawPage(d) {
    var lines = d.lines || [];
    var W = 1080, H = Math.round(W * 1.89);
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var g = cv.getContext("2d");
    var paper = cardPaper(), ink = pageInk(), gold = cssVar("--gold"), muted = cssVar("--muted");

    g.fillStyle = paper; g.fillRect(0, 0, W, H);

    var padX = 62, padT = 52, padB = 40;
    var innerW = W - padX * 2;

    /* اسم السورة اللي في ترويسة الصفحة: آخر سورة بتبدأ فيها (زي ما التطبيق بيعمل) */
    var sNo = (d.surahs && d.surahs[0] && d.surahs[0].id) || 1;
    for (var li = lines.length - 1; li >= 0; li--) {
      var lw = lines[li].words || [];
      for (var wi = 0; wi < lw.length; wi++) {
        if (lw[wi].type === "surah_header" && lw[wi].sura) { sNo = lw[wi].sura; li = -1; break; }
      }
    }
    var title = "";
    (d.surahs || []).forEach(function (s) { if (Number(s.id) === Number(sNo)) title = s.name_arabic || s.name || ""; });
    if (!title) {
      try { title = QR.surahName(Number(sNo)) || ""; } catch (e) { }
    }

    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '600 33px Cairo, "Segoe UI", sans-serif';
    if (title) g.fillText(title, W / 2, padT + 24);

    g.strokeStyle = gold; g.globalAlpha = 0.45; g.lineWidth = 2;
    g.beginPath(); g.moveTo(padX, padT + 54); g.lineTo(W - padX, padT + 54); g.stroke();
    g.globalAlpha = 1;

    var top = padT + 92, bot = H - padB - 44;
    var pitch = (bot - top) / 15;                 /* إيقاع ١٥ سطر مطبوع زي صفحة المصحف */
    var y0 = top;                                 /* الصفحة القصيرة تبدأ من فوق زي المطبوع */

    /* مقاس خط واحد للصفحة كلها: أوسع سطر هو اللي بيحدده */
    var F = pitch * 0.5;
    var widest = 0;
    lines.forEach(function (ln) {
      var w = lineWidth(g, ln, F);
      if (w > widest) widest = w;
    });
    if (widest > innerW) F = F * (innerW / widest);

    /* قياس جليف واحد (شريط السورة / البسملة) وتظبيطه عشان يدخل في سطره */
    function glyphFit(w, maxW, maxH) {
      var F0 = 100;
      g.font = F0 + 'px "' + w.font + '", serif';
      var m = g.measureText(w.char || "");
      var bw = m.width || 1;
      var bh = (m.actualBoundingBoxAscent || F0 * 0.72) + (m.actualBoundingBoxDescent || F0 * 0.24);
      if (bh < 1) bh = F0 * 0.96;
      return Math.max(6, Math.min(F0 * maxW / bw, F0 * maxH / bh));
    }

    lines.forEach(function (ln, i) {
      var ws = ln.words || [];
      if (!ws.length) return;
      var rowTop = y0 + i * pitch;
      var cy = rowTop + pitch / 2;
      var isBand = ws.length === 1 && ws[0].type === "surah_header";
      var isBis = ws.length === 1 && ws[0].type === "bismillah";
      var k;

      if (isBand || isBis) {
        /* شريط السورة أو البسملة: جليف واحد بيتوسّط بمقاس يدخل في سطره */
        var Fg = isBand ? glyphFit(ws[0], innerW * 0.92, pitch * 0.60)
                        : glyphFit(ws[0], innerW * 0.58, pitch * 0.48);
        var wg = wordWidth(g, ws[0], Fg);
        g.fillStyle = ink;
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.font = Fg.toFixed(2) + 'px "' + ws[0].font + '", serif';
        g.fillText(ws[0].char || "", (W - wg) / 2, cy + (isBis ? pitch * 0.04 : 0));
        return;
      }

      /* سطر عادي: بيتبرّر من حد الصفحة ليمينه للحد الشمال زي المطبوع */
      var widths = ws.map(function (w) { return wordWidth(g, w, F); });
      var total = widths.reduce(function (a, b) { return a + b; }, 0);
      var gaps = ws.length - 1;
      var extra = innerW - total;
      var gap = 0;
      if (gaps > 0 && extra > 0 && extra <= innerW * 0.14) gap = extra / gaps;
      var x = (W + total) / 2;                    /* السطر القصير بيتوسّط */
      if (gap > 0) x = W - padX;                  /* الطويل بيتمدد للحدين */
      g.fillStyle = ink;
      g.textAlign = "left";
      g.textBaseline = "middle";
      for (k = 0; k < ws.length; k++) {
        x -= widths[k];
        g.font = F.toFixed(2) + 'px "' + ws[k].font + '", serif';
        g.fillText(ws[k].char || "", x, cy);
        x -= gap;
      }
    });

    /* رقم الصفحة تحت */
    g.fillStyle = gold;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '600 25px Cairo, "Segoe UI", sans-serif';
    g.fillText(num(d.page), W / 2, H - padB - 12);

    return cv;
  }

  var shotBlob = null, shotName = "";
  function downloadBlob(blob, name) {
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
    } catch (e) { toast("مقدرتش أحفظ الصورة"); }
  }
  function shareShot() {
    if (!shotBlob) { toast("الصورة لسه بتتجهّز"); return; }
    var file = null;
    try { file = new File([shotBlob], shotName, { type: "image/png" }); } catch (e) { }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch(function () { });
      return;
    }
    downloadBlob(shotBlob, shotName);
  }

  function openShot() {
    var st = appState();
    var pageNo = Number(st.page) || 0;
    if (!pageNo) { toast("افتح صفحة من المصحف الأول"); return; }
    shotBlob = null;
    shotName = "quran-page-" + num(pageNo) + ".png";
    openSheet("صفحة " + num(pageNo) + " كصورة", function (body) {
      var box = mk("div", "m22-shot");
      var loading = mk("div", "m22-load", "بيجهّز الصورة…");
      box.appendChild(loading);
      body.appendChild(box);
      var row = mk("div", "m22-btnrow");
      var bShare = mk("button", "m22-btn gold", "مشاركة");
      bShare.type = "button"; bShare.disabled = true;
      var bSave = mk("button", "m22-btn", "تنزيل");
      bSave.type = "button"; bSave.disabled = true;
      row.appendChild(bShare); row.appendChild(bSave);
      body.appendChild(row);
      body.appendChild(mk("div", "m22-note", "صورة نضيفة للصفحة نفسها بنفس خط المصحف، من غير أي زراير أو واجهة."));

      bShare.addEventListener("click", shareShot);
      bSave.addEventListener("click", function () {
        if (!shotBlob) { toast("الصورة لسه بتتجهّز"); return; }
        downloadBlob(shotBlob, shotName);
      });

      fetch("quran/qcf/" + pad3(pageNo) + ".json", { cache: "force-cache" })
        .then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
        .then(function (d) {
          var fonts = {};
          (d.lines || []).forEach(function (ln) {
            (ln.words || []).forEach(function (w) { if (w.font) fonts[w.font] = 1; });
          });
          return Promise.all(Object.keys(fonts).map(ensureFont)).then(function () {
            var cv = drawPage(d);
            var img = mk("img");
            img.alt = "صفحة " + num(pageNo) + " من المصحف";
            box.innerHTML = "";
            box.appendChild(img);
            img.src = cv.toDataURL("image/png");
            cv.toBlob(function (b) {
              if (!b) { toast("مقدرتش أجهّز الصورة"); return; }
              shotBlob = b;
              bShare.disabled = false;
              bSave.disabled = false;
            }, "image/png");
          });
        })
        .catch(function () {
          box.innerHTML = "";
          box.appendChild(mk("div", "m22-load", "مقدرتش أجهّز صورة الصفحة. اتأكد إن النت شغال وجرّب تاني."));
        });
    });
  }

  /* ================================================================
     التركيب في الواجهة
     ================================================================ */
  function go(view) { try { if (QR.showView) QR.showView(view); } catch (e) { } }

  var IC_RAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 4.5h4v4"/><path d="M20.5 4.5 13 12"/><path d="M16.5 19.5h4v-4"/><path d="M20.5 19.5 4.5 4.5"/><path d="M4.5 19.5 9 15"/></svg>';
  var IC_BEADS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.6" r="1.7"/><circle cx="18.4" cy="8.2" r="1.7"/><circle cx="18.4" cy="15.8" r="1.7"/><circle cx="12" cy="19.4" r="1.7"/><circle cx="5.6" cy="15.8" r="1.7"/><circle cx="5.6" cy="8.2" r="1.7"/><circle cx="12" cy="12" r="1.5"/></svg>';
  var IC_FOCUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/></svg>';
  var IC_SHOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="5.4" width="16.8" height="13.2" rx="2.4"/><circle cx="12" cy="12" r="3.1"/><path d="M8.2 5.4 9.6 3.8h4.8l1.4 1.6"/></svg>';
  var IC_TOOLS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2.1"/><path d="M4 12h3"/><path d="M11 12h9"/><circle cx="9" cy="12" r="2.1"/><path d="M4 17h9"/><path d="M17 17h3"/><circle cx="15" cy="17" r="2.1"/></svg>';

  /* ---------- شيت «أدوات المصحف»: الأربعة في قايمة واحدة ---------- */
  function toolRow(body, icon, label, hint, fn) {
    var b = mk("button", "m22-tool");
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.innerHTML = icon + '<span class="m22-tl">' + label +
      (hint ? '<i>' + hint + '</i>' : '') + '</span><span class="m22-chev">‹</span>';
    b.addEventListener("click", function () { fn(); });
    body.appendChild(b);
  }
  function openTools() {
    openSheet("أدوات المصحف", function (body) {
      toolRow(body, IC_RAND, "آية عشوائية", "تفتح آية من أي مكان في المصحف", function () { closeSheet(); randomAyah(); });
      toolRow(body, IC_BEADS, "مسبحة", "عدّاد تسبيح محفوظ على الجهاز", function () { openTasbih(); });
      toolRow(body, IC_FOCUS, "وضع التركيز", "مفيش حاجة على الشاشة غير الصفحة", function () { closeSheet(); focusOn(); });
      toolRow(body, IC_SHOT, "مشاركة الصفحة كصورة", "صورة نضيفة للصفحة الحالية", function () { openShot(); });
    });
  }

  /* زرار واحد جوه شريط أدوات الصفحة الموجود — مفيش صف جديد ومفيش أي تغيير
     في المساحة المتاحة لصفحة المصحف. */
  function mountToolbar() {
    var row = $("fFabs");
    if (!row || $("m22Tools")) return;
    var b = mk("button", "f-fab");
    b.type = "button";
    b.id = "m22Tools";
    b.setAttribute("aria-label", "أدوات المصحف");
    b.innerHTML = IC_TOOLS + "<span>أدوات</span>";
    b.addEventListener("click", function (e) { e.preventDefault(); openTools(); });
    row.appendChild(b);
  }
  function placeToolsBtn() {
    var row = $("fFabs"), b = $("m22Tools");
    if (!row || !b) return;
    if (row.lastElementChild !== b) row.appendChild(b);
  }

  function mountExit() {
    if ($("m22Exit")) return;
    var b = mk("button", "m22-exit", "✕");
    b.id = "m22Exit";
    b.type = "button";
    b.setAttribute("aria-label", "خروج من وضع التركيز");
    b.addEventListener("click", focusOff);
    document.body.appendChild(b);
  }

  function mountMoreEntry() {
    var list = document.querySelector("#view-more .morelist");
    if (!list || list.querySelector('[data-m22="recent"]')) return;
    var b = mk("button");
    b.type = "button";
    b.setAttribute("data-m22", "recent");
    b.innerHTML = "آخر ٥ آيات" + '<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    b.addEventListener("click", function () { buildRecentView(); go("recent"); });
    var settings = list.querySelector('[data-view="settings"]');
    if (settings) list.insertBefore(b, settings);
    else list.appendChild(b);
  }

  /* ---------------- تشغيل ---------------- */
  function boot() {
    mountToolbar();
    [300, 900, 1800, 3000].forEach(function (t) { setTimeout(placeToolsBtn, t); });
    mountExit();
    mountMoreEntry();
    loadPages(function () { pageWatch(); });
    loadText(function () { });
    setInterval(pageWatch, 900);

    /* لمسة على آية = تسجيلها في آخر ٥ آيات */
    var qt = $("qtext");
    if (qt) {
      qt.addEventListener("click", function (e) {
        var el = e.target && e.target.closest ? e.target.closest("[data-ayah]") : null;
        if (!el) return;
        var k = el.getAttribute("data-ayah");
        if (k) remember(k, curPageStart);
      }, true);
    }
    /* أي صفحة جديدة تترسم = نحدّث آخر موضع */
    if (window.MutationObserver && qt) {
      new MutationObserver(function () { setTimeout(pageWatch, 60); }).observe(qt, { childList: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
