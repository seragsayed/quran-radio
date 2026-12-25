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
    ".f-cell.f-on{background:var(--gold);color:#0b1524;border-color:var(--gold)}"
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

  /* ---------------- تشغيل ---------------- */
  initVoice();
  initQuickNav();
})();
