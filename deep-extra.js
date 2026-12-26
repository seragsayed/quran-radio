/* ============================================================================
   deep-extra.js — المسار ١٥: المصحف أعمق
   ملف مستقل بالكامل: بيقرا من window.QR بس، ومفيش أي تعديل في app.js ولا vf.js.
   - ألوان التجويد (فلاج، مقفول افتراضيًا) — بتتحسب بقواعد من نص تنزيل العثماني.
   - تفسير صوتي بجانب الآية (بصوت الجهاز على نص التفسير الميسر اللي جوّه التطبيق).
   - ترجمة المعاني بالإنجليزي (Saheeh International) تحت الآية وفي بطاقة مستقلة.
   - بحث داخل التفسير.
   - علامات الوقف بوضوح + دليل معانيها.
   - وضع القراءة السريعة: أكتر من صفحة في شاشة واحدة.
   النص القرآني كله من quran/text/uthmani.json — مفيش حرف مكتوب بإيد هنا.
   ============================================================================ */
(function () {
  "use strict";

  var QR = window.QR || {};
  var PKEY = "qr_deep_v1";

  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  /* أرقام الواجهة لاتينية دايمًا */
  function lat(n) { return String(n == null ? "" : n); }
  /* أرقام جوّه صفحة المصحف عربية */
  function arNum(n) {
    return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function toast(m) { try { if (QR.toast) QR.toast(m); } catch (e) { } }
  function sName(n) {
    try { var m = QR.surahMeta && QR.surahMeta(n); if (m && m.name) return m.name; } catch (e) { }
    return "سورة " + n;
  }

  /* ---------------- التفضيلات (مفاتيح مستقلة، مش جوّا بيانات التطبيق) ---------------- */
  var DEF = { tajweed: 0, tafkheem: 0, waqf: 1, trans: 0, audio: 1, den: 1, rate: 1 };
  var P = (function () {
    var d = {};
    for (var k in DEF) d[k] = DEF[k];
    try {
      var v = JSON.parse(localStorage.getItem(PKEY) || "null");
      if (v && typeof v === "object") { for (var j in DEF) if (v[j] != null) d[j] = v[j]; }
    } catch (e) { }
    return d;
  })();
  function saveP() { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch (e) { } }

  /* ---------------- تحميل البيانات ---------------- */
  var D = { uth: null, flat: null, offs: null, pages: null, en: null, taf: null, waqf: null };
  var waiters = { uth: [], en: [], pages: [], waqf: [] };

  function getJSON(url) {
    return fetch(url, { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }
  function later(key, cb, val) {
    if (val) { try { cb(val); } catch (e) { } return; }
    waiters[key].push(cb);
  }
  function flush(key, val) {
    var w = waiters[key]; waiters[key] = [];
    w.forEach(function (f) { try { f(val); } catch (e) { } });
  }

  function loadUth(cb) {
    if (D.uth) return cb(D.uth);
    later("uth", cb, null);
    if (waiters.uth.length > 1) return;
    getJSON("quran/text/uthmani.json").then(function (j) {
      D.uth = j && j.surahs ? j : null;
      if (D.uth) buildFlat();
      flush("uth", D.uth);
    }).catch(function () { flush("uth", null); });
  }
  function buildFlat() {
    var flat = [], offs = {};
    for (var s = 1; s <= 114; s++) {
      var su = D.uth.surahs[String(s)];
      if (!su || !su.verses) continue;
      offs[s] = flat.length;
      su.verses.forEach(function (v, i) {
        var a = Number(String(v.verse_key || "").split(":")[1]) || (i + 1);
        flat.push({ s: s, a: a, t: String(v.text_uthmani || "").replace(/^\uFEFF/, "") });
      });
    }
    D.flat = flat; D.offs = offs;
  }
  function loadPages(cb) {
    if (D.pages) return cb(D.pages);
    later("pages", cb, null);
    if (waiters.pages.length > 1) return;
    getJSON("quran/pages.json").then(function (j) {
      D.pages = (j && j.starts && j.starts.length === 604) ? j.starts : null;
      flush("pages", D.pages);
    }).catch(function () { flush("pages", null); });
  }
  function loadEn(cb) {
    if (D.en) return cb(D.en);
    later("en", cb, null);
    if (waiters.en.length > 1) return;
    getJSON("deep-en.json").then(function (j) { D.en = j || {}; flush("en", D.en); })
      .catch(function () { flush("en", null); });
  }
  function loadWaqf(cb) {
    if (D.waqf) return cb(D.waqf);
    later("waqf", cb, null);
    if (waiters.waqf.length > 1) return;
    getJSON("deep-waqf.json").then(function (j) { D.waqf = j || {}; flush("waqf", D.waqf); })
      .catch(function () { flush("waqf", null); });
  }
  var tafBusy = false, tafQueue = [];
  function loadTafsir(cb) {
    if (D.taf) return cb(D.taf);
    tafQueue.push(cb);
    if (tafBusy) return;
    tafBusy = true;
    function plain() { return getJSON("tafsir.json"); }
    function gz() {
      if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("no-ds"));
      return fetch("tafsir.json.gz").then(function (r) {
        if (!r.ok) throw new Error("http");
        return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json();
      });
    }
    gz().catch(plain).then(function (j) {
      D.taf = j || {}; tafBusy = false;
      var q = tafQueue; tafQueue = [];
      q.forEach(function (f) { try { f(D.taf); } catch (e) { } });
    }).catch(function () {
      tafBusy = false; tafQueue = [];
      toast("التفسير بيتحمّل أول مرة وانت متصل بالنت");
    });
  }

  /* حدود صفحة: [سورة, آية] لأول آية في الصفحة */
  function pageStart(p) { return (D.pages && D.pages[p - 1]) ? D.pages[p - 1] : null; }
  function gIdx(s, a) { return (D.offs && D.offs[s] != null) ? D.offs[s] + a - 1 : -1; }
  function pageAyahs(p) {
    if (!D.flat || !D.pages) return [];
    var st = pageStart(p); if (!st) return [];
    var nx = p < 604 ? pageStart(p + 1) : null;
    var from = gIdx(st[0], st[1]);
    var to = nx ? gIdx(nx[0], nx[1]) - 1 : D.flat.length - 1;
    if (from < 0) return [];
    return D.flat.slice(from, to + 1);
  }
  function pageOfKey(key) {
    if (!D.pages || !D.flat) return 1;
    var pr = String(key || "1:1").split(":");
    var g = gIdx(+pr[0], +pr[1]);
    var lo = 0, hi = 603;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      if (gIdx(pageStart(mid + 1)[0], pageStart(mid + 1)[1]) <= g) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }

  /* تطبيع عربي للبحث: نشيل الحركات والتطويل ونوحّد الألف والياء والتاء */
  function norm(s) {
    return String(s || "")
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
      .replace(/\u0640/g, "")
      .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/\u0624/g, "\u0648")
      .replace(/\u0626/g, "\u064A")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* ---------------- الآية اللي المستخدم واقف عليها ---------------- */
  var lastKey = null;
  function currentKey() {
    if (lastKey) return lastKey;
    try {
      var st = QR.state ? QR.state() : null;
      if (st && st.S && st.S.quran && st.S.quran.surah) {
        return st.S.quran.surah + ":" + (st.S.quran.ayah || 1);
      }
    } catch (e) { }
    var e2 = document.querySelector("#qtext [data-ayah]");
    return e2 ? e2.getAttribute("data-ayah") : null;
  }
  function curPage() {
    try { var st = QR.state ? QR.state() : null; if (st && st.page) return st.page; } catch (e) { }
    return 1;
  }
  function ayahText(key) {
    if (!D.flat) return "";
    var pr = String(key || "0:0").split(":");
    var g = gIdx(+pr[0], +pr[1]);
    return (g >= 0 && D.flat[g]) ? D.flat[g].t : "";
  }
  function openAyah(key) {
    var pr = String(key || "1:1").split(":");
    try { if (QR.openSurah) QR.openSurah(+pr[0], +pr[1]); } catch (e) { }
  }
  function openPage(p) {
    if (!D.pages) return;
    var st = pageStart(p); if (!st) return;
    try { if (QR.openSurah) QR.openSurah(st[0], st[1]); } catch (e) { }
  }

  /* ================= محرّك ألوان التجويد =================
     القواعد من نص تنزيل العثماني نفسه: غنة/إخفاء/إدغام/إقلاب للنون الساكنة
     والتنوين، قلقلة لحروف (قطبجد) الساكنة، مد لازم ومد جائز، تفخيم لحروف
     الاستعلاء والراء، وحروف تُكتب ولا تُلفظ (إدغام بلا غنة واللام الشمسية).
     الترتيب مهم: أول قاعدة تتحقق هي اللي بتلوّن الحرف. */
  var LETTER = /[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/;
  var MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
  var WQCH = /[\u06D6-\u06DC\u06DE\u06E9]/;
  var SHADDA = "\u0651", SUKUN = "\u0652", MADDA = "\u0653";
  var HAMZA = "\u0621\u0623\u0625\u0624\u0626\u0622";
  var QALQ = "\u0642\u0637\u0628\u062C\u062F";
  var IDGH_GH = "\u064A\u0646\u0645\u0648";
  var IDGH_NO = "\u0644\u0631";
  var IZHAR = "\u0621\u0647\u0639\u062D\u063A\u062E";
  var ISTILA = "\u062E\u0635\u0636\u063A\u0637\u0642\u0638";
  var SOLAR = "\u062A\u062B\u062F\u0630\u0631\u0632\u0633\u0634\u0635\u0636\u0637\u0638\u0644\u0646";

  function clustersOf(word) {
    var out = [], i = 0, n = word.length;
    while (i < n) {
      if (!LETTER.test(word[i])) { i++; continue; }
      var j = i + 1;
      while (j < n && !LETTER.test(word[j]) && MARKS.test(word[j])) j++;
      out.push({ raw: word.slice(i, j), base: word[i], marks: word.slice(i + 1, j) });
      i = j;
    }
    return out;
  }

  /* حروف فواتح السور: الكلمة اللي كلها من الحروف دي (زي: الٓمٓ، يسٓ، طهٓ) مدها لازم */
  var MUQSET = "\u0627\u0623\u0625\u0622\u0647\u062D\u064A\u0639\u0643\u0644\u0645\u0646\u0635\u0642\u0633\u0637\u0631";
  function muqWord(cs) {
    if (!cs.length || cs.length > 5) return false;
    for (var i = 0; i < cs.length; i++) if (MUQSET.indexOf(cs[i].base) < 0) return false;
    return true;
  }

  function classify(cs, nextBase) {
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], b = c.base, m = c.marks, rule = null;
      var sh = m.indexOf(SHADDA) >= 0, md = m.indexOf(MADDA) >= 0;
      var harf = m.indexOf("\u064E") >= 0 || m.indexOf("\u064F") >= 0 || m.indexOf("\u0650") >= 0 ||
        /[\u064B-\u064D]/.test(m);
      /* في الرسم العثماني الحرف اللي مالوش حركة = ساكن، مش شرط تكون عليه علامة سكون */
      var sk = m.indexOf(SUKUN) >= 0 || (!harf && !sh);
      var nb = (i + 1 < cs.length) ? cs[i + 1].base : nextBase;
      var nm = (i + 1 < cs.length) ? cs[i + 1].marks : "";

      var prevB = (i > 0) ? cs[i - 1].base : null;
      var zero = /[\u06DF\u06E0]/.test(m);                                        /* حرف زائد يُكتب ولا يُلفظ */
      if (zero) rule = null;
      else if (b === "\u0644" && sk && !md && nb && SOLAR.indexOf(nb) >= 0 &&
        (prevB === "\u0671" || (i === 1 && prevB === "\u0627"))) rule = "sil";     /* لام شمسية */
      else if (QALQ.indexOf(b) >= 0 && sk) rule = "qal";                           /* قلقلة */
      else if ((b === "\u0646" || b === "\u0645") && sh) rule = "gh";              /* غنة مشددة */
      else {
        var noon = (b === "\u0646" && sk), tanw = /[\u064B-\u064D]/.test(m);
        if (noon || tanw) {
          if (nb === "\u0628") rule = "gh";                                        /* إقلاب */
          else if (nb && IDGH_GH.indexOf(nb) >= 0) rule = "gh";                     /* إدغام بغنة */
          else if (nb && IDGH_NO.indexOf(nb) >= 0) rule = "sil";                    /* إدغام بلا غنة */
          else if (nb && IZHAR.indexOf(nb) >= 0) rule = null;                       /* إظهار */
          else if (nb) rule = "gh";                                                 /* إخفاء */
        }
      }
      if (!rule) {
        var isMadd = false;
        if (md) isMadd = true;
        else if ((b === "\u0627" || b === "\u0649" || b === "\u0622") && !harf) isMadd = true;
        else if ((b === "\u0648" || b === "\u064A") && !harf) isMadd = true;
        if (isMadd && !zero) {
          var nSuk = nm.indexOf(SUKUN) >= 0 || nm.indexOf(SHADDA) >= 0 || nm.indexOf(MADDA) >= 0;
          if (nSuk || (md && (!nb || muqWord(cs)))) rule = "madd";                   /* مد لازم */
          else if ((nb && HAMZA.indexOf(nb) >= 0) || md) rule = "madd2";             /* مد جائز */
        }
      }
      if (!rule && P.tafkheem) {
        if (ISTILA.indexOf(b) >= 0 && (m.indexOf("\u064E") >= 0 || m.indexOf("\u064F") >= 0)) rule = "taf";
        else if (b === "\u0631" && (m.indexOf("\u064E") >= 0 || m.indexOf("\u064F") >= 0)) rule = "taf";
      }
      c.rule = rule;
    }
    return cs;
  }

  function wqChip(ch) {
    if (!P.waqf) return esc(ch);
    return '<i class="dp-wq" data-wq="' + esc(ch) + '">' + esc(ch) + "</i>";
  }

  function wordHTML(word, nextBase) {
    if (!word) return "";
    if (!LETTER.test(word)) {
      var o = "";
      for (var i = 0; i < word.length; i++) o += WQCH.test(word[i]) ? wqChip(word[i]) : esc(word[i]);
      return o;
    }
    var cs = classify(clustersOf(word), nextBase);
    var html = "";
    for (var k = 0; k < cs.length; k++) {
      var c = cs[k], raw = c.raw, wqs = [];
      if (WQCH.test(raw)) raw = raw.replace(/[\u06D6-\u06DC\u06DE\u06E9]/g, function (ch) { wqs.push(ch); return ""; });
      html += (P.tajweed && c.rule) ? '<span class="dp-tj-' + c.rule + '">' + esc(raw) + "</span>" : esc(raw);
      for (var q = 0; q < wqs.length; q++) html += wqChip(wqs[q]);
    }
    return html;
  }

  function firstLetter(w) {
    for (var i = 0; i < (w || "").length; i++) if (LETTER.test(w[i])) return w[i];
    return null;
  }
  function textHTML(text) {
    var ws = String(text || "").split(/\s+/), out = [];
    for (var i = 0; i < ws.length; i++) {
      if (!ws[i]) continue;
      out.push(wordHTML(ws[i], i + 1 < ws.length ? firstLetter(ws[i + 1]) : null));
    }
    return out.join(" ");
  }

  /* ================= طبقة النص (نص + تجويد + وقف + ترجمة + قراءة سريعة) ================= */
  var layerOn = false, layerSel = null, lastRenderedPage = 0;

  function ensureLayer() {
    var lay = $("dpText");
    if (lay) return lay;
    lay = mk("div"); lay.id = "dpText";
    lay.innerHTML =
      '<div class="dp-wrap">' +
        '<div class="dp-tbar">' +
          '<button type="button" class="dp-x" id="dpPrev" aria-label="الصفحات السابقة">›</button>' +
          '<span class="dp-range" id="dpRange">—</span>' +
          '<div class="dp-seg" id="dpSeg">' +
            '<button type="button" data-den="1">صفحة</button>' +
            '<button type="button" data-den="3">3 صفحات</button>' +
            '<button type="button" data-den="6">6 صفحات</button>' +
          '</div>' +
          '<button type="button" class="dp-x" id="dpNext" aria-label="الصفحات التالية">‹</button>' +
          '<button type="button" class="dp-x" id="dpClose" aria-label="إغلاق النص">✕</button>' +
        '</div>' +
        '<div class="dp-tgs" id="dpTgs">' +
          '<button type="button" data-tg="tajweed">ألوان التجويد</button>' +
          '<button type="button" data-tg="waqf">علامات الوقف</button>' +
          '<button type="button" data-tg="trans">الترجمة</button>' +
          '<button type="button" data-tg="legendT">دليل الألوان</button>' +
          '<button type="button" data-tg="legendW">دليل الوقف</button>' +
        '</div>' +
        '<div class="dp-body" id="dpBody"></div>' +
      '</div>';
    document.body.appendChild(lay);
    wireLayer(lay);
    return lay;
  }

  function wireLayer(lay) {
    lay.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var seg = t.closest("#dpSeg button");
      if (seg) { P.den = Number(seg.getAttribute("data-den")) || 1; saveP(); renderLayer(); return; }
      if (t.closest("#dpClose")) { closeLayer(); return; }
      if (t.closest("#dpPrev")) { navPages(-1); return; }
      if (t.closest("#dpNext")) { navPages(1); return; }
      var tg = t.closest("#dpTgs button");
      if (tg) {
        var k = tg.getAttribute("data-tg");
        if (k === "legendT") { legendSheet("tajweed"); return; }
        if (k === "legendW") { legendSheet("waqf"); return; }
        P[k] = P[k] ? 0 : 1; saveP(); renderLayer(); return;
      }
      var wq = t.closest(".dp-wq");
      if (wq) { waqfInfo(wq.getAttribute("data-wq")); return; }
      var ay = t.closest(".dp-ay");
      if (ay) {
        layerSel = ay.getAttribute("data-key");
        all(".dp-ay.sel", lay).forEach(function (x) { x.classList.remove("sel"); });
        ay.classList.add("sel");
        lastKey = layerSel;
        translateSheet(layerSel);
        return;
      }
    }, false);
  }

  function navPages(d) {
    var den = Math.max(1, Number(P.den) || 1);
    var p = curPage() + d * den;
    if (p < 1) p = 1;
    if (p > 604) p = 604;
    openPage(p);
  }

  function openLayer() {
    layerOn = true;
    lastPageSeen = curPage();
    ensureLayer();
    renderLayer();
  }
  function closeLayer() {
    layerOn = false;
    var lay = $("dpText"); if (lay) lay.classList.remove("on");
  }
  function toggleLayer() { if (layerOn) closeLayer(); else openLayer(); }

  function loadAll(cb) {
    var n = 0, need = 2 + (P.trans ? 1 : 0);
    function done() { if (++n >= need) { try { cb(); } catch (e) { } } }
    loadUth(done); loadPages(done);
    if (P.trans) loadEn(done);
  }

  function renderLayer() {
    var lay = ensureLayer(); if (!lay) return;
    lay.classList.toggle("on", !!layerOn);
    if (!layerOn) return;
    var body = $("dpBody"); if (!body) return;
    if (!D.flat || !D.pages || (P.trans && !D.en)) {
      body.innerHTML = '<div class="dp-empty">بيحمّل النص…</div>';
      loadAll(function () { if (layerOn) renderLayer(); });
      return;
    }
    var den = Math.max(1, Math.min(6, Number(P.den) || 1));
    var start = curPage(), pages = [];
    for (var i = 0; i < den && start + i <= 604; i++) pages.push(start + i);
    body.className = "dp-body" + (den > 1 ? " dense" : "") + (P.trans ? " blocks" : "");
    var html = "";
    for (var p = 0; p < pages.length; p++) html += pageHTML(pages[p]);
    body.innerHTML = html || '<div class="dp-empty">تعذّر تحميل نص الصفحة — اتأكد من النت أول مرة.</div>';
    var rg = $("dpRange");
    if (rg) rg.textContent = pages.length > 1 ? ("صفحة " + lat(pages[0]) + "–" + lat(pages[pages.length - 1])) : ("صفحة " + lat(pages[0]));
    if (pages[0] !== lastRenderedPage) { lastRenderedPage = pages[0]; try { lay.scrollTop = 0; } catch (e) { } }
    all("#dpSeg button").forEach(function (b) { b.classList.toggle("on", Number(b.getAttribute("data-den")) === den); });
    all("#dpTgs button").forEach(function (b) {
      var k = b.getAttribute("data-tg");
      if (k === "legendT" || k === "legendW") return;
      b.classList.toggle("on", !!P[k]);
    });
  }

  function pageHTML(p) {
    var list = pageAyahs(p);
    if (!list.length) return "";
    var h = '<div class="dp-pgh">صفحة ' + arNum(p) + "</div>";
    var prevS = null;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.a === 1 && it.s !== prevS) {
        h += '<div class="dp-surah">سورة ' + esc(sName(it.s)) + "</div>";
        if (it.s !== 1 && it.s !== 9 && D.uth && D.uth.basmala) h += '<div class="dp-bsm">' + esc(D.uth.basmala) + "</div>";
      }
      prevS = it.s;
      var key = it.s + ":" + it.a;
      h += '<span class="dp-ay' + (layerSel === key ? " sel" : "") + '" data-key="' + key + '">' +
        textHTML(it.t) + '<span class="dp-num">' + arNum(it.a) + "</span></span> ";
      if (P.trans) {
        var en = D.en ? D.en[key] : "";
        h += '<span class="dp-tr">' + esc(en || "…") + "</span>";
      }
    }
    return h;
  }

  /* ================= الشيت ================= */
  function sheet(title, sub, build) {
    closeSheet();
    var back = mk("div", "dp-back"); back.id = "dpBack";
    var box = mk("div", "dp-sheet");
    var hd = mk("div", "dp-hd");
    hd.appendChild(mk("b", null, title));
    if (sub) hd.appendChild(mk("span", null, sub));
    var cl = mk("button", "dp-cl", "✕"); cl.type = "button";
    cl.addEventListener("click", closeSheet);
    hd.appendChild(cl);
    box.appendChild(hd);
    try { build(box); } catch (e) { box.appendChild(mk("div", "dp-empty", "حصل خطأ في العرض.")); }
    back.appendChild(box);
    back.addEventListener("click", function (e) { if (e.target === back) closeSheet(); });
    document.body.appendChild(back);
    return box;
  }
  function closeSheet() {
    var b = $("dpBack"); if (b && b.parentNode) b.parentNode.removeChild(b);
    stopSpeech();
  }

  function mi(icon, title, sub, fn) {
    var b = mk("button", "dp-mi"); b.type = "button";
    b.appendChild(mk("i", null, icon));
    var s = mk("span"); s.appendChild(document.createTextNode(title));
    if (sub) s.appendChild(mk("small", null, sub));
    b.appendChild(s);
    b.addEventListener("click", fn);
    return b;
  }

  function menuSheet() {
    sheet("المصحف أعمق", "أدوات القراءة", function (box) {
      var m = mk("div", "dp-menu");
      m.appendChild(mi("◧", "النص الملوّن والقراءة السريعة", "تجويد ووقف وترجمة تحت الآية — صفحة أو 3 أو 6 صفحات", function () { closeSheet(); openLayer(); }));
      m.appendChild(mi("EN", "ترجمة معاني الآية", "Saheeh International للآية اللي انت واقف عليها", function () { closeSheet(); translateSheet(currentKey()); }));
      m.appendChild(mi("▶", "تفسير صوتي للآية", "يقرا التفسير الميسر بصوت الجهاز", function () { closeSheet(); speakTafsir(currentKey()); }));
      m.appendChild(mi("⌕", "بحث في التفسير", "دوّر على أي كلمة جوه التفسير الميسر", function () { closeSheet(); searchSheet(); }));
      m.appendChild(mi("ۘ", "دليل علامات الوقف", "معنى كل علامة: م، لا، ج، صلى، قلى، تعانق، سكتة", function () { closeSheet(); legendSheet("waqf"); }));
      m.appendChild(mi("◐", "دليل ألوان التجويد", "كل لون وأي حكم بيغطيه", function () { closeSheet(); legendSheet("tajweed"); }));
      box.appendChild(m);
    });
  }

  function stepKey(key, d) {
    if (!D.flat) return key;
    var pr = String(key || "1:1").split(":");
    var g = gIdx(+pr[0], +pr[1]) + d;
    if (g < 0) g = 0;
    if (g > D.flat.length - 1) g = D.flat.length - 1;
    return D.flat[g].s + ":" + D.flat[g].a;
  }

  function translateSheet(key) {
    key = key || currentKey();
    if (!key) { toast("افتح صفحة من المصحف الأول"); return; }
    var pr = key.split(":");
    sheet("ترجمة المعاني", sName(+pr[0]) + " — آية " + lat(pr[1]), function (box) {
      var card = mk("div", "dp-card");
      card.innerHTML = '<div class="dp-ayah-ar">' + esc(ayahText(key)) + "</div>" +
        '<div class="dp-en" id="dpEn">…</div>' +
        '<div class="dp-src">الترجمة: Saheeh International — عن طريق alquran.cloud</div>';
      box.appendChild(card);
      var r1 = mk("div", "dp-rowbtns");
      var pv = mk("button", null, "الآية السابقة"); pv.type = "button";
      var nx = mk("button", null, "الآية التالية"); nx.type = "button";
      pv.addEventListener("click", function () { translateSheet(stepKey(key, -1)); });
      nx.addEventListener("click", function () { translateSheet(stepKey(key, 1)); });
      r1.appendChild(pv); r1.appendChild(nx);
      box.appendChild(r1);
      var r2 = mk("div", "dp-rowbtns");
      var tf = mk("button", "gold", "افتح التفسير"); tf.type = "button";
      tf.addEventListener("click", function () { closeSheet(); openTafsirFor(key); });
      var sp = mk("button", null, "اسمع التفسير"); sp.type = "button";
      sp.addEventListener("click", function () { speakTafsir(key); });
      r2.appendChild(tf); r2.appendChild(sp);
      box.appendChild(r2);
      loadUth(function () {
        loadPages(function () {
          var ar = card.querySelector(".dp-ayah-ar");
          if (ar) ar.textContent = ayahText(key) || "—";
        });
      });
      loadEn(function (en) {
        var el = $("dpEn"); if (!el) return;
        el.textContent = (en && en[key]) ? en[key] : "الترجمة مش متاحة دلوقتي — محتاجة نت أول مرة.";
      });
    });
  }

  function openTafsirFor(key) {
    var el = document.querySelector('#qtext [data-ayah="' + key + '"]');
    if (el) { try { el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); } catch (e) { } }
    var b = $("qTaf"); if (b) b.click();
  }

  /* ================= بحث في التفسير ================= */
  var TAFN = null;
  function tafNormalized(taf) {
    if (TAFN) return TAFN;
    TAFN = {};
    for (var k in taf) TAFN[k] = norm(taf[k]);
    return TAFN;
  }
  function searchSheet() {
    sheet("بحث في التفسير", "التفسير الميسر", function (box) {
      var inp = mk("input", "dp-inp");
      inp.type = "search";
      inp.placeholder = "اكتب كلمة أو جزء منها…";
      inp.setAttribute("enterkeyhint", "search");
      box.appendChild(inp);
      var cnt = mk("div", "dp-empty", "أول بحث بيحمّل التفسير مرة واحدة (محتاج نت).");
      box.appendChild(cnt);
      var res = mk("div", "dp-res");
      box.appendChild(res);
      var timer = null;
      function run() {
        var q = norm(inp.value);
        res.innerHTML = "";
        if (q.length < 2) { cnt.textContent = "اكتب حرفين على الأقل."; return; }
        cnt.textContent = "بيدوّر…";
        loadTafsir(function (taf) {
          var N = tafNormalized(taf), out = [], total = 0;
          for (var k in N) {
            var at = N[k].indexOf(q);
            if (at < 0) continue;
            total++;
            if (out.length < 40) out.push({ k: k, at: at, n: N[k].length, raw: String(taf[k] || "") });
          }
          if (!total) { cnt.textContent = "مفيش نتيجة للكلمة دي في التفسير."; return; }
          cnt.textContent = total + " نتيجة" + (total > out.length ? " — بيظهر أول " + out.length : "");
          out.forEach(function (o) {
            var pos = Math.round(o.at / Math.max(1, o.n) * o.raw.length);
            var s = Math.max(0, pos - 55), e = Math.min(o.raw.length, pos + 165);
            var snip = (s > 0 ? "…" : "") + o.raw.slice(s, e) + (e < o.raw.length ? "…" : "");
            var row = mk("div", "dp-ri");
            var pr = o.k.split(":");
            row.appendChild(mk("b", null, sName(+pr[0]) + " · آية " + lat(pr[1])));
            row.appendChild(mk("p", null, snip));
            row.addEventListener("click", function () { closeSheet(); openAyah(o.k); });
            res.appendChild(row);
          });
        });
      }
      inp.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 320); });
      setTimeout(function () { try { inp.focus(); } catch (e) { } }, 150);
    });
  }

  /* ================= الدلائل ================= */
  function legendSheet(kind) {
    var isW = kind === "waqf";
    sheet(isW ? "دليل علامات الوقف" : "دليل ألوان التجويد", isW ? "علامات المصحف" : "المصحف الملوّن", function (box) {
      var wrap = mk("div", "dp-legend");
      box.appendChild(wrap);
      if (isW) {
        loadWaqf(function (list) {
          if (!list || !list.length) { wrap.appendChild(mk("div", "dp-empty", "تعذّر تحميل الدليل — محتاج نت أول مرة.")); return; }
          list.forEach(function (it) {
            var row = mk("div", "dp-lrow");
            row.appendChild(mk("div", "sym", it.c));
            var tx = mk("div");
            tx.appendChild(mk("b", null, it.t + (it.n ? " — " + it.n : "")));
            tx.appendChild(mk("p", null, it.d));
            row.appendChild(tx);
            wrap.appendChild(row);
          });
          box.appendChild(mk("div", "dp-src", "المصدر: علامات الوقف كما في المصاحف المصرية — وزارة الأوقاف المصرية، والمصحف الإلكتروني."));
        });
      } else {
        [["madd", "مد لازم", "أحمر غامق: الحرف بيتمد 6 حركات لزومًا، زي «الضالين»."],
         ["madd2", "مد جائز", "برتقالي: مد 2 أو 4 أو 6 حركات جوازًا — المد المتصل والمنفصل."],
         ["gh", "غنة وإخفاء وإقلاب", "أخضر: نون أو ميم مشددة، ونون ساكنة أو تنوين قبل حروف الإخفاء أو الباء."],
         ["qal", "قلقلة", "أزرق: حرف من (قطبجد) ساكن."],
         ["taf", "تفخيم", "أزرق غامق: حروف الاستعلاء (خص ضغط قظ) والراء المفتوحة أو المضمومة — تفصيل اختياري."],
         ["sil", "يُكتب ولا يُلفظ", "رمادي: نون الإدغام بلا غنة، واللام الشمسية."]
        ].forEach(function (r) {
          var row = mk("div", "dp-lrow");
          var sw = mk("div", "dp-sw2");
          sw.style.background = "var(--dp-" + r[0] + ")";
          row.appendChild(sw);
          var tx = mk("div");
          tx.appendChild(mk("b", null, r[1]));
          tx.appendChild(mk("p", null, r[2]));
          row.appendChild(tx);
          wrap.appendChild(row);
        });
        box.appendChild(mk("div", "dp-src", "ترتيب الألوان على مصحف التجويد (easyquran.com)، والقواعد بتتحسب من نص تنزيل العثماني. راجعها مع متخصص قبل ما تعتمدها."));
      }
    });
  }

  function waqfInfo(ch) {
    loadWaqf(function (list) {
      var it = null;
      (list || []).forEach(function (x) { if (x.c === ch) it = x; });
      sheet("علامة الوقف", it ? it.t : "", function (box) {
        var card = mk("div", "dp-card");
        card.innerHTML = '<div class="dp-ayah-ar" style="font-size:30px">' + esc(ch) + "</div>" +
          "<div class=\"dp-en\" style=\"direction:rtl;text-align:right\">" + esc(it ? it.d : "مفيش شرح مسجل للعلامة دي.") + "</div>" +
          '<div class="dp-src">' + esc(it && it.n ? "الرمز: " + it.n : "") + "</div>";
        box.appendChild(card);
        var r = mk("div", "dp-rowbtns");
        var b = mk("button", "gold", "دليل علامات الوقف"); b.type = "button";
        b.addEventListener("click", function () { legendSheet("waqf"); });
        r.appendChild(b);
        box.appendChild(r);
      });
    });
  }

  /* ================= التفسير الصوتي ================= */
  var SPK = { on: false }, SPK_LAST = null;
  function arVoice() {
    try {
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) if (/^ar/i.test(vs[i].lang || "")) return vs[i];
    } catch (e) { }
    return null;
  }
  function bar() {
    var b = $("dpAudioBar");
    if (b) return b;
    b = mk("div"); b.id = "dpAudioBar";
    b.innerHTML = '<span class="tx" id="dpAudioTx">—<small>تفسير صوتي</small></span>' +
      '<button type="button" id="dpRate">1×</button>' +
      '<button type="button" class="stop" id="dpStop">إيقاف</button>';
    document.body.appendChild(b);
    $("dpStop").addEventListener("click", stopSpeech);
    $("dpRate").addEventListener("click", function () {
      var r = Number(P.rate) || 1;
      P.rate = r === 1 ? 1.35 : (r === 1.35 ? 0.8 : 1);
      saveP();
      paintRate();
      if (SPK_LAST) speak(SPK_LAST.t, SPK_LAST.l);
    });
    paintRate();
    return b;
  }
  function paintRate() { var el = $("dpRate"); if (el) el.textContent = lat(P.rate) + "×"; }
  function showBar(label) {
    var b = bar();
    b.classList.add("on");
    document.body.classList.add("dp-speak");
    var tx = $("dpAudioTx");
    if (tx) { tx.textContent = label || "التفسير"; tx.appendChild(mk("small", null, "تفسير صوتي")); }
  }
  function hideBar() {
    var b = $("dpAudioBar"); if (b) b.classList.remove("on");
    document.body.classList.remove("dp-speak");
  }
  function stopSpeech() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
    SPK.on = false;
    hideBar();
  }
  function speak(text, label) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { toast("الصوت مش مدعوم في المتصفح ده"); return; }
    stopSpeech();
    var u = new SpeechSynthesisUtterance(String(text || ""));
    u.lang = "ar-SA";
    u.rate = Number(P.rate) || 1;
    u.pitch = 1;
    var v = arVoice();
    if (v) u.voice = v;
    u.onend = function () { SPK.on = false; hideBar(); };
    u.onerror = function () { SPK.on = false; hideBar(); };
    SPK.on = true;
    SPK_LAST = { t: text, l: label };
    window.speechSynthesis.speak(u);
    showBar(label);
  }
  function speakTafsir(key) {
    key = key || currentKey();
    if (!key) { toast("افتح صفحة من المصحف الأول"); return; }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { toast("الصوت مش مدعوم في المتصفح ده"); return; }
    var pr = key.split(":");
    showBar("جارٍ تحميل التفسير…");
    loadTafsir(function (taf) {
      var t = taf && taf[key];
      if (!t) { hideBar(); toast("مفيش تفسير مسجل للآية دي"); return; }
      speak(t, sName(+pr[0]) + " — آية " + lat(pr[1]));
    });
  }

  /* ================= الإعدادات ================= */
  function swRow(key, title, sub) {
    var row = mk("div", "dp-setrow");
    var lb = mk("div", "lb");
    lb.appendChild(document.createTextNode(title));
    if (sub) lb.appendChild(mk("small", null, sub));
    var sw = mk("button", "dp-sw" + (P[key] ? " on" : ""));
    sw.type = "button";
    sw.setAttribute("aria-pressed", P[key] ? "true" : "false");
    sw.addEventListener("click", function () {
      P[key] = P[key] ? 0 : 1;
      saveP();
      sw.classList.toggle("on", !!P[key]);
      sw.setAttribute("aria-pressed", P[key] ? "true" : "false");
      wireTafPanel();
      if (layerOn) renderLayer();
    });
    row.appendChild(lb); row.appendChild(sw);
    return row;
  }
  function settingsCard() {
    var host = $("view-settings");
    if (!host || $("dpSetCard")) return;
    var card = mk("div", "card");
    card.id = "dpSetCard";
    var hd = mk("div", "shead");
    hd.appendChild(mk("div", "stitle", "المصحف أعمق"));
    hd.appendChild(mk("div", "smeta", "اختياري"));
    card.appendChild(hd);
    card.appendChild(swRow("tajweed", "ألوان التجويد", "أحمر للمد، أخضر للغنة والإخفاء، أزرق للقلقلة — بتظهر في طبقة النص."));
    card.appendChild(swRow("tafkheem", "تفخيم الحروف", "حروف الاستعلاء والراء بلون أزرق غامق (تفصيل إضافي)."));
    card.appendChild(swRow("waqf", "علامات الوقف بوضوح", "خلفية ذهبية للعلامة في طبقة النص، والضغط عليها يشرح معناها."));
    card.appendChild(swRow("trans", "الترجمة تحت الآية", "ترجمة إنجليزية لمعاني كل آية (Saheeh International)."));
    card.appendChild(swRow("audio", "تفسير صوتي", "زرار سماع جوه نافذة التفسير وفي أدوات المصحف."));
    var row = mk("div", "dp-rowbtns");
    var b1 = mk("button", null, "دليل الألوان"); b1.type = "button";
    b1.addEventListener("click", function () { legendSheet("tajweed"); });
    var b2 = mk("button", null, "دليل الوقف"); b2.type = "button";
    b2.addEventListener("click", function () { legendSheet("waqf"); });
    row.appendChild(b1); row.appendChild(b2);
    card.appendChild(row);
    card.appendChild(mk("div", "noterow", "النص العثماني من مشروع تنزيل، الترجمة Saheeh International، والتفسير الميسر من quran.com. ألوان التجويد بتتحسب من النص نفسه — راجعها مع متخصص قبل النشر."));
    var anchor = $("resetBtn");
    var before = anchor ? anchor.closest(".card") : null;
    if (before && before.parentNode) before.parentNode.insertBefore(card, before);
    else host.appendChild(card);
  }

  /* ================= زرار السماع جوه نافذة التفسير ================= */
  function wireTafPanel() {
    var panel = $("tafPanel");
    if (!panel) return;
    var hd = panel.querySelector(".tafhd");
    var b = $("dpTafSpeak");
    if (hd && P.audio && !b) {
      b = mk("button");
      b.id = "dpTafSpeak";
      b.type = "button";
      b.setAttribute("aria-label", "سماع التفسير");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6h3.2L12 5.8v12.4L7.2 14.4H4z"/><path d="M15.4 8.9a4.3 4.3 0 0 1 0 6.2"/><path d="M17.9 6.6a7.7 7.7 0 0 1 0 10.8"/></svg>';
      b.addEventListener("click", speakTafsirPanel);
      hd.insertBefore(b, $("tafClose"));
    } else if (b && !P.audio && b.parentNode) {
      b.parentNode.removeChild(b);
    }
    if (!panel.__dpObs && window.MutationObserver) {
      panel.__dpObs = true;
      new MutationObserver(function () {
        if (panel.style.display === "none" && SPK.on) stopSpeech();
      }).observe(panel, { attributes: true, attributeFilter: ["style"] });
    }
  }
  function speakTafsirPanel() {
    var body = $("tafBody");
    if (!body) return;
    var t = (body.textContent || "").trim();
    if (t.length < 4) { toast("التفسير لسه بيتحمّل"); return; }
    var w = $("tafWhere");
    speak(t, w ? w.textContent : "التفسير");
  }

  /* ================= زرار الدخول ================= */
  /* الزرار في الشريط الفاضي تحت الصفحة: موضعه بيتحسب من نهاية الصفحة
     وبداية صف الأدوات — عمره ما يغطي الصفحة ولا إطارها، ومقاس الصفحة
     نفسه ما بيتغيّرش (vf.js بيحسبه من صف الأدوات، مش من الزرار). */
  function placeFab() {
    var b = $("dpFab");
    if (!b) return;
    /* داخل الشريط: مكانه بيتحدد بالـflex، مفيش أي إحداثيات ثابتة */
    if (b.parentNode && b.parentNode.id === "fFabs") {
      b.style.top = ""; b.style.bottom = ""; b.style.height = ""; b.style.fontSize = "";
      return;
    }
    var pg = document.querySelector("#qtext .mpage.mlines.qcf");
    var fabs = $("fFabs");
    if (!pg || !fabs) return;
    var pr = pg.getBoundingClientRect();
    var fr = fabs.getBoundingClientRect();
    if (!pr.height || !fr.height) return;
    /* بنبدأ من تحت رقم الصفحة (لو موجود) عشان الزرار ما يزحمهوش */
    var pn = pg.parentNode ? pg.parentNode.querySelector(".mpageno") : null;
    var base = pr.bottom;
    if (pn) {
      var nr = pn.getBoundingClientRect();
      if (nr.height && nr.bottom > base) base = nr.bottom;
    }
    var strip = fr.top - base;                      /* المساحة الفاضية تحت الصفحة */
    var h = Math.round(Math.min(24, Math.max(18, strip - 8)));
    var top = Math.round(base + Math.max(2, (strip - h) / 2));
    b.style.height = h + "px";
    b.style.fontSize = (h <= 20 ? 10 : 11) + "px";
    b.style.top = top + "px";
    b.style.bottom = "auto";
  }
  function buildFab() {
    var view = $("view-quran");
    if (!view) return;
    if (!$("dpFab")) {
      var b = mk("button");
      b.id = "dpFab";
      b.type = "button";
      b.setAttribute("aria-label", "أدوات المصحف العميقة");
      b.className = "f-fab";
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5h6.2v13H4.5z"/><path d="M13.3 6.5h6.2v13h-6.2z"/><path d="M8 3.6h8"/></svg><span class="dp-fab-f">أدوات أعمق</span><span class="dp-fab-s">أعمق</span>';
      b.addEventListener("click", menuSheet);
      /* جوه شريط أدوات المصحف — ممنوع يبقى عائم فوق كلام المصحف */
      var fabs = $("fFabs");
      if (fabs) { fabs.classList.add("m22-row8"); fabs.appendChild(b); } else view.appendChild(b);
    }
    placeFab();
  }

  /* ================= ربط الصفحة ================= */
  var lastPageSeen = 0;
  function watchPage() {
    var qt = $("qtext");
    if (!qt || qt.__dpWatch) return;
    qt.__dpWatch = true;
    qt.addEventListener("click", function (e) {
      var el = e.target && e.target.closest ? e.target.closest("[data-ayah]") : null;
      if (el) lastKey = el.getAttribute("data-ayah");
    }, true);
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!layerOn) return;
        var p = curPage();
        if (p === lastPageSeen) return;
        lastPageSeen = p;
        setTimeout(function () { if (layerOn) renderLayer(); }, 80);
      }).observe(qt, { childList: true });
    }
  }

  function init() {
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if ($("dpBack")) { closeSheet(); return; }
      if (layerOn) closeLayer();
    });
    buildFab();
    wireTafPanel();
    watchPage();
    window.addEventListener("resize", function () { setTimeout(placeFab, 200); });
    window.addEventListener("orientationchange", function () { setTimeout(placeFab, 400); });
    var qt0 = $("qtext");
    if (qt0 && window.MutationObserver) {
      new MutationObserver(function () { setTimeout(placeFab, 260); }).observe(qt0, { childList: true });
    }
    settingsCard();
    var tries = 0;
    var iv = setInterval(function () {
      buildFab(); wireTafPanel(); settingsCard(); watchPage(); placeFab();
      if (layerOn) {
        var p = curPage();
        if (p !== lastPageSeen) { lastPageSeen = p; renderLayer(); }
      }
      if (++tries > 60) clearInterval(iv);
    }, 900);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }

  /* واجهة صغيرة للاختبار والتسليم — مالهاش أي تأثير على التطبيق */
  window.DP = {
    open: openLayer, close: closeLayer, toggle: toggleLayer, menu: menuSheet,
    search: searchSheet, translate: translateSheet, legend: legendSheet,
    speak: speakTafsir, stop: stopSpeech, prefs: P, save: saveP,
    render: renderLayer, key: currentKey, page: curPage,
    norm: norm, textHTML: textHTML
  };
})();
