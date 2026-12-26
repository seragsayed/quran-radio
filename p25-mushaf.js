/* ============================================================================
   p25-mushaf.js — مسار ٢٥ / البندين ٢ و٣ (المصحف)

   ٢) «وضع المقارنة»: الآية + الترجمة الإنجليزية + التفسير الميسر جنب بعض في
      نفس الشاشة، بتمرير متزامن (أي عمود بيتحرك والتانيين بيتبعوه على نفس
      الآية). النص القرآني من حالة التطبيق نفسها (QR.state().ayahs)، والترجمة
      من deep-en.json (Saheeh International — نفس ملف مسار ١٥)، والتفسير من
      tafsir.json.gz (الميسر — نفس مصدر زرار «تفسير»). مفيش حرف مكتوب بإيد هنا.
   ٣) «الانتقال للسجدة»: صف جوه شيت «أدوات المصحف» بيفتح سجدات السورة اللي انت
      فيها (أو أقرب سجدة لو مفيش)، وعلامة على آية السجدة في صفحة المصحف نفسها.

   مفيش أي تعديل في mushaf-extra.js ولا في app.js — بنضيف صفّين على الشيت
   الموجود، وبنستخدم window.QR بس.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__p25m) return;
  window.__p25m = 1;

  var U = window.P25UI;
  if (!U) return;
  var QR = window.QR || {};
  var $ = U.$, mk = U.mk, esc = U.esc;

  function state() { try { return (QR.state && QR.state()) || {}; } catch (e) { return {}; } }
  function toast(m) { U.toast(m); }

  /* ==========================================================================
     بيانات: مواضع السجدة + حدود الصفحات
     ========================================================================== */
  /* ١٥ موضع سجدة — المفاتيح من مصدر خارجي (api.alquran.cloud/v1/sajda)،
     وأرقام الصفحات بتتحسب من quran/pages.json بتاع التطبيق نفسه. */
  var SAJDA = [
    [7, 206], [13, 15], [16, 50], [17, 109], [19, 58], [22, 18], [22, 77],
    [25, 60], [27, 26], [32, 15], [38, 24], [41, 38], [53, 62], [84, 21], [96, 19]
  ];
  var SJ = {};
  SAJDA.forEach(function (x) { SJ[x[0] + ":" + x[1]] = 1; });

  var PAGES = null, PAGES_ASKED = false, PAGES_WAIT = [];
  function loadPages(cb) {
    if (PAGES) { cb(PAGES); return; }
    PAGES_WAIT.push(cb);
    if (PAGES_ASKED) return;
    PAGES_ASKED = true;
    fetch("quran/pages.json").then(function (r) { return r.json(); }).then(function (j) {
      var st = (j && j.starts) || null;
      PAGES = (st && st.length === 604) ? st : null;
      PAGES_ASKED = false;
      var w = PAGES_WAIT; PAGES_WAIT = [];
      w.forEach(function (f) { try { f(PAGES); } catch (e) { } });
    }).catch(function () {
      PAGES_ASKED = false;
      var w = PAGES_WAIT; PAGES_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }
  /* فهرس الآية العام — بيتحسب من نفس حدود الصفحات (بدون أي جدول زيادة) */
  function pageOf(s, a, starts) {
    if (!starts) return 0;
    /* مقارنة (surah, ayah) بالترتيب الطبيعي كفاية للـbinary search */
    function cmp(x, y) { return (x[0] - y[0]) || (x[1] - y[1]); }
    var lo = 0, hi = 603, t = [s, a];
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      if (cmp(starts[mid], t) <= 0) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }
  function curSurahNo() {
    var st = state();
    if (st.surah && st.surah.number) return Number(st.surah.number) || 1;
    var ay = st.ayahs || [];
    if (ay.length && ay[0].surah) return Number(ay[0].surah) || 1;
    var S = st.S || {};
    return Number((S.quran || {}).surah) || 1;
  }
  function sName(n, cb) {
    var t = "";
    try { t = QR.surahName ? String(QR.surahName(Number(n)) || "") : ""; } catch (e) { t = ""; }
    if (!t || /^\d+$/.test(t)) t = "سورة " + n;
    cb(t.indexOf("سورة") === 0 ? t : "سورة " + t);
  }
  function toAr(n) { return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }

  /* ==========================================================================
     ٣) علامة السجدة على الآية في الصفحة
     ========================================================================== */
  function markSajda() {
    var host = $("qtext");
    if (!host) return;
    var els = host.querySelectorAll("[data-ayah]");
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute("data-ayah");
      if (SJ[k]) els[i].classList.add("p25-sj");
      else els[i].classList.remove("p25-sj");
    }
  }
  function watchMarks() {
    var host = $("qtext");
    if (!host || !window.MutationObserver) return;
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(markSajda, 70);
    }).observe(host, { childList: true, subtree: true });
    markSajda();
  }

  /* ==========================================================================
     ٣) الانتقال للسجدة
     ========================================================================== */
  function openSajdah() {
    var cur = curSurahNo();
    loadPages(function (starts) {
      sName(cur, function (nm) {
        var here = SAJDA.filter(function (x) { return x[0] === cur; });
        U.sheet("السجدات", function (body) {
          body.appendChild(mk("div", "p25-note", here.length
            ? ("في " + esc(nm) + " " + (here.length === 1 ? "سجدة واحدة" : (here.length === 2 ? "سجدتان" : here.length + " سجدات")) + ". دوس عليها تفتحها في الصفحة.")
            : ("مفيش سجدة في " + esc(nm) + ".")));
          function row(x, label) {
            var b = mk("button", "p25-rowbtn");
            b.type = "button";
            var pg = starts ? pageOf(x[0], x[1], starts) : 0;
            b.innerHTML = '<span class="p25-rb"><b>' + esc(label) + '</b><span>آية ' + x[1] +
              (pg ? (" · صفحة " + toAr(pg)) : "") + '</span></span><span class="p25-chev">‹</span>';
            b.addEventListener("click", function () {
              U.closeSheet();
              try { if (QR.openSurah) QR.openSurah(x[0], x[1]); } catch (e) { }
              setTimeout(markSajda, 400);
            });
            return b;
          }
          here.forEach(function (x) {
            sName(x[0], function (n2) { });
            body.appendChild(row(x, "سجدة تلاوة"));
          });
          if (!here.length) {
            /* أقرب سجدة بعد السورة الحالية (وبعد آخر المصحف نرجع للأول) */
            var next = null;
            for (var i = 0; i < SAJDA.length; i++) { if (SAJDA[i][0] > cur) { next = SAJDA[i]; break; } }
            if (!next) next = SAJDA[0];
            var holder = mk("div");
            body.appendChild(holder);
            sName(next[0], function (nm2) {
              holder.appendChild(row(next, "أقرب سجدة — " + nm2));
            });
          }
          body.appendChild(mk("div", "p25-note", "علامة السجدة بتظهر على الآية نفسها في صفحة المصحف (تلوين وخط تحت)."));
        });
      });
    });
  }

  /* ==========================================================================
     ٢) وضع المقارنة
     ========================================================================== */
  var CMP = {
    el: null, ayahs: [], page: 0, en: null, taf: null,
    sync: true, fs: 0, lock: false, loading: false, open: false
  };
  var FSKEY = "qr_p25_cmpfs";
  try { CMP.fs = Math.max(0, Math.min(2, Number(localStorage.getItem(FSKEY)) || 0)); } catch (e) { }

  function loadEn(cb) {
    if (CMP.en) { cb(CMP.en); return; }
    fetch("deep-en.json").then(function (r) { return r.json(); }).then(function (j) {
      CMP.en = j || {};
      cb(CMP.en);
    }).catch(function () { cb(null); });
  }
  function loadTaf(cb) {
    if (CMP.taf) { cb(CMP.taf); return; }
    function plain() {
      return fetch("tafsir.json").then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); });
    }
    function gz() {
      if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("no-ds"));
      return fetch("tafsir.json.gz").then(function (r) {
        if (!r.ok) throw new Error("http");
        return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json();
      });
    }
    gz().catch(plain).then(function (j) {
      CMP.taf = j || {};
      cb(CMP.taf);
    }).catch(function () { cb(null); });
  }

  function buildCmp() {
    if (CMP.el) return CMP.el;
    var el = mk("div", "p25-cmp");
    el.id = "p25Cmp";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "وضع المقارنة");
    el.innerHTML =
      '<div class="p25-cmp-hd">' +
      '<button type="button" class="p25-cmp-x" id="p25CmpX" aria-label="إغلاق المقارنة">&#10005;</button>' +
      '<div class="p25-cmp-ttl"><b>مقارنة</b><span id="p25CmpSub">—</span></div>' +
      '<button type="button" class="p25-cmp-sync on" id="p25CmpSync" aria-pressed="true" aria-label="تمرير متزامن">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 7.2 6.4 10.4l3.2 3.2"/><path d="M6.4 10.4h6.2a4 4 0 0 1 4 4v.4"/><path d="M14.4 16.8l3.2-3.2-3.2-3.2"/></svg>' +
      '<span>تزامن</span></button>' +
      '</div>' +
      '<div class="p25-cmp-wrap">' +
      '<div class="p25-cols" id="p25Cols">' +
      '<div class="p25-col"><div class="p25-col-h">الآية</div><div class="p25-pane" id="p25PaneQ" data-c="q"></div></div>' +
      '<div class="p25-col"><div class="p25-col-h">الترجمة</div><div class="p25-pane" id="p25PaneT" data-c="t"></div></div>' +
      '<div class="p25-col"><div class="p25-col-h">التفسير</div><div class="p25-pane" id="p25PaneF" data-c="f"></div></div>' +
      '</div>' +
      '<div class="p25-cmp-load" id="p25CmpLoad">بيجهّز الترجمة والتفسير…</div>' +
      '</div>' +
      '<div class="p25-cmp-ft">' +
      '<span class="p25-ft-lbl">حجم الخط</span>' +
      '<button type="button" class="p25-fs" id="p25FsDn" aria-label="خط أصغر">−</button>' +
      '<button type="button" class="p25-fs" id="p25FsUp" aria-label="خط أكبر">+</button>' +
      '<span class="p25-ft-note">الترجمة: Saheeh International · التفسير: الميسر</span>' +
      '</div>';
    document.body.appendChild(el);
    CMP.el = el;

    $("p25CmpX").addEventListener("click", closeCmp);
    $("p25CmpSync").addEventListener("click", function () {
      CMP.sync = !CMP.sync;
      this.classList.toggle("on", CMP.sync);
      this.setAttribute("aria-pressed", CMP.sync ? "true" : "false");
    });
    $("p25FsDn").addEventListener("click", function () { setFs(CMP.fs - 1); });
    $("p25FsUp").addEventListener("click", function () { setFs(CMP.fs + 1); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && CMP.open) closeCmp();
    });
    ["q", "t", "f"].forEach(function (c) {
      var p = pane(c);
      p.addEventListener("scroll", function () { onScroll(c); }, { passive: true });
    });
    applyFs();
    return el;
  }
  function pane(c) { return $(c === "q" ? "p25PaneQ" : c === "t" ? "p25PaneT" : "p25PaneF"); }
  function panes() { return [pane("q"), pane("t"), pane("f")]; }

  function setFs(v) {
    v = Math.max(0, Math.min(2, v));
    if (v === CMP.fs) return;
    CMP.fs = v;
    try { localStorage.setItem(FSKEY, String(v)); } catch (e) { }
    applyFs();
    /* بعد تكبير الخط بنرجّع التزامن على أول آية ظاهرة */
    var a = anchorOf(pane("q"));
    if (a) panes().forEach(function (p) { applyAnchor(p, a); });
  }
  function applyFs() {
    var el = CMP.el;
    if (!el) return;
    var sizes = [13, 15.5, 18];
    el.style.setProperty("--p25-fs", sizes[CMP.fs] + "px");
    var cols = $("p25Cols");
    if (cols) {
      cols.classList.toggle("p25-z1", CMP.fs === 1);
      cols.classList.toggle("p25-z2", CMP.fs === 2);
    }
    var dn = $("p25FsDn"), up = $("p25FsUp");
    if (dn) dn.disabled = CMP.fs <= 0;
    if (up) up.disabled = CMP.fs >= 2;
  }

  function anchorOf(p) {
    var kids = p.children;
    if (!kids.length) return null;
    var top = p.scrollTop, i = 0;
    for (var k = 0; k < kids.length; k++) {
      if (kids[k].offsetTop <= top + 2) i = k; else break;
    }
    var b = kids[i], h = b.offsetHeight || 1;
    return { key: b.getAttribute("data-v"), r: Math.max(0, Math.min(1, (top - b.offsetTop) / h)) };
  }
  function applyAnchor(p, a) {
    if (!a || !p) return;
    var b = p.querySelector('[data-v="' + a.key + '"]');
    if (!b) return;
    p.scrollTop = b.offsetTop + a.r * (b.offsetHeight || 1);
  }
  function onScroll(c) {
    if (!CMP.sync || CMP.lock) return;
    var src = pane(c);
    if (!src) return;
    var a = anchorOf(src);
    if (!a) return;
    CMP.lock = true;
    panes().forEach(function (p) { if (p !== src) applyAnchor(p, a); });
    setTimeout(function () { CMP.lock = false; }, 60);
  }

  function blockHTML(key, num, txt, kind) {
    return '<div class="p25-v" data-v="' + esc(key) + '" role="button" tabindex="0" aria-label="آية ' + num + ' — اعرضها بحجم أكبر">' +
      '<span class="p25-k">' + num + '</span>' +
      '<p class="p25-txt">' + esc(txt) + '</p></div>';
  }

  function renderCmp() {
    var q = [], t = [], f = [];
    CMP.ayahs.forEach(function (a) {
      var key = a.surah + ":" + a.numberInSurah;
      q.push(blockHTML(key, a.numberInSurah, a.text || "", "q"));
      var en = (CMP.en && CMP.en[key]) || "—";
      var tf = (CMP.taf && CMP.taf[key]) || "—";
      t.push(blockHTML(key, a.numberInSurah, en, "t"));
      f.push(blockHTML(key, a.numberInSurah, tf, "f"));
    });
    pane("q").innerHTML = q.join("");
    pane("t").innerHTML = t.join("");
    pane("f").innerHTML = f.join("");
    panes().forEach(function (p) { p.scrollTop = 0; });
    var sub = $("p25CmpSub");
    if (sub) {
      var first = CMP.ayahs[0], last = CMP.ayahs[CMP.ayahs.length - 1];
      sName(first.surah, function (nm) {
        var tail = " · صفحة " + toAr(CMP.page) + " · " + CMP.ayahs.length + " آية";
        if (first.surah === last.surah) { sub.textContent = nm + tail; return; }
        sName(last.surah, function (nm2) {
          sub.textContent = nm.replace(/^سورة\s+/, "") + " و" + nm2.replace(/^سورة\s+/, "") + tail;
        });
      });
    }
    var load = $("p25CmpLoad");
    if (load) load.style.display = "none";
    panes().forEach(function (p) {
      p.onclick = function (e) {
        var b = e.target && e.target.closest ? e.target.closest(".p25-v") : null;
        if (b) openVerse(b.getAttribute("data-v"));
      };
      p.onkeydown = function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var b = e.target && e.target.closest ? e.target.closest(".p25-v") : null;
        if (b) { e.preventDefault(); openVerse(b.getAttribute("data-v")); }
      };
    });
  }

  function openCmp() {
    var st = state();
    var ayahs = (st.ayahs || []).slice();
    if (!ayahs.length) { toast("افتح صفحة من المصحف الأول"); return; }
    CMP.ayahs = ayahs;
    CMP.page = Number(st.page) || 0;
    buildCmp();
    var load = $("p25CmpLoad");
    if (load) { load.style.display = "flex"; load.textContent = "بيجهّز الترجمة والتفسير…"; }
    pane("q").innerHTML = pane("t").innerHTML = pane("f").innerHTML = "";
    CMP.el.classList.add("on");
    CMP.open = true;
    document.body.classList.add("p25-lock");
    applyFs();
    var done = 0, ok = { en: false, tf: false };
    function maybe() {
      if (++done < 2) return;
      if (!ok.en && !ok.tf) {
        if (load) { load.style.display = "flex"; load.textContent = "الترجمة والتفسير بيتحمّلوا أول مرة وانت متصل بالنت. اقفل وافتح تاني وفيه نت."; }
        return;
      }
      renderCmp();
    }
    loadEn(function (j) { ok.en = !!j; CMP.en = j || CMP.en; maybe(); });
    loadTaf(function (j) { ok.tf = !!j; CMP.taf = j || CMP.taf; maybe(); });
  }
  function closeCmp() {
    if (!CMP.el) return;
    CMP.el.classList.remove("on");
    CMP.open = false;
    document.body.classList.remove("p25-lock");
  }

  /* بطاقة آية بحجم مقروء (من ضغطة على أي خانة في المقارنة) */
  function openVerse(key) {
    var idx = -1;
    for (var i = 0; i < CMP.ayahs.length; i++) {
      if (CMP.ayahs[i].surah + ":" + CMP.ayahs[i].numberInSurah === key) { idx = i; break; }
    }
    if (idx < 0) return;
    var a = CMP.ayahs[idx];
    var en = (CMP.en && CMP.en[key]) || "";
    var tf = (CMP.taf && CMP.taf[key]) || "";
    sName(a.surah, function (nm) {
      U.sheet("آية " + a.numberInSurah + " · " + nm, function (body) {
        var box = mk("div");
        box.innerHTML =
          '<div class="p25-vbox"><h4>الآية</h4><p class="p25-ayah">' + esc(a.text || "") + '</p></div>' +
          '<div class="p25-vbox"><h4>الترجمة</h4><p class="p25-en">' + esc(en || "—") + '</p></div>' +
          '<div class="p25-vbox"><h4>التفسير الميسر</h4><p class="p25-tf">' + esc(tf || "—") + '</p></div>';
        body.appendChild(box);
        var nav = mk("div", "p25-vnav");
        var prev = mk("button", "p25-btn", "<span>الآية السابقة</span>");
        prev.type = "button";
        prev.disabled = idx <= 0;
        prev.addEventListener("click", function () {
          if (idx <= 0) return;
          var k2 = CMP.ayahs[idx - 1].surah + ":" + CMP.ayahs[idx - 1].numberInSurah;
          U.closeSheet(); setTimeout(function () { openVerse(k2); }, 60);
        });
        var next = mk("button", "p25-btn p25-on", "<span>الآية التالية</span>");
        next.type = "button";
        next.disabled = idx >= CMP.ayahs.length - 1;
        next.addEventListener("click", function () {
          if (idx >= CMP.ayahs.length - 1) return;
          var k2 = CMP.ayahs[idx + 1].surah + ":" + CMP.ayahs[idx + 1].numberInSurah;
          U.closeSheet(); setTimeout(function () { openVerse(k2); }, 60);
        });
        nav.appendChild(prev); nav.appendChild(next);
        body.appendChild(nav);
      });
    });
  }

  /* ==========================================================================
     التركيب: صفّين في شيت «أدوات المصحف» الموجود
     ========================================================================== */
  var IC_CMP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="5" width="5.2" height="14" rx="1.4"/><rect x="9.4" y="5" width="5.2" height="14" rx="1.4"/><rect x="15.6" y="5" width="5.2" height="14" rx="1.4"/></svg>';
  var IC_SJD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18.4h16"/><path d="M7.4 18.4c0-3.4 2-5.6 4.6-5.6s4.6 2.2 4.6 5.6"/><circle cx="12" cy="8" r="2.3"/></svg>';

  function toolRow(icon, label, hint, fn) {
    var b = mk("button", "m22-tool");
    b.type = "button";
    b.id = label === "وضع المقارنة" ? "p25RowCmp" : "p25RowSjd";
    b.setAttribute("aria-label", label);
    b.innerHTML = icon + '<span class="m22-tl">' + label + (hint ? '<i>' + hint + '</i>' : '') + '</span><span class="m22-chev">‹</span>';
    b.addEventListener("click", function () { fn(); });
    return b;
  }
  function ensureSheetRows() {
    /* شيت «أدوات المصحف» بس (mushaf-extra.js بيحطله الـID ده) — قبل كده
       كانت الصفوف بتتضاف لأي شيت مصحف مفتوح (المسبحة / آخر ٥ آيات). */
    var sheet = document.getElementById("m22ToolsSheet");
    if (!sheet || !sheet.classList.contains("on")) return;
    var body = sheet.querySelector(".m22-body");
    if (!body) return;
    if (body.querySelector("#p25RowCmp")) return;
    body.appendChild(toolRow(IC_CMP, "وضع المقارنة", "الآية والترجمة والتفسير جنب بعض", function () {
      U.closeSheet();
      /* اقفل شيت المصحف نفسه (بتاع mushaf-extra) عن طريق زرار إغلاقه */
      var x = document.querySelector(".m22-x");
      if (x) x.click();
      setTimeout(openCmp, 120);
    }));
    body.appendChild(toolRow(IC_SJD, "الانتقال للسجدة", "سجدات السورة اللي انت فيها", function () {
      var x = document.querySelector(".m22-x");
      if (x) x.click();
      setTimeout(openSajdah, 120);
    }));
  }
  function watchSheet() {
    if (!window.MutationObserver) return;
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(ensureSheetRows, 60);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  function init() {
    watchMarks();
    watchSheet();
    ensureSheetRows();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* واجهة صغيرة للاختبار والتسليم — مالهاش أي تأثير على التطبيق */
  window.P25MUSHAF = { cmp: openCmp, sajdah: openSajdah, verse: openVerse, closeCmp: closeCmp };
})();
