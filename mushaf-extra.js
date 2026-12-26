/* ================================================================
   mushaf-extra.js — المسار ٢٢: إضافات المصحف
   تطبيق إذاعة القرآن الكريم — ملف مستقل بيتحمّل من index.html بعد app.js
   الجسور مع app.js: window.QR فقط (openSurah / surahName / showView / toast / state)
   مفيش أي تعديل في app.js ولا في vf.js ولا في شكل صفحة المصحف نفسها.

   البنود (كلها من زرار «أدوات» جوه شريط أدوات الصفحة الموجود):
    ٢٢-١  آية عشوائية
    ٢٢-٣  وضع التركيز (يخفي كل حاجة إلا صفحة المصحف)
    ٢٢-٥  مشاركة الصفحة كصورة
    ٢٢-٦  ارجع لآخر آية سمعتها (صف في «أدوات المصحف» — بيظهر بس لو فيه آية متسجلة)
    ٢٢-٧  حفظ الآية العشوائية في العلامات (شريط نتيجة تحت صفحة المصحف)
    ٢٢-٨  مسح قايمة «آخر ٥ آيات» — بتأكيد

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
  function addCSS(css) {
    var st = document.createElement("style");
    st.setAttribute("data-m22x", "1");
    st.textContent = css;
    document.head.appendChild(st);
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
      showRandBar(s, a);          /* شريط النتيجة: نفس الخبر + زرار الحفظ */
    });
  }

  /* ================================================================
     ٢٢-٦) ارجع لآخر آية سمعتها
     app.js بيسجّل موضع المشغّل في qr_resume_v1 (kind / src / t / at)،
     وsrc بيتكتب «سورة:آية» وقت تشغيل آية من المصحف. لو بعدها اتشغّلت
     الإذاعة، app.js بيكتب فوق نفس المفتاح — فبنحتفظ بآخر آية قرآنية في
     مفتاح لوحدنا عشان الصف ما يختفيش لمجرد إنه سمع راديو بعدها.
     لو مفيش آية متسجلة خالص: الصف ما بيتعرضش — مش زرار معطّل.
     ================================================================ */
  var RKEY = "qr_resume_v1", HKEY = "m22_last_heard";
  function heardFromPlayer() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(RKEY) || "null"); } catch (e) { d = null; }
    if (!d || d.kind !== "quran" || !d.src) return null;
    var p = String(d.src).split(":");
    var s = Number(p[0]), a = Number(p[1]);
    if (!(s >= 1 && s <= 114) || !(a >= 1 && a <= 300)) return null;
    return { s: s, a: a, at: Number(d.at) || 0 };
  }
  function lastHeard() {
    var h = null;
    try { h = JSON.parse(localStorage.getItem(HKEY) || "null"); } catch (e) { h = null; }
    if (!h || !h.s || !h.a) return null;
    return { s: Number(h.s), a: Number(h.a), at: Number(h.at) || 0 };
  }
  function trackHeard() {
    var p = heardFromPlayer();
    if (!p) {
      /* المفتاح اتفضّى (مسح بيانات) — نمشي معاه */
      try { if (localStorage.getItem(RKEY) === null) localStorage.removeItem(HKEY); } catch (e) { }
      return;
    }
    var h = lastHeard();
    /* نفس الآية: مش بنكتب كل ٣ ثواني — بس لو الوقت اتغيّر أكتر من دقيقة */
    if (h && h.s === p.s && h.a === p.a && Math.abs(h.at - p.at) < 60000) return;
    try { localStorage.setItem(HKEY, JSON.stringify(p)); } catch (e) { }
  }
  function goLastHeard() {
    var h = lastHeard() || heardFromPlayer();
    if (!h) { toast("لسه ما سمعتش آية من المشغل"); return; }
    closeSheet();
    setTimeout(function () {
      openAyah(h.s, h.a);
      toast("آخر آية سمعتها: " + sName(h.s) + " · آية " + num(h.a) + (h.at ? " — " + ago(h.at) : ""));
    }, 90);
  }
  function heardRow(body) {
    var h = lastHeard() || heardFromPlayer();
    if (!h) return null;
    var before = body.lastElementChild;
    toolRow(body, IC_HEARD, "ارجع لآخر آية سمعتها",
      sName(h.s) + " · آية " + num(h.a) + (h.at ? " — " + ago(h.at) : ""),
      function () { goLastHeard(); });
    var b = body.lastElementChild;
    if (!b || b === before) return null;
    b.id = "m22HeardRow";
    return b;
  }
  /* الصف بيتحط آخر الشيت بعد صفوف المسارات التانية (المقارنة والسجدة) —
     مفيش صف موجود بيتغيّر مكانه ولا ترتيبه. */
  function placeHeardRow() {
    var el = document.querySelector(".m22-sheet");
    if (!el || !el.classList.contains("on")) return;
    /* شيت «أدوات المصحف» بس — مش شيت المسبحة ولا آخر ٥ آيات */
    if (el.id !== "m22ToolsSheet") return;
    var body = el.querySelector(".m22-body");
    if (!body) return;
    var mine = body.querySelector("#m22HeardRow");
    if (!(lastHeard() || heardFromPlayer())) {
      if (mine && mine.parentNode) mine.parentNode.removeChild(mine);
      return;
    }
    if (!mine) mine = heardRow(body);
    if (mine && body.lastElementChild !== mine) body.appendChild(mine);
  }

  /* ================================================================
     ٢٢-٧) حفظ الآية العشوائية في العلامات
     العلامات ملك features.js (مفتاح qr_f_marks) وبيقراها مرة واحدة وقت
     التشغيل، فلو كتبنا المفتاح بإيدينا القايمة والتزيين على الصفحة ما
     بيتحدّثوش. عشان كده بنحفظ من نفس مساره (زرار «علامة» بتاعه):
     بنعلّم الآية إنها المقصودة، بعدين بنفتح شيت العلامة ونضغط حفظ.
     ================================================================ */
  /* بيرجع true لو العلامة اتحفظت (أو كانت محفوظة بالفعل) */
  function saveToMarks(s, a, tries) {
    var key = s + ":" + a;
    var el = document.querySelector('#qtext [data-ayah="' + key + '"]');
    var fab = $("fFabMark");
    if (!el || !fab) {
      /* الصفحة ممكن تكون لسه بترسم — بنستنى لحد ثانية ونص قبل الاحتياطي */
      if ((tries || 0) < 12) { setTimeout(function () { saveToMarks(s, a, (tries || 0) + 1); }, 120); return false; }
      return marksFallback(key);
    }
    /* features.js بياخد «الآية المقصودة» من آخر ضغطة على المصحف، فضغطة
       واحدة على الآية دي بتخلّي العلامة عليها بالظبط — وبنرجّع التحديد
       زي ما كان بعد الحفظ. */
    var wasSel = el.classList.contains("sel");
    if (!wasSel) { try { el.click(); } catch (e) { } }
    fab.click();
    var box = document.querySelector(".f-sheet");
    var save = null, del = null, btns = box ? box.querySelectorAll(".f-btn") : [];
    for (var i = 0; i < btns.length; i++) {
      var t = (btns[i].textContent || "").replace(/\s+/g, " ").trim();
      if (t.indexOf("احفظ العلامة") === 0 || t.indexOf("احفظ الاسم") === 0) save = btns[i];
      else if (t.indexOf("شيل العلامة") === 0) del = btns[i];
    }
    var out = false;
    if (box && del) {
      /* الآية عليها علامة خلاص — «شيل العلامة» هو اللي بيبان في الشيت */
      closeFeatSheet(box);
      toast("الآية دي محفوظة في العلامات بالفعل");
      out = true;
    } else if (box && save) {
      save.click();          /* features.js بيحفظ + بيحدّث القايمة والتزيين + بيقفل شيطه */
      out = true;
    } else {
      if (box) closeFeatSheet(box);
      out = marksFallback(key);
    }
    if (!wasSel) {
      var clr = $("qSelClear");
      if (clr) { try { clr.click(); } catch (e) { } }
    }
    if (out) hideRandBar();
    return out;
  }
  function closeFeatSheet(box) {
    var x = box.querySelector(".f-x");
    if (x) { try { x.click(); } catch (e) { } }
  }
  /* احتياطي: لو features.js اتغيّر ومابقاش فيه زرار العلامة */
  function marksFallback(key) {
    var arr = [];
    try { arr = JSON.parse(localStorage.getItem("qr_f_marks") || "[]"); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].key === key) { toast("الآية دي محفوظة في العلامات بالفعل"); return true; }
    }
    arr.unshift({ key: key, name: "علامة " + num(arr.length + 1), ts: Date.now() });
    try { localStorage.setItem("qr_f_marks", JSON.stringify(arr)); } catch (e) { toast("مقدرتش أحفظ العلامة"); return false; }
    toast("اتحفظت في العلامات");
    return true;
  }

  /* شريط نتيجة «آية عشوائية» — بيظهر تحت صفحة المصحف ومعاه زرار الحفظ */
  var rb = null, rbKey = "";
  function randBarEl() {
    if (rb && rb.parentNode) return rb;
    rb = mk("div", "m22-rb");
    rb.id = "m22RandBar";
    document.body.appendChild(rb);
    return rb;
  }
  function hideRandBar() {
    if (rb) rb.classList.remove("on");
    rbKey = "";
  }
  function showRandBar(s, a) {
    var el = randBarEl();
    rbKey = s + ":" + a;
    el.innerHTML = "";
    var ic = mk("span", "m22-rb-i");
    ic.innerHTML = IC_RAND;
    var tx = mk("span", "m22-rb-t");
    tx.appendChild(mk("b", null, sName(s) + " · آية " + num(a)));
    tx.appendChild(mk("i", null, "آية عشوائية"));
    var sv = mk("button", "m22-btn gold m22-rb-b", "حفظ في العلامات");
    sv.type = "button";
    sv.setAttribute("aria-label", "حفظ الآية في العلامات");
    sv.addEventListener("click", function () {
      if (sv.__busy) return;
      sv.__busy = 1;
      if (saveToMarks(s, a, 0)) hideRandBar();
      else setTimeout(function () { sv.__busy = 0; }, 1800);
    });
    var x = mk("button", "m22-rb-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "إخفاء");
    x.addEventListener("click", hideRandBar);
    el.appendChild(ic); el.appendChild(tx); el.appendChild(sv); el.appendChild(x);
    el.classList.add("on");
  }
  function tickRandBar() {
    trackHeard();
    if (!rb || !rb.classList.contains("on")) return;
    var view = document.getElementById("view-quran");
    var reading = view && view.classList.contains("reading");
    var here = rbKey ? document.querySelector('#qtext [data-ayah="' + rbKey + '"]') : null;
    if (!reading || !here) hideRandBar();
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
     ٢٢-٤) المسبحة — في شريط أدوات الصفحة
     نفس عدّاد «المسبحة» اللي في «المزيد» (نفس مفتاح qr_x_tasbih) — عدّاد
     واحد مش اتنين. لو settings-extra محمّل بنشتغل على نفس الأوبجكت اللي
     بيعرضه (window.SX.tasbih) عشان الرقم ما يختلفش بين الشاشتين.
     ================================================================ */
  var TKEY = "qr_x_tasbih";
  var DHIKR = [
    { t: "سُبْحَانَ اللَّه", g: 33 },
    { t: "الْحَمْدُ لِلَّه", g: 33 },
    { t: "اللَّهُ أَكْبَر", g: 34 },
    { t: "لَا إِلَهَ إِلَّا اللَّه", g: 100 },
    { t: "أَسْتَغْفِرُ اللَّه", g: 100 }
  ];
  var TARC = 276.5;                       /* محيط دايرة التقدّم (نصف قطر ٤٤ في ١٠٠) */

  function tasState() {
    var t = null;
    try { if (window.SX && typeof window.SX.tasbih === "function") t = window.SX.tasbih(); } catch (e) { }
    if (t && typeof t.n === "number") {
      if (typeof t.total !== "number") t.total = 0;
      if (typeof t.target !== "number") t.target = 33;
      if (typeof t.dhikr !== "number") t.dhikr = 0;
      return t;
    }
    var o = null;
    try { o = JSON.parse(localStorage.getItem(TKEY) || "null"); } catch (e) { }
    if (!o || typeof o !== "object") o = {};
    if (typeof o.n !== "number") o.n = 0;
    if (typeof o.total !== "number") o.total = 0;
    if (typeof o.target !== "number") o.target = 33;
    if (typeof o.dhikr !== "number") o.dhikr = 0;
    return o;
  }
  function tasSave(t) { try { localStorage.setItem(TKEY, JSON.stringify(t)); } catch (e) { } }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
  function tasBadge() {
    var b = $("m22TasN");
    if (!b) return;
    var t = tasState();
    b.textContent = String(t.n);         /* أرقام لاتينية */
  }

  function openTasbih() {
    var T = tasState();
    openSheet("المسبحة", function (body) {
      var card = mk("div", "m22-tas");
      var dk = mk("div", "m22-tas-d", DHIKR[T.dhikr] ? DHIKR[T.dhikr].t : DHIKR[0].t);
      card.appendChild(dk);

      var tap = mk("button", "m22-tas-tap");
      tap.type = "button";
      tap.setAttribute("aria-label", "سبّح");
      tap.innerHTML = '<svg class="m22-tas-ring" viewBox="0 0 100 100" aria-hidden="true">' +
        '<circle class="bg" cx="50" cy="50" r="44"/>' +
        '<circle class="fg" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" stroke-dasharray="' + TARC + '" stroke-dashoffset="' + TARC + '"/></svg>' +
        '<span class="m22-tas-n">0</span><span class="m22-tas-h">دوس للتسبيح</span>';
      var nEl = tap.querySelector(".m22-tas-n");
      var arc = tap.querySelector(".fg");
      var meta = mk("div", "m22-tas-meta");

      function paint() {
        var t = tasState();
        nEl.textContent = String(t.n);
        meta.textContent = (t.target > 0 ? "من " + t.target : "بدون هدف") + " · إجمالي " + t.total;
        var pct = t.target > 0 ? Math.min(1, t.n / t.target) : 0;
        arc.setAttribute("stroke-dashoffset", String(Math.round(TARC * (1 - pct) * 10) / 10));
        dk.textContent = DHIKR[t.dhikr] ? DHIKR[t.dhikr].t : DHIKR[0].t;
        var chips = card.querySelectorAll("[data-d]");
        for (var i = 0; i < chips.length; i++) {
          chips[i].classList.toggle("sel", Number(chips[i].getAttribute("data-d")) === Number(t.dhikr));
        }
        var tg = card.querySelectorAll("[data-t]");
        for (var k = 0; k < tg.length; k++) {
          tg[k].classList.toggle("sel", Number(tg[k].getAttribute("data-t")) === Number(t.target));
        }
        tasBadge();
      }

      tap.addEventListener("click", function () {
        var t = tasState();
        t.n++; t.total++;
        buzz(12);
        if (t.target > 0 && t.n >= t.target) { buzz([40, 60, 40]); toast("تمّ العدد " + t.target); }
        tasSave(t); paint();
      });
      card.appendChild(tap);
      card.appendChild(meta);

      var chips = mk("div", "m22-tas-chips");
      DHIKR.forEach(function (d, i) {
        var c = mk("button", "m22-chip", d.t);
        c.type = "button";
        c.setAttribute("data-d", String(i));
        c.addEventListener("click", function () {
          var t = tasState();
          t.dhikr = i; t.target = d.g; t.n = 0;
          tasSave(t); paint();
        });
        chips.appendChild(c);
      });
      card.appendChild(chips);

      var tchips = mk("div", "m22-tas-chips");
      [33, 99, 100, 0].forEach(function (n) {
        var c = mk("button", "m22-chip", n ? "الهدف " + n : "بدون هدف");
        c.type = "button";
        c.setAttribute("data-t", String(n));
        c.addEventListener("click", function () {
          var t = tasState();
          t.target = n; tasSave(t); paint();
        });
        tchips.appendChild(c);
      });
      card.appendChild(tchips);

      var row = mk("div", "m22-btnrow");
      var zero = mk("button", "m22-btn", "تصفير العدّاد");
      zero.type = "button";
      zero.addEventListener("click", function () {
        var t = tasState();
        t.n = 0; tasSave(t); paint(); toast("العدّاد اتصفّر");
      });
      row.appendChild(zero);
      card.appendChild(row);
      body.appendChild(card);
      body.appendChild(mk("div", "m22-note", "نفس عدّاد «المسبحة» اللي في المزيد — بيتحفظ لوحده وبيكمّل من حيث وقفت."));
      paint();
    });
  }

  /* ================================================================
     ٢٢-٢) آخر ٥ آيات — من موضع القراءة اللي التطبيق بيسجّله
     (نفس مفتاح qr_x_last5 اللي settings-extra بيكتب فيه كل ١.٥ ثانية)
     ================================================================ */
  var LKEY = "qr_x_last5";
  function lastList() {
    var a = null;
    try { a = JSON.parse(localStorage.getItem(LKEY) || "[]"); } catch (e) { a = null; }
    if (!Array.isArray(a)) a = [];
    return a.filter(function (x) { return x && x.s && x.a; }).slice(0, 5);
  }
  /* وقت نسبي حقيقي: ثواني ← دقايق ← ساعات ← امبارح ← أيام.
     الثواني مش تزيّد: من غيرها الخمس سطور بيطلعوا كلهم «دلوقتي». */
  function ago(ts) {
    var d = Math.max(0, Date.now() - Number(ts || 0));
    var sec = Math.floor(d / 1000);
    function q(n, one, two, many) {
      if (n === 1) return one;
      if (n === 2) return two;
      if (n <= 10) return n + " " + many;
      return n + " " + one;
    }
    if (sec < 60) return "من " + q(sec, "ثانية", "ثانيتين", "ثواني");
    var mn = Math.floor(sec / 60);
    if (mn < 60) return "من " + q(mn, "دقيقة", "دقيقتين", "دقايق");
    var h = Math.floor(mn / 60);
    if (h < 24) return "من " + q(h, "ساعة", "ساعتين", "ساعات");
    var dy = Math.floor(h / 24);
    if (dy === 1) return "امبارح";
    return "من " + q(dy, "يوم", "يومين", "أيام");
  }
  function ayahSnippet(s, a) {
    if (!TEXT || !TEXT[s] || !TEXT[s].verses) return "";
    var v = TEXT[s].verses[a - 1];
    return v ? String(v.text_uthmani || "") : "";
  }
  function openLast5() {
    openSheet("آخر ٥ آيات", function (body) {
      var list = mk("div", "m22-l5");
      var arr = lastList();
      if (!arr.length) {
        list.appendChild(mk("div", "m22-l5-empty", "لسه مفيش مواضع محفوظة. أول ما تقرا آية في المصحف هتظهر هنا لوحدها."));
      } else {
        arr.forEach(function (x, i) {
          var b = mk("button", "m22-l5i");
          b.type = "button";
          b.setAttribute("aria-label", sName(x.s) + " آية " + x.a);
          var nm = sName(x.s) + " · آية " + x.a;
          b.innerHTML = '<span class="i">' + String(i + 1) + '</span>' +
            '<span class="m"><span class="nm">' + nm + '</span>' +
            '<span class="tx"></span></span>' +
            '<span class="tm">' + ago(x.t) + '</span>';
          var tx = b.querySelector(".tx");
          var txt = (x.x && String(x.x).trim()) || ayahSnippet(x.s, x.a);
          if (txt) tx.textContent = txt;
          b.addEventListener("click", function () { closeSheet(); openAyah(Number(x.s), Number(x.a)); });
          list.appendChild(b);
          if (!txt) {
            /* النص لسه بيتحمّل: نكمّله أول ما يوصل من غير ما نلمس الصف */
            loadText(function () {
              if (!tx.parentNode) return;
              var t2 = ayahSnippet(x.s, x.a);
              if (t2) tx.textContent = t2;
            });
          }
        });
      }
      body.appendChild(list);
      if (arr.length) body.appendChild(clearRow());
      body.appendChild(mk("div", "m22-note", "بيتسجّل لوحده كل ما تقرا آية. دوس على أي واحدة تفتحها."));
    });
  }

  /* ================================================================
     ٢٢-٨) مسح قايمة «آخر ٥ آيات»
     القايمة بتتكتب من settings-extra.js (window.SX.last) كل ١.٥ ثانية،
     فبنفضّي نفس المصفوفة اللي في الذاكرة قبل التخزين — وإلا كانت رجعت
     تاني أول ما يقلب صفحة.
     ================================================================ */
  function clearLast5() {
    try {
      var L = (window.SX && typeof window.SX.last === "function") ? window.SX.last() : null;
      if (L && typeof L.length === "number") L.length = 0;
    } catch (e) { }
    try { localStorage.setItem(LKEY, "[]"); } catch (e) { }
  }
  function clearRow() {
    var box = mk("div", "m22-clr");
    var q = mk("div", "m22-clr-q", "هتمسح القايمة كلها. متأكد؟");
    var row = mk("div", "m22-btnrow m22-clr-no");
    var bClr = mk("button", "m22-btn m22-clr-b");
    bClr.type = "button";
    bClr.setAttribute("aria-label", "مسح قايمة آخر ٥ آيات");
    bClr.innerHTML = IC_TRASH + '<span>مسح القائمة</span>';
    var row2 = mk("div", "m22-btnrow m22-clr-yes");
    var bYes = mk("button", "m22-btn gold", "امسح");
    var bNo = mk("button", "m22-btn", "إلغاء");
    bYes.type = "button"; bNo.type = "button";
    bClr.addEventListener("click", function () { box.classList.add("ask"); });
    bNo.addEventListener("click", function () { box.classList.remove("ask"); });
    bYes.addEventListener("click", function () {
      clearLast5();
      openLast5();                    /* نفس الشيت بيتعاد بناؤه — من غير قفل وفتح */
      toast("اتمسحت القايمة");
    });
    row.appendChild(bClr);
    row2.appendChild(bYes); row2.appendChild(bNo);
    box.appendChild(q); box.appendChild(row); box.appendChild(row2);
    return box;
  }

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
    /* ID ثابت لشيت «أدوات المصحف» عشان أي مسار تاني يعرف إن ده شيت الأدوات */
    if (title === "أدوات المصحف") el.id = "m22ToolsSheet";
    else el.removeAttribute("id");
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
    /* صف «ارجع لآخر آية سمعتها» بيتحط بعد ما صفوف المسارات التانية تتركّب */
    setTimeout(placeHeardRow, 150);
    setTimeout(placeHeardRow, 420);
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
  /* لون الورق والحبر من الصفحة اللي على الشاشة نفسها — مفيش لون مكتوب هنا.
     الورق بيتقري من صفحة المصحف (mpage) الأول: في الوضع الغامق كارت الصفحة
     غامق لكن ورقة المصحف نفسها فاتحة، فلو خدنا الكارت الصورة تطلع غامق
     على غامق ومش بتتقرا. */
  function cardPaper() {
    var c = document.querySelector("#qtext .mpage.mlines.qcf") ||
            document.querySelector("#qtext .mpage") ||
            document.querySelector("#qtext .vf-frame") ||
            document.querySelector("#readerView > .card");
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
     كانفاس بنفس نسبة الصفحة ١.٨٩ — مفيش نص مكتوب بإيد.

     السطر بيترسم كله كنص واحد مش كلمة كلمة: خطوط QCF بتعتمد على GSUB/GPOS
     جوه الفونت، فلما ترسم كل جليف لوحده الكلمات بتتفكك وتتراكب. نص واحد
     للسطر كله = نفس تشكيل الصفحة اللي على الشاشة بالظبط.
     وكانفاس مش وارث اتجاه الصفحة (RTL) لأنه مش متحطوط في الـDOM، فبنحدد
     direction = rtl بنفسنا عشان ترتيب السطر يبقى من اليمين. */
  function toAr(n) {
    var ar = "٠١٢٣٤٥٦٧٨٩";
    return String(n).replace(/[0-9]/g, function (c) { return ar.charAt(+c); });
  }
  function lineText(ln) {
    var ws = ln.words || [], s = "";
    for (var i = 0; i < ws.length; i++) s += (ws[i].char || "");
    return s;
  }
  function lineFont(ln) {
    var ws = ln.words || [];
    return (ws[0] && ws[0].font) || "";
  }

  function drawPage(d) {
    var lines = d.lines || [];
    var W = 1080, H = Math.round(W * 1.89);
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var g = cv.getContext("2d");
    var paper = cardPaper(), ink = pageInk(), gold = cssVar("--gold");

    try { g.direction = "rtl"; } catch (e) { }        /* ترتيب السطر من اليمين */
    try { g.letterSpacing = "0px"; } catch (e) { }

    g.fillStyle = paper; g.fillRect(0, 0, W, H);

    /* إطار الصفحة: خطين رفيعين بلون التطبيق، زي إطار المصحف المطبوع */
    g.strokeStyle = gold; g.lineWidth = 2;
    g.globalAlpha = 0.30; g.strokeRect(24, 24, W - 48, H - 48);
    g.globalAlpha = 0.15; g.strokeRect(34, 34, W - 68, H - 68);
    g.globalAlpha = 1;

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

    var top = padT + 92, bot = H - padB - 46;
    var rows = lines.length || GRID;              /* الصفحة القصيرة بتاخد قدّها زي الشاشة */
    var pitch = (bot - top) / rows;

    /* مقاس واحد للصفحة كلها: أوسع سطر هو اللي بيحدده، وبعدين الارتفاع */
    var F = pitch * 0.62;
    function measure(ln, size) {
      g.font = size.toFixed(2) + 'px "' + lineFont(ln) + '", serif';
      return g.measureText(lineText(ln));
    }
    var widest = 0;
    lines.forEach(function (ln) {
      if (!ln.words || !ln.words.length) return;
      var w = measure(ln, F).width;
      if (w > widest) widest = w;
    });
    if (widest > innerW && widest > 0) F = F * innerW / widest;

    /* الجليف ممكن يكون أطول من خانته (مدّات فوق وتحت) — بنقص المقاس لو لزم */
    var tallest = 0;
    lines.forEach(function (ln) {
      if (!ln.words || !ln.words.length) return;
      var m = measure(ln, F);
      var h = (m.actualBoundingBoxAscent || 0) + (m.actualBoundingBoxDescent || 0);
      if (h > tallest) tallest = h;
    });
    if (tallest > pitch * 0.9 && tallest > 0) F = F * (pitch * 0.9) / tallest;
    if (F < 6) F = 6;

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
      var cy = top + (i + 0.5) * pitch;
      var isBand = ws.length === 1 && ws[0].type === "surah_header";
      var isBis = ws.length === 1 && ws[0].type === "bismillah";

      if (isBand || isBis) {
        /* شريط السورة أو البسملة: جليف واحد بيتوسّط بمقاس يدخل في سطره */
        var Fg = isBand ? glyphFit(ws[0], innerW * 0.80, pitch * 0.50)
                        : glyphFit(ws[0], innerW * 0.50, pitch * 0.40);
        g.font = Fg.toFixed(2) + 'px "' + ws[0].font + '", serif';
        var mg = g.measureText(ws[0].char || "");
        var ag = mg.actualBoundingBoxAscent || Fg * 0.7, dg = mg.actualBoundingBoxDescent || Fg * 0.25;
        g.fillStyle = ink;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillText(ws[0].char || "", W / 2, cy + (ag - dg) / 2 + (isBis ? pitch * 0.04 : 0));
        return;
      }

      /* سطر عادي: نص واحد، متوسّط، وبيتبرّر للحدين لو الفرق صغير (زي المطبوع) */
      var txt = lineText(ln), font = lineFont(ln);
      g.font = F.toFixed(2) + 'px "' + font + '", serif';
      var m = g.measureText(txt);
      var asc = m.actualBoundingBoxAscent || F * 0.7;
      var desc = m.actualBoundingBoxDescent || F * 0.25;
      var slack = innerW - m.width;
      var ls = 0, hasLS = false;
      try { hasLS = ("letterSpacing" in g); } catch (e) { hasLS = false; }
      if (hasLS && ws.length > 1 && slack > 0 && slack < innerW * 0.12) {
        ls = slack / Math.max(1, txt.length - 1);
        g.letterSpacing = ls.toFixed(2) + "px";
      }
      g.fillStyle = ink;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      /* في RTL المسافة الزايدة بتقع على الشمال، فبنزح الطرح بنصّها */
      g.fillText(txt, W / 2 - (ls ? ls / 2 : 0), cy + (asc - desc) / 2);
      if (ls) { g.letterSpacing = "0px"; }
    });

    /* رقم الصفحة تحت — أرقام عربية زي صفحة المصحف المطبوعة،
       بنفس لون حبر الصفحة وبمقاس يتقرا في صورة عرضها ١٠٨٠ */
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '700 46px Cairo, "Segoe UI", sans-serif';
    g.fillText(toAr(d.page), W / 2, H - padB - 18);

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
    if (window.__mfxOn) return;   /* v210: التخطيط الثابت (mfx.js) هو المسؤول عن مقاس صفحة المصحف */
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
  var IC_LAST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 6.4h8.2"/><path d="M4.6 12h8.2"/><path d="M4.6 17.6h5.4"/><path d="M19.4 8.4v9.2l-3.2-1.9"/></svg>';
  var IC_TAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.4" r="1.7"/><circle cx="5.8" cy="9.2" r="1.7"/><circle cx="18.2" cy="9.2" r="1.7"/><circle cx="5.8" cy="15.8" r="1.7"/><circle cx="18.2" cy="15.8" r="1.7"/><circle cx="12" cy="19.6" r="1.7"/></svg>';
  var IC_HEARD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 12a7.6 7.6 0 1 0 2.6-5.7"/><path d="M4.1 4.7v4.2h4.2"/><path d="M12 8.2v4.1l3 1.9"/></svg>';
  var IC_TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.8 6.6h14.4"/><path d="M9.4 6.6V4.8h5.2v1.8"/><path d="M6.8 6.6l.8 12.1a1.6 1.6 0 0 0 1.6 1.5h5.6a1.6 1.6 0 0 0 1.6-1.5l.8-12.1"/><path d="M10.4 10.4v6.1"/><path d="M13.6 10.4v6.1"/></svg>';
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
      toolRow(body, IC_TAS, "المسبحة", "عدّاد التسبيح — نفس عدّاد المزيد", function () { openTasbih(); });
      toolRow(body, IC_RAND, "آية عشوائية", "تفتح آية من أي مكان في المصحف", function () { closeSheet(); randomAyah(); });
      toolRow(body, IC_LAST, "آخر ٥ آيات", (function () {
        var n = lastList().length;
        return n ? (n + " مواضع محفوظة — ترجع لواحد منهم") : "لسه مفيش مواضع — بتتسجّل لوحدها";
      })(), function () { openLast5(); });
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
    if (!row) return;
    if (!$("m22Tools")) {
      var b = mk("button", "f-fab");
      b.type = "button";
      b.id = "m22Tools";
      b.setAttribute("aria-label", "أدوات المصحف");
      b.innerHTML = IC_TOOLS + "<span>أدوات</span>";
      b.addEventListener("click", function (e) { e.preventDefault(); openTools(); });
      row.appendChild(b);
    }
    /* المسبحة: زرار في نفس الشريط، في أول الصف (أول حاجة من ناحية اليمين) */
    if (!$("m22Tas")) {
      var t = mk("button", "f-fab");
      t.type = "button";
      t.id = "m22Tas";
      t.setAttribute("aria-label", "المسبحة");
      t.innerHTML = IC_TAS + '<span>مسبحة</span><b class="m22-tas-b" id="m22TasN">0</b>';
      t.addEventListener("click", function (e) { e.preventDefault(); openTasbih(); });
      row.insertBefore(t, row.firstChild);
    }
    if ($("m22Tas")) row.classList.add("m22-row7");
    tasBadge();
    fitRow();
  }
  function placeToolsBtn() {
    var row = $("fFabs"), b = $("m22Tools"), t = $("m22Tas");
    if (!row) return;
    if (t && row.firstElementChild !== t) row.insertBefore(t, row.firstChild);
    if (b && row.lastElementChild !== b) row.appendChild(b);
    fitRow();
  }
  /* لو الشريط زحمة على شاشة ضيقة: يتزحلق أفقيًا بدل ما الزراير تتقصّ.
     بنشغّله بس لما الزراير فعلًا مضغوطة (مش على طول). */
  function fitRow() {
    var row = $("fFabs");
    if (!row) return;
    row.classList.remove("m22-row-scroll");
    void row.offsetWidth;
    var bs = row.children, squeeze = false;
    for (var i = 0; i < bs.length; i++) {
      if (bs[i].scrollWidth > bs[i].clientWidth + 1) { squeeze = true; break; }
    }
    if (squeeze || row.scrollWidth > row.clientWidth + 2) row.classList.add("m22-row-scroll");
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

  /* ================================================================
     ستايل الزيادات (شريط نتيجة الآية العشوائية + زرار مسح القايمة)
     مفيش أي لون مكتوب هنا: كل لون من متغيرات التطبيق زي باقي الملف.
     ================================================================ */
  var CSS22X = [
    /* شريط نتيجة «آية عشوائية» — فوق صف الأدوات، بيختفي لوحده لو الصفحة اتقلبت */
    ".m22-rb{position:fixed;inset-inline:10px;bottom:calc(152px + env(safe-area-inset-bottom));z-index:45;",
    "display:none;align-items:center;gap:8px;padding:8px 10px;border-radius:14px;background:var(--card);",
    "border:1px solid var(--line);box-shadow:0 14px 30px -20px var(--shadow)}",
    ".m22-rb.on{display:flex;animation:m22rb .18s ease-out}",
    "@keyframes m22rb{from{transform:translateY(6px);opacity:.4}to{transform:none;opacity:1}}",
    ".m22-rb-i{flex:0 0 auto;display:flex;align-items:center;color:var(--gold-soft)}",
    ".m22-rb-i svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}",
    ".m22-rb-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;text-align:start}",
    ".m22-rb-t b{font-size:12.5px;font-weight:700;color:var(--text);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".m22-rb-t i{font-style:normal;font-size:10px;color:var(--muted)}",
    ".m22-rb .m22-rb-b{flex:0 0 auto;min-height:34px;padding:0 11px;font-size:11.5px}",
    ".m22-rb-x{flex:0 0 auto;width:28px;height:28px;border-radius:50%;border:1px solid var(--line2);",
    "background:transparent;color:var(--muted);font-size:12px;line-height:1;cursor:pointer;padding:0}",
    "body.m22-focus .m22-rb{display:none!important}",
    /* زرار مسح قايمة آخر ٥ آيات + التأكيد */
    ".m22-clr{margin-top:10px}",
    ".m22-clr-q{display:none;font-size:11.5px;color:var(--muted);text-align:center;line-height:1.8;margin:0 2px 8px}",
    ".m22-clr-yes{display:none}",
    ".m22-clr.ask .m22-clr-q{display:block}",
    ".m22-clr.ask .m22-clr-yes{display:flex}",
    ".m22-clr.ask .m22-clr-no{display:none}",
    ".m22-clr-b{color:var(--gold-soft);border-color:var(--line);gap:7px}",
    ".m22-clr-b svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}"
  ].join("");

  /* ---------------- تشغيل ---------------- */
  function boot() {
    loadPrefs();
    addCSS(CSS22X);
    trackHeard();
    setInterval(tickRandBar, 1000);
    mountToolbar();
    [300, 900, 1800, 3000].forEach(function (t) { setTimeout(placeToolsBtn, t); });
    window.addEventListener("resize", function () { setTimeout(fitRow, 220); });
    window.addEventListener("orientationchange", function () { setTimeout(fitRow, 420); });
    tasBadge();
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
