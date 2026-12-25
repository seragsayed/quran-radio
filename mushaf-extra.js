/* ================================================================
   mushaf-extra.js — المسار ٢٢: إضافات المصحف
   تطبيق إذاعة القرآن الكريم — ملف مستقل بيتحمّل من index.html بعد app.js
   الجسور مع app.js: window.QR فقط (openSurah / surahName / showView / toast / state)
   مفيش أي تعديل في app.js ولا في vf.js ولا في شكل صفحة المصحف نفسها.

   البنود (كلها من زرار «أدوات» جوه شريط أدوات الصفحة الموجود):
    ٢٢-١  آية عشوائية
    ٢٢-٣  وضع التركيز (يخفي كل حاجة إلا صفحة المصحف)
    ٢٢-٥  مشاركة الصفحة كصورة

   المسبحة وآخر ٥ آيات مسار ٢٣ هما اللي ماسكينهم — مش موجودين هنا عمدًا
   عشان مايبقاش فيه عدّادين ولا صفين متكررين.

   نص القرآن كله بيتقرا من quran/text/uthmani.json و quran/qcf — مفيش آية
   مكتوبة بإيد هنا، ولا حتى جزء منها. مفيش أي لون مكتوب بالكود: كل الألوان
   من متغيرات التطبيق (وهوية التيل بتغيّرها من teal-identity.css).
   ================================================================ */
(function () {
  "use strict";

  var QR = window.QR || {};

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
  function appState() { try { return QR.state() || {}; } catch (e) { return {}; } }
  function sName(n) {
    try { var t = QR.surahName(+n); if (t) return t.indexOf("سورة") === 0 ? t : "سورة " + t; } catch (e) { }
    return "سورة " + num(n);
  }
  function go(view) { try { if (QR.showView) QR.showView(view); } catch (e) { } }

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
     شيت عام (أدوات المصحف / المسبحة / مشاركة الصفحة)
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
  /* لون الورق والحبر من الثيم الحالي نفسه — مفيش لون مكتوب هنا */
  function cardPaper() {
    var c = document.querySelector("#readerView > .card") || document.querySelector("#qtext .vf-frame");
    var col = c ? getComputedStyle(c).backgroundColor : "";
    if (!col || col === "rgba(0, 0, 0, 0)" || col === "transparent") col = cssVar("--card2") || cssVar("--bg") || "white";
    return col;
  }
  function pageInk() {
    var el = document.querySelector("#qtext .qrun") || document.querySelector("#qtext .mline");
    var col = el ? getComputedStyle(el).color : "";
    return col || cssVar("--text") || "black";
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
     م٢٤-أ) تنسيق الصفحة القصيرة (الفاتحة وأول البقرة)
     المطبوع: كل الصفحات بمقاس خط واحد وبإيقاع ١٥ سطر، والصفحة القصيرة
     كتلتها بتتوسّط رأسيًا وسطورها بتتوسّط أفقيًا — مش بتتمدّد لحد الحدين.
     vf.js بيحسب المقاس من عدد سطور الصفحة نفسها (٨ سطور = خط أكبر وإيقاع
     أوسع)، فالصفحة القصيرة كانت بتطلع خط أكبر ومسافات أوسع من المطبوع.
     بنعيد الحساب هنا بعد vf.js بنفس أرقامه: المقاس على شبكة ١٥ سطر،
     والإيقاع ch/15، والكتلة متوسّطة. مقاس الصفحة نفسه ما بيتغيّرش.
     ================================================================ */
  var GRID = 15;                       /* شبكة المصحف المطبوع: ١٥ سطر */
  var LH = 2.32;                       /* ارتفاع السطر = ٢٫٣٢ × الخط (ثابت vf.js) */
  var lastKey = "";

  function pageEl() {
    var host = $("qtext");
    if (!host) return null;
    var pg = host.querySelector(".mpage.mlines.qcf");
    if (!pg || !pg.getClientRects().length) return null;
    if (!pg.style.width || !pg.style.height) return null;   /* vf.js لسه ما حسبش */
    return { host: host, pg: pg };
  }

  function isSparse(pg) {
    var rows = parseInt(pg.getAttribute("data-rows"), 10) || GRID;
    return rows < GRID;
  }

  /* بسملة السطر المستقل: في المطبوع أكبر من خط الآيات وبتاخد ~٧٠٪ من عرض النص،
     وعندنا كانت بتترسم بمقاس أصغر من الآيات (٠٫٨ × --qsize). بنظبط مقاس الجليف
     نفسه على نسبة من عرض الصفحة — مش بنكتب أي حرف. */
  var BASMALA_PCT = 0.72;
  function sizeBasmala(pg, cw) {
    var els = pg.querySelectorAll(".mline.hdr:not(.band)");
    for (var i = 0; i < els.length; i++) {
      var sp = els[i].querySelector(".qrun") || els[i];
      var cur = parseFloat(getComputedStyle(sp).fontSize) || 0;
      if (!cur) continue;
      var w = sp.getBoundingClientRect().width;
      if (!w || w < 1) continue;
      var fs = cur * (cw * BASMALA_PCT) / w;
      if (!isFinite(fs) || fs <= 0) continue;
      if (fs > cur * 3) fs = cur * 3;
      sp.style.fontSize = (Math.round(fs * 100) / 100) + "px";
    }
  }

  function relayoutSparse(o) {
    var pg = o.pg;
    var W = pg.offsetWidth, H = pg.offsetHeight;
    if (W < 100 || H < 100) return;
    var cs = getComputedStyle(pg);
    var cw = W - (parseFloat(cs.paddingLeft) || 0) * 2;
    if (cw < 80) return;

    /* مقاس الخط والإيقاع زي ما vf.js حسبهم (الصفحة القصيرة بتاخد ارتفاعها
       كله زي المطبوع) — بنشيل التمديد الأفقي بس، وكل سطر يتوسّط بحجمه. */
    var lines = [].slice.call(pg.querySelectorAll(".mline"));
    lines.forEach(function (l) {
      l.style.letterSpacing = "0px";
      l.style.wordSpacing = "0px";
      l.style.paddingLeft = "0px";
      l.style.paddingRight = "0px";
      if (/hdr|band/.test(l.className)) return;
      l.style.textAlign = "center";
      l.style.textAlignLast = "center";
      l.setAttribute("data-m24c", "1");
    });
    lastKey = "sparse";
    sizeBasmala(pg, cw);
  }

  function restoreSparse(o) {
    /* رجوع الصفحة العادية زي ما vf.js سابها: نشيل اللي حطيناه بس */
    var pg = o.pg;
    pg.style.alignContent = "";
    [].slice.call(pg.querySelectorAll('.mline[data-m24c]')).forEach(function (l) {
      l.style.textAlign = "";
      l.style.textAlignLast = "";
      l.removeAttribute("data-m24c");
    });
    lastKey = "";
  }

  /* بدون إطار: بنشيل الإطار والترويسة، وبنستخدم المساحة اللي فضلت في إن
     النص يكبّر لحد ما يلمس عرض الصفحة (نفس قيد vf.js: مش أكبر من العرض). */
  var nfPad = null;
  function relayoutNoFrame(o) {
    var host = o.host, pg = o.pg;
    var W = pg.offsetWidth, H = pg.offsetHeight;
    if (W < 100 || H < 100) return;
    var cs = getComputedStyle(pg);
    var padX = parseFloat(cs.paddingLeft) || 0;
    var padB = parseFloat(cs.paddingBottom) || 0;
    var cw = W - padX * 2;
    var padT = 6;
    var ch = H - padT - padB;
    if (cw < 80 || ch < 80) return;
    var rows = parseInt(pg.getAttribute("data-rows"), 10) || GRID;
    var lines = [].slice.call(pg.querySelectorAll(".mline"));
    if (!lines.length) return;

    /* الحشو في vf.css متعرّف من متغيّر بـ!important، فبنغيّر المتغيّر نفسه */
    if (nfPad === null) nfPad = pg.style.getPropertyValue("--vf-pt") || "";
    pg.style.setProperty("--vf-pt", padT + "px");

    /* قياس السطور الطبيعية عند ٢٤px (بعد تصفير أي تمديد) */
    lines.forEach(function (l) {
      l.style.letterSpacing = "0px";
      l.style.wordSpacing = "0px";
      l.style.paddingLeft = "0px";
      l.style.paddingRight = "0px";
    });
    host.style.setProperty("--qsize", "24px");
    void pg.offsetWidth;
    var maxNat = 0;
    lines.forEach(function (l) {
      if (/band/.test(l.className)) return;
      var ow = l.style.width;
      l.style.width = "max-content";
      var w = l.getBoundingClientRect().width;
      l.style.width = ow;
      if (w > maxNat) maxNat = w;
    });

    var fsW = maxNat > 0 ? 24 * (cw - 2) / maxNat : 24;
    var fs = Math.min(fsW, ch / (rows * LH));
    fs = Math.floor(fs * 100) / 100;
    if (fs < 9) fs = 9;
    host.style.setProperty("--qsize", fs + "px");

    var pitch = Math.round((ch / rows) * 100) / 100;
    pg.style.gridTemplateRows = "repeat(" + rows + "," + pitch + "px)";
    pg.style.setProperty("--mpitch", pitch + "px");
    pg.style.alignContent = "start";

    /* تبرير السطور على عرض الصفحة الجديد (نفس سقف vf.js) */
    lines.forEach(function (l) {
      if (/hdr|band/.test(l.className)) {
        l.style.textAlign = "center";
        l.style.textAlignLast = "center";
        l.style.letterSpacing = "0px";
        l.style.wordSpacing = "0px";
        return;
      }
      l.style.textAlign = "right";
      l.style.textAlignLast = "right";
      var n = (l.textContent || "").length;
      if (n < 2) return;
      var ls = 0;
      for (var k = 0; k < 8; k++) {
        var ow2 = l.style.width;
        l.style.width = "max-content";
        var w = l.getBoundingClientRect().width;
        l.style.width = ow2;
        var d = (cw - 1) - w;
        if (Math.abs(d) < 0.3) break;
        ls = Math.max(-1.2, ls + d / n);
        if (ls > 3.4) { ls = 3.4; }
        l.style.letterSpacing = ls.toFixed(3) + "px";
      }
      var ow3 = l.style.width;
      l.style.width = "max-content";
      var w2 = l.getBoundingClientRect().width;
      l.style.width = ow3;
      var d2 = (cw - 1) - w2;
      if (d2 > 0.5) {
        var sp = (l.textContent.match(/\s/g) || []).length || 1;
        l.style.wordSpacing = Math.min(9, d2 / sp).toFixed(3) + "px";
      }
    });
    lastKey = "noframe";
    sizeBasmala(pg, cw);
  }

  function refine() {
    var o = pageEl();
    if (!o) return;
    if (document.body.classList.contains("m24-noframe")) { relayoutNoFrame(o); return; }
    if (isSparse(o.pg)) relayoutSparse(o);
    else {
      if (lastKey) restoreSparse(o);
      /* الصفحات العادية: بس ضبط مقاس سطر البسملة على المطبوع */
      var pg = o.pg;
      var cs = getComputedStyle(pg);
      var cw = pg.offsetWidth - (parseFloat(cs.paddingLeft) || 0) * 2;
      if (cw > 80) sizeBasmala(pg, cw);
    }
  }
  function refineSafe() { try { refine(); } catch (e) { } }

  function hookLayout() {
    /* بعد أي إعادة حساب من vf.js (fitPage / sizePage) نعيد تنسيقنا */
    ["sizePage", "fitPage"].forEach(function (n) {
      var fn = window[n];
      if (typeof fn !== "function" || fn.__m24) return;
      var w = function () {
        var r = fn.apply(this, arguments);
        refineSafe();
        return r;
      };
      w.__m24 = 1;
      window[n] = w;
    });
    window.addEventListener("resize", function () { setTimeout(refineSafe, 180); });
    window.addEventListener("orientationchange", function () { setTimeout(refineSafe, 380); });
    var host = $("qtext");
    if (host && window.MutationObserver) {
      var t = 0;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(refineSafe, 260);      /* بعد ما vf.js يعيد الرسم */
      }).observe(host, { childList: true });
    }
    [80, 400, 1200, 2400].forEach(function (ms) { setTimeout(refineSafe, ms); });
    /* شبكة أمان: لو vf.js عاد وحسب من جديد، نرجّع تنسيقنا */
    var seen = "";
    setInterval(function () {
      var o = pageEl();
      if (!o) return;
      var q = o.host.style.getPropertyValue("--qsize");
      var rows = o.pg.getAttribute("data-rows") || "";
      var no = (o.pg.querySelector(".mpageno") || {}).textContent || "";
      var key = q + "|" + rows + "|" + o.pg.offsetWidth + "|" + no;
      if (key !== seen) { seen = key; refineSafe(); return; }
      if (document.body.classList.contains("m24-noframe")) {
        if (lastKey !== "noframe") refineSafe();
        return;
      }
      if (isSparse(o.pg)) {
        if (lastKey !== "sparse") refineSafe();
        return;
      }
      /* صفحة عادية: لو سطر البسملة لسه مامقاسش، نقيسه */
      var hdrs = o.pg.querySelectorAll(".mline.hdr:not(.band) .qrun");
      for (var i = 0; i < hdrs.length; i++) {
        if (!hdrs[i].style.fontSize) { refineSafe(); return; }
      }
    }, 400);
  }

  /* ================================================================
     م٢٤-ب) خيارات العرض: قراءة ليل · بدون إطار · علامات الوقف
     كلها بتتخزن في localStorage وبتتطبّق بعد الرسم (كلاس على body).
     مفيش أي لون جديد من عندي: قراءة ليل بتقرا توكنز --m24-night-bg /
     --m24-night-ink، ولو مش موجودين بترجع لمتغيرات التطبيق.
     ================================================================ */
  var PK = "m24_prefs_v1";
  function mprefs() { try { return JSON.parse(localStorage.getItem(PK) || "{}") || {}; } catch (e) { return {}; } }
  function mset(k, v) { var p = mprefs(); p[k] = v; try { localStorage.setItem(PK, JSON.stringify(p)); } catch (e) { } }

  function applyNight(on) {
    document.body.classList.toggle("m24-night", !!on);
    mset("night", !!on);
  }
  function applyNoFrame(on) {
    document.body.classList.toggle("m24-noframe", !!on);
    mset("noframe", !!on);
    var pg = document.querySelector("#qtext .mpage.mlines.qcf");
    if (pg) {
      if (nfPad !== null) { pg.style.setProperty("--vf-pt", nfPad || ""); nfPad = null; }
      lastKey = "";
      if (on) refineSafe();
      else { try { window.dispatchEvent(new Event("resize")); } catch (e) { } setTimeout(refineSafe, 200); }
    }
  }
  /* تحسين الخط: الصفحة كلها بتتكبّر/بتصغّر بنفس النسبة (مش الخط لوحده)،
     فالنسبة 1.889 والمحاذاة بيفضلوا زي ما هما، ومفيش قص لأن الحاوية بتتوسّع. */
  var ZOOMS = [0.92, 1, 1.1];
  function zoomIdx() {
    var z = Number(mprefs().zoom);
    if (!isFinite(z) || !z) return 1;
    for (var i = 0; i < ZOOMS.length; i++) if (Math.abs(ZOOMS[i] - z) < 0.001) return i;
    return 1;
  }
  function applyZoom(i) {
    i = Math.max(0, Math.min(ZOOMS.length - 1, i));
    var k = ZOOMS[i];
    mset("zoom", k);
    var host = $("qtext");
    if (!host) return;
    var card = host.closest ? host.closest("#readerView > .card") : null;
    if (k === 1) {
      host.style.transform = "";
      host.style.transformOrigin = "";
      if (card) { card.style.overflow = ""; card.style.overflowY = ""; }
    } else {
      host.style.transform = "scale(" + k + ")";
      host.style.transformOrigin = "top center";
      /* vf.js بيقيس getBoundingClientRect للصفحة كل ٤٠٠ms؛ مع التكبير بيرجع
         مقاس أكبر فيفكّر إن الصفحة خرجت عن المساحة ويصغّر الخط (ده اللي كان
         بيخلّي «أكبر» مكسبه صفر). بنخليه يقيس المقاس الأصلي قبل التكبير. */
      var pgz = host.querySelector(".mpage.mlines.qcf");
      if (pgz && !pgz.__m24rect) {
        pgz.__m24rect = pgz.getBoundingClientRect.bind(pgz);
        pgz.getBoundingClientRect = function () {
          var r = pgz.__m24rect();
          var kk = 1;
          var m = /scale\(([\d.]+)\)/.exec(host.style.transform || "");
          if (m) kk = parseFloat(m[1]) || 1;
          return { x: r.x, y: r.y, left: r.left, top: r.top,
                   width: r.width / kk, height: r.height / kk,
                   right: r.x + r.width, bottom: r.y + r.height };
        };
      }
      /* السكرول جوّه البطاقة: صندوق الصفحة نفسه ما بيتغيّرش، فمحرّك vf
         مش بيعيد حسابه أصغر (ده اللي كان بيخلّي «أكبر» مكسبه صفر) */
      if (card && k > 1) { card.style.overflow = "auto"; card.style.overflowY = "auto"; }
      else if (card) { card.style.overflow = ""; card.style.overflowY = ""; }
    }
    setTimeout(refineSafe, 60);
  }

  function applyNoWaqf(on) {
    document.body.classList.toggle("m24-nowaq", !!on);
    mset("nowaq", !!on);
    if (on) wrapWaqf();
  }

  /* علامات الوقف في الوضع النصي: بنلفّ العلامة في span ونخفيها بالكلاس.
     مفيش حرف بيتشال من النص — الإخفاء عرض بس، والنص زي ما هو في الملف. */
  var WQ = "\u06D6\u06D7\u06D8\u06D9\u06DA\u06DB\u06DC";
  var WQRE = new RegExp("[" + WQ + "]");
  function wrapWaqf() {
    var box = document.querySelector("#qtext .vf-tp");
    if (!box || !window.NodeFilter) return;
    var walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) { if (n.nodeValue && WQRE.test(n.nodeValue)) nodes.push(n); }
    nodes.forEach(function (t) {
      var txt = t.nodeValue, frag = document.createDocumentFragment();
      for (var i = 0; i < txt.length; i++) {
        var ch = txt.charAt(i);
        if (WQ.indexOf(ch) >= 0) {
          var sp = document.createElement("span");
          sp.className = "m24-wq";
          sp.textContent = ch;
          frag.appendChild(sp);
        } else {
          frag.appendChild(document.createTextNode(ch));
        }
      }
      if (t.parentNode) t.parentNode.replaceChild(frag, t);
    });
  }

  function loadPrefs() {
    var p = mprefs();
    if (p.zoom) setTimeout(function () { applyZoom(zoomIdx()); }, 1200);
    if (p.night) document.body.classList.add("m24-night");
    if (p.noframe) document.body.classList.add("m24-noframe");
    if (p.nowaq) document.body.classList.add("m24-nowaq");
  }

  /* ================================================================
     التركيب في الواجهة
     ================================================================ */
  var IC_RAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 4.5h4v4"/><path d="M20.5 4.5 13 12"/><path d="M16.5 19.5h4v-4"/><path d="M20.5 19.5 4.5 4.5"/><path d="M4.5 19.5 9 15"/></svg>';
  var IC_FOCUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/></svg>';
  var IC_SHOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="5.4" width="16.8" height="13.2" rx="2.4"/><circle cx="12" cy="12" r="3.1"/><path d="M8.2 5.4 9.6 3.8h4.8l1.4 1.6"/></svg>';
  var IC_TOOLS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2.1"/><path d="M4 12h3"/><path d="M11 12h9"/><circle cx="9" cy="12" r="2.1"/><path d="M4 17h9"/><path d="M17 17h3"/><circle cx="15" cy="17" r="2.1"/></svg>';

  function toolRow(body, icon, label, hint, fn) {
    var b = mk("button", "m22-tool");
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.innerHTML = icon + '<span class="m22-tl">' + label +
      (hint ? '<i>' + hint + '</i>' : '') + '</span><span class="m22-chev">‹</span>';
    b.addEventListener("click", function () { fn(); });
    body.appendChild(b);
  }
  var IC_MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4z"/></svg>';
  var IC_NOFRAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4"/><path d="M20 8V4h-4"/><path d="M4 16v4h4"/><path d="M20 16v4h-4"/><path d="M7 12h10"/></svg>';
  var IC_WAQF = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="16" cy="12" r="1.4"/></svg>';

  function toggleRow(body, icon, label, getState, fn) {
    var b = mk("button", "m22-tool");
    b.type = "button";
    b.setAttribute("aria-label", label);
    function paint() {
      var on = !!getState();
      b.innerHTML = icon + '<span class="m22-tl">' + label +
        '<i data-st>' + (on ? "مفعّل" : "مقفول") + '</i></span><span class="m22-chev">‹</span>';
      b.setAttribute("aria-pressed", on ? "true" : "false");
    }
    b.addEventListener("click", function () { fn(); paint(); });
    paint();
    body.appendChild(b);
    return b;
  }

  function openTools() {
    openSheet("أدوات المصحف", function (body) {
      toolRow(body, IC_RAND, "آية عشوائية", "تفتح آية من أي مكان في المصحف", function () { closeSheet(); randomAyah(); });
      toolRow(body, IC_FOCUS, "وضع التركيز", "مفيش حاجة على الشاشة غير الصفحة", function () { closeSheet(); focusToggle(); });
      toggleRow(body, IC_MOON, "قراءة ليل", function () {
        return document.body.classList.contains("m24-night");
      }, function () {
        applyNight(!document.body.classList.contains("m24-night"));
      });
      toggleRow(body, IC_NOFRAME, "بدون إطار", function () {
        return document.body.classList.contains("m24-noframe");
      }, function () {
        applyNoFrame(!document.body.classList.contains("m24-noframe"));
      });
      toggleRow(body, IC_WAQF, "علامات الوقف", function () {
        return !document.body.classList.contains("m24-nowaq");
      }, function () {
        applyNoWaqf(!document.body.classList.contains("m24-nowaq"));
        toast(document.body.classList.contains("m24-nowaq")
          ? "العلامات مخفية في الوضع النصي — في صفحة المصحف العلامة جوّه حرف الكلمة"
          : "العلامات ظاهرة");
      });
      toolRow(body, IC_FOCUS, "حجم الخط", (zoomIdx() === 0 ? "أصغر من العادي" : zoomIdx() === 2 ? "أكبر من العادي" : "العادي") + " — دوس تغيير", function () {
        applyZoom((zoomIdx() + 1) % ZOOMS.length);
        closeSheet();
      });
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

  /* ---------------- تشغيل ---------------- */
  function boot() {
    loadPrefs();
    mountToolbar();
    [300, 900, 1800, 3000].forEach(function (t) { setTimeout(placeToolsBtn, t); });
    mountExit();
    hookLayout();
    /* الوضع النصي بيترسم من vf.js: نعيد لفّ علامات الوقف بعد كل رسم */
    var host = $("qtext");
    if (host && window.MutationObserver) {
      var t = 0;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () { if (document.body.classList.contains("m24-nowaq")) wrapWaqf(); }, 300);
      }).observe(host, { childList: true, subtree: true });
    }
    loadText(function () { });            /* نص المصحف جاهز قبل أول ضغطة على «آية عشوائية» */
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
