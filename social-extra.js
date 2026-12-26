/* ================================================================
   social-extra.js — المسار ٦: اجتماعي ومحتوى إضافي
   تطبيق إذاعة القرآن الكريم — ملف مستقل بيتحمّل من index.html بعد app.js
   الجسور مع app.js: window.QR (state / toast / save / surahName)،
   showView()، wirdAdd()، wirdRender()، openStory()، ADHKAR، STORIES.
   مفيش أي تعديل في app.js.

   البنود:
    ٢٦ — مشاركة التقدم كصورة
    ٢٧ — آية اليوم + إشعار يومي
    ٢٨ — تحدي 30 يوم
    ٢٩ — أدعية مختارة
    ٣٠ — اسأل (قاعدة offline من سلسلة القصص)
   ================================================================ */
(function () {
  "use strict";

  var QR = window.QR || {};

  /* ---------------- أدوات ---------------- */
  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function num(n) { return String(n); }
  function readJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return (v === null || v === undefined) ? d : v; } catch (e) { return d; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(m) { try { if (QR.toast) QR.toast(m); } catch (e) { } }
  function appS() { try { var st = QR.state(); return st && st.S ? st.S : null; } catch (e) { return null; } }
  function saveApp() { try { if (QR.save) QR.save(); } catch (e) { } }
  function dateKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function dayIndex(d) {
    d = d || new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  var AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function arDate(d) {
    d = d || new Date();
    return num(d.getDate()) + " " + AR_MONTHS[d.getMonth()] + " " + num(d.getFullYear());
  }

  /* ---------------- أسماء السور ---------------- */
  var SURAH = null, SURAH_WAIT = [], SURAH_ASKED = false;
  function loadSurahs(cb) {
    if (SURAH) { cb(SURAH); return; }
    SURAH_WAIT.push(cb);
    if (SURAH_ASKED) return;
    SURAH_ASKED = true;
    fetch("quran/surahs.json").then(function (r) { return r.json(); }).then(function (j) {
      var m = {};
      (j || []).forEach(function (s) { m[+s.number] = s.name; });
      SURAH = m; SURAH_ASKED = false;
      var w = SURAH_WAIT; SURAH_WAIT = [];
      w.forEach(function (f) { try { f(SURAH); } catch (e) { } });
    }).catch(function () {
      SURAH_ASKED = false;
      var w = SURAH_WAIT; SURAH_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }
  function sName(n) {
    var nm = SURAH && SURAH[+n];
    if (nm) return "سورة " + nm;
    try { var t = QR.surahName(+n); if (t) return t.indexOf("سورة") === 0 ? t : "سورة " + t; } catch (e) { }
    return "سورة " + num(n);
  }

  /* ---------------- نص المصحف (نفس ملف التطبيق) ---------------- */
  var TEXT = null, TEXT_WAIT = [], TEXT_ASKED = false;
  function loadText(cb) {
    if (TEXT) { cb(TEXT); return; }
    TEXT_WAIT.push(cb);
    if (TEXT_ASKED) return;
    TEXT_ASKED = true;
    fetch("quran/text/uthmani.json").then(function (r) { return r.json(); }).then(function (j) {
      TEXT = (j && j.surahs) ? j.surahs : {}; TEXT_ASKED = false;
      var w = TEXT_WAIT; TEXT_WAIT = [];
      w.forEach(function (f) { try { f(TEXT); } catch (e) { } });
    }).catch(function () {
      TEXT_ASKED = false;
      var w = TEXT_WAIT; TEXT_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }
  function verseOf(key, t) {
    var p = String(key || "0:0").split(":"), s = +p[0], a = +p[1];
    var vs = t && t[s] && t[s].verses;
    if (!vs) return "";
    for (var i = 0; i < vs.length; i++) {
      var n = +String(vs[i].verse_key || "").split(":")[1] || (i + 1);
      if (n === a) return String(vs[i].text_uthmani || "").replace(/^\uFEFF/, "");
    }
    return "";
  }
  function verseText(keys, cb) {
    var list = Array.isArray(keys) ? keys : [keys];
    loadText(function (t) {
      var out = [];
      for (var i = 0; i < list.length; i++) out.push(verseOf(list[i], t));
      cb(out.join(" ").trim(), t);
    });
  }

  /* ---------------- التفسير الميسر ---------------- */
  var TAF = null, TAF_WAIT = [], TAF_ASKED = false;
  function loadTafsir(cb) {
    if (TAF) { cb(TAF); return; }
    TAF_WAIT.push(cb);
    if (TAF_ASKED) return;
    TAF_ASKED = true;
    function plain() { return fetch("./tafsir.json").then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); }); }
    function gz() {
      if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("no-ds"));
      return fetch("./tafsir.json.gz").then(function (r) {
        if (!r.ok) throw new Error("http");
        return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json();
      });
    }
    gz().catch(plain).then(function (j) {
      TAF = j || {}; TAF_ASKED = false;
      var w = TAF_WAIT; TAF_WAIT = [];
      w.forEach(function (f) { try { f(TAF); } catch (e) { } });
    }).catch(function () {
      TAF_ASKED = false;
      var w = TAF_WAIT; TAF_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }
  function tafsirOf(keys, cb) {
    var list = Array.isArray(keys) ? keys : [keys];
    loadTafsir(function (t) {
      if (!t) { cb(""); return; }
      var out = [];
      for (var i = 0; i < list.length; i++) { var x = t[list[i]]; if (x) out.push(x); }
      cb(out.join(" ").trim());
    });
  }

  /* ================================================================
     بيانات ٢٧ — آيات اليوم (المفاتيح بس؛ النص بيتقرا من ملف المصحف نفسه)
     ================================================================ */
  var VERSES = [
    { k: ["2:152"], t: "ذكر" },
    { k: ["2:153"], t: "صبر" },
    { k: ["2:186"], t: "دعاء" },
    { k: ["2:201"], t: "دعاء" },
    { k: ["3:8"], t: "ثبات" },
    { k: ["3:139"], t: "رجاء" },
    { k: ["3:147"], t: "ثبات" },
    { k: ["3:173"], t: "توكل" },
    { k: ["3:194"], t: "رجاء" },
    { k: ["7:23"], t: "توبة" },
    { k: ["7:56"], t: "رجاء" },
    { k: ["12:87"], t: "رجاء" },
    { k: ["13:28"], t: "طمأنينة" },
    { k: ["14:7"], t: "شكر" },
    { k: ["14:40"], t: "صلاة" },
    { k: ["14:41"], t: "دعاء" },
    { k: ["16:97"], t: "عمل" },
    { k: ["17:24"], t: "الوالدين" },
    { k: ["17:82"], t: "شفاء" },
    { k: ["18:10"], t: "دعاء" },
    { k: ["20:25", "20:26"], t: "دعاء" },
    { k: ["20:114"], t: "علم" },
    { k: ["21:83"], t: "شفاء" },
    { k: ["21:87"], t: "كرب" },
    { k: ["23:118"], t: "دعاء" },
    { k: ["25:63"], t: "أخلاق" },
    { k: ["25:74"], t: "ذرية" },
    { k: ["26:80"], t: "شفاء" },
    { k: ["28:24"], t: "دعاء" },
    { k: ["29:69"], t: "مجاهدة" },
    { k: ["33:41"], t: "ذكر" },
    { k: ["37:100"], t: "ذرية" },
    { k: ["39:53"], t: "رجاء" },
    { k: ["40:60"], t: "دعاء" },
    { k: ["41:34"], t: "أخلاق" },
    { k: ["51:56"], t: "عبادة" },
    { k: ["55:13"], t: "شكر" },
    { k: ["65:3"], t: "توكل" },
    { k: ["93:5"], t: "رجاء" },
    { k: ["94:5"], t: "رجاء" },
    { k: ["94:6"], t: "رجاء" },
    { k: ["1:6"], t: "دعاء" },
    { k: ["2:45"], t: "صبر" },
    { k: ["3:16"], t: "مغفرة" },
    { k: ["2:250"], t: "ثبات" }
  ];
  function verseEntryFor(dayOff) {
    var i = ((dayIndex() + (dayOff || 0)) % VERSES.length + VERSES.length) % VERSES.length;
    return { item: VERSES[i], idx: i, off: dayOff || 0 };
  }
  function verseLabel(keys) {
    var p = String(keys[0]).split(":"), s = +p[0], a = +p[1];
    if (keys.length > 1) {
      var p2 = String(keys[keys.length - 1]).split(":");
      return sName(s) + " · الآيات " + num(a) + "–" + num(+p2[1]);
    }
    return sName(s) + " · آية " + num(a);
  }

  /* نسخة حرفية من أذكار التطبيق (ADHKAR في app.js) — نفس النصوص بالحرف،
     عشان الشاشة تقراها من غير ما تلمس app.js. */
  var ADH = {
    morning: [
      { id: "m1", n: 1, t: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ." },
      { id: "m2", n: 1, t: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ." },
      { id: "m3", n: 1, t: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ." },
      { id: "m4", n: 3, t: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ." },
      { id: "m5", n: 3, t: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا." },
      { id: "m6", n: 3, t: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ." },
      { id: "m7", n: 7, t: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ." },
      { id: "m8", n: 100, t: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ." },
      { id: "m9", n: 100, t: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ." },
      { id: "m10", n: 10, t: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ." },
    ],
    evening: [
      { id: "e1", n: 1, t: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ." },
      { id: "e2", n: 1, t: "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ." },
      { id: "e3", n: 1, t: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ." },
      { id: "e4", n: 3, t: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ." },
      { id: "e5", n: 3, t: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ." },
      { id: "e6", n: 3, t: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا." },
      { id: "e7", n: 7, t: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ." },
      { id: "e8", n: 100, t: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ." },
      { id: "e9", n: 100, t: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ." },
      { id: "e10", n: 10, t: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ." },
    ],
  };

  /* ================================================================
     بيانات ٢٩ — أدعية مختارة
     كل دعاء قرآني بيتعرض بنص الآية كامل من ملف المصحف (مفيش نص مكتوب بإيد)
     والأذكار بتتقرا من ADHKAR اللي جوه التطبيق.
     ================================================================ */
  var DUA_CATS = [
    {
      id: "rizq", name: "الرزق", items: [
        { k: "2:201" }, { k: "5:114" }, { k: "28:24" }, { k: "14:7" }
      ]
    },
    {
      id: "shifa", name: "الشفاء", items: [
        { k: "26:80" }, { k: "21:83" }, { k: "17:82" }
      ]
    },
    {
      id: "karb", name: "الهم والكرب", items: [
        { k: "21:87" }, { k: "3:173" }, { k: ["20:25", "20:26"] }, { k: "13:28" }
      ]
    },
    {
      id: "walidayn", name: "الوالدين", items: [
        { k: "17:24" }, { k: "14:41" }
      ]
    },
    {
      id: "dhurriya", name: "الذرية", items: [
        { k: "25:74" }, { k: "3:38" }, { k: "37:100" }, { k: "14:40" }
      ]
    },
    {
      id: "thabat", name: "الثبات", items: [
        { k: "3:8" }, { k: "2:250" }, { k: "3:147" }
      ]
    },
    {
      id: "maghfira", name: "المغفرة", items: [
        { k: "7:23" }, { k: "23:118" }, { k: "3:16" }, { k: "3:193" }
      ]
    },
    {
      id: "janna", name: "الجنة", items: [
        { k: "3:194" }, { k: "18:10" }, { k: "3:8" }
      ]
    },
    {
      id: "adhkar", name: "من الأذكار", items: [
        { adh: "m3" }, { adh: "m4" }, { adh: "m5" }, { adh: "m7" }, { adh: "m9" }
      ]
    },
    {
      id: "sabah", name: "الصباح والمساء", items: [
        { adh: "m1" }, { adh: "m2" }, { adh: "e1" }, { adh: "e2" }
      ]
    }
  ];
  function adhById(id) {
    var src = (ADH.morning || []).concat(ADH.evening || []);
    for (var i = 0; i < src.length; i++) if (src[i].id === id) return src[i];
    return null;
  }

  /* ================================================================
     ٢٦ — مشاركة التقدم كصورة
     ================================================================ */
  function progressData() {
    var S = appS() || {};
    var w = (S && S.wird) || {};
    var days = w.days || {};
    var target = +w.target || 20;
    var today = dateKey();
    var todayN = +days[today] || 0;
    var dayKeys = Object.keys(days).filter(function (k) { return +days[k] > 0; });
    var streak = 0, d = new Date();
    if ((+days[dateKey(d)] || 0) < target) d = addDays(d, -1);
    while (true) {
      var k = dateKey(d);
      if ((+days[k] || 0) >= target) { streak++; d = addDays(d, -1); } else break;
    }
    var memo = readJSON("qr_f_memo", {});
    var memoN = memo && typeof memo === "object" ? Object.keys(memo).length : 0;
    var favN = (S && S.favs ? S.favs.length : 0);
    var adhDone = 0, adhTotal = 0;
    try {
      var ad = S && S.adhkar;
      var sameDay = !!(ad && ad.date === today);
      ["morning", "evening"].forEach(function (p) {
        var list = ADH[p] || [];
        var c = sameDay ? (ad[p] || {}) : {};
        list.forEach(function (it) {
          adhTotal++;
          if ((+c[it.id] || 0) >= (it.n || 1)) adhDone++;
        });
      });
    } catch (e) { }
    var hijri = "";
    try { var h = $("hijri"); if (h && h.textContent && h.textContent !== "—") hijri = h.textContent.trim().replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); }); } catch (e) { }
    return {
      today: todayN, target: target, streak: streak, days: dayKeys.length,
      memo: memoN, favs: favN, adhDone: adhDone, adhTotal: adhTotal,
      date: arDate(new Date()), hijri: hijri
    };
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxW) {
    var words = String(text || "").split(" "), lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawShare(canvas, d, verse) {
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    // خلفية
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#0b1626"); g.addColorStop(.55, "#122135"); g.addColorStop(1, "#0a1421");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // هالة ذهبية
    var rg = ctx.createRadialGradient(W * .5, -120, 40, W * .5, -120, 720);
    rg.addColorStop(0, "rgba(201,168,106,.30)"); rg.addColorStop(1, "rgba(201,168,106,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    var rg2 = ctx.createRadialGradient(W * .5, H + 120, 60, W * .5, H + 120, 620);
    rg2.addColorStop(0, "rgba(30,120,120,.20)"); rg2.addColorStop(1, "rgba(30,120,120,0)");
    ctx.fillStyle = rg2; ctx.fillRect(0, 0, W, H);
    // إطار
    ctx.strokeStyle = "rgba(201,168,106,.34)"; ctx.lineWidth = 3;
    rr(ctx, 44, 44, W - 88, H - 88, 40); ctx.stroke();
    ctx.strokeStyle = "rgba(201,168,106,.14)"; ctx.lineWidth = 1.5;
    rr(ctx, 60, 60, W - 120, H - 120, 32); ctx.stroke();

    ctx.textAlign = "center"; ctx.direction = "rtl";

    // هلال (على كانفس لوحده عشان الإطار يفضل شفاف صح)
    var cx = W / 2, cy = 168;
    try {
      var mcv = document.createElement("canvas");
      mcv.width = 120; mcv.height = 120;
      var mc = mcv.getContext("2d");
      mc.fillStyle = "#c9a86a";
      mc.beginPath(); mc.arc(60, 60, 34, 0, Math.PI * 2); mc.fill();
      mc.globalCompositeOperation = "destination-out";
      mc.beginPath(); mc.arc(45, 51, 30, 0, Math.PI * 2); mc.fill();
      ctx.drawImage(mcv, cx - 60, cy - 60);
    } catch (e) {
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fillStyle = "#c9a86a"; ctx.fill();
    }

    ctx.fillStyle = "#e3d3ae";
    ctx.font = '700 44px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText("إذاعة القرآن الكريم", cx, 268);
    ctx.fillStyle = "rgba(242,236,224,.72)";
    ctx.font = '600 26px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText("حصيلة الورد", cx, 312);

    // دايرة الورد
    var rx = cx, ry = 512, R = 152;
    ctx.beginPath(); ctx.arc(rx, ry, R, 0, Math.PI * 2);
    ctx.lineWidth = 20; ctx.strokeStyle = "rgba(201,168,106,.16)"; ctx.stroke();
    var pct = d.target ? Math.max(0, Math.min(1, d.today / d.target)) : 0;
    if (pct > 0) {
      ctx.beginPath(); ctx.arc(rx, ry, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.lineWidth = 20; ctx.strokeStyle = "#c9a86a"; ctx.lineCap = "round"; ctx.stroke(); ctx.lineCap = "butt";
    }
    ctx.fillStyle = "#f2ece0";
    ctx.font = '700 96px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(num(d.today), rx, ry + 18);
    ctx.fillStyle = "rgba(242,236,224,.66)";
    ctx.font = '600 27px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText("من " + num(d.target) + " صفحة النهاردة", rx, ry + 68);
    ctx.fillStyle = "#e3d3ae";
    ctx.font = '700 24px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(num(Math.round(pct * 100)) + "%", rx, ry - 70);

    // أربع خانات
    var stats = [
      { v: num(d.streak), l: "يوم متواصل" },
      { v: num(d.days), l: "يوم فيه ورد" },
      { v: num(d.memo), l: "آية محفوظة" },
      { v: num(d.adhDone) + "/" + num(d.adhTotal || 0), l: "أذكار النهاردة" }
    ];
    var bw = 226, bh = 132, gap = 18, startX = (W - (bw * 2 + gap)) / 2, startY = 736;
    for (var i = 0; i < stats.length; i++) {
      var col = i % 2, row = Math.floor(i / 2);
      var x = startX + col * (bw + gap), y = startY + row * (bh + gap);
      ctx.fillStyle = "rgba(255,255,255,.05)"; rr(ctx, x, y, bw, bh, 22); ctx.fill();
      ctx.strokeStyle = "rgba(201,168,106,.20)"; ctx.lineWidth = 1.5; rr(ctx, x, y, bw, bh, 22); ctx.stroke();
      ctx.fillStyle = "#e3d3ae";
      ctx.font = '700 44px Cairo, "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(stats[i].v, x + bw / 2, y + 62);
      ctx.fillStyle = "rgba(242,236,224,.62)";
      ctx.font = '600 22px Cairo, "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(stats[i].l, x + bw / 2, y + 100);
    }

    // آية اليوم (لو النص اتحمّل)
    if (verse && verse.text) {
      ctx.fillStyle = "rgba(201,168,106,.22)";
      ctx.fillRect(200, 1046, W - 400, 1.5);
      ctx.fillStyle = "#f2ece0";
      ctx.font = '400 33px "Amiri Quran", "Amiri", serif';
      var lines = wrapLines(ctx, verse.text, W - 240).slice(0, 3);
      var yy = 1108;
      for (var j = 0; j < lines.length; j++) { ctx.fillText(lines[j], cx, yy); yy += 54; }
      ctx.fillStyle = "#c9a86a";
      ctx.font = '600 24px Cairo, "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(verse.ref || "", cx, yy + 6);
    }

    // التاريخ
    ctx.fillStyle = "rgba(242,236,224,.55)";
    ctx.font = '600 24px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(d.date + (d.hijri ? "  ·  " + d.hijri : ""), cx, H - 108);
    ctx.fillStyle = "rgba(201,168,106,.85)";
    ctx.font = '700 22px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText("إذاعة القرآن الكريم — على شاشتك", cx, H - 72);
    return canvas;
  }

  function fontsReady(cb) {
    var jobs = [];
    try {
      jobs.push(document.fonts.load('700 44px Cairo', 'إذاعة القرآن الكريم حصيلة الورد ٠١٢٣'));
      jobs.push(document.fonts.load('600 24px Cairo', 'من صفحة النهاردة يوم متواصل آية محفوظة أذكار'));
      jobs.push(document.fonts.load('400 33px "Amiri Quran"', 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'));
    } catch (e) { }
    Promise.all(jobs).then(function () { cb(); }).catch(function () { cb(); });
  }

  function buildShareView() {
    var v = mk("div", "view"); v.id = "view-share";
    var head = mk("div", "vhead");
    head.innerHTML = '<button class="vback" data-sback="home" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><b>شارك تقدمك</b><span class="vsp"></span>';
    v.appendChild(head);

    var hero = mk("div", "s-hero");
    hero.innerHTML = '<h2>صورة حصيلتك</h2><p>صورة جاهزة فيها ورد النهاردة والمواظبة وعدد الأيام وآياتك المحفوظة — تنزلها أو تبعتها من غير ما تفتح أي برنامج تاني.</p>';
    v.appendChild(hero);

    var wrap = mk("div", "s-canvas-wrap");
    var cv = mk("canvas"); cv.id = "sShareCanvas";
    wrap.appendChild(cv); v.appendChild(wrap);

    var row = mk("div", "s-row"); row.style.marginBottom = "12px";
    var bShare = mk("button", "s-btn gold"); bShare.id = "sShareSend";
    bShare.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.8 15.6 6.3M8.4 13.2l7.2 4.5"/></svg>مشاركة';
    var bDown = mk("button", "s-btn"); bDown.id = "sShareDown";
    bDown.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 11l4.5 4.5L16.5 11M5 20h14"/></svg>تنزيل';
    row.appendChild(bShare); row.appendChild(bDown); v.appendChild(row);

    var stats = mk("div", "s-stats"); stats.id = "sShareStats";
    v.appendChild(stats);

    var note = mk("div", "s-note");
    note.innerHTML = "الأرقام دي <b>هي نفسها</b> اللي في الرئيسية: ورد اليوم، وعدد الأيام، وآيات الحفظ من المصحف. لو النت مقطوع الصورة بتطلع عادي — كلها من بيانات جهازك.";
    v.appendChild(note);

    var refresh = mk("button", "s-btn"); refresh.id = "sShareRefresh";
    refresh.textContent = "حدّث الصورة";
    v.appendChild(refresh);

    document.querySelector(".wrap").appendChild(v);

    var lastVerse = null, hijriTries = 0;
    function paint() {
      var d = progressData();
      fontsReady(function () {
        drawShare(cv, d, lastVerse);
        var st = $("sShareStats");
        if (st) {
          st.innerHTML = "";
          [
            { v: num(d.today) + " / " + num(d.target), l: "ورد النهاردة" },
            { v: num(d.streak) + " يوم", l: "مواظبة متواصلة" },
            { v: num(d.days), l: "يوم فيه ورد" },
            { v: num(d.memo), l: "آية محفوظة" }
          ].forEach(function (s) {
            var e = mk("div", "s-stat");
            e.appendChild(mk("b", null, s.v));
            e.appendChild(mk("span", null, s.l));
            st.appendChild(e);
          });
        }
      });
      var ent = verseEntryFor(0);
      verseText(ent.item.k, function (txt) {
        if (!txt) return;
        loadSurahs(function () {
          lastVerse = { text: txt, ref: verseLabel(ent.item.k) };
          fontsReady(function () { drawShare(cv, d, lastVerse); });
        });
      });
      /* التاريخ الهجري بيوصل بعد مواقيت الصلاة — نعيد الرسم لما يوصل */
      if (!d.hijri && hijriTries < 3) {
        hijriTries++;
        setTimeout(function () { if (document.body.contains(cv)) paint(); }, 3000);
      }
    }
    function fileName() { return "ورد-" + dateKey() + ".png"; }
    function blobOf(cb) { try { cv.toBlob(function (b) { cb(b); }, "image/png"); } catch (e) { cb(null); } }
    function download() {
      blobOf(function (b) {
        if (!b) { toast("مش عارف أعمل الصورة على المتصفح ده"); return; }
        var url = URL.createObjectURL(b);
        var a = mk("a"); a.href = url; a.download = fileName();
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
        toast("الصورة اتنزلت");
      });
    }
    bDown.addEventListener("click", download);
    bShare.addEventListener("click", function () {
      blobOf(function (b) {
        if (!b) { download(); return; }
        var f = null;
        try { f = new File([b], fileName(), { type: "image/png" }); } catch (e) { f = null; }
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
          navigator.share({ files: [f], title: "حصيلة الورد", text: "حصيلة وردي في تطبيق إذاعة القرآن الكريم" })
            .catch(function () { download(); });
        } else if (navigator.share) {
          download();
          toast("الصورة اتنزلت — ابعتها من معرض الصور");
        } else {
          download();
        }
      });
    });
    refresh.addEventListener("click", function () { paint(); toast("اتحدثت"); });
    /* التاريخ الهجري بيوصل بعد مواقيت الصلاة — أول ما يوصل نعيد رسم الصورة */
    try {
      var hijriEl = $("hijri");
      if (hijriEl && window.MutationObserver) {
        var mo = new MutationObserver(function () { paint(); });
        mo.observe(hijriEl, { childList: true, characterData: true, subtree: true });
      }
    } catch (e) { }
    paint();

    return v;
  }

  /* ================================================================
     ٢٧ — آية اليوم + إشعار يومي
     ================================================================ */
  var VST = readJSON("qr_s_verse", { on: false, time: "08:00", last: "" });
  if (!VST || typeof VST !== "object") VST = { on: false, time: "08:00", last: "" };
  if (!VST.time) VST.time = "08:00";
  function saveVST() { writeJSON("qr_s_verse", VST); }

  var verseOff = 0;

  function notifSupported() { return ("Notification" in window); }
  function notifGranted() { return notifSupported() && Notification.permission === "granted"; }

  function showVerseNotif(item, text, ref) {
    var body = text ? text.slice(0, 150) + (text.length > 150 ? "…" : "") : "افتح التطبيق تشوف آية النهاردة وتفسيرها.";
    var opts = {
      body: body + "\n" + (ref || ""),
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: "qr-verse-of-day",
      renotify: false,
      data: { url: "./#verse" }
    };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          try { reg.showNotification("آية اليوم", opts); } catch (e) { fallback(); }
        }).catch(fallback);
      } else fallback();
    } catch (e) { fallback(); }
    function fallback() {
      try { new Notification("آية اليوم", opts); } catch (e) { }
    }
  }

  function verseNotifTick(force) {
    if (!VST.on) return;
    if (!notifGranted()) return;
    var now = new Date(), today = dateKey();
    if (!force && VST.last === today) return;
    var parts = String(VST.time || "08:00").split(":");
    var hh = +parts[0] || 0, mm = +parts[1] || 0;
    var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
    if (!force && now < due) return;
    var ent = verseEntryFor(0);
    verseText(ent.item.k, function (txt) {
      showVerseNotif(ent.item, txt, verseLabel(ent.item.k));
      if (!force) { VST.last = today; saveVST(); }
    });
  }

  function buildVerseView() {
    var v = mk("div", "view"); v.id = "view-verse";
    var head = mk("div", "vhead");
    head.innerHTML = '<button class="vback" data-sback="home" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><b>آية اليوم</b><span class="vsp"></span>';
    v.appendChild(head);

    var card = mk("div", "s-verse-card"); card.id = "sVerseCard";
    card.innerHTML =
      '<div class="s-vtop"><b id="sVerseKicker">آية النهاردة</b><span class="s-tag" id="sVerseTag">—</span></div>' +
      '<div class="s-verse-text" id="sVerseText">…</div>' +
      '<div class="s-verse-ref" id="sVerseRef">—</div>' +
      '<div class="s-taf" id="sVerseTaf" style="display:none"><h4>التفسير الميسر</h4><p id="sTafText"></p><button class="s-more" id="sTafMore" style="display:none">اقرأ التفسير كامل</button></div>';
    v.appendChild(card);

    var nav = mk("div", "s-row"); nav.style.marginBottom = "12px";
    var bPrev = mk("button", "s-btn ghost"); bPrev.innerHTML = "آية أمس";
    var bToday = mk("button", "s-btn gold"); bToday.innerHTML = "النهاردة";
    var bNext = mk("button", "s-btn ghost"); bNext.innerHTML = "آية بكرة";
    nav.appendChild(bPrev); nav.appendChild(bToday); nav.appendChild(bNext);
    v.appendChild(nav);

    var row = mk("div", "s-row"); row.style.marginBottom = "14px";
    var bCopy = mk("button", "s-btn"); bCopy.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M15 5.5H6.5A1.5 1.5 0 0 0 5 7v8.5"/></svg>نسخ';
    var bShare = mk("button", "s-btn"); bShare.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.8 15.6 6.3M8.4 13.2l7.2 4.5"/></svg>مشاركة';
    row.appendChild(bCopy); row.appendChild(bShare);
    v.appendChild(row);

    var setCard = mk("div", "card");
    setCard.innerHTML =
      '<div class="shead"><div class="stitle">إشعار يومي</div></div>' +
      '<div class="s-toggle"><div class="s-tl"><b>آية الصبح</b><span>إشعار فيه آية النهاردة مع مصدرها</span></div><div class="s-sw" id="sVerseSw" role="switch" aria-checked="false" tabindex="0"><i></i></div></div>' +
      '<div class="s-toggle"><div class="s-tl"><b>وقت الإشعار</b><span>بيظهر وانت فاتح التطبيق (زي تنبيه الأذان)</span></div><input class="s-time" id="sVerseTime" type="time" value="08:00" aria-label="وقت إشعار آية اليوم"></div>' +
      '<div class="s-note" id="sVersePerm" style="margin-top:10px"></div>' +
      '<button class="s-btn" id="sVerseTry" style="margin-top:2px">جرّب الإشعار دلوقتي</button>';
    v.appendChild(setCard);

    document.querySelector(".wrap").appendChild(v);

    var cur = null, tafFull = "";
    function paint(off) {
      verseOff = off;
      var ent = verseEntryFor(off);
      var kicker = $("sVerseKicker"), tag = $("sVerseTag"), vt = $("sVerseText"), vr = $("sVerseRef"), taf = $("sVerseTaf");
      if (kicker) kicker.textContent = off === 0 ? "آية النهاردة" : (off < 0 ? "آية أمس" : "آية بكرة");
      if (tag) tag.textContent = ent.item.t;
      if (vt) vt.textContent = "…";
      if (vr) vr.textContent = "…";
      if (taf) taf.style.display = "none";
      loadSurahs(function () {
        var lbl = verseLabel(ent.item.k);
        if (vr) vr.textContent = lbl;
        if (cur) cur.ref = lbl;
      });
      verseText(ent.item.k, function (txt) {
        cur = { text: txt, ref: verseLabel(ent.item.k), k: ent.item.k };
        if (vt) vt.textContent = txt || "مش عارف أحمّل نص المصحف — جرّب وانت متصل بالنت مرة واحدة.";
      });
      tafsirOf(ent.item.k, function (tx) {
        tafFull = tx || "";
        var body = $("sTafText"), more = $("sTafMore");
        if (!tx) { if (taf) taf.style.display = "none"; return; }
        if (taf) taf.style.display = "block";
        if (body) body.textContent = tx.length > 260 ? tx.slice(0, 260) + "…" : tx;
        if (more) more.style.display = tx.length > 260 ? "inline-block" : "none";
      });
    }
    bPrev.addEventListener("click", function () { paint(verseOff - 1); });
    bNext.addEventListener("click", function () { paint(verseOff + 1); });
    bToday.addEventListener("click", function () { paint(0); });
    var more = $("sTafMore");
    if (more) more.addEventListener("click", function () {
      var body = $("sTafText");
      if (body) body.textContent = tafFull;
      more.style.display = "none";
    });
    bCopy.addEventListener("click", function () {
      if (!cur) return;
      var txt = cur.text + " — " + cur.ref;
      try {
        navigator.clipboard.writeText(txt).then(function () { toast("اتنستخت"); }, function () { toast("مش عارف أنسخ"); });
      } catch (e) { toast("مش عارف أنسخ"); }
    });
    bShare.addEventListener("click", function () {
      if (!cur) return;
      var txt = cur.text + "\n— " + cur.ref + "\nمن تطبيق إذاعة القرآن الكريم";
      if (navigator.share) navigator.share({ text: txt }).catch(function () { });
      else { try { navigator.clipboard.writeText(txt); toast("اتنستخت — الصقها في أي مكان"); } catch (e) { } }
    });

    function syncSet() {
      var sw = $("sVerseSw"), tm = $("sVerseTime"), perm = $("sVersePerm");
      if (sw) { sw.classList.toggle("on", !!VST.on); sw.setAttribute("aria-checked", VST.on ? "true" : "false"); }
      if (tm) tm.value = VST.time || "08:00";
      if (perm) {
        if (!notifSupported()) perm.innerHTML = "المتصفح ده مش بيدعم الإشعارات. الشاشة والآية شغالين عادي.";
        else if (Notification.permission === "denied") perm.innerHTML = "الإشعارات مرفوضة من إعدادات المتصفح — تفتحها من إعدادات الموقع.";
        else if (Notification.permission === "granted") perm.innerHTML = "الإشعارات مسموحة ✓ — <b>بيظهر وانت فاتح التطبيق</b>. على الآيفون لازم التطبيق يكون مضاف للشاشة الرئيسية.";
        else perm.innerHTML = "لسه محتاج إذن الإشعارات — أول ما تشغّل الزرار هيطلبها.";
      }
    }
    var sw = $("sVerseSw");
    if (sw) {
      var toggle = function () {
        if (!VST.on) {
          if (!notifSupported()) { toast("المتصفح مش بيدعم الإشعارات"); return; }
          if (Notification.permission === "default") {
            Notification.requestPermission().then(function (p) {
              if (p === "granted") { VST.on = true; saveVST(); syncSet(); toast("اتفعّل — آية كل يوم"); }
              else { VST.on = false; saveVST(); syncSet(); toast("من غير إذن الإشعارات مش هيظهر"); }
            }).catch(function () { });
            return;
          }
          if (Notification.permission !== "granted") { toast("الإشعارات مرفوضة من المتصفح"); return; }
        }
        VST.on = !VST.on; saveVST(); syncSet();
        toast(VST.on ? "الإشعار اليومي اتفعّل" : "الإشعار اليومي اتوقف");
      };
      sw.addEventListener("click", toggle);
      sw.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    }
    var tm = $("sVerseTime");
    if (tm) tm.addEventListener("change", function () {
      VST.time = tm.value || "08:00"; saveVST(); toast("الوقت اتظبط على " + num(VST.time));
    });
    var tryBtn = $("sVerseTry");
    if (tryBtn) tryBtn.addEventListener("click", function () {
      if (!notifSupported()) { toast("المتصفح مش بيدعم الإشعارات"); return; }
      if (Notification.permission === "default") {
        Notification.requestPermission().then(function (p) {
          syncSet();
          if (p === "granted") verseNotifTick(true);
        }).catch(function () { });
        return;
      }
      if (Notification.permission !== "granted") { toast("الإشعارات مرفوضة من المتصفح"); return; }
      verseNotifTick(true);
    });
    syncSet();
    paint(0);
    return v;
  }

  /* ================================================================
     ٢٨ — تحدي 30 يوم
     ================================================================ */
  var CH = readJSON("qr_s_chal", { start: "" });
  if (!CH || typeof CH !== "object") CH = { start: "" };
  function saveCH() { writeJSON("qr_s_chal", CH); }
  function chalTarget() {
    var S = appS();
    var t = S && S.wird ? +S.wird.target : 0;
    return t > 0 ? t : 20;
  }
  function wirdDays() {
    var S = appS();
    return (S && S.wird && S.wird.days) ? S.wird.days : {};
  }
  function chalModel() {
    var start = CH.start ? new Date(CH.start + "T00:00:00") : null;
    var days = wirdDays(), target = chalTarget();
    var today = dateKey(), cells = [], done = 0, part = 0;
    for (var i = 0; i < 30; i++) {
      var dt = start ? addDays(start, i) : null;
      var k = dt ? dateKey(dt) : "";
      var pages = k ? (+days[k] || 0) : 0;
      var st = "future";
      if (start) {
        if (pages >= target) { st = "done"; done++; }
        else if (k === today) st = "today";
        else if (k < today) st = pages > 0 ? "part" : "miss";
        else st = "future";
        if (pages > 0 && pages < target) part++;
      } else st = "future";
      cells.push({ i: i + 1, k: k, pages: pages, st: st, isToday: k === today });
    }
    var dayNo = 0;
    if (start) dayNo = Math.max(0, Math.min(30, dayIndex(new Date()) - dayIndex(start) + 1));
    return { start: start, target: target, cells: cells, done: done, part: part, dayNo: dayNo, today: today, todayPages: (+days[today] || 0) };
  }

  function buildChallengeView() {
    var v = mk("div", "view"); v.id = "view-challenge";
    var head = mk("div", "vhead");
    head.innerHTML = '<button class="vback" data-sback="home" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><b>تحدي 30 يوم</b><span class="vsp"></span>';
    v.appendChild(head);

    var hero = mk("div", "s-hero");
    hero.innerHTML = '<h2>ثلاثين يوم على الورد</h2><p>كل يوم تسجّل وردك، والشبكة بتتعلّم لوحدها. التحدي بيقرا من «ورد اليوم» اللي في الرئيسية — نفس الرقم، مش حساب تاني.</p>';
    v.appendChild(hero);

    var prog = mk("div", "card");
    prog.innerHTML =
      '<div class="s-chal-top">' +
      '<div class="s-ring" id="sChalRing"><b id="sChalPct">0%<small>من التحدي</small></b></div>' +
      '<div class="s-chal-info"><b id="sChalTitle">—</b><span id="sChalSub">—</span></div>' +
      '</div>' +
      '<div class="s-bar"><i id="sChalBar"></i></div>' +
      '<div class="s-note" id="sChalFoot" style="margin:8px 0 0"></div>';
    v.appendChild(prog);

    var todayCard = mk("div", "s-today-card"); todayCard.id = "sChalToday";
    todayCard.innerHTML =
      '<div class="s-tc-hd"><b id="sChalTodayTitle">ورد النهاردة</b><span class="s-tag" id="sChalTodayTag">—</span></div>' +
      '<div class="s-big" id="sChalTodayNum">0<small>صفحة</small></div>' +
      '<div class="s-bar"><i id="sChalTodayBar"></i></div>' +
      '<div class="s-pages" id="sChalTodayPages"></div>' +
      '<div class="s-row" style="margin-top:10px">' +
      '<button class="s-btn gold" id="sChalPlus">+ صفحة</button>' +
      '<button class="s-btn" id="sChalMinus">− صفحة</button>' +
      '</div>';
    v.appendChild(todayCard);

    var gridCard = mk("div", "card");
    gridCard.innerHTML = '<div class="shead"><div class="stitle">الشبكة</div><span class="s-tag" id="sChalGridTag">—</span></div><div class="s-grid30" id="sChalGrid"></div>';
    v.appendChild(gridCard);

    var tgtCard = mk("div", "card");
    tgtCard.innerHTML = '<div class="shead"><div class="stitle">هدف اليوم</div><span class="s-tag" id="sChalTgtTag">—</span></div>' +
      '<div class="s-chips" id="sChalTargets" style="padding-bottom:2px"></div>' +
      '<div class="s-note" style="margin:0">الهدف هو نفس هدف «ورد اليوم» في الرئيسية — تغييره هنا بيغيّره هناك.</div>';
    v.appendChild(tgtCard);

    var actions = mk("div", "s-row");
    var bStart = mk("button", "s-btn gold"); bStart.id = "sChalStart"; bStart.textContent = "ابدأ التحدي";
    var bReset = mk("button", "s-btn"); bReset.id = "sChalReset"; bReset.textContent = "ابدأ من جديد";
    actions.appendChild(bStart); actions.appendChild(bReset);
    v.appendChild(actions);

    document.querySelector(".wrap").appendChild(v);

    function render() {
      var m = chalModel();
      var pct = Math.round(m.done / 30 * 100);
      var ring = $("sChalRing");
      if (ring) ring.style.setProperty("--p", pct);
      if ($("sChalPct")) $("sChalPct").innerHTML = num(pct) + "٪<small>من التحدي</small>";
      if ($("sChalTitle")) $("sChalTitle").textContent = m.start ? ("يوم " + num(Math.max(1, m.dayNo)) + " من 30") : "التحدي لسه ما بدأش";
      var sub = "";
      if (!m.start) sub = "دوس «ابدأ التحدي» والعداد بيبدأ من النهاردة.";
      else sub = "خلصت " + num(m.done) + " يوم · فاضل " + num(Math.max(0, 30 - m.done)) + " يوم" + (m.part ? " · " + num(m.part) + " يوم فيه ورد ناقص" : "");
      if ($("sChalSub")) $("sChalSub").textContent = sub;
      if ($("sChalBar")) $("sChalBar").style.width = pct + "%";
      if ($("sChalFoot")) {
        $("sChalFoot").innerHTML = m.start
          ? ("بدأت في <b>" + arDate(m.start) + "</b> · الهدف <b>" + num(m.target) + "</b> صفحة في اليوم")
          : "التحدي 30 يوم متواصلين، وكل يوم بيتحسب لما وردك يوصل الهدف.";
      }

      var tp = m.todayPages;
      if ($("sChalTodayNum")) $("sChalTodayNum").innerHTML = num(tp) + "<small>من " + num(m.target) + " صفحة</small>";
      if ($("sChalTodayBar")) $("sChalTodayBar").style.width = Math.min(100, Math.round(tp / m.target * 100)) + "%";
      if ($("sChalTodayTag")) {
        var doneToday = tp >= m.target;
        $("sChalTodayTag").textContent = doneToday ? "خلصت وردك ✓" : (tp > 0 ? "كمّل" : "لسه");
      }
      if ($("sChalTodayPages")) {
        var dIdx = m.dayNo > 0 ? m.dayNo - 1 : 0;
        var pFrom = Math.floor(dIdx * 600 / 30) + 1, pTo = Math.floor((dIdx + 1) * 600 / 30);
        $("sChalTodayPages").textContent = m.start
          ? ("لو ماشي على ختمة في 30 يوم: صفحة " + num(pFrom) + " إلى " + num(pTo) + " من المصحف.")
          : "بعد ما تبدأ، هنا بيظهر لك اقتراح صفحات المصحف لليوم.";
      }

      var grid = $("sChalGrid");
      if (grid) {
        grid.innerHTML = "";
        m.cells.forEach(function (c) {
          var b = mk("button", "s-day " + c.st + (c.isToday ? " today" : ""));
          b.type = "button";
          b.textContent = num(c.i);
          b.title = c.k ? (c.k + " · " + num(c.pages) + " صفحة") : "";
          b.addEventListener("click", function () {
            if (!m.start) { toast("ابدأ التحدي الأول"); return; }
            toast("يوم " + num(c.i) + (c.k ? (" — " + num(c.pages) + " من " + num(m.target) + " صفحة") : ""));
          });
          grid.appendChild(b);
        });
      }
      if ($("sChalGridTag")) $("sChalGridTag").textContent = num(m.done) + "/30";
      if ($("sChalTgtTag")) $("sChalTgtTag").textContent = num(m.target) + " صفحة";

      var tgt = $("sChalTargets");
      if (tgt) {
        tgt.innerHTML = "";
        [5, 10, 15, 20, 25, 30, 40, 60].forEach(function (n) {
          var b = mk("button", "s-chip" + (n === m.target ? " on" : ""), num(n) + " صفحة");
          b.type = "button";
          b.addEventListener("click", function () {
            var S = appS();
            if (!S || !S.wird) return;
            S.wird.target = n; saveApp();
            var wt = $("wirdTarget"); if (wt) wt.textContent = String(n);
            render(); toast("هدف اليوم بقى " + num(n) + " صفحة");
          });
          tgt.appendChild(b);
        });
      }
      if ($("sChalStart")) $("sChalStart").style.display = m.start ? "none" : "flex";
      if ($("sChalReset")) $("sChalReset").style.display = m.start ? "flex" : "none";
    }

    function bumpWird(delta) {
      var b = delta > 0 ? $("wirdPlus") : $("wirdMinus");
      if (b) { b.click(); return; }
      var S = appS();
      if (!S || !S.wird) return;
      S.wird.days = S.wird.days || {};
      var k = dateKey(), n = (+S.wird.days[k] || 0) + delta;
      S.wird.days[k] = n < 0 ? 0 : n;
      saveApp();
    }
    if ($("sChalPlus")) $("sChalPlus").addEventListener("click", function () {
      if (!CH.start) { toast("ابدأ التحدي الأول"); return; }
      bumpWird(1);
      render();
    });
    if ($("sChalMinus")) $("sChalMinus").addEventListener("click", function () {
      if (!CH.start) { toast("ابدأ التحدي الأول"); return; }
      bumpWird(-1);
      render();
    });
    if ($("sChalStart")) $("sChalStart").addEventListener("click", function () {
      CH.start = dateKey(); saveCH(); render(); toast("التحدي بدأ — بالتوفيق");
    });
    if ($("sChalReset")) $("sChalReset").addEventListener("click", function () {
      if (!confirm("نبدأ التحدي من أول وجديد؟ الأيام اللي فاتت هتتشال من التحدي (وردك نفسه مش هيتغير).")) return;
      CH.start = dateKey(); saveCH(); render(); toast("تحدي جديد من النهاردة");
    });
    render();
    v.__render = render;
    return v;
  }

  /* ================================================================
     ٢٩ — أدعية مختارة
     ================================================================ */
  var DUA_CACHE = {};

  /* أدعية نبوية من حصن المسلم — النصوص بتيجي من duas-data.js (مولّدة من
     hisnmuslim.com، مفيش حرف مكتوب بإيد). بتتضاف لنفس القسم، مش قسم تاني. */
  var DUA_EXTRA_DONE = false;
  function addHisnDuas() {
    var D = window.Q24_DUAS;
    if (DUA_EXTRA_DONE || !D || !D.groups) return;
    DUA_EXTRA_DONE = true;
    D.groups.forEach(function (g, i) {
      if (!g || !g.items || !g.items.length) return;
      DUA_CATS.push({
        id: "hisn" + i,
        name: g.g,
        items: g.items.map(function (it) { return { t: it.t, s: it.s }; })
      });
    });
  }

  function buildDuasView() {
    var v = mk("div", "view"); v.id = "view-duas";
    var head = mk("div", "vhead");
    head.innerHTML = '<button class="vback" data-sback="home" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><b>أدعية مختارة</b><span class="vsp"></span>';
    v.appendChild(head);

    var hero = mk("div", "s-hero");
    hero.innerHTML = '<h2>أدعية مصنّفة</h2><p>كل دعاء هنا مصدره مكتوب تحته: آية من المصحف بنصها الكامل، أو ذكر من أذكار التطبيق، أو دعاء نبوي من حصن المسلم. مفيش نص مكتوب بالتقريب.</p>';
    v.appendChild(hero);

    var chips = mk("div", "s-chips"); chips.id = "sDuaChips";
    v.appendChild(chips);
    var list = mk("div"); list.id = "sDuaList";
    v.appendChild(list);

    document.querySelector(".wrap").appendChild(v);

    addHisnDuas();
    var curCat = DUA_CATS[0].id;
    function render() {
      chips.innerHTML = "";
      DUA_CATS.forEach(function (c) {
        var b = mk("button", "s-chip" + (c.id === curCat ? " on" : ""), c.name);
        b.type = "button";
        b.addEventListener("click", function () { curCat = c.id; render(); });
        chips.appendChild(b);
      });
      list.innerHTML = "";
      var cat = DUA_CATS.filter(function (c) { return c.id === curCat; })[0];
      if (!cat) return;
      cat.items.forEach(function (it, idx) {
        var card = mk("div", "s-dua");
        var top = mk("div", "s-dtop");
        var title = mk("div", "s-dt", cat.name + " · " + num(idx + 1));
        top.appendChild(title);
        if (it.adh) {
          var a = adhById(it.adh);
          if (a && a.n > 1) top.appendChild(mk("span", "s-cnt", "× " + num(a.n)));
        }
        card.appendChild(top);
        var txt = mk("div", "s-dtxt", "…");
        card.appendChild(txt);
        var foot = mk("div", "s-dfoot");
        var src = mk("span", "s-src", "");
        foot.appendChild(src);
        var bCopy = mk("button", "s-mini", "نسخ");
        foot.appendChild(bCopy);
        card.appendChild(foot);
        list.appendChild(card);

        if (it.adh) {
          var ad = adhById(it.adh);
          if (ad) {
            txt.textContent = ad.t;
            src.textContent = "من أذكار التطبيق";
            bCopy.addEventListener("click", function () {
              try { navigator.clipboard.writeText(ad.t); toast("اتنستخ"); } catch (e) { }
            });
          } else { txt.textContent = "—"; }
          return;
        }
        if (it.t) {
          txt.textContent = it.t;
          src.textContent = it.s || "";
          bCopy.addEventListener("click", function () {
            try {
              navigator.clipboard.writeText(it.t + (it.s ? "\n— " + it.s : ""));
              toast("اتنستخ");
            } catch (e) { }
          });
          return;
        }
        var key = Array.isArray(it.k) ? it.k.join(",") : it.k;
        if (DUA_CACHE[key]) { txt.textContent = DUA_CACHE[key].t; src.textContent = DUA_CACHE[key].s; }
        else {
          verseText(it.k, function (t) {
            loadSurahs(function () {
              var label = verseLabel(Array.isArray(it.k) ? it.k : [it.k]);
              DUA_CACHE[key] = { t: t, s: label };
              txt.textContent = t || "—";
              src.textContent = label;
            });
          });
        }
        bCopy.addEventListener("click", function () {
          var t = DUA_CACHE[key] ? DUA_CACHE[key].t : "";
          if (!t) return;
          var label = DUA_CACHE[key].s;
          try { navigator.clipboard.writeText(t + "\n— " + label); toast("اتنستخ"); } catch (e) { }
        });
      });
    }
    v.__setCat = function (id) {
      if (DUA_CATS.some(function (c) { return c.id === id; })) { curCat = id; render(); }
    };
    render();
    return v;
  }

  /* ================================================================
     ٣٠ — اسأل (قاعدة offline من سلسلة قصص الأنبياء)
     ================================================================ */
  var ASK_INDEX = null;
  var STOP = {};
  ("من في هو هي هم عن علي الي الى ايه ايش ما ماذا ليه لماذا ازاي كيف امتي متي فين اين مين هل كان كانت قد لقد ان هذا هذه ذلك التي الذي وكان مع بعد قبل كل شي شيء يا ثم ولا او لو ايضا يعني قولي قول لي احكي حكايه قصه حكايات عني عنه عنها اذكر اذكرلي عايز اعرف").split(" ").forEach(function (w) { STOP[QNorm(w)] = 1; });

  function QNorm(s) {
    return String(s || "")
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }
  function tokens(q) {
    return QNorm(q).split(" ").filter(function (t) { return t.length > 1 && !STOP[t]; });
  }

  function buildAskIndex() {
    if (ASK_INDEX) return ASK_INDEX;
    var idx = [];
    var stories = [];
    try { stories = (window.STORIES || []).filter(function (s) { return !/-\d+$/.test(s.id); }); } catch (e) { stories = []; }
    stories.forEach(function (s) {
      var blocks = s.blocks || [];
      var head = "";
      blocks.forEach(function (b, i) {
        if (b.t === "h") { head = b.x || ""; return; }
        var x = String(b.x || "").trim();
        if (!x) return;
        idx.push({
          id: s.id, name: s.name, epithet: s.epithet || "", head: head,
          i: i, t: b.t, x: x, r: b.r || "", n: QNorm(x)
        });
      });
    });
    var df = {};
    idx.forEach(function (e) {
      var seen = {};
      e.n.split(" ").forEach(function (w) { if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; } });
    });
    ASK_INDEX = { rows: idx, df: df, n: idx.length };
    return ASK_INDEX;
  }

  function scoreRow(row, toks, df, total) {
    var sc = 0;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (row.n.indexOf(t) < 0) continue;
      var d = df[t] || 1;
      sc += Math.log(1 + total / d);
    }
    if (sc > 0) {
      /* ترجيح بسيط للأول (التعريف) وبالنصوص المتوسطة */
      sc += Math.max(0, 0.5 - row.i / 400);
      var len = row.x.length;
      if (len > 520) sc -= 0.35;
    }
    return sc;
  }

  function askAnswer(q, pinned) {
    var A = buildAskIndex();
    var toks = tokens(q);
    var byStory = {};
    A.rows.forEach(function (r) {
      if (pinned && r.id !== pinned) return;
      var sc = scoreRow(r, toks, A.df, A.n);
      if (!byStory[r.id]) byStory[r.id] = { id: r.id, name: r.name, epithet: r.epithet, score: 0, rows: [] };
      var st = byStory[r.id];
      if (sc > 0) { st.rows.push({ r: r, sc: sc }); st.score += sc; }
    });
    var list = Object.keys(byStory).map(function (k) { return byStory[k]; });
    // ترجيح باسم النبي لو السؤال فيه اسمه
    list.forEach(function (st) {
      var nm = QNorm(st.name + " " + st.epithet);
      toks.forEach(function (t) { if (nm.indexOf(t) >= 0) st.score += 4; });
    });
    list = list.filter(function (st) { return st.rows.length || st.score > 0; });
    list.sort(function (a, b) { return b.score - a.score; });
    var best = list[0];
    if (!best) return { story: null, blocks: [], toks: toks };
    best.rows.sort(function (a, b) { return b.sc - a.sc; });
    /* نجمّع النتيحة حسب القسم ونختار القسم الأقوى، عشان الإجابة تبقى من مكان واحد مفهوم */
    var secScore = {};
    best.rows.forEach(function (x) {
      var k = x.r.head || "_";
      secScore[k] = (secScore[k] || 0) + x.sc;
    });
    var bestSec = null, bestSecScore = -1;
    Object.keys(secScore).forEach(function (k) {
      var v = secScore[k];
      if (k.indexOf("خاتمة") >= 0 || k.indexOf("الدرس") >= 0) v *= 0.55;
      if (v > bestSecScore) { bestSecScore = v; bestSec = k; }
    });
    var secRows = best.rows.filter(function (x) { return (x.r.head || "_") === bestSec; });
    var pSec = secRows.filter(function (x) { return x.r.t === "p"; });
    var pAll = best.rows.filter(function (x) { return x.r.t === "p"; });
    var vAll = best.rows.filter(function (x) { return x.r.t === "v"; });
    var chosen = pSec.length ? pSec.slice(0, 2) : pAll.slice(0, 2);
    if (!chosen.length) chosen = best.rows.slice(0, 2);
    /* نضيف آية واحدة كدليل لو مكانها */
    if (vAll.length && chosen.length < 3) {
      var vid = {};
      chosen.forEach(function (x) { vid[x.r.i] = 1; });
      var add = vAll.filter(function (x) { return !vid[x.r.i]; })[0];
      if (add) chosen.push(add);
    }
    var picked = chosen.map(function (x) { return x.r; });
    picked.sort(function (a, b) { return a.i - b.i; });
    return { story: best, blocks: picked, toks: toks };
  }

  function askSection(storyId, headText) {
    var A = buildAskIndex();
    var rows = A.rows.filter(function (r) { return r.id === storyId; });
    if (!rows.length) return [];
    var startIdx = -1;
    if (headText) {
      for (var i = 0; i < rows.length; i++) {
        if (QNorm(rows[i].head) === QNorm(headText)) { startIdx = i; break; }
      }
      if (startIdx < 0) {
        for (var j = 0; j < rows.length; j++) {
          if (QNorm(rows[j].head).indexOf(QNorm(headText)) >= 0) { startIdx = j; break; }
        }
      }
    }
    if (startIdx < 0) return rows.slice(0, 3);
    var head = rows[startIdx].head, out = [];
    for (var k = startIdx; k < rows.length; k++) {
      if (k > startIdx && rows[k].head !== head) break;
      out.push(rows[k]);
      if (out.length >= 4) break;
    }
    return out;
  }

  var ASK_Q = [
    { q: "مين آدم؟", id: "adam", h: "مقدمة" },
    { q: "ليه إبليس رفض يسجد لآدم؟", id: "adam", h: "٤ — إبليس" },
    { q: "إيه حكاية الشجرة والوسوسة؟", id: "adam", h: "٥ — الجنة والشجرة" },
    { q: "إزاي آدم تاب؟", id: "adam", h: "٨ — التوبة" },
    { q: "مين إدريس؟", id: "idris", h: "مقدمة" },
    { q: "قصة نوح والطوفان", id: "nuh", h: "٧ — القرار" },
    { q: "كام سنة دعا نوح قومه؟", id: "nuh", h: "١ — ألف سنة إلا خمسين" },
    { q: "ليه ربنا أغرق قوم نوح؟", id: "nuh", h: "٣ — الرد" },
    { q: "مين هود وقومه عاد؟", id: "hud", h: "مقدمة" },
    { q: "إزاي كانت نهاية قوم عاد؟", id: "hud", h: "٨ — النجاة والهلاك" },
    { q: "قصة صالح والناقة", id: "salih", h: "٢ — التكبر" },
    { q: "إيه اللي حصل في قوم ثمود؟", id: "salih", h: "٦ — العاقبة" },
    { q: "مين إبراهيم عليه السلام؟", id: "ibrahim", h: "مقدمة" },
    { q: "إبراهيم والمواجهة مع أبوه", id: "ibrahim", h: "٣ — المواجهة مع الأب" },
    { q: "إبراهيم والقمر والشمس", id: "ibrahim", h: "٤ — القمر والشمس" },
    { q: "قصة قوم لوط", id: "lut", h: "٢ — الفاحشة" },
    { q: "مين شعيب وأهل مدين؟", id: "shuaib", h: "١ — اعبُدوا الله وأوفوا الكيل" },
    { q: "إسماعيل في وادي غير زرع", id: "ismail", h: "١ — وادٍ بغير زرع" },
    { q: "قصة الذبيح والفداء", id: "ismail", h: "٤ — الفداء" },
    { q: "بشرى إسحاق", id: "ishaq", h: "١ — الضيف" },
    { q: "قصة يعقوب والقميص", id: "yaqub", h: "٣ — القميص" },
    { q: "مين إلياس؟", id: "ilyas", h: "مقدمة" },
    { q: "مين اليسع؟", id: "alyasa", h: "مقدمة" },
    { q: "دعاء زكريا في المحراب", id: "zakariya", h: "٢ — الدعاء الخفي" },
    { q: "قصة يحيى واسمه", id: "yahya", h: "١ — الاسم من الله" },
    { q: "معجزات عيسى عليه السلام", id: "isa", h: "٢ — الرسالة" },
    { q: "كلام عيسى في المهد", id: "isa", h: "٥ — الكلام في المهد" },
    { q: "قصة النبي محمد ﷺ", id: "muhammad", h: "مقدمة" },
    { q: "أخلاق النبي ﷺ", id: "muhammad", h: "٣ — الخلق" },
    { q: "خاتم النبيين والرحمة", id: "muhammad", h: "٥ — خاتم النبيين ورحمة" }
  ];

  function buildAskView() {
    var v = mk("div", "view"); v.id = "view-ask";
    var head = mk("div", "vhead");
    head.innerHTML = '<button class="vback" data-sback="home" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><b>اسأل</b><span class="vsp"></span>';
    v.appendChild(head);

    var hero = mk("div", "s-hero");
    hero.innerHTML = '<h2>اسأل عن القصص</h2><p>قاعدة شغالة من غير نت، مبنيّة على سلسلة «قصص الأنبياء» اللي جوه التطبيق — آيات من المصحف وتفسير الميسر. مفيش إجابة من برّه.</p>';
    v.appendChild(hero);

    var box = mk("div", "s-askbox");
    var inp = mk("input"); inp.id = "sAskInput"; inp.type = "search"; inp.setAttribute("placeholder", "اسأل: مين نوح؟ / قصة الطوفان / أخلاق النبي"); inp.setAttribute("aria-label", "سؤال عن القصص");
    var bGo = mk("button"); bGo.id = "sAskGo"; bGo.setAttribute("aria-label", "اسأل");
    bGo.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.4 20.4"/></svg>';
    box.appendChild(inp); box.appendChild(bGo);
    v.appendChild(box);

    var chips = mk("div", "s-chips"); chips.id = "sAskChips";
    v.appendChild(chips);

    var ans = mk("div"); ans.id = "sAskAns";
    v.appendChild(ans);

    var note = mk("div", "s-note");
    note.innerHTML = "الإجابات بتتجمّع من نص الحلقات نفسها. لو السؤال مش موجود في السلسلة، هقولك صريح إنه مش موجود وأقترح عليك أقرب حاجة.";
    v.appendChild(note);

    document.querySelector(".wrap").appendChild(v);

    function renderChips() {
      chips.innerHTML = "";
      ASK_Q.slice(0, 12).forEach(function (item) {
        var b = mk("button", "s-chip", item.q);
        b.type = "button";
        b.addEventListener("click", function () { inp.value = item.q; run(item); });
        chips.appendChild(b);
      });
    }

    function blockEl(r) {
      if (r.t === "v") {
        var d = mk("div", "s-v", r.x);
        var i = mk("i", null, r.r || "");
        d.appendChild(i);
        return d;
      }
      if (r.t === "n") {
        var p = mk("p", null, r.x);
        p.style.color = "var(--muted)";
        return p;
      }
      return mk("p", null, r.x);
    }

    function run(item) {
      var q = item && item.q ? item.q : (inp.value || "").trim();
      if (!q) { toast("اكتب سؤالك الأول"); return; }
      var res;
      if (item && item.id) {
        var rows = askSection(item.id, item.h);
        var nm = "";
        try {
          (window.STORIES || []).forEach(function (s) { if (s.id === item.id) nm = s.name; });
        } catch (e) { }
        res = { story: { id: item.id, name: nm || "", epithet: "" }, blocks: rows, toks: tokens(q) };
        if (!rows.length) res = askAnswer(q, item.id);
      } else {
        res = askAnswer(q, null);
      }
      ans.innerHTML = "";
      var card = mk("div", "s-ans");
      var headRow = mk("div", "s-ahead");
      headRow.innerHTML = '<svg viewBox="0 0 24 24" style="width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2"><circle cx="12" cy="12" r="8.4"/><path d="M12 8.2v4.4l3 1.8"/></svg>';
      headRow.appendChild(mk("span", null, "سؤالك:"));
      card.appendChild(headRow);
      var qline = mk("p", null, q);
      qline.style.fontWeight = "700";
      card.appendChild(qline);

      if (!res.blocks.length) {
        card.appendChild(mk("div", "s-none", "مفيش إجابة للسؤال ده في سلسلة القصص اللي جوه التطبيق. جرّب تسأل باسم نبي أو بحدث: «قصة نوح»، «الطوفان»، «إبراهيم والنار»، «أخلاق النبي»."));
        ans.appendChild(card);
        return;
      }
      var nmRow = mk("div", "s-ahead");
      var nmB = mk("b", null, res.story.name || "من القصص");
      nmRow.appendChild(nmB);
      if (res.story.epithet) nmRow.appendChild(mk("span", null, "· " + res.story.epithet));
      card.appendChild(nmRow);

      res.blocks.forEach(function (r) { card.appendChild(blockEl(r)); });

      var btn = mk("button", "s-btn gold"); btn.style.marginTop = "4px";
      btn.textContent = "افتح القصة كاملة";
      btn.addEventListener("click", function () {
        try {
          if (QR.showView) QR.showView("stories");
          setTimeout(function () {
            /* القصص بترسم على دفعات (بند ١٣٣): نرسم لحد الصف المطلوب قبل ما ندوس عليه */
            if (window.QRLazy) {
              QRLazy.ensureKey(document.getElementById("storyList"), String(res.story.id).replace(/-\d+$/, ""));
              QRLazy.ensureKey(document.getElementById("storyList"), res.story.id);
            }
            var it = document.querySelector('#storyList [data-story="' + res.story.id + '"]');
            if (it) it.click();
            else toast("الحلقة دي مش متاحة كاملة في السلسلة");
          }, 140);
        } catch (e) { }
      });
      card.appendChild(btn);
      var src = mk("div", "s-note", "المصدر: حلقة «" + (res.story.name || "") + "» من سلسلة القصص — آيات المصحف وتفسير الميسر.");
      src.style.margin = "10px 0 0";
      card.appendChild(src);
      ans.appendChild(card);
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    bGo.addEventListener("click", function () { run(null); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(null); } });
    renderChips();
    v.__ask = function (q) { inp.value = q; run(null); };
    return v;
  }

  /* ================================================================
     المداخل + التوجيه
     ================================================================ */
  var BUILT = {};
  var BUILDERS = {
    share: buildShareView,
    verse: buildVerseView,
    challenge: buildChallengeView,
    duas: buildDuasView,
    ask: buildAskView
  };

  function sGo(name) {
    if (name !== "home" && BUILDERS[name] && !BUILT[name]) {
      try { BUILDERS[name](); BUILT[name] = true; } catch (e) { }
    }
    if (name === "home") {
      try { if (QR.showView) QR.showView("home"); return; } catch (e) { }
    }
    try { if (QR.showView) QR.showView(name); } catch (e) { }
    if (name === "challenge" && BUILT.challenge) {
      var el = $("view-challenge");
      if (el && el.__render) el.__render();
    }
  }

  function entryRow(label, view, svg) {
    var b = mk("button");
    b.type = "button";
    b.setAttribute("data-sgo", view);
    b.innerHTML = (svg || "") + label + '<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    b.addEventListener("click", function () { sGo(view); });
    return b;
  }
  function injectEntries() {
    var list = document.querySelector("#view-more .morelist");
    if (list && !list.querySelector('[data-sgo="verse"]')) {
      var settingsBtn = list.querySelector('[data-view="settings"]');
      var rows = [
        entryRow("آية اليوم", "verse"),
        entryRow("تحدي 30 يوم", "challenge"),
        entryRow("أدعية مختارة", "duas"),
        entryRow("اسأل", "ask"),
        entryRow("شارك تقدمك", "share")
      ];
      rows.forEach(function (r) { if (settingsBtn) list.insertBefore(r, settingsBtn); else list.appendChild(r); });
    }

    // كارت آية اليوم في الرئيسية
    var home = $("view-home");
    var anchor = home ? (home.querySelector(".duo") || home.querySelector(".v2-tiles")) : null;
    if (home && anchor && !$("sHomeVerse")) {
      var card = mk("button", "s-home-verse"); card.id = "sHomeVerse";
      card.type = "button";
      card.innerHTML = '<div class="s-hv-top"><b>آية اليوم</b><span id="sHomeVerseTag">—</span></div><div class="s-hv-txt" id="sHomeVerseTxt">…</div><div class="s-hv-ref" id="sHomeVerseRef">—</div>';
      card.addEventListener("click", function () { sGo("verse"); });
      if (anchor.parentNode) anchor.parentNode.insertBefore(card, anchor);
      var ent = verseEntryFor(0);
      verseText(ent.item.k, function (txt) {
        if (!txt) { if (card.parentNode) card.parentNode.removeChild(card); return; }
        if ($("sHomeVerseTxt")) $("sHomeVerseTxt").textContent = txt;
        loadSurahs(function () {
          if ($("sHomeVerseRef")) $("sHomeVerseRef").textContent = verseLabel(ent.item.k);
        });
        if ($("sHomeVerseTag")) $("sHomeVerseTag").textContent = ent.item.t;
      });
    }

    // زرار «شارك تقدمك» في كارت الورد
    var plus = $("wirdPlus");
    var wirdCard = plus ? plus.closest(".card") : null;
    if (wirdCard && !$("sWirdShare")) {
      var b = mk("button", "s-btn"); b.id = "sWirdShare";
      b.style.marginTop = "10px";
      b.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.4 10.8 15.6 6.3M8.4 13.2l7.2 4.5"/></svg>شارك تقدمك كصورة';
      b.addEventListener("click", function () { sGo("share"); });
      wirdCard.appendChild(b);
    }

    // أزرار الرجوع بتاعتنا
    all("[data-sback]").forEach(function (b) {
      if (b.__sbound) return;
      b.__sbound = 1;
      b.addEventListener("click", function () { sGo(b.getAttribute("data-sback")); });
    });
  }

  /* ---------------- الإشعار اليومي ---------------- */
  function verseLoop() {
    try { verseNotifTick(false); } catch (e) { }
  }

  /* ---------------- تشغيل ---------------- */
  function init() {
    injectEntries();
    /* v192: أزرار الرجوع بتتبني من جديد مع كل رسم للشاشة (innerHTML)، فالربط مرة
       واحدة كان بيضيع — بقى فيه مستمع واحد على المستند بيغطي كل الأزرار الحالية
       واللي هتترسم بعدين. */
    if (!window.__sBackBound) {
      window.__sBackBound = 1;
      document.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest("[data-sback]") : null;
        if (!b) return;
        e.preventDefault();
        sGo(b.getAttribute("data-sback"));
      }, true);
    }
    var seg = (location.hash || "").replace(/^#/, "").split("/");
    var h = seg[0];
    if (h && BUILDERS[h]) {
      sGo(h);
      try {
        var rest = seg.slice(1).join("/");
        if (rest) {
          var arg = decodeURIComponent(rest);
          var el = document.getElementById("view-" + h);
          if (h === "ask" && el && el.__ask) el.__ask(arg);
          if (h === "duas" && el && el.__setCat) el.__setCat(arg);
        }
      } catch (e) { }
    }
    setTimeout(verseLoop, 4000);
    setInterval(verseLoop, 60000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) setTimeout(verseLoop, 800);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else setTimeout(init, 0);

  /* تصدير للاختبار والتشخيص */
  window.QRS = {
    progressData: progressData,
    drawShare: drawShare,
    verseEntryFor: verseEntryFor,
    verseText: verseText,
    tafsirOf: tafsirOf,
    verseLabel: verseLabel,
    chalModel: chalModel,
    askAnswer: askAnswer,
    askSection: askSection,
    sGo: sGo,
    data: { VERSES: VERSES, DUA_CATS: DUA_CATS, ASK_Q: ASK_Q }
  };
})();
