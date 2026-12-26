/* ============================================================================
   p27.js — المسار ٢٧: الإعدادات المتقدمة (٦ بنود)
   ----------------------------------------------------------------------------
   ملف مستقل. بيستخدم جسر window.QR (state/save/toast/showView) وبس.
   مفيش أي لمس لـ app.js · vf.js · player-extra.js · mushaf-extra.js ·
   home-extra.js · settings-*.js · design-system.css · social-extra.js ·
   deep-extra.js · worship-extra.js · aqsa-theme.js · path21.js · path22.js ·
   path24.js · sw.js · index.html.

   البنود:
     ١) وضع بسيط — خط أكبر وأزرار أوضح (نفس مفتاح qr_x_simple بتاع settings-hub)
     ٢) تخصيص الشاشة الرئيسية — إظهار/إخفاء + ترتيب بالسحب
     ٣) تصدير الإحصائيات CSV — الاستماع والورد والأذكار بالتواريخ
     ٤) مزامنة الإعدادات — تصدير/استيراد JSON انتقائي بدون سيرفر
     ٥) وضع عدم الاتصال الكامل — تنزيل كل ملفات التطبيق + مؤشر مساحة
     ٦) إعادة تحميل المحتوى — تحديث الكاش من غير مسح الإعدادات

   أرقام لاتينية في كل الواجهة. عربي RTL. الكارت بيتحط في شاشة الإعدادات
   بكارت من نوع .card و data-sh-sec عشان settings-hub يرتّبه معاه من غير لوب.
   ========================================================================= */
(function () {
  "use strict";

  var B = window.QR;
  if (!B) return;                       /* من غير جسر app.js الملف بيسكت */

  var K_HOME = "qr_p27_home";
  var K_LOG = "qr_p27_log";
  var K_SIMPLE = "qr_x_simple";
  var K_FLASH = "qr_p27_flash";
  var VERSION = "27.1";

  /* ------------------------------- أدوات ------------------------------- */
  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function mk(t, c, x) {
    var e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  }
  function svg(d, fill) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    if (fill) s.setAttribute("fill", "currentColor");
    s.innerHTML = d;
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lsGet(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v === null ? d : v; }
    catch (e) { return d; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function lsRaw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsRawSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { } }
  function toast(m) {
    try { if (window.DS && DS.toast) return DS.toast(m); } catch (e) { }
    try { B.toast(m); } catch (e) { }
  }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  /* صيغ الجمع العربية: ١ · ٢ · ٣-١٠ · ١١+ */
  function plural(n, one, two, few, many) {
    n = Number(n) || 0;
    if (n === 0) return "بدون " + few;
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return num(n) + " " + few;
    return num(n) + " " + many;
  }
  function daysWord(n) {
    n = Number(n) || 0;
    if (!n) return "لسه مفيش بيانات";
    return plural(n, "يوم واحد", "يومين", "أيام", "يوم");
  }
  function filesWord(n) { return plural(n, "ملف واحد", "ملفين", "ملفات", "ملف"); }
  function keysWord(n) { return plural(n, "مفتاح واحد", "مفتاحين", "مفاتيح", "مفتاح"); }
  function setsWord(n) { return plural(n, "إعداد واحد", "إعدادين", "إعدادات", "إعداد"); }
  function surahsWord(n) { return plural(n, "سورة واحدة", "سورتين", "سور", "سورة"); }
  function pagesWord(n) { return plural(n, "صفحة واحدة", "صفحتين", "صفحات", "صفحة"); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function fmtB(b) {
    b = +b || 0;
    if (b < 1024) return num(b) + " بايت";
    if (b < 1048576) return (b / 1024).toFixed(0) + " KB";
    if (b < 1073741824) return (b / 1048576).toFixed(1) + " MB";
    return (b / 1073741824).toFixed(2) + " GB";
  }
  function S() { try { return B.state().S; } catch (e) { return null; } }
  function saveState() { try { B.save(); } catch (e) { } }
  function rawState() {
    try { return JSON.parse(localStorage.getItem("qr_v2") || "null"); } catch (e) { return null; }
  }
  function clone(v) { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } }
  function isObj(v) { return !!v && typeof v === "object" && Object.prototype.toString.call(v) !== "[object Array]"; }
  function ask(o) {
    try { if (window.DS && DS.confirm) return DS.confirm(o); } catch (e) { }
    return Promise.resolve(window.confirm((o && o.title) || "متأكد؟"));
  }
  function appVersion() {
    if (window.QR_VERSION) return String(window.QR_VERSION);
    var ss = document.getElementsByTagName("script");
    for (var i = 0; i < ss.length; i++) {
      var m = String(ss[i].getAttribute("src") || "").match(/app\.js\?v=(\d+)/);
      if (m) return m[1];
    }
    return "—";
  }

  /* ------------------------------- الشيت ------------------------------- */
  var sheetEl = null, sheetBody = null, sheetTitle = null, sheetOnClose = null;
  function ensureSheet() {
    if (sheetEl && document.body.contains(sheetEl)) return;
    sheetEl = mk("div", "p27-sheet");
    sheetEl.id = "p27Sheet";
    var box = mk("div", "p27-box");
    var h = mk("div", "p27-h");
    sheetTitle = mk("b", null, "");
    var x = mk("button", "p27-x");
    x.type = "button";
    x.setAttribute("aria-label", "إغلاق");
    x.appendChild(svg('<path d="M6 6l12 12M18 6L6 18"/>'));
    h.appendChild(sheetTitle);
    h.appendChild(x);
    sheetBody = mk("div", "p27-body");
    box.appendChild(h);
    box.appendChild(sheetBody);
    sheetEl.appendChild(box);
    document.body.appendChild(sheetEl);
    x.addEventListener("click", closeSheet);
    sheetEl.addEventListener("click", function (e) { if (e.target === sheetEl) closeSheet(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheetEl && sheetEl.classList.contains("show")) closeSheet();
    });
  }
  function openSheet(title, build, onClose) {
    ensureSheet();
    sheetTitle.textContent = title;
    sheetBody.innerHTML = "";
    sheetOnClose = onClose || null;
    if (build) build(sheetBody);
    sheetEl.classList.add("show");
    document.documentElement.style.overflow = "hidden";
  }
  function closeSheet() {
    if (!sheetEl) return;
    sheetEl.classList.remove("show");
    document.documentElement.style.overflow = "";
    var f = sheetOnClose;
    sheetOnClose = null;
    if (f) { try { f(); } catch (e) { } }
  }
  function btn(txt, cls, fn) {
    var b = mk("button", "p27-btn" + (cls ? " " + cls : ""), txt);
    b.type = "button";
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function row2() {
    var r = mk("div", "p27-btnrow");
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) r.appendChild(arguments[i]);
    return r;
  }

  /* ================================================================
     ١) وضع بسيط — نفس مفتاح settings-hub (qr_x_simple) + طبقة خط كبير
     ================================================================ */
  function simpleOn() { return !!lsGet(K_SIMPLE, false); }
  function syncSimpleClass() {
    var on = document.documentElement.classList.contains("sh-simple");
    document.documentElement.classList.toggle("p27-simple", on);
  }
  function setSimple(on) {
    lsSet(K_SIMPLE, !!on);
    document.documentElement.classList.toggle("sh-simple", !!on);
    syncSimpleClass();
  }
  try {
    new MutationObserver(syncSimpleClass).observe(document.documentElement, {
      attributes: true, attributeFilter: ["class"]
    });
  } catch (e) { }
  syncSimpleClass();

  function simpleSheet() {
    openSheet("الوضع البسيط", function (box) {
      box.appendChild(mk("div", "p27-p", "شاشة أهدى لكبير السن: خط أكبر، أزرار أوضح وأعلى، وأقل زحمة. الأساسيات بس اللي تفضل ظاهرة — البث، المصحف، ومواقيت الصلاة."));
      var on = simpleOn();
      var row = mk("label", "p27-chk");
      var inp = mk("input");
      inp.type = "checkbox";
      inp.checked = on;
      var m = mk("div", "m");
      m.appendChild(mk("b", null, "تشغيل الوضع البسيط"));
      m.appendChild(mk("span", null, on ? "مفعّل دلوقتي" : "مقفول دلوقتي"));
      row.appendChild(inp); row.appendChild(m);
      inp.addEventListener("change", function () {
        setSimple(inp.checked);
        m.lastChild.textContent = inp.checked ? "مفعّل دلوقتي" : "مقفول دلوقتي";
        toast(inp.checked ? "الوضع البسيط اتفعّل" : "الوضع البسيط اتقفل");
        paintCard();
      });
      box.appendChild(row);
      box.appendChild(mk("div", "p27-pre",
        "اللي بيتغير:\n" +
        "• خط أكبر في القوائم والأزرار والشرح\n" +
        "• أزرار أعلى وأسهل في اللمس\n" +
        "• إخفاء المفضلة والبحث والقصص والأذكار والقبلة\n" +
        "• الإعدادات المتقدمة بتختفي ويفضل المفتاح ده بس"));
      box.appendChild(mk("div", "p27-note", "المفتاح ده هو نفسه اللي في كارت «وضع بسيط» بتاع الإعدادات — الاتنين بيحرّكوا نفس الإعداد، فمش هتلاقي فرق بينهم."));
      var b = btn("تمام", "pri", closeSheet);
      box.appendChild(row2(b));
    });
  }

  /* ================================================================
     ٢) تخصيص الشاشة الرئيسية — إظهار/إخفاء + ترتيب بالسحب
     ================================================================ */
  function homeState() {
    var s = lsGet(K_HOME, null);
    if (!isObj(s)) s = {};
    if (!Array.isArray(s.order)) s.order = [];
    if (!Array.isArray(s.hidden)) s.hidden = [];
    if (s.touched !== true) s.touched = false;
    return s;
  }
  function saveHome(s) { lsSet(K_HOME, s); }

  function labelOf(e) {
    var t = e.querySelector(".stitle, .dh b, .shead .stitle, b, .v2-lb");
    var s = t ? (t.textContent || "").trim() : "";
    if (!s) s = (e.textContent || "").trim().replace(/\s+/g, " ");
    return s.slice(0, 26) || "قسم";
  }

  function homeUnits() {
    var home = $("view-home");
    if (!home) return [];
    var kids = all(":scope > *", home).filter(function (e) {
      var tag = (e.tagName || "").toLowerCase();
      return tag !== "script" && tag !== "style" && tag !== "noscript" && tag !== "template";
    });
    var used = [], units = [];
    function pick(key, title, desc, match) {
      var els = kids.filter(function (e) { return used.indexOf(e) < 0 && match(e); });
      if (!els.length) return;
      els.forEach(function (e) { used.push(e); });
      units.push({ k: key, t: title, d: desc, els: els });
    }
    pick("prayers", "مواقيت الصلاة", "شريط الصلوات الخمس والعدّاد", function (e) {
      return e.classList.contains("v2-strip");
    });
    pick("hero", "المشغل", "زر التشغيل والاسم اللي شغّال", function (e) {
      return e.classList.contains("hero");
    });
    pick("search", "زر البحث", "البحث في السور والقراء والأذكار", function (e) {
      return e.id === "homeSearchBtn";
    });
    pick("cont", "كمّل من حيث وقفت", "آخر موضع قراءة", function (e) {
      return e.id === "contCard";
    });
    pick("duo", "مؤخرًا والمفضلة", "آخر اللي سمعته واللي حفظته", function (e) {
      return e.classList.contains("duo");
    });
    pick("tiles", "الأزرار السريعة", "أذكار · قبلة · رواد الإذاعة · المصحف", function (e) {
      return e.classList.contains("v2-tiles");
    });
    /* الإذاعات: العنوان + القائمة كوحدة واحدة */
    var sect = null, stl = null;
    kids.forEach(function (e) {
      if (used.indexOf(e) > -1) return;
      if (!sect && e.classList.contains("secttl")) sect = e;
      else if (!stl && e.classList.contains("stlist")) stl = e;
    });
    if (sect || stl) {
      var stEls = [sect, stl].filter(Boolean);
      stEls.forEach(function (e) { used.push(e); });
      units.push({ k: "stations", t: "إذاعات مباشرة", d: "قائمة الإذاعات المباشرة", els: stEls });
    }
    /* أي قسم تاني ضافه ملف موديول — يظهر باسمه */
    kids.forEach(function (e, i) {
      if (used.indexOf(e) > -1) return;
      if (e.classList.contains("p27-hide") && !e.getAttribute("data-p27x")) return;
      var els = [e];
      used.push(e);
      if (e.classList.contains("secttl")) {
        var nx = e.nextElementSibling;
        if (nx && used.indexOf(nx) < 0 && kids.indexOf(nx) > -1) { els.push(nx); used.push(nx); }
      }
      var base = (e.id || String(e.className || "").split(" ")[0] || labelOf(e) || "sec")
        .toString().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20) || "sec";
      var key = "x_" + base, n = 2;
      while (units.some(function (u) { return u.k === key; })) key = "x_" + base + "_" + (n++);
      units.push({ k: key, t: labelOf(e), d: "قسم إضافي", els: els });
    });
    /* الترتيب الافتراضي = الترتيب الظاهر على الشاشة دلوقتي */
    units.sort(function (a, b) { return kids.indexOf(a.els[0]) - kids.indexOf(b.els[0]); });
    return units;
  }

  function applyHome(force) {
    var home = $("view-home");
    if (!home) return;
    var units = homeUnits();
    if (!units.length) return;
    var st = homeState();
    var byKey = {};
    units.forEach(function (u) { byKey[u.k] = u; });
    var order = st.order.filter(function (k) { return byKey[k]; });
    units.forEach(function (u) { if (order.indexOf(u.k) < 0) order.push(u.k); });
    var hid = st.hidden || [];
    var useFlex = !!st.touched;

    /* لو المستخدم لمس حاجة: الترتيب بالـorder على flex، من غير أي تحريك في الـDOM
       (عشان home-extra.js بيرتّب الرئيسية بنفسه كل نص ثانية أول ٦ ثواني) */
    home.classList.toggle("p27-ordered", useFlex);
    if (!useFlex) {
      units.forEach(function (u) {
        u.els.forEach(function (e) { if (e.style.order) e.style.order = ""; });
      });
      units.forEach(function (u) {
        var h = hid.indexOf(u.k) > -1;
        u.els.forEach(function (e) { e.classList.toggle("p27-hide", h); });
      });
      return;
    }
    if (!st.order.length) {
      /* مخفي بس من غير ترتيب مخصص: نسيب الـDOM زي ما هو */
      units.forEach(function (u) {
        var h = hid.indexOf(u.k) > -1;
        u.els.forEach(function (e) { e.classList.toggle("p27-hide", h); if (e.style.order) e.style.order = ""; });
      });
      return;
    }
    var seq = 0;
    order.forEach(function (k) {
      var u = byKey[k];
      if (!u) return;
      seq++;
      u.els.forEach(function (e) { e.style.order = String(seq); });
    });
    /* أي عنصر مش من ضمن الوحدات يفضل في الآخر */
    var all1 = all(":scope > *", home);
    var mine = {};
    units.forEach(function (u) { u.els.forEach(function (e) { mine[e] = 1; }); });
    all1.forEach(function (e) {
      if (mine[e]) return;
      if (!e.style.order || Number(e.style.order) < 900) e.style.order = "999";
    });
    units.forEach(function (u) {
      var h = hid.indexOf(u.k) > -1;
      u.els.forEach(function (e) { e.classList.toggle("p27-hide", h); });
    });
    if (st.order.join(",") !== order.join(",")) { st.order = order; saveHome(st); }
  }

  var homeTimer = null;
  function watchHome() {
    var home = $("view-home");
    if (!home || !window.MutationObserver) return;
    if (home.__p27watch) return;
    home.__p27watch = true;
    new MutationObserver(function () {
      if (homeTimer) clearTimeout(homeTimer);
      homeTimer = setTimeout(function () { homeTimer = null; applyHome(false); }, 200);
    }).observe(home, { childList: true });
  }

  function homeSheet() {
    var st = homeState();
    openSheet("تخصيص الشاشة الرئيسية", function (box) {
      box.appendChild(mk("div", "p27-p", "شيل اللي مش محتاجه واسحب المقبض ⠿ ترتّب اللي تحبه فوق. الترتيب بيتحفظ على جهازك."));
      var list = mk("div");
      list.id = "p27HomeList";

      function render() {
        list.innerHTML = "";
        var units = homeUnits();
        var byKey = {};
        units.forEach(function (u) { byKey[u.k] = u; });
        var order = st.order.filter(function (k) { return byKey[k]; });
        units.forEach(function (u) { if (order.indexOf(u.k) < 0) order.push(u.k); });
        st.order = order;
        order.forEach(function (k, idx) {
          var u = byKey[k];
          if (!u) return;
          var row = mk("div", "p27-hrow");
          row.setAttribute("data-k", u.k);
          var grip = mk("button", "p27-grip");
          grip.type = "button";
          grip.setAttribute("aria-label", "اسحب للترتيب");
          grip.appendChild(svg('<circle cx="9" cy="7" r="1.6"/><circle cx="15" cy="7" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="17" r="1.6"/><circle cx="15" cy="17" r="1.6"/>', true));
          var m = mk("div", "m");
          m.appendChild(mk("b", null, u.t));
          m.appendChild(mk("span", null, u.d));
          var mv = mk("div", "p27-mv");
          var up = mk("button");
          up.type = "button";
          up.setAttribute("aria-label", "فوق");
          up.disabled = idx === 0;
          up.appendChild(svg('<path d="M6 15l6-6 6 6"/>'));
          var dn = mk("button");
          dn.type = "button";
          dn.setAttribute("aria-label", "تحت");
          dn.disabled = idx === order.length - 1;
          dn.appendChild(svg('<path d="M6 9l6 6 6-6"/>'));
          mv.appendChild(up); mv.appendChild(dn);
          var sw = mk("input", "p27-sw");
          sw.type = "checkbox";
          sw.checked = (st.hidden || []).indexOf(u.k) < 0;
          sw.setAttribute("aria-label", "إظهار " + u.t);
          up.addEventListener("click", function () { move(u.k, -1); });
          dn.addEventListener("click", function () { move(u.k, 1); });
          sw.addEventListener("change", function () {
            var hid = st.hidden || [];
            var i = hid.indexOf(u.k);
            if (sw.checked && i > -1) hid.splice(i, 1);
            if (!sw.checked && i < 0) hid.push(u.k);
            st.hidden = hid;
            st.touched = true;
            saveHome(st);
            applyHome(true);
            paintCard();
            buzz(8);
          });
          row.appendChild(grip); row.appendChild(m);
          row.appendChild(mv); row.appendChild(sw);
          list.appendChild(row);
        });
        if (!order.length) list.appendChild(mk("div", "p27-empty", "مفيش عناصر ظاهرة في الرئيسية."));
      }
      function move(k, dir) {
        var arr = st.order.slice();
        var i = arr.indexOf(k), j = i + dir;
        if (i < 0 || j < 0 || j >= arr.length) return;
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        st.order = arr;
        st.touched = true;
        saveHome(st);
        applyHome(true);
        render();
        paintCard();
      }
      /* سحب بإصبع أو ماوس من المقبض */
      var dragRow = null;
      list.addEventListener("pointerdown", function (e) {
        var g = e.target && e.target.closest ? e.target.closest(".p27-grip") : null;
        if (!g) return;
        dragRow = g.closest(".p27-hrow");
        if (!dragRow) return;
        e.preventDefault();
        dragRow.classList.add("drag");
        try { g.setPointerCapture(e.pointerId); } catch (err) { }
        function onMove(ev) {
          if (!dragRow) return;
          var el = document.elementFromPoint(ev.clientX, ev.clientY);
          var over = el && el.closest ? el.closest(".p27-hrow") : null;
          if (!over || over === dragRow || over.parentNode !== list) return;
          var r = over.getBoundingClientRect();
          var after = ev.clientY > r.top + r.height / 2;
          list.insertBefore(dragRow, after ? over.nextSibling : over);
        }
        function onUp() {
          if (dragRow) dragRow.classList.remove("drag");
          dragRow = null;
          document.removeEventListener("pointermove", onMove);
          document.removeEventListener("pointerup", onUp);
          document.removeEventListener("pointercancel", onUp);
          var ks = all(".p27-hrow", list).map(function (r) { return r.getAttribute("data-k"); });
          st.order = ks;
          st.touched = true;
          saveHome(st);
          applyHome(true);
          render();
          paintCard();
          buzz(10);
        }
        document.addEventListener("pointermove", onMove, { passive: false });
        document.addEventListener("pointerup", onUp);
        document.addEventListener("pointercancel", onUp);
      });

      render();
      box.appendChild(list);
      box.appendChild(mk("div", "p27-note", "الإخفاء هنا مش بيمسح حاجة — بترجّع العنصر بنفس المفتاح. لو حبيت ترجّع كل حاجة زي الأول، اضغط «الافتراضي»."));
      var def = btn("الافتراضي", "", function () {
        ask({ title: "رجوع للترتيب الأصلي؟", text: "هيرجع كل عنصر لمكانه وكل حاجة تظهر تاني.", ok: "رجّع" }).then(function (ok) {
          if (!ok) return;
          lsDel(K_HOME);
          st = homeState();
          applyHome(true);
          render();
          paintCard();
          toast("رجعت الشاشة الرئيسية زي الأول");
        });
      });
      box.appendChild(row2(btn("تمام", "pri", closeSheet), def));
    }, function () { applyHome(true); });
  }

  /* ================================================================
     ٣) تصدير الإحصائيات CSV — الاستماع والورد والأذكار بالتواريخ
     ================================================================ */
  function logStore() {
    var l = lsGet(K_LOG, null);
    if (!isObj(l)) l = {};
    if (!isObj(l.days)) l.days = {};
    return l;
  }
  function logToday() {
    var l = logStore(), k = dayKey();
    if (!isObj(l.days[k])) l.days[k] = { plays: 0, secs: 0, adhM: 0, adhE: 0 };
    var d = l.days[k];
    if (typeof d.plays !== "number") d.plays = 0;
    if (typeof d.secs !== "number") d.secs = 0;
    return { store: l, day: d };
  }
  function logAdd(plays, secs) {
    var t = logToday();
    if (plays) t.day.plays += plays;
    if (secs) t.day.secs += secs;
    lsSet(K_LOG, t.store);
  }
  function logAdhkar() {
    var st = S();
    var ad = st && st.adhkar;
    if (!ad || ad.date !== dayKey()) return;
    var t = logToday();
    function cnt(o) {
      var n = 0;
      if (isObj(o)) for (var k in o) if (Number(o[k]) > 0) n++;
      return n;
    }
    t.day.adhM = cnt(ad.morning);
    t.day.adhE = cnt(ad.evening);
    lsSet(K_LOG, t.store);
  }

  /* الاستماع: عدّاد تشغيل + دقايق، من عناصر الصوت نفسها */
  function hookListening() {
    ["audio", "qAudio"].forEach(function (id) {
      var a = $(id);
      if (!a || a.__p27) return;
      a.__p27 = true;
      var started = 0;
      a.addEventListener("play", function () {
        started = Date.now();
        logAdd(1, 0);
      });
      function flush() {
        if (!started) return;
        var secs = Math.round((Date.now() - started) / 1000);
        started = 0;
        if (secs > 0 && secs < 6 * 3600) logAdd(0, secs);
      }
      a.addEventListener("pause", flush);
      a.addEventListener("ended", flush);
      a.addEventListener("emptied", flush);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { logAdhkar(); }
      else { logAdhkar(); }
    });
    window.addEventListener("pagehide", logAdhkar);
  }

  function csvData() {
    var st = rawState() || {};
    var stats = (st.stats && st.stats.days) || {};
    var wird = (st.wird && st.wird.days) || {};
    var log = logStore().days || {};
    var set = {};
    [stats, wird, log].forEach(function (o) { for (var k in o) set[k] = 1; });
    var dates = Object.keys(set).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort();
    var rows = [];
    dates.forEach(function (k) {
      var s = stats[k] || {}, w = wird[k], l = log[k] || {};
      var r = {
        date: k,
        pages: (s.pages || []).length,
        ayahs: Number(s.ayahs || 0),
        wird: Number(w || 0),
        adhM: Number(l.adhM || 0),
        adhE: Number(l.adhE || 0),
        plays: Number(l.plays || 0),
        mins: Math.round(Number(l.secs || 0) / 60)
      };
      if (r.pages || r.ayahs || r.wird || r.adhM || r.adhE || r.plays || r.mins) rows.push(r);
    });
    return rows;
  }
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function csvText() {
    var rows = csvData();
    var head = ["التاريخ", "صفحات المصحف", "آيات", "ورد (صفحات)", "أذكار الصباح", "أذكار المساء", "مرات التشغيل", "دقائق الاستماع"];
    var out = [head.map(csvCell).join(",")];
    var t = { pages: 0, ayahs: 0, wird: 0, adhM: 0, adhE: 0, plays: 0, mins: 0 };
    rows.forEach(function (r) {
      out.push([r.date, r.pages, r.ayahs, r.wird, r.adhM, r.adhE, r.plays, r.mins].map(csvCell).join(","));
      for (var k in t) t[k] += r[k];
    });
    out.push(["الإجمالي", t.pages, t.ayahs, t.wird, t.adhM, t.adhE, t.plays, t.mins].map(csvCell).join(","));
    return "\uFEFF" + out.join("\r\n") + "\r\n";
  }
  function csvName() {
    var d = new Date();
    return "quran-stats-" + d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + ".csv";
  }
  function downloadCsv() {
    try {
      var txt = csvText();
      var blob = new Blob([txt], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = csvName();
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) { }
      }, 1500);
      toast("ملف CSV اتنزّل");
      return true;
    } catch (e) { toast("مش عارف أنزّل الملف"); return false; }
  }
  function copyText(txt, okMsg, badMsg) {
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        toast(okMsg);
      } catch (e) { toast(badMsg); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }

  function statsSheet() {
    logAdhkar();
    var rows = csvData();
    openSheet("تصدير الإحصائيات", function (box) {
      box.appendChild(mk("div", "p27-p", "ملف CSV فيه سطر لكل يوم: صفحات المصحف، الآيات، ورد اليوم، أذكار الصباح والمساء، ومرات التشغيل ودقايق الاستماع. بيفتح في Excel أو Google Sheets."));
      var tot = { pages: 0, ayahs: 0, wird: 0, adhM: 0, adhE: 0, plays: 0, mins: 0 };
      rows.forEach(function (r) { for (var k in tot) tot[k] += r[k]; });
      var big = mk("div", "p27-big", rows.length ? num(tot.pages) : "—");
      big.appendChild(mk("small", null, (tot.pages ? pagesWord(tot.pages) + " · " : "") + (rows.length ? daysWord(rows.length) + " فيه بيانات" : "لسه مفيش بيانات")));
      box.appendChild(big);

      if (rows.length) {
        var wrap = mk("div", "p27-scroll");
        var tb = mk("table", "p27-table");
        var thead = document.createElement("thead");
        var hr = document.createElement("tr");
        ["التاريخ", "صفحات", "آيات", "ورد", "صباح", "مساء", "تشغيل", "دقايق"].forEach(function (h) {
          hr.appendChild(mk("th", null, h));
        });
        thead.appendChild(hr);
        tb.appendChild(thead);
        var tbody = document.createElement("tbody");
        rows.slice(-14).reverse().forEach(function (r) {
          var tr = document.createElement("tr");
          [r.date, r.pages, r.ayahs, r.wird, r.adhM, r.adhE, r.plays, r.mins].forEach(function (v) {
            tr.appendChild(mk("td", null, String(v)));
          });
          tbody.appendChild(tr);
        });
        tb.appendChild(tbody);
        wrap.appendChild(tb);
        box.appendChild(wrap);
        if (rows.length > 14) box.appendChild(mk("div", "p27-p", "معروض آخر 14 يوم — الملف فيه " + daysWord(rows.length) + "."));
      } else {
        box.appendChild(mk("div", "p27-empty", "لسه مفيش بيانات. أول ما تفتح صفحة من المصحف أو تسمع حاجة، العدّاد يبدأ."));
      }

      box.appendChild(mk("div", "p27-note", "الأرقام كلها من جهازك — مفيش أي حاجة بتطلع لأي سيرفر. عدّاد الاستماع والأذكار بيتسجّل من يوم ما النسخة دي اشتغلت؛ القراءة والورد عندهم تاريخ من الأول."));
      var dl = btn("تنزيل CSV", "pri", function () { downloadCsv(); });
      var cp = btn("نسخ", "", function () {
        copyText(csvText(), "الجدول اتنسخ", "مش عارف أنسخ — جرّب التنزيل");
      });
      box.appendChild(row2(cp, dl));
    });
  }

  /* ================================================================
     ٤) مزامنة الإعدادات — تصدير/استيراد JSON انتقائي (بدون سيرفر)
     ================================================================ */
  var SYNC_GROUPS = [
    { id: "look", t: "المظهر والخط", d: "الثيم، الوضع الليلي، حجم خط المصحف", s: ["theme", "dark", "quran.fontSize"] },
    { id: "audio", t: "التلاوة والصوت", d: "الصوت، السرعة، القارئ، آخر محطة، توفير البيانات", s: ["vol", "rate", "station", "reciterSurah", "quran.reciter"], k: ["qr_axrate_v1", "qr_axq_v1", "qr_axsleep_v1", "qr_x_datasave"] },
    { id: "prayer", t: "المواقيت والتنبيهات", d: "المدينة، طريقة الحساب، التنبيهات", s: ["settings", "notified"], k: ["qr_x_timings", "qr_x_prayer_ann", "qr_x_ev_ann", "qr_x_post", "qr_x_post_auto"], p: ["qr_prayer_"] },
    { id: "data", t: "المفضلة والمواضع", d: "المفضلة، آخر موضع، العلامات والملاحظات", s: ["favs", "last", "quran.surah", "quran.ayah", "quran.page"], k: ["qr_resume_v1", "qr_f_marks", "qr_f_notes", "qr_f_memo", "qr_f_prefs", "qr_f_quarters"] },
    { id: "stats", t: "الإحصائيات والورد والأذكار", d: "سجل القراءة، الورد اليومي، الأذكار، المسبحة", s: ["stats", "wird", "adhkar"], k: ["qr_x_tasbih", "qr_p27_log"] },
    { id: "extra", t: "إعدادات الإضافات", d: "وضع الأطفال، الأكثر استماعاً، إعدادات المصحف والتفسير وغيرها", k: [], auto: true }
  ];
  function groupById(id) {
    for (var i = 0; i < SYNC_GROUPS.length; i++) if (SYNC_GROUPS[i].id === id) return SYNC_GROUPS[i];
    return null;
  }
  function getPath(o, p) {
    var parts = p.split("."), cur = o;
    for (var i = 0; i < parts.length; i++) {
      if (!isObj(cur) || !(parts[i] in cur)) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }
  function setPath(o, p, v) {
    var parts = p.split("."), cur = o;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!isObj(cur[parts[i]])) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = clone(v);
  }
  function claimedKeys() {
    var out = {};
    SYNC_GROUPS.forEach(function (g) { (g.k || []).forEach(function (k) { out[k] = 1; }); });
    return out;
  }
  function extraKeys() {
    var claimed = claimedKeys(), out = [], prefixes = SYNC_GROUPS.filter(function (g) { return g.p; });
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k === "qr_v2" || k === K_HOME || k === K_FLASH) continue;
        if (k.indexOf("qr_") !== 0 && k.indexOf("vf_") !== 0) continue;
        if (claimed[k]) continue;
        var skip = false;
        prefixes.forEach(function (g) {
          (g.p || []).forEach(function (pre) { if (k.indexOf(pre) === 0) skip = true; });
        });
        if (!skip) out.push(k);
      }
    } catch (e) { }
    return out.sort();
  }
  function buildBundle(ids) {
    var st = S() || rawState() || {};
    var groups = {};
    ids.forEach(function (id) {
      var g = groupById(id);
      if (!g) return;
      var out = { state: {}, keys: {} };
      (g.s || []).forEach(function (p) {
        var v = getPath(st, p);
        if (v !== undefined && v !== null) setPath(out.state, p, v);
      });
      (g.k || []).forEach(function (k) {
        var raw = lsRaw(k);
        if (raw != null) out.keys[k] = raw;
      });
      (g.p || []).forEach(function (pre) {
        try {
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k && k.indexOf(pre) === 0) out.keys[k] = lsRaw(k);
          }
        } catch (e) { }
      });
      if (g.auto) extraKeys().forEach(function (k) { out.keys[k] = lsRaw(k); });
      groups[id] = out;
    });
    return {
      app: "quran-radio",
      kind: "settings-sync",
      v: 1,
      at: new Date().toISOString(),
      build: appVersion(),
      groups: groups
    };
  }
  function bundleText(ids) { return JSON.stringify(buildBundle(ids), null, 2); }
  function syncName() {
    var d = new Date();
    return "quran-settings-sync-" + d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + ".json";
  }
  function checkBundle(obj) {
    if (!isObj(obj)) return { ok: false, why: "الملف مش JSON صالح" };
    if (obj.app && obj.app !== "quran-radio") return { ok: false, why: "الملف ده لتطبيق تاني" };
    if (obj.kind !== "settings-sync") return { ok: false, why: "الملف مش ملف مزامنة إعدادات" };
    if (!isObj(obj.groups)) return { ok: false, why: "الملف مفيهوش إعدادات" };
    return { ok: true, at: obj.at || "", build: obj.build || "", count: Object.keys(obj.groups).length };
  }
  function groupCount(g) {
    var n = 0, m = 0;
    if (isObj(g.state)) for (var k in g.state) m++;
    if (isObj(g.keys)) for (var k2 in g.keys) n++;
    return { state: m, keys: n };
  }
  /* دمج: المفضلة اتحاد، أيام الإحصائيات والورد دمج لكل تاريخ */
  function mergeDays(dv, sv) {
    for (var d in sv) {
      if (!isObj(sv[d])) { if (dv[d] === undefined) dv[d] = sv[d]; continue; }
      if (!isObj(dv[d])) { dv[d] = clone(sv[d]); continue; }
      var a = dv[d], b = sv[d];
      if (Array.isArray(b.pages) && Array.isArray(a.pages)) {
        b.pages.forEach(function (p) { if (a.pages.indexOf(p) < 0) a.pages.push(p); });
      }
      if (typeof b.ayahs === "number") a.ayahs = Math.max(Number(a.ayahs || 0), b.ayahs);
      if (typeof b === "number" && typeof a === "number") { dv[d] = Math.max(a, b); continue; }
      for (var q in b) {
        if (q === "pages" || q === "ayahs") continue;
        if (a[q] === undefined) a[q] = clone(b[q]);
      }
    }
  }
  function mergeInto(dst, src) {
    for (var k in src) {
      if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
      var sv = src[k], dv = dst[k];
      if (k === "favs" && Array.isArray(sv) && Array.isArray(dv)) {
        sv.forEach(function (x) { if (dv.indexOf(x) < 0) dv.push(x); });
        continue;
      }
      if (k === "days" && isObj(sv) && isObj(dv)) { mergeDays(dv, sv); continue; }
      if (isObj(sv) && isObj(dv)) { mergeInto(dv, sv); continue; }
      dst[k] = clone(sv);
    }
    return dst;
  }
  function applyBundle(obj, ids) {
    var live = S();
    var cur = live || rawState() || {};
    var wrote = 0;
    ids.forEach(function (id) {
      var g = obj.groups[id];
      if (!isObj(g)) return;
      if (isObj(g.state)) {
        mergeInto(cur, g.state);
        wrote++;
      }
      if (isObj(g.keys)) {
        for (var k in g.keys) {
          if (k === "qr_v2") continue;
          var raw = g.keys[k];
          if (raw == null) continue;
          lsRawSet(k, String(raw));
          wrote++;
        }
      }
    });
    if (live) saveState(); else lsRawSet("qr_v2", JSON.stringify(cur));
    return wrote;
  }
  function exportSyncSheet() {
    var picked = {};
    SYNC_GROUPS.forEach(function (g) { picked[g.id] = true; });
    openSheet("مزامنة الإعدادات", function (box) {
      box.appendChild(mk("div", "p27-p", "اختار اللي تحبه في الملف. الملف بيطلع على جهازك بس — مفيش أي سيرفر ولا حساب، وتقدر تفتحه على موبايل تاني بنفس البند ده."));
      var rows = [];
      SYNC_GROUPS.forEach(function (g) {
        var c = groupCount(buildBundle([g.id]).groups[g.id] || {});
        var row = mk("label", "p27-chk");
        var inp = mk("input");
        inp.type = "checkbox";
        inp.checked = true;
        var m = mk("div", "m");
        m.appendChild(mk("b", null, g.t));
        m.appendChild(mk("span", null, g.d + " · " + keysWord(c.keys) + " · " + setsWord(c.state)));
        row.appendChild(inp); row.appendChild(m);
        inp.addEventListener("change", function () { picked[g.id] = inp.checked; });
        rows.push(row);
        box.appendChild(row);
      });
      var pre = mk("div", "p27-pre", "");
      function refreshPre() {
        var ids = Object.keys(picked).filter(function (k) { return picked[k]; });
        if (!ids.length) { pre.textContent = "مفيش حاجة مختارة."; return; }
        var t = bundleText(ids);
        var b = buildBundle(ids);
        var keys = 0, stt = 0;
        ids.forEach(function (id) { var c = groupCount(b.groups[id]); keys += c.keys; stt += c.state; });
        pre.textContent = "المختار: " + num(ids.length) + " مجموعة\n" +
          "المفاتيح: " + num(keys) + " · الإعدادات: " + num(stt) + "\n" +
          "الحجم: " + fmtB(t.length * 2) + "\n" +
          "النسخة: " + appVersion();
      }
      refreshPre();
      box.addEventListener("change", refreshPre);
      box.appendChild(mk("div", "p27-lbl", "الملف هيبقى فيه"));
      box.appendChild(pre);
      box.appendChild(mk("div", "p27-note", "ده غير «نسخة احتياطية» اللي في الإعدادات: النسخة بتاخد كل حاجة مرة واحدة، والمزامنة هنا بتخليك تختار وتشوف اللي هيتغير قبل ما تستورد."));
      var cp = btn("نسخ JSON", "", function () {
        var ids = Object.keys(picked).filter(function (k) { return picked[k]; });
        if (!ids.length) { toast("اختار مجموعة على الأقل"); return; }
        copyText(bundleText(ids), "الملف اتنسخ", "مش عارف أنسخ — جرّب التنزيل");
      });
      var dl = btn("تنزيل الملف", "pri", function () {
        var ids = Object.keys(picked).filter(function (k) { return picked[k]; });
        if (!ids.length) { toast("اختار مجموعة على الأقل"); return; }
        try {
          var blob = new Blob([bundleText(ids)], { type: "application/json" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = syncName(); a.rel = "noopener";
          document.body.appendChild(a); a.click();
          setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) { } }, 1500);
          toast("ملف المزامنة اتنزّل");
        } catch (e) { toast("مش عارف أنزّل الملف"); }
      });
      box.appendChild(row2(cp, dl));
      box.appendChild(row2(btn("استيراد ملف", "", importSyncSheet)));
    });
  }
  function importSyncSheet() {
    openSheet("استيراد إعدادات", function (box) {
      box.appendChild(mk("div", "p27-p", "اختار ملف المزامنة (JSON). مش هيتغيّر أي حاجة قبل ما تشوف اللي هيتغير وتوافق."));
      var inp = mk("input", "p27-in");
      inp.type = "file";
      inp.accept = ".json,application/json";
      box.appendChild(inp);
      var host = mk("div");
      box.appendChild(host);
      var parsed = null;
      inp.addEventListener("change", function () {
        host.innerHTML = "";
        var f = inp.files && inp.files[0];
        if (!f) return;
        var fr = new FileReader();
        fr.onload = function () {
          var obj = null;
          try { obj = JSON.parse(String(fr.result || "")); } catch (e) { obj = null; }
          var chk = checkBundle(obj);
          if (!chk.ok) { host.appendChild(mk("div", "p27-p", chk.why)); return; }
          parsed = obj;
          host.appendChild(mk("div", "p27-pre", "تاريخ الملف: " + (chk.at ? chk.at.slice(0, 16).replace("T", " ") : "—") +
            "\nالنسخة: " + (chk.build || "—") + "\nالمجموعات: " + num(chk.count)));
          var picked = {};
          SYNC_GROUPS.forEach(function (g) {
            var gg = obj.groups[g.id];
            if (!isObj(gg)) return;
            var c = groupCount(gg);
            var row = mk("label", "p27-chk");
            var cb = mk("input");
            cb.type = "checkbox";
            cb.checked = true;
            picked[g.id] = true;
            var m = mk("div", "m");
            m.appendChild(mk("b", null, g.t));
            m.appendChild(mk("span", null, keysWord(c.keys) + " · " + setsWord(c.state) + " هيتضافوا للي عندك"));
            row.appendChild(cb); row.appendChild(m);
            cb.addEventListener("change", function () { picked[g.id] = cb.checked; });
            host.appendChild(row);
          });
          var go = btn("استورد المختار", "pri", function () {
            var ids = Object.keys(picked).filter(function (k) { return picked[k]; });
            if (!ids.length) { toast("اختار مجموعة على الأقل"); return; }
            ask({ title: "تأكيد الاستيراد", text: "هيتدمج المختار مع اللي عندك (المفضلة والإحصائيات بتتضاف مش بتتمسح). التطبيق هيعيد تحميل نفسه بعدها.", ok: "استورد" })
              .then(function (ok) {
                if (!ok) return;
                var n = applyBundle(parsed, ids);
                closeSheet();
                toast("اتحدّث " + num(n) + " حاجة — جارٍ التحديث");
                setTimeout(function () { location.reload(); }, 900);
              });
          });
          host.appendChild(row2(btn("إلغاء", "", closeSheet), go));
          host.appendChild(mk("div", "p27-note", "الاستيراد دمج مش استبدال: أي إعداد مش في الملف بيفضل زي ما هو، والمفضلة وأيام القراءة بتتضاف."));
        };
        fr.onerror = function () { host.appendChild(mk("div", "p27-p", "مش عارف أقرا الملف")); };
        fr.readAsText(f);
      });
    });
  }

  /* ================================================================
     ٥) وضع عدم الاتصال الكامل — تنزيل كل ملفات التطبيق + مؤشر مساحة
     ================================================================ */
  function swInfo() {
    return fetch("./sw.js", { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (txt) {
      var cacheName = (txt.match(/const CACHE\s*=\s*"([^"]+)"/) || [])[1] || "quran-radio-v141";
      var m = txt.match(/const SHELL\s*=\s*\[([\s\S]*?)\]/);
      var urls = [];
      if (m) {
        (m[1].match(/"([^"]+)"/g) || []).forEach(function (q) { urls.push(q.slice(1, -1)); });
      }
      ["./p27.css", "./p27.js"].forEach(function (u) { if (urls.indexOf(u) < 0) urls.push(u); });
      return { cache: cacheName, urls: urls };
    });
  }
  function shellCaches() {
    if (!window.caches || !caches.keys) return Promise.resolve([]);
    return caches.keys().then(function (ks) {
      return ks.filter(function (k) { return /^quran-radio-/.test(k); });
    }).catch(function () { return []; });
  }
  function scanOffline(urls) {
    return shellCaches().then(function (names) {
      if (!names.length) return { have: 0, total: urls.length, bytes: 0, missing: urls.slice(0, 6) };
      return Promise.all(names.map(function (n) { return caches.open(n); })).then(function (cs) {
        var have = 0, bytes = 0, missing = [];
        return urls.reduce(function (p, u) {
          return p.then(function () {
            return Promise.all(cs.map(function (c) { return c.match(u).catch(function () { return null; }); })).then(function (hits) {
              var hit = null;
              for (var i = 0; i < hits.length; i++) if (hits[i]) { hit = hits[i]; break; }
              if (hit) {
                have++;
                var cl = hit.headers && hit.headers.get ? Number(hit.headers.get("content-length") || 0) : 0;
                bytes += cl || 0;
              } else if (missing.length < 6) missing.push(u);
            });
          });
        }, Promise.resolve()).then(function () {
          return { have: have, total: urls.length, bytes: bytes, missing: missing };
        });
      });
    }).catch(function () { return { have: 0, total: urls.length, bytes: 0, missing: [] }; });
  }
  function estimate() {
    if (navigator.storage && navigator.storage.estimate) {
      return navigator.storage.estimate().then(function (e) {
        return { usage: Number(e.usage || 0), quota: Number(e.quota || 0) };
      }).catch(function () { return { usage: 0, quota: 0 }; });
    }
    return Promise.resolve({ usage: 0, quota: 0 });
  }
  function downloadAll(urls, cacheName, onStep) {
    if (!window.caches) return Promise.reject(new Error("no-cache"));
    return caches.open(cacheName).then(function (cache) {
      var done = 0, bytes = 0, failed = [], idx = 0, total = urls.length;
      function one(u) {
        return fetch(u, { cache: "reload" }).then(function (res) {
          if (!res || !res.ok) throw new Error("bad");
          var c1 = res.clone(), c2 = res.clone();
          return cache.put(u, c1).catch(function () { }).then(function () {
            return c2.blob();
          }).then(function (b) {
            bytes += b.size;
            done++;
          });
        }).catch(function () {
          failed.push(u);
        }).then(function () {
          if (onStep) onStep(done + failed.length, total, bytes);
        });
      }
      function worker() {
        if (idx >= total) return Promise.resolve();
        var u = urls[idx++];
        return one(u).then(worker);
      }
      var ws = [];
      for (var i = 0; i < 3; i++) ws.push(worker());
      return Promise.all(ws).then(function () {
        return { done: done, failed: failed, bytes: bytes, total: total };
      });
    });
  }
  function offlineSheet() {
    openSheet("عدم الاتصال الكامل", function (box) {
      box.appendChild(mk("div", "p27-p", "بينزّل كل ملفات التطبيق (الشاشات، المصحف، التفسير، الأذكار، الأصوات القصيرة) على جهازك. بعدها التطبيق بيفتح ويشتغل من غير نت — إلا البث المباشر وتلاوة الآيات من النت."));

      var big = mk("div", "p27-big", "…");
      var barWrap = mk("div", "p27-bar");
      var bar = mk("i");
      barWrap.appendChild(bar);
      var stat = mk("div", "p27-kv");
      var a1 = mk("span", null, "بيتحسب…");
      var a2 = mk("b", null, "");
      stat.appendChild(a1); stat.appendChild(a2);
      box.appendChild(big); box.appendChild(barWrap); box.appendChild(stat);

      var miss = mk("div", "p27-p", "");
      box.appendChild(miss);

      var spaceHost = mk("div");
      box.appendChild(spaceHost);
      var info = null;

      function paintSpace() {
        estimate().then(function (e) {
          spaceHost.innerHTML = "";
          spaceHost.appendChild(mk("div", "p27-lbl", "المساحة على الجهاز"));
          var pct = e.quota ? Math.min(100, (e.usage / e.quota) * 100) : 0;
          var b2 = mk("div", "p27-bar");
          var i2 = mk("i");
          i2.style.width = pct.toFixed(1) + "%";
          b2.appendChild(i2);
          spaceHost.appendChild(b2);
          var kv = mk("div", "p27-kv");
          kv.appendChild(mk("span", null, "المستخدم " + fmtB(e.usage)));
          kv.appendChild(mk("b", null, e.quota ? ("من " + fmtB(e.quota) + " متاح") : "غير معروف"));
          spaceHost.appendChild(kv);
        });
      }
      function refresh() {
        swInfo().then(function (i) {
          info = i;
          return scanOffline(i.urls);
        }).then(function (r) {
          big.textContent = "";
          big.appendChild(document.createTextNode(num(r.have)));
          big.appendChild(mk("small", null, "من " + filesWord(r.total) + " محفوظ"));
          bar.style.width = (r.total ? (r.have / r.total) * 100 : 0).toFixed(1) + "%";
          a1.textContent = r.have === r.total ? "جاهز يفتح من غير نت" : "ناقص " + filesWord(r.total - r.have);
          a2.textContent = r.bytes ? fmtB(r.bytes) : "";
          miss.textContent = r.missing && r.missing.length
            ? "ناقص: " + r.missing.map(function (u) { return u.replace("./", ""); }).join(" · ") + (r.total - r.have > 6 ? " …" : "")
            : "";
          paintSpace();
        }).catch(function () {
          a1.textContent = "مش عارف أقرا قائمة الملفات — اتأكد من النت";
        });
      }
      refresh();

      var go = btn("نزّل كل حاجة", "pri", function () {
        if (!navigator.onLine) { toast("محتاج نت أول مرة عشان التنزيل"); return; }
        if (!info) { toast("لسه بيقرا قائمة الملفات — ثانية"); return; }
        go.disabled = true;
        go.textContent = "بينزّل…";
        big.textContent = "0";
        downloadAll(info.urls, info.cache, function (d, t, b) {
          big.textContent = "";
          big.appendChild(document.createTextNode(num(d)));
          big.appendChild(mk("small", null, "من " + filesWord(t)));
          bar.style.width = ((d / t) * 100).toFixed(1) + "%";
          a1.textContent = "بينزّل… " + fmtB(b);
        }).then(function (res) {
          go.disabled = false;
          go.textContent = "حدّث التنزيل";
          if (res.failed.length) {
            toast("خلص مع " + filesWord(res.failed.length) + " فشل — جرّب تاني");
          } else {
            toast("التطبيق جاهز للعمل بدون نت");
          }
          refresh();
        }).catch(function () {
          go.disabled = false;
          go.textContent = "نزّل كل حاجة";
          toast("التنزيل ما كملش — جرّب تاني");
        });
      });
      box.appendChild(row2(btn("افحص تاني", "", refresh), go));

      var p21 = window.P21;
      var audioRow = mk("div", "p27-chk");
      var m = mk("div", "m");
      m.appendChild(mk("b", null, "التلاوات (اختياري)"));
      m.appendChild(mk("span", null, p21
        ? ("منزّل " + surahsWord(p21.cached()) + " — التنزيل والتخزين في شاشة «التنزيلات»")
        : "شاشة التنزيلات مش متاحة دلوقتي"));
      audioRow.appendChild(m);
      box.appendChild(mk("div", "p27-lbl", "الصوت"));
      box.appendChild(audioRow);
      if (p21) {
        box.appendChild(row2(btn("افتح التنزيلات", "", function () {
          closeSheet();
          try { p21.open(""); } catch (e) { }
        })));
      }
      box.appendChild(mk("div", "p27-note", "البث المباشر وتلاوة الآيات من النت محتاجين اتصال دايماً. اللي بيتنزّل هنا هو ملفات التطبيق نفسه: المصحف والتفسير والأذكار والقصص والخطوط."));
    });
  }

  /* ================================================================
     ٦) إعادة تحميل المحتوى — تحديث الكاش من غير مسح الإعدادات
     ================================================================ */
  function refreshSheet() {
    openSheet("إعادة تحميل المحتوى", function (box) {
      box.appendChild(mk("div", "p27-p", "بيجبر التطبيق ينزّل النسخة الجديدة من الملفات والمحتوى من النت. الإعدادات وبياناتك مش بتتلمس خالص."));
      box.appendChild(mk("div", "p27-pre",
        "بيتشال: نسخة التطبيق المحفوظة للعمل بدون نت (الكاش) بس\n" +
        "بيتحدّث: الشاشات · المصحف والتفسير · الأذكار · القصص · الخطوط\n" +
        "مش بيتلمس: الإعدادات · المفضلة · الإحصائيات · الورد · الأذكار المحفوظة · التلاوات المنزّلة"));
      var st = mk("div", "p27-p", "");
      box.appendChild(st);
      var go = btn("ابدأ التحديث", "pri", function () {
        if (!navigator.onLine) { toast("محتاج نت عشان تحدّث المحتوى"); return; }
        go.disabled = true;
        st.textContent = "بيقرا قائمة الملفات…";
        swInfo().then(function (info) {
          st.textContent = "بيمسح النسخة القديمة…";
          return shellCaches().then(function (names) {
            return Promise.all(names.map(function (n) { return caches.delete(n); })).then(function () {
              return info;
            });
          });
        }).then(function (info) {
          st.textContent = "بينزّل النسخة الجديدة…";
          return downloadAll(info.urls, info.cache, function (d, t) {
            st.textContent = "بينزّل " + num(d) + " من " + num(t) + "…";
          });
        }).then(function (res) {
          st.textContent = "بيحدّث مشغّل التطبيق…";
          if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
            return navigator.serviceWorker.getRegistration().then(function (reg) {
              if (reg && reg.update) return reg.update().catch(function () { });
            }).catch(function () { });
          }
        }).then(function () {
          lsSet(K_FLASH, "اتحدّث المحتوى — إعداداتك زي ما هي");
          st.textContent = "خلص — بيعيد التحميل…";
          setTimeout(function () { location.reload(); }, 600);
        }).catch(function () {
          go.disabled = false;
          st.textContent = "حصلت مشكلة في التحديث — جرّب تاني";
        });
      });
      box.appendChild(row2(btn("إلغاء", "", closeSheet), go));
      box.appendChild(mk("div", "p27-note", "ده مختلف عن «إعادة تعيين التطبيق» اللي بتمسح كل حاجة: هنا التحديث بس، من غير أي مسح لبياناتك."));
    });
  }

  /* ================================================================
     الكارت + الإقلاع
     ================================================================ */
  var IC = {
    simple: '<path d="M4.4 18.2 8.8 6.6l4.4 11.6"/><path d="M6.2 14.2h5.2"/><path d="M15.6 18.2V9.6"/><path d="M15.6 9.6c2.2 0 3.4 1 3.4 2.8s-1.2 2.8-3.4 2.8"/>',
    home: '<path d="M4 7.4h16M4 12h16M4 16.6h16"/><circle cx="9" cy="7.4" r="2.1"/><circle cx="15.4" cy="12" r="2.1"/><circle cx="8" cy="16.6" r="2.1"/>',
    csv: '<rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2.4"/><path d="M3.6 9.6h16.8M3.6 14.4h16.8M9.2 4.6v14.8M14.8 4.6v14.8"/>',
    sync: '<path d="M4 12a8 8 0 0 1 13.6-5.6L20 8.8"/><path d="M20 4.4v4.4h-4.4"/><path d="M20 12a8 8 0 0 1-13.6 5.6L4 15.2"/><path d="M4 19.6v-4.4h4.4"/>',
    offline: '<path d="M6.6 17.4a4 4 0 0 1 .4-8 5.6 5.6 0 0 1 10.8 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path d="M12 11.4v6"/><path d="M9.6 15 12 17.4 14.4 15"/>',
    refresh: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.6V9h4.4"/><path d="M12 8.4V12l2.6 1.6"/>',
    chev: '<path d="M15 5l-7 7 7 7"/>'
  };
  var ROWS = [
    { k: "simple", ic: IC.simple, t: "وضع بسيط", d: "خط أكبر وأزرار أوضح لكبير السن", open: simpleSheet },
    { k: "home", ic: IC.home, t: "تخصيص الشاشة الرئيسية", d: "اختار اللي يظهر واسحب اللي تحبه فوق", open: homeSheet },
    { k: "csv", ic: IC.csv, t: "تصدير الإحصائيات CSV", d: "الاستماع والورد والأذكار بالتواريخ", open: statsSheet },
    { k: "sync", ic: IC.sync, t: "مزامنة الإعدادات", d: "تصدير/استيراد ملف JSON على جهازك", open: exportSyncSheet },
    { k: "offline", ic: IC.offline, t: "عدم الاتصال الكامل", d: "نزّل كل ملفات التطبيق ومؤشر المساحة", open: offlineSheet },
    { k: "refresh", ic: IC.refresh, t: "إعادة تحميل المحتوى", d: "تحديث الكاش من غير مسح الإعدادات", open: refreshSheet }
  ];
  var offlineCache = null;

  function buildCard() {
    var c = mk("div", "card p27-card");
    c.id = "p27Card";
    c.setAttribute("data-sh-sec", "data");
    c.setAttribute("data-sx-adv", "");   /* يختفي في وضع الأطفال زي باقي الكروت المتقدمة */
    var h = mk("div", "shead");
    h.appendChild(mk("div", "stitle", "إعدادات متقدمة"));
    c.appendChild(h);
    ROWS.forEach(function (r) {
      var b = mk("button", "p27-row");
      b.type = "button";
      b.setAttribute("data-p27", r.k);
      var ic = mk("span", "p27-ic");
      ic.appendChild(svg(r.ic));
      var tx = mk("div", "p27-tx");
      tx.appendChild(mk("b", null, r.t));
      tx.appendChild(mk("span", null, r.d));
      var badge = mk("span", "p27-badge" + (r.k === "csv" ? " p27-num" : ""), "");
      badge.id = "p27b-" + r.k;
      var ch = mk("span", "p27-chev");
      ch.appendChild(svg(IC.chev));
      b.appendChild(ic); b.appendChild(tx); b.appendChild(badge); b.appendChild(ch);
      b.addEventListener("click", function () { buzz(6); r.open(); });
      c.appendChild(b);
    });
    c.appendChild(mk("div", "noterow", "كل الأدوات دي بتشتغل على جهازك — مفيش سيرفر ومفيش حساب."));
    return c;
  }

  function setBadge(k, txt) {
    var b = $("p27b-" + k);
    if (b) b.textContent = txt;
  }
  function paintCard() {
    setBadge("simple", simpleOn() ? "مفعّل" : "مقفول");
    var st = homeState();
    var units = homeUnits();
    var hid = st.hidden || [];
    var vis = 0;
    units.forEach(function (u) { if (hid.indexOf(u.k) < 0) vis++; });
    setBadge("home", units.length ? (num(vis) + " من " + num(units.length)) : "—");
    setBadge("csv", daysWord(csvData().length));
    setBadge("sync", "JSON");
    setBadge("refresh", "بدون مسح");
    setBadge("offline", offlineCache ? (num(offlineCache.have) + "/" + num(offlineCache.total)) : "…");
  }
  function refreshOfflineBadge() {
    swInfo().then(function (i) { return scanOffline(i.urls); }).then(function (r) {
      offlineCache = r;
      setBadge("offline", num(r.have) + "/" + num(r.total));
    }).catch(function () { });
  }

  function mount() {
    var view = $("view-settings");
    if (!view) return;
    var card = $("p27Card");
    if (!card) {
      card = buildCard();
      var f = view.querySelector("footer");
      view.insertBefore(card, f || null);
    } else if (card.parentNode !== view) {
      var f2 = view.querySelector("footer");
      view.insertBefore(card, f2 || null);
    }
    paintCard();
  }

  function boot() {
    mount();
    hookListening();
    logAdhkar();
    watchHome();
    applyHome(false);
    refreshOfflineBadge();
    setTimeout(function () { applyHome(false); }, 600);
    setTimeout(function () { applyHome(false); }, 2000);
    setTimeout(function () { mount(); }, 2400);
    var flash = lsGet(K_FLASH, null);
    if (flash) {
      lsDel(K_FLASH);
      setTimeout(function () { toast(String(flash)); }, 900);
    }
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-view='home'],.nav button") : null;
      if (t) setTimeout(function () { applyHome(false); }, 350);
    }, true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* للتجربة والتصوير من برّه */
  window.P27 = {
    version: VERSION,
    mount: mount,
    card: function () { return $("p27Card"); },
    simple: simpleOn, setSimple: setSimple,
    applyHome: applyHome, homeUnits: homeUnits, homeState: homeState,
    csvData: csvData, csvText: csvText,
    buildBundle: buildBundle, applyBundle: applyBundle, checkBundle: checkBundle,
    swInfo: swInfo, scanOffline: scanOffline, downloadAll: downloadAll,
    open: function (k) {
      for (var i = 0; i < ROWS.length; i++) if (ROWS[i].k === k) { ROWS[i].open(); return true; }
      return false;
    },
    close: closeSheet
  };
})();
