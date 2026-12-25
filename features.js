/* ================================================================
   features.js — مميزات الدفعة التانية لتطبيق إذاعة القرآن الكريم
   ملف مستقل بيتحمّل من index.html بعد app.js
   الجسر الوحيد مع app.js: window.QR  (مفيش أي تعديل تاني في app.js)
   ================================================================ */
(function () {
  "use strict";

  var QR = window.QR || {};

  /* ---------------- أدوات صغيرة ---------------- */
  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function readJSON(k, d) {
    try {
      var v = JSON.parse(localStorage.getItem(k) || "null");
      return (v === null || v === undefined) ? d : v;
    } catch (e) { return d; }
  }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(m) { try { if (QR.toast) QR.toast(m); } catch (e) { } }
  function arN(n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }
  function sName(n) {
    try { var m = QR.surahMeta && QR.surahMeta(n); if (m && m.name) return m.name; } catch (e) { }
    return "سورة " + n;
  }
  function addCSS(css) { var s = mk("style"); s.setAttribute("data-features", "1"); s.textContent = css; document.head.appendChild(s); }

  /* ---------------- الحالة المحفوظة (مفاتيح مستقلة، مش جوّا بيانات التطبيق) ---------------- */
  var F = {
    marks: readJSON("qr_f_marks", []),
    notes: readJSON("qr_f_notes", {}),
    memo: readJSON("qr_f_memo", {}),
    prefs: readJSON("qr_f_prefs", { mode: "off" })
  };
  if (!Array.isArray(F.marks)) F.marks = [];
  if (!F.notes || typeof F.notes !== "object") F.notes = {};
  if (!F.memo || typeof F.memo !== "object") F.memo = {};
  if (!F.prefs || typeof F.prefs !== "object") F.prefs = { mode: "off" };
  if (["off", "verse", "word"].indexOf(F.prefs.mode) < 0) F.prefs.mode = "off";

  function saveMarks() { writeJSON("qr_f_marks", F.marks); }
  function saveNotes() { writeJSON("qr_f_notes", F.notes); }
  function saveMemo() { writeJSON("qr_f_memo", F.memo); }
  function savePrefs() { writeJSON("qr_f_prefs", F.prefs); }

  /* نص الآية الحقيقي (مش رموز خط المصحف) — من نفس ملف النص اللي التطبيق بيستخدمه */
  var TEXT = null, TEXT_WAIT = [], TEXT_ASKED = false;
  function loadText(cb) {
    if (TEXT) { cb(TEXT); return; }
    TEXT_WAIT.push(cb);
    if (TEXT_ASKED) return;
    TEXT_ASKED = true;
    fetch("quran/text/uthmani.json").then(function (r) { return r.json(); }).then(function (j) {
      TEXT = (j && j.surahs) ? j.surahs : {};
      var w = TEXT_WAIT; TEXT_WAIT = [];
      w.forEach(function (f) { try { f(TEXT); } catch (e) { } });
    }).catch(function () {
      TEXT_ASKED = false;
      var w = TEXT_WAIT; TEXT_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }
  function verseText(key, cb) {
    var p = String(key || "0:0").split(":"), s = +p[0], a = +p[1];
    loadText(function (t) {
      var vs = t && t[s] && t[s].verses;
      if (!vs) { cb(""); return; }
      for (var i = 0; i < vs.length; i++) {
        var n = +String(vs[i].verse_key || "").split(":")[1] || (i + 1);
        if (n === a) { cb(String(vs[i].text_uthmani || "").replace(/^\uFEFF/, "")); return; }
      }
      cb("");
    });
  }

  /* ---------------- ستايل المميزات ---------------- */
  addCSS([
    /* --- زرار المايك في شريط البحث --- */
    ".f-mic{width:34px;height:34px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:var(--accentsoft2);color:var(--gold-soft);cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".f-mic svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    ".f-mic.on{background:var(--gold);color:#0b1524;animation:fPulse 1.25s ease-out infinite}",
    "@keyframes fPulse{0%{box-shadow:0 0 0 0 rgba(194,173,120,.55)}70%{box-shadow:0 0 0 9px rgba(194,173,120,0)}100%{box-shadow:0 0 0 0 rgba(194,173,120,0)}}",
    ".f-micstate{display:none;margin:-4px 2px 10px;padding:9px 12px;border-radius:12px;background:var(--accentsoft2);border:1px solid var(--line2);font-size:12px;line-height:1.7;color:var(--muted)}",
    ".f-micstate.on{display:block}",
    ".f-micstate b{color:var(--gold-soft);font-weight:600}",

    /* --- صف الانتقال السريع + الشيت المشترك --- */
    ".f-navrow{display:flex;align-items:center;gap:7px;margin:0 2px 12px}",
    ".f-navrow .f-navlabel{font-size:11.5px;color:var(--muted);flex:0 0 auto}",
    ".f-navrow button{flex:1;min-height:40px;border-radius:999px;border:1px solid var(--line2);background:var(--fieldbg);color:var(--text);font-family:inherit;font-size:12.5px;font-weight:600;cursor:pointer}",
    ".f-navrow button:active{transform:scale(.98)}",
    ".f-sheet-back{position:fixed;inset:0;z-index:80;display:flex;align-items:flex-end;background:rgba(0,0,0,.55);padding:0}",
    ".f-sheet{width:100%;max-height:82vh;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line);border-radius:20px 20px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -20px 50px -30px var(--shadow)}",
    ".f-sheet-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}",
    ".f-sheet-hd b{font-size:14px;color:var(--gold-soft);font-weight:700}",
    ".f-x{width:34px;height:34px;flex:0 0 auto;border:0;border-radius:50%;background:var(--accentsoft2);color:var(--text);font-size:15px;line-height:1;cursor:pointer}",
    ".f-tabs{display:flex;gap:6px;padding:5px;border-radius:999px;background:var(--fieldbg);border:1px solid var(--line2);margin-bottom:12px}",
    ".f-tabs button{flex:1;min-height:42px;border:0;border-radius:999px;background:transparent;color:var(--muted);font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}",
    ".f-tabs button.on{background:var(--gold);color:#0b1524}",
    ".f-hint{font-size:11.5px;color:var(--muted);line-height:1.7;margin:0 2px 10px}",
    ".f-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:8px}",
    ".f-cell{min-height:46px;border-radius:12px;border:1px solid var(--line2);background:var(--fieldbg);color:var(--text);font-family:inherit;font-size:14px;font-weight:600;cursor:pointer}",
    ".f-cell:active{transform:scale(.96)}",
    ".f-cell.f-on{background:var(--gold);color:#0b1524;border-color:var(--gold)}",

    /* --- زراير عائمة في المصحف --- */
    ".f-fabs{position:fixed;left:0;right:0;bottom:calc(62px + env(safe-area-inset-bottom));z-index:44;display:none;flex-direction:row;justify-content:center;gap:4px;padding:0 5px;pointer-events:none;overflow:visible}",
    "#view-quran.reading .f-fabs{display:flex}",
    ".f-fab{pointer-events:auto;display:flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--gold);background:var(--card);color:var(--gold-soft);font-family:inherit;font-size:12.5px;font-weight:700;box-shadow:0 10px 24px -14px var(--shadow);cursor:pointer}",
    ".f-fab svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}",
    ".f-fab:active{transform:scale(.97)}",

    /* --- عناصر داخل الشيت --- */
    ".f-info{border:1px solid var(--line2);border-radius:14px;background:var(--fieldbg);padding:10px 12px;margin-bottom:12px}",
    ".f-info b{display:block;font-size:12.5px;color:var(--gold-soft);margin-bottom:4px}",
    ".f-info p{margin:0;font-size:12.5px;line-height:1.9;color:var(--text);font-family:'Amiri Quran','Amiri',serif}",
    ".f-label{display:block;font-size:11.5px;color:var(--muted);margin:10px 2px 6px}",
    ".f-input,.f-area{width:100%;box-sizing:border-box;border:1px solid var(--line2);border-radius:13px;background:var(--fieldbg);color:var(--text);font-family:inherit;font-size:13px;padding:12px}",
    ".f-area{min-height:92px;resize:vertical;line-height:1.8}",
    ".f-btn{width:100%;min-height:46px;margin-top:10px;border-radius:13px;border:1px solid var(--line);background:var(--fieldbg);color:var(--text);font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}",
    ".f-btn.gold{background:var(--accentsoft2);border-color:var(--gold);color:var(--gold-soft)}",
    ".f-btn.danger{color:#c0504d;border-color:rgba(192,80,77,.35)}",
    ".f-btn:active{transform:scale(.99)}",

    /* --- قايمة العلامات والملاحظات --- */
    ".f-list{display:flex;flex-direction:column;gap:8px}",
    ".f-item{display:flex;align-items:center;gap:10px;border:1px solid var(--line2);border-radius:13px;background:var(--fieldbg);padding:10px 12px}",
    ".f-item .f-it{flex:1;min-width:0;border:0;background:none;color:var(--text);font-family:inherit;text-align:right;cursor:pointer;padding:0}",
    ".f-item .f-it b{display:block;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".f-item .f-it span{display:block;font-size:11px;color:var(--muted);margin-top:3px}",
    ".f-item .f-del{width:32px;height:32px;flex:0 0 auto;border:0;border-radius:50%;background:var(--accentsoft2);color:#c0504d;font-size:15px;line-height:1;cursor:pointer}",
    ".f-empty{font-size:12px;color:var(--muted);line-height:1.8;padding:4px 2px}",

    /* --- علامة على الآية في الصفحة --- */
    ".qrun.f-mark,.qcfnum.f-mark{box-shadow:inset 0 -.42em 0 rgba(194,173,120,.30);border-radius:3px}",
    ".qrun.f-note,.qcfnum.f-note{box-shadow:inset 0 -.42em 0 rgba(14,121,127,.22);border-radius:3px}",
    ".qrun.f-mark.f-note,.qcfnum.f-mark.f-note{box-shadow:inset 0 -.42em 0 rgba(194,173,120,.34),inset 0 .18em 0 rgba(14,121,127,.18)}",

    /* --- ملاحظات تحت صفحة المصحف --- */
    ".f-pagenotes{margin:10px 2px 4px;padding:10px 12px;border:1px dashed var(--line2);border-radius:14px;background:var(--fieldbg)}",
    ".f-pntitle{font-size:11.5px;font-weight:700;color:var(--gold-soft);margin-bottom:8px}",
    ".f-pnitem{display:block;width:100%;text-align:right;border:0;background:none;font-family:inherit;padding:6px 0;cursor:pointer;border-top:1px solid var(--line2)}",
    ".f-pnitem:first-of-type{border-top:0}",
    ".f-pnitem b{display:block;font-size:11.5px;color:var(--muted);font-weight:600;margin-bottom:2px}",
    ".f-pnitem span{display:block;font-size:12.5px;line-height:1.8;color:var(--text)}",

    /* --- وضع الحفظ --- */
    ".qrun.f-hidden,.qcfnum.f-hidden,.fw.f-hidden{color:transparent!important;text-shadow:0 0 11px rgba(120,120,120,.65);background:none!important;box-shadow:none!important}",
    ".qrun.f-mem,.qcfnum.f-mem{box-shadow:inset 0 -.42em 0 rgba(47,107,79,.30)}",
    ".f-fab.f-off{display:none}",
    "#qtext.f-wordmode .qrun.sel,#qtext.f-wordmode .qcfnum.sel{background:none!important;box-shadow:none!important}"
  ].join(""));

  /* ================================================================
     ١) البحث الصوتي — Web Speech API + رجوع للبحث النصي
     ================================================================ */
  function initVoice() {
    var box = document.querySelector("#view-search .sbox2");
    if (!box || $("fMic")) return;

    var inp = $("uniSearch");
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    var btn = mk("button", "f-mic");
    btn.id = "fMic";
    btn.type = "button";
    btn.setAttribute("aria-label", "بحث بالصوت");
    btn.setAttribute("title", "بحث بالصوت");
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 3.4a2.9 2.9 0 0 0-2.9 2.9v4.9a2.9 2.9 0 0 0 5.8 0V6.3A2.9 2.9 0 0 0 12 3.4z"/>' +
      '<path d="M6.6 11.1a5.4 5.4 0 0 0 10.8 0"/><path d="M12 16.5v3.4"/><path d="M9.2 19.9h5.6"/></svg>';
    box.appendChild(btn);

    var st = mk("div", "f-micstate");
    st.id = "fMicState";
    box.parentNode.insertBefore(st, box.nextSibling);

    var rec = null, listening = false, finalText = "";

    function setState(html) {
      st.innerHTML = html || "";
      st.classList.toggle("on", !!html);
    }
    function reset() {
      listening = false;
      btn.classList.remove("on");
      try { if (rec) { rec.onend = null; rec.onerror = null; rec.stop(); } } catch (e) { }
      rec = null;
    }
    function fill(txt) {
      if (!inp || !txt) return;
      inp.value = txt;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }

    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (listening) { reset(); setState(""); return; }

      if (!SR) {
        setState("المتصفح ده مش بيدعم البحث الصوتي. البحث النصي شغال عادي — اكتب في الخانة.");
        toast("مفيش دعم للبحث الصوتي على المتصفح ده");
        if (inp) { try { inp.focus(); } catch (e) { } }
        return;
      }

      try {
        rec = new SR();
        rec.lang = "ar-SA";
        rec.continuous = false;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        finalText = "";

        rec.onstart = function () {
          listening = true;
          btn.classList.add("on");
          setState("<b>بسمع…</b> اتكلم دلوقتي وسمّي السورة أو الآية.");
        };
        rec.onresult = function (e) {
          var txt = "", fin = false;
          for (var i = 0; i < e.results.length; i++) {
            txt += e.results[i][0].transcript;
            if (e.results[i].isFinal) fin = true;
          }
          txt = txt.trim();
          if (!txt) return;
          fill(txt);
          if (fin) {
            finalText = txt;
            setState("<b>سمعت:</b> «" + txt + "»");
          } else {
            setState("<b>بسمع…</b> " + txt);
          }
        };
        rec.onerror = function (e) {
          listening = false;
          btn.classList.remove("on");
          var map = {
            "not-allowed": "المايك مرفوض. اسمح للموقع بالمايك من إعدادات المتصفح، أو اكتب في الخانة.",
            "service-not-allowed": "خدمة الصوت مش متاحة على المتصفح ده — اكتب في الخانة.",
            "no-speech": "مسمعتش حاجة. اضغط المايك تاني واتكلم أوضح.",
            "audio-capture": "مفيش مايك متاح على الجهاز.",
            "network": "البحث الصوتي محتاج نت — اكتب في الخانة.",
            "aborted": ""
          };
          var msg = (e && e.error in map) ? map[e.error] : "تعذّر البحث الصوتي — اكتب في الخانة.";
          if (msg) setState(msg);
        };
        rec.onend = function () {
          listening = false;
          btn.classList.remove("on");
          if (!finalText && st.classList.contains("on")) {
            setState("خلص التسجيل من غير كلام واضح. جرّب تاني أو اكتب في الخانة.");
          }
        };
        rec.start();
      } catch (e) {
        reset();
        setState("تعذّر تشغيل المايك — اكتب في الخانة.");
      }
    });

    /* مسح الحالة لو المستخدم مسح البحث بنفسه */
    if (inp) inp.addEventListener("input", function () {
      if (!listening && st.classList.contains("on") && !inp.value) setState("");
    });
  }

  /* ================================================================
     شيت من تحت — مشترك بين المميزات
     ================================================================ */
  var sheetEl = null;
  function closeSheet() {
    if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.removeChild(sheetEl);
    sheetEl = null;
  }
  function openSheet(opts) {
    closeSheet();
    opts = opts || {};
    var back = mk("div", "f-sheet-back");
    var box = mk("div", "f-sheet");
    var hd = mk("div", "f-sheet-hd");
    hd.appendChild(mk("b", null, opts.title || ""));
    var x = mk("button", "f-x");
    x.type = "button"; x.setAttribute("aria-label", "إغلاق"); x.innerHTML = "✕";
    x.addEventListener("click", closeSheet);
    hd.appendChild(x);
    box.appendChild(hd);
    var body = mk("div", "f-sheet-body");
    box.appendChild(body);
    back.appendChild(box);
    back.addEventListener("click", function (e) { if (e.target === back) closeSheet(); });
    document.body.appendChild(back);
    sheetEl = back;
    if (opts.build) opts.build(body);
    return body;
  }

  /* ================================================================
     ٢) الانتقال للجزء / الحزب / الربع
     ================================================================ */
  var QUARTERS = null;   /* ٢٤٠ ربع: بداية كل ربع [surah, ayah] — ربع = ربع حزب، وحزب = نص جزء */

  function loadQuarters(cb) {
    if (QUARTERS) return cb(QUARTERS);
    var c = readJSON("qr_f_quarters", null);
    if (c && c.length === 240) { QUARTERS = c; return cb(c); }
    fetch("quran/quarters.json").then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.length !== 240) throw new Error("bad");
      QUARTERS = j;
      writeJSON("qr_f_quarters", j);
      cb(j);
    }).catch(function () { cb(null); });
  }
  function quarterStart(kind, n) {
    if (!QUARTERS) return null;
    var i = kind === "juz" ? (n - 1) * 8 : (kind === "hizb" ? (n - 1) * 4 : (n - 1));
    return QUARTERS[i] || null;
  }
  function navName(kind, n) {
    return (kind === "juz" ? "الجزء " : kind === "hizb" ? "الحزب " : "الربع ") + arN(n);
  }
  function goTo(st) {
    if (!st) return;
    try { QR.openSurah(st.s, st.a); } catch (e) { }
  }

  function navSheet(kind) {
    openSheet({
      title: "انتقال للجزء والحزب والربع",
      build: function (body) {
        var tabs = mk("div", "f-tabs");
        [ ["juz", "جزء"], ["hizb", "حزب"], ["rub", "ربع"] ].forEach(function (p) {
          var b = mk("button", p[0] === kind ? "on" : "");
          b.type = "button";
          b.textContent = p[1];
          b.addEventListener("click", function () { closeSheet(); navSheet(p[0]); });
          tabs.appendChild(b);
        });
        body.appendChild(tabs);

        var hint = mk("div", "f-hint", "اضغط الرقم يفتح بدايته في المصحف.");
        body.appendChild(hint);
        var grid = mk("div", "f-grid");
        body.appendChild(grid);

        loadQuarters(function (q) {
          if (!q) { hint.textContent = "تعذّر تحميل بيانات الأجزاء — اتأكد من النت وحاول تاني."; return; }
          var total = kind === "juz" ? 30 : (kind === "hizb" ? 60 : 240);
          for (var i = 1; i <= total; i++) {
            (function (i) {
              var cell = mk("button", "f-cell");
              cell.type = "button";
              cell.textContent = arN(i);
              var st = quarterStart(kind, i);
              if (st) cell.setAttribute("title", "يبدأ من " + sName(st.s) + " — آية " + arN(st.a));
              cell.addEventListener("click", function () {
                closeSheet();
                goTo(st);
                if (st) toast(navName(kind, i) + " — " + sName(st.s) + "، آية " + arN(st.a));
              });
              grid.appendChild(cell);
            })(i);
          }
        });
      }
    });
  }

  function initQuickNav() {
    var seg = $("qSeg");
    if (!seg || $("fNavRow")) return;
    var row = mk("div", "f-navrow");
    row.id = "fNavRow";
    row.appendChild(mk("span", "f-navlabel", "انتقال سريع"));
    [ ["juz", "جزء"], ["hizb", "حزب"], ["rub", "ربع"] ].forEach(function (p) {
      var b = mk("button");
      b.type = "button";
      b.setAttribute("data-nav", p[0]);
      b.textContent = p[1];
      b.addEventListener("click", function () { navSheet(p[0]); });
      row.appendChild(b);
    });
    seg.parentNode.insertBefore(row, seg.nextSibling);
  }

  /* ---------------- عناصر مشتركة للشيت ---------------- */
  function infoBox(title, text) {
    var d = mk("div", "f-info");
    d.appendChild(mk("b", null, title));
    d.appendChild(mk("p", null, text || ""));
    return d;
  }
  function labelEl(t) { return mk("span", "f-label", t); }
  function inputEl(placeholder, val) {
    var i = mk("input", "f-input");
    i.type = "text";
    i.value = val || "";
    i.placeholder = placeholder || "";
    return i;
  }
  function areaEl(placeholder, val) {
    var a = mk("textarea", "f-area");
    a.placeholder = placeholder || "";
    a.value = val || "";
    return a;
  }
  function btnEl(txt, cls, fn) {
    var b = mk("button", "f-btn" + (cls ? " " + cls : ""));
    b.type = "button";
    b.textContent = txt;
    b.addEventListener("click", fn);
    return b;
  }

  /* ---------------- الآية اللي بيتكلم عنها ---------------- */
  var lastKey = null;

  function firstKeyOnPage() {
    var e = document.querySelector("#qtext [data-ayah]");
    return e ? e.getAttribute("data-ayah") : null;
  }
  function currentKey() {
    if (lastKey) return lastKey;
    try {
      var st = QR.state ? QR.state() : null;
      if (st && st.S && st.S.quran && st.S.quran.surah && st.S.quran.ayah > 0) {
        return st.S.quran.surah + ":" + st.S.quran.ayah;
      }
    } catch (e) { }
    return firstKeyOnPage();
  }
  function verseTextEl(key) {
    return all('#qtext .qrun[data-ayah="' + key + '"]').map(function (e) { return e.textContent; })
      .join(" ").replace(/\s+/g, " ").trim();
  }
  function verseLabel(key) {
    var p = String(key || "0:0").split(":");
    return sName(+p[0]) + " — آية " + arN(+p[1]);
  }

  /* ================================================================
     ٣) علامات الحفظ المتعددة بالأسماء
     ================================================================ */
  function markOf(key) {
    for (var i = 0; i < F.marks.length; i++) if (F.marks[i].key === key) return F.marks[i];
    return null;
  }

  function markSheet() {
    var key = currentKey();
    if (!key) { toast("افتح صفحة من المصحف الأول"); return; }
    openSheet({
      title: "علامة حفظ",
      build: function (body) {
        var box = infoBox(verseLabel(key), "…");
        body.appendChild(box);
        verseText(key, function (t) {
          var p = box.querySelector("p");
          if (p) p.textContent = t ? (t.slice(0, 110) + (t.length > 110 ? "…" : "")) : "";
        });
        var m = markOf(key);
        if (m) {
          body.appendChild(labelEl("اسم العلامة"));
          var inp = inputEl("مثلاً: آية الكرسي", m.name);
          body.appendChild(inp);
          body.appendChild(btnEl("احفظ الاسم", "gold", function () {
            var v = (inp.value || "").trim();
            if (v) m.name = v;
            saveMarks(); renderMarks(); toast("اتحفظ اسم العلامة"); closeSheet();
          }));
          body.appendChild(btnEl("شيل العلامة", "danger", function () {
            F.marks = F.marks.filter(function (x) { return x.key !== key; });
            saveMarks(); decorate(); renderMarks(); toast("اتشالت العلامة"); closeSheet();
          }));
        } else {
          var def = "علامة " + arN(F.marks.length + 1);
          body.appendChild(labelEl("اسم العلامة"));
          var inp2 = inputEl(def, def);
          body.appendChild(inp2);
          body.appendChild(btnEl("احفظ العلامة", "gold", function () {
            var v = (inp2.value || "").trim() || def;
            F.marks.unshift({ key: key, name: v, ts: Date.now() });
            saveMarks(); decorate(); renderMarks(); toast("اتحفظت العلامة: " + v); closeSheet();
          }));
        }
      }
    });
  }

  function markItem(m, compact) {
    var row = mk("div", "f-item");
    var open = mk("button", "f-it");
    open.type = "button";
    open.appendChild(mk("b", null, m.name));
    open.appendChild(mk("span", null, verseLabel(m.key)));
    open.addEventListener("click", function () {
      closeSheet();
      var p = m.key.split(":");
      try { QR.openSurah(+p[0], +p[1]); } catch (e) { }
    });
    row.appendChild(open);
    if (!compact) {
      var del = mk("button", "f-del");
      del.type = "button";
      del.setAttribute("aria-label", "حذف العلامة");
      del.innerHTML = "✕";
      del.addEventListener("click", function () {
        F.marks = F.marks.filter(function (x) { return x.key !== m.key; });
        saveMarks(); decorate(); renderMarks();
        toast("اتشالت العلامة");
      });
      row.appendChild(del);
    }
    return row;
  }

  function renderMarks() {
    var host = $("surahListView");
    if (!host) return;
    var card = $("fMarksCard");
    if (!F.marks.length) { if (card && card.parentNode) card.parentNode.removeChild(card); return; }
    if (!card) {
      card = mk("div", "card");
      card.id = "fMarksCard";
      var rb = $("resumeBox");
      if (rb && rb.parentNode) rb.parentNode.insertBefore(card, rb.nextSibling);
      else host.insertBefore(card, host.firstChild);
    }
    card.innerHTML = "";
    var hd = mk("div", "shead");
    hd.appendChild(mk("div", "stitle", "علاماتي"));
    hd.appendChild(mk("div", "smeta", F.marks.length === 1 ? "علامة واحدة" : arN(F.marks.length) + " علامات"));
    card.appendChild(hd);
    var list = mk("div", "f-list");
    F.marks.slice(0, 3).forEach(function (m) { list.appendChild(markItem(m, true)); });
    card.appendChild(list);
    if (F.marks.length > 3) {
      card.appendChild(btnEl("كل العلامات (" + arN(F.marks.length) + ")", "", function () {
        openSheet({
          title: "كل العلامات",
          build: function (body) {
            var l = mk("div", "f-list");
            F.marks.forEach(function (m) { l.appendChild(markItem(m, false)); });
            body.appendChild(l);
          }
        });
      }));
    }
  }

  /* ================================================================
     ٤) ملاحظات على الآيات
     ================================================================ */
  function noteSheet(key) {
    key = key || currentKey();
    if (!key) { toast("افتح صفحة من المصحف الأول"); return; }
    openSheet({
      title: "ملاحظة على الآية",
      build: function (body) {
        var box = infoBox(verseLabel(key), "…");
        body.appendChild(box);
        verseText(key, function (t) {
          var p = box.querySelector("p");
          if (p) p.textContent = t ? (t.slice(0, 90) + (t.length > 90 ? "…" : "")) : "";
        });
        var cur = (F.notes[key] && F.notes[key].t) || "";
        body.appendChild(labelEl("الملاحظة"));
        var a = areaEl("اكتب ملاحظتك على الآية…", cur);
        body.appendChild(a);
        body.appendChild(btnEl("احفظ الملاحظة", "gold", function () {
          var v = (a.value || "").trim();
          if (!v) { toast("اكتب الملاحظة الأول"); return; }
          F.notes[key] = { t: v, ts: Date.now() };
          saveNotes(); decorate(); renderNotes(); toast("اتحفظت الملاحظة"); closeSheet();
        }));
        if (cur) {
          body.appendChild(btnEl("امسح الملاحظة", "danger", function () {
            delete F.notes[key];
            saveNotes(); decorate(); renderNotes(); toast("اتمسحت الملاحظة"); closeSheet();
          }));
        }
      }
    });
  }

  function noteKeys() {
    return Object.keys(F.notes).sort(function (x, y) {
      var p = x.split(":"), q = y.split(":");
      return (+p[0] - +q[0]) || (+p[1] - +q[1]);
    });
  }

  /* الشريط اللي تحت صفحة المصحف: ملاحظات الصفحة اللي قدامك */
  function renderPageNotes() {
    var host = $("qtext");
    if (!host) return;
    var card = host.parentNode;
    var box = $("fPageNotes");
    var onPage = {};
    all("#qtext [data-ayah]").forEach(function (e) { onPage[e.getAttribute("data-ayah")] = 1; });
    var keys = noteKeys().filter(function (k) { return onPage[k]; });
    if (!keys.length) { if (box && box.parentNode) box.parentNode.removeChild(box); return; }
    if (!box) {
      box = mk("div", "f-pagenotes");
      box.id = "fPageNotes";
      if (host.nextSibling) card.insertBefore(box, host.nextSibling); else card.appendChild(box);
    }
    box.innerHTML = "";
    box.appendChild(mk("div", "f-pntitle", keys.length === 1 ? "ملاحظتك في الصفحة دي" : "ملاحظاتك في الصفحة دي"));
    keys.forEach(function (k) {
      var b = mk("button", "f-pnitem");
      b.type = "button";
      b.appendChild(mk("b", null, verseLabel(k)));
      b.appendChild(mk("span", null, F.notes[k].t));
      b.addEventListener("click", function () { noteSheet(k); });
      box.appendChild(b);
    });
  }

  /* قايمة الملاحظات في الإعدادات */
  function renderNotes() {
    var view = $("view-settings");
    if (!view) return;
    var card = $("fNotesCard");
    var keys = noteKeys();
    if (!keys.length) { if (card && card.parentNode) card.parentNode.removeChild(card); return; }
    if (!card) {
      card = mk("div", "card");
      card.id = "fNotesCard";
      var dataCard = null;
      all("#view-settings .card").forEach(function (c) {
        if (!dataCard && (c.textContent || "").indexOf("تصفير كل البيانات") > -1) dataCard = c;
      });
      if (dataCard && dataCard.parentNode) dataCard.parentNode.insertBefore(card, dataCard);
      else view.appendChild(card);
    }
    card.innerHTML = "";
    var hd = mk("div", "shead");
    hd.appendChild(mk("div", "stitle", "ملاحظاتي"));
    hd.appendChild(mk("div", "smeta", keys.length === 1 ? "ملاحظة واحدة" : arN(keys.length) + " ملاحظات"));
    card.appendChild(hd);
    var list = mk("div", "f-list");
    keys.forEach(function (k) {
      var row = mk("div", "f-item");
      var open = mk("button", "f-it");
      open.type = "button";
      open.appendChild(mk("b", null, verseLabel(k)));
      open.appendChild(mk("span", null, F.notes[k].t.length > 60 ? F.notes[k].t.slice(0, 60) + "…" : F.notes[k].t));
      open.addEventListener("click", function () {
        var p = k.split(":");
        try { QR.openSurah(+p[0], +p[1]); } catch (e) { }
      });
      row.appendChild(open);
      var del = mk("button", "f-del");
      del.type = "button";
      del.setAttribute("aria-label", "حذف الملاحظة");
      del.innerHTML = "✕";
      del.addEventListener("click", function () {
        delete F.notes[k];
        saveNotes(); decorate(); renderNotes(); toast("اتمسحت الملاحظة");
      });
      row.appendChild(del);
      list.appendChild(row);
    });
    card.appendChild(list);
  }

  /* ================================================================
     ٥) وضع الحفظ — إخفاء الآية أو الكلمات تدريجياً + تتبع التقدم
     ================================================================ */
  var reveal = {};      /* key → true (وضع الآيات) أو عدد الكلمات الظاهرة (وضع الكلمات) */
  var lastPage = 0;

  function memoOn() { return F.prefs.mode !== "off"; }

  /* تقسيم مقاطع السطر لكلمات — نفس الخط والترتيب، مجرد أغلفة */
  function splitRuns(host) {
    all(".qrun", host).forEach(function (run) {
      if (run.getAttribute("data-fsplit") === "1") return;
      var t = run.textContent || "";
      if (!t) return;
      /* خط المصحف (QCF) بيرسم كل كلمة في جليف واحد — فالرمز الواحد = كلمة */
      var chars = Array.from(t), html = "", w = 0;
      chars.forEach(function (ch) {
        if (/\s/.test(ch)) { html += ch; return; }
        html += '<span class="fw" data-w="' + (w++) + '">' +
          ch.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>";
      });
      run.innerHTML = html;
      run.setAttribute("data-fsplit", "1");
    });
  }

  function verseWords(key) {
    var out = [];
    all('#qtext .qrun[data-ayah="' + key + '"]').forEach(function (run) {
      all(".fw", run).forEach(function (w) { out.push(w); });
    });
    return out;
  }

  function applyMemo() {
    var host = $("qtext");
    if (!host) return;
    var mode = F.prefs.mode;
    if (mode === "off") {
      all(".f-hidden", host).forEach(function (e) { e.classList.remove("f-hidden"); });
      return;
    }
    if (mode === "word") { splitRuns(host); host.classList.add("f-wordmode"); }
    else host.classList.remove("f-wordmode");
    /* نشيل أي إخفاء قديم الأول (مثلاً بعد تغيير الوضع) */
    all(".f-hidden", host).forEach(function (e) { e.classList.remove("f-hidden"); });
    var keys = {};
    all("[data-ayah]", host).forEach(function (e) { keys[e.getAttribute("data-ayah")] = 1; });
    Object.keys(keys).forEach(function (k) {
      var r = reveal[k];
      if (mode === "verse") {
        var hidden = !r;
        all('[data-ayah="' + k + '"]', host).forEach(function (e) { e.classList.toggle("f-hidden", hidden); });
      } else {
        var ws = verseWords(k);
        var n = r || 0;
        ws.forEach(function (w, i) { w.classList.toggle("f-hidden", i >= n); });
        all('[data-ayah="' + k + '"].qcfnum', host).forEach(function (e) { e.classList.toggle("f-hidden", !n); });
      }
    });
  }

  function memoTap(key) {
    if (!memoOn() || !key) return false;
    if (F.prefs.mode === "verse") {
      reveal[key] = !reveal[key];
    } else {
      var ws = verseWords(key);
      var n = reveal[key] || 0;
      reveal[key] = (n >= ws.length) ? 0 : n + 1;
    }
    applyMemo();
    return true;
  }

  function markMemorized() {
    var k = currentKey();
    if (!k) { toast("افتح صفحة من المصحف الأول"); return; }
    if (F.memo[k]) { delete F.memo[k]; toast("اتشالت من المحفوظ"); }
    else { F.memo[k] = Date.now(); toast("اتسجلت محفوظة — " + verseLabel(k)); }
    saveMemo(); decorate(); renderMemoCard(); renderMemoStat();
  }

  function updateMemoFab() {
    var b = $("fFabMem");
    if (b) b.classList.toggle("f-off", !memoOn());
  }

  function renderMemoCard() {
    var host = $("surahListView");
    if (!host) return;
    var card = $("fMemoCard");
    if (!card) {
      card = mk("div", "card");
      card.id = "fMemoCard";
      var anchor = $("fMarksCard") || $("resumeBox");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(card, anchor.nextSibling);
      else host.insertBefore(card, host.firstChild);
    }
    card.innerHTML = "";
    var cnt = Object.keys(F.memo).length;
    var hd = mk("div", "shead");
    hd.appendChild(mk("div", "stitle", "وضع الحفظ"));
    hd.appendChild(mk("div", "smeta", cnt ? arN(cnt) + (cnt === 1 ? " آية محفوظة" : " آيات محفوظة") : "لسه ما بدأتش"));
    card.appendChild(hd);
    var tabs = mk("div", "f-tabs");
    [["off", "مقفول"], ["verse", "إخفاء الآيات"], ["word", "إخفاء الكلمات"]].forEach(function (p) {
      var b = mk("button", F.prefs.mode === p[0] ? "on" : "");
      b.type = "button";
      b.textContent = p[1];
      b.addEventListener("click", function () {
        F.prefs.mode = p[0];
        savePrefs();
        reveal = {};
        renderMemoCard(); updateMemoFab(); applyMemo();
        toast(p[0] === "off" ? "وضع الحفظ مقفول" : "وضع الحفظ شغال — " + p[1]);
      });
      tabs.appendChild(b);
    });
    card.appendChild(tabs);
    card.appendChild(mk("div", "f-hint", F.prefs.mode === "off"
      ? "اختار «إخفاء الآيات» أو «إخفاء الكلمات»، وبعدها دوس على الآية في المصحف عشان تظهر. في وضع الكلمات كل دوسة بتظهر كلمة."
      : "دوس على أي آية في الصفحة عشان تظهر. زرار «حفظت» بيسجّل الآية في الإحصائيات."));
  }

  function renderMemoStat() {
    var grid = document.querySelector("#view-settings .statgrid");
    if (!grid) return;
    if (!$("fMemoStat")) {
      var tile = mk("div", "stat");
      tile.id = "fMemoStat";
      var b = mk("b"); b.id = "fMemoCount";
      tile.appendChild(b);
      tile.appendChild(mk("span", null, "آية محفوظة"));
      grid.appendChild(tile);
    }
    var el = $("fMemoCount");
    if (el) el.textContent = arN(Object.keys(F.memo).length);
  }

  /* ---------------- تزيين الصفحة بالعلامات ---------------- */
  function decorate() {
    var host = $("qtext");
    if (!host) return;
    var pg = 0;
    try { pg = (QR.state ? QR.state().page : 0) || 0; } catch (e) { }
    if (pg !== lastPage) { lastPage = pg; reveal = {}; }
    all("[data-ayah]", host).forEach(function (e) {
      var k = e.getAttribute("data-ayah");
      e.classList.toggle("f-mark", !!markOf(k));
      e.classList.toggle("f-note", !!(F.notes[k] && F.notes[k].t));
      e.classList.toggle("f-mem", !!F.memo[k]);
    });
    applyMemo();
    renderPageNotes();
  }

  function initReaderTools() {
    var view = $("view-quran");
    if (!view || $("fFabs")) return;
    var fabs = mk("div", "f-fabs");
    fabs.id = "fFabs";

    var bMark = mk("button", "f-fab");
    bMark.type = "button";
    bMark.id = "fFabMark";
    bMark.setAttribute("aria-label", "علامة حفظ على الآية");
    bMark.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10a1.5 1.5 0 0 1 1.5 1.5v14l-6.5-4-6.5 4V6A1.5 1.5 0 0 1 7 4.5z"/></svg><span>علامة</span>';
    bMark.addEventListener("click", function (e) { e.preventDefault(); markSheet(); });
    fabs.appendChild(bMark);

    var bNote = mk("button", "f-fab");
    bNote.type = "button";
    bNote.id = "fFabNote";
    bNote.setAttribute("aria-label", "ملاحظة على الآية");
    bNote.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.6h14v10.6L14.2 20H5z"/><path d="M14 20v-4.8h5"/><path d="M8.2 9h7.6M8.2 12.2h5"/></svg><span>ملاحظة</span>';
    bNote.addEventListener("click", function (e) { e.preventDefault(); noteSheet(); });
    fabs.appendChild(bNote);

    var bMem = mk("button", "f-fab");
    bMem.type = "button";
    bMem.id = "fFabMem";
    bMem.setAttribute("aria-label", "سجّل الآية محفوظة");
    bMem.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg><span>حفظت</span>';
    bMem.addEventListener("click", function (e) { e.preventDefault(); markMemorized(); });
    fabs.appendChild(bMem);
    updateMemoFab();

    view.appendChild(fabs);

    /* أي ضغطة على آية = الآية المقصودة */
    var qt = $("qtext");
    if (qt) {
      qt.addEventListener("click", function (e) {
        var el = e.target && e.target.closest ? e.target.closest("[data-ayah]") : null;
        if (!el) return;
        lastKey = el.getAttribute("data-ayah");
        if (memoOn()) memoTap(lastKey);
      }, true);
    }

    /* كل ما الصفحة تترسم من جديد: نعيد التزيين */
    var t = null;
    if (qt && window.MutationObserver) {
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () { decorate(); renderMarks(); renderNotes(); renderMemoCard(); renderMemoStat(); }, 80);
      }).observe(qt, { childList: true });
    }
  }

  /* ---------------- تشغيل ---------------- */
  initVoice();
  initQuickNav();
  initReaderTools();
  renderMarks();
  renderNotes();
  renderMemoCard();
  renderMemoStat();
})();

/* «تفسير» و«نصي»: زرارين في صف أدوات الصفحة بينادوا الزرار الأصلي (من غير ما نحرّكه) */
(function pageToolsRow(){
  var tries = 0;
  var iv = setInterval(function(){
    var fabs = document.getElementById('fFabs');
    if(!fabs){ if(++tries > 40) clearInterval(iv); return; }
    [['fTafDup','تفسير','qTaf'],['fTpDup','نصي','vfTpBtn']].forEach(function(cfg){
      var src = document.getElementById(cfg[2]);
      if(!src || document.getElementById(cfg[0])) return;
      if(document.getElementById(cfg[0])){ src.style.display = 'none'; return; }
      var b = document.createElement('button');
      b.id = cfg[0]; b.type = 'button'; b.className = 'f-fab'; b.textContent = cfg[1];
      b.addEventListener('click', function(){ src.click(); });
      fabs.appendChild(b);
      src.style.display = 'none';
    });
    if(document.getElementById('fTafDup') && document.getElementById('fTpDup')) clearInterval(iv);
    if(++tries > 40) clearInterval(iv);
  }, 250);
})();
