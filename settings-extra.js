/* ================================================================
   settings-extra.js — المسار ٢٣: الإعدادات والمزيد
   ----------------------------------------------------------------
   ملف مستقل بالكامل. مفيش أي تعديل في app.js ولا vf.js.
   الربط: window.QR (showView / toast / openSurah / surahName / state)
          و window.QRA لو احتجناه (مش مستخدم هنا).

   البنود:
     ١) وضع الأطفال — قسم بسيط بيخفي المحتوى المتقدم، والخروج منه برقم سري
     ٢) إعادة تعيين التطبيق — في «البيانات» جوه الإعدادات، بتأكيد قبل التنفيذ
     ٣) الإبلاغ عن مشكلة — نموذج بيجهّز رسالة فيها نسخة التطبيق ونوع الجهاز
     ٤) تقييم التطبيق — مشاركة رابط التطبيق مع نص تقييم
     ٥) مشاركة التطبيق — مشاركة الرابط
     ٦) عناصر «المزيد»: مسبحة، آخر ٥ آيات، وضع الأطفال، الإبلاغ، مشاركة

   قواعد:
     - ألوان: متغيرات CSS الموجودة بس (--gold, --line, --card ...). مفيش لون جديد.
     - كل الأرقام في الواجهة لاتينية (0-9).
     - أي مفتاح تخزين بيبدأ بـ qr_x_ عشان «إعادة تعيين التطبيق» تمسكه.

   ----------------------------------------------------------------
   مراجعة (مسار ٢٣ — الجولة التانية). اللي اتغيّر:
     ١) وضع الأطفال: كارت في الإعدادات (الخصوصية) مش في «المزيد» بس،
        + تغيير الرقم السري + قفل 30 ثانية بعد 5 محاولات غلط
        + مخرج آمن لو الرقم اتنسي (مسح وضع الأطفال لوحده، مش التطبيق كله).
     ٢) «المزيد»: اتقسّم ٤ أقسام بعناوين (.secttl) بدل قايمة واحدة طويلة،
        والترتيب بيعيد نفسه لوحده لو أي ملف تاني ضاف سطر بعدنا.
     ٣) الإبلاغ: بقى فيه إيميل + واتساب + «نسخ بيانات الجهاز» لوحده،
        والرسالة فيها نسخة الكاش والشاشة اللي حصل فيها المشكلة وآخر خطأ JS.
     ٤) التقييم: ثابت STORE_URL — أول ما يتحط، الزرار بيفتح المتجر لوحده.
     ٥) المشاركة: شيت فيها «مشاركة» و«نسخ الرابط» — مفيش سطر بيعمل حاجة من غير رد.
     ٦) إعادة التعيين: حارس أوفلاين (مش هنسيب المستخدم يمسح نسخته وهو مش متصل).
     ٧) تباين الوضع الغامق: أزرار .on في الإعدادات كانت تحت 4.5:1 — اتصلحت.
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
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return (v === null || v === undefined) ? d : v; }
    catch (e) { return d; }
  }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(m) { try { if (QR.toast) QR.toast(m); } catch (e) { } }
  function go(name) { try { QR.showView(name); } catch (e) { } }
  function nowView() {
    var v = document.querySelector(".view.active");
    return v ? v.id.replace("view-", "") : "";
  }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
  function d2(n) { return (n < 10 ? "0" : "") + n; }

  /* ================================================================
     تشخيصات الإبلاغ — في الذاكرة بس، مش بتتحفظ على الجهاز
     ================================================================ */
  var DIAG = { err: "", views: [], cache: "—", space: "" };
  window.addEventListener("error", function (e) {
    try {
      DIAG.err = String(e.message || "خطأ").slice(0, 140) + " · " +
        String(e.filename || "").split("/").pop() + ":" + (e.lineno || 0);
    } catch (x) { }
  });
  window.addEventListener("unhandledrejection", function (e) {
    try { DIAG.err = "Promise · " + String((e.reason && e.reason.message) || e.reason || "").slice(0, 140); } catch (x) { }
  });
  function trackView(name) {
    name = String(name || "");
    if (!name || DIAG.views[DIAG.views.length - 1] === name) return;
    DIAG.views.push(name);
    if (DIAG.views.length > 6) DIAG.views.shift();
  }
  function fmtSize(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + " بايت";
    if (b < 1048576) return Math.round(b / 1024) + " كيلو";
    if (b < 1073741824) return (Math.round(b / 104857.6) / 10) + " ميجا";
    return (Math.round(b / 107374182.4) / 10) + " جيجا";
  }
  function diagAsync() {
    try {
      if (window.caches && caches.keys) caches.keys().then(function (ks) { if (ks && ks.length) DIAG.cache = ks.join(", "); }, function () { });
    } catch (e) { }
    try {
      if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (v) { DIAG.space = fmtSize(v && v.usage); }, function () { });
    } catch (e) { }
  }
  function appState() {
    try { var s = QR.state ? QR.state() : null; return (s && s.S) ? s.S : {}; } catch (e) { return {}; }
  }
  function modeLine() {
    var S = appState();
    var th = document.documentElement.getAttribute("data-theme") || S.theme || "—";
    var names = { teal: "تيل نهاري", navy: "تيل ليلي", green: "أخضر وتيل", amber: "عسلي", ink: "حبر", wine: "نبيتي", sand: "رملي" };
    var dark = S.dark === "on" ? "مفعّل" : S.dark === "off" ? "مقفول" : "تلقائي";
    return (names[th] || th) + " · الوضع الليلي: " + dark;
  }
  function cityLine() {
    try {
      var sel = $("citySel");
      if (sel && sel.options[sel.selectedIndex]) return String(sel.options[sel.selectedIndex].textContent || "—").trim();
      var S = appState();
      return S.city || S.cityName || "—";
    } catch (e) { return "—"; }
  }
  function netLine() {
    var s = navigator.onLine === false ? "أوفلاين" : "متصل";
    try {
      var c = navigator.connection || navigator.mozConnection;
      if (c && c.effectiveType) s += " · " + c.effectiveType;
    } catch (e) { }
    return s;
  }
  function stamp() {
    var d = new Date();
    return d.getFullYear() + "-" + d2(d.getMonth() + 1) + "-" + d2(d.getDate()) + " " + d2(d.getHours()) + ":" + d2(d.getMinutes());
  }
  var VIEW_AR = {
    home: "الرئيسية", more: "المزيد", settings: "الإعدادات", kids: "وضع الأطفال",
    tasbih: "المسبحة", last5: "آخر 5 آيات", about: "حول التطبيق", radio: "الإذاعة",
    quran: "المصحف", adhkar: "الأذكار", qibla: "القبلة", stories: "قصص الأنبياء",
    reciters: "رواد الإذاعة", search: "البحث", favorites: "المفضلة"
  };
  function viewAr(id) { return VIEW_AR[id] || id || "—"; }

  /* رابط التطبيق — من غير أي باراميترات */
  function appUrl() {
    var u = location.href.split("#")[0].split("?")[0];
    if (/index\.html$/.test(u)) u = u.replace(/index\.html$/, "");
    if (u.charAt(u.length - 1) !== "/") u += "/";
    return u;
  }
  /* نسخة التطبيق من وسم السكربت نفسه — مفيش رقم مكتوب هنا */
  function appVersion() {
    if (window.QR_VERSION) return String(window.QR_VERSION);
    var ss = document.getElementsByTagName("script");
    for (var i = 0; i < ss.length; i++) {
      var m = String(ss[i].getAttribute("src") || "").match(/app\.js\?v=(\d+)/);
      if (m) return m[1];
    }
    return "—";
  }
  function deviceLine() {
    var ua = navigator.userAgent || "";
    var os = /iPhone/.test(ua) ? "iPhone" :
      /iPad/.test(ua) ? "iPad" :
      /Android/.test(ua) ? "Android" :
      /Macintosh/.test(ua) ? "Mac" :
      /Windows/.test(ua) ? "Windows" : "جهاز تاني";
    var br = /EdgiOS|Edg\//.test(ua) ? "Edge" :
      /CriOS|Chrome\//.test(ua) ? "Chrome" :
      /FxiOS|Firefox/.test(ua) ? "Firefox" :
      /Safari/.test(ua) ? "Safari" : "متصفح";
    var w = window.innerWidth || 0, h = window.innerHeight || 0;
    var inst = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    return os + " · " + br + " · " + w + "×" + h + (inst ? " · مثبّت" : " · في المتصفح");
  }
  function copyText(txt, ok, bad) {
    function done(okFlag) { if (okFlag) { toast(ok); } else { toast(bad); } }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { legacy(); });
      return;
    }
    legacy();
    function legacy() {
      try {
        var ta = mk("textarea");
        ta.value = txt;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, txt.length);
        var okc = document.execCommand("copy");
        document.body.removeChild(ta);
        done(!!okc);
      } catch (e) { done(false); }
    }
  }
  function share(data, okMsg) {
    if (navigator.share) {
      navigator.share(data).catch(function () { });
      return;
    }
    copyText(data.url || data.text || "", okMsg || "اتنسخ الرابط", "مش عارف أشارك من المتصفح ده");
  }

  /* ---------------- الستايل (متغيرات التطبيق بس) ---------------- */
  function css() {
    if ($("sxCss")) return;
    var s = mk("style");
    s.id = "sxCss";
    s.textContent = [
      ".sx-sheet{position:fixed;inset:0;background:rgba(0,0,0,.72);display:none;align-items:flex-end;justify-content:center;z-index:70}",
      ".sx-sheet.show{display:flex}",
      ".sx-box{width:100%;max-width:520px;background:var(--card);border:1px solid var(--line);border-radius:22px 22px 0 0;",
      "  padding:16px 16px calc(18px + env(safe-area-inset-bottom));max-height:88vh;overflow:auto;box-shadow:0 -18px 40px -24px var(--shadow)}",
      ".sx-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}",
      ".sx-h b{font-size:15px;color:var(--gold-soft)}",
      ".sx-x{background:none;border:0;color:var(--muted);font-size:20px;line-height:1;cursor:pointer;padding:2px 6px}",
      ".sx-p{font-size:12px;color:var(--muted);line-height:1.9;margin:6px 0 10px}",
      ".sx-lbl{font-size:11.5px;color:var(--muted);margin:12px 0 6px;display:block}",
      ".sx-in,.sx-ta,.sx-sel{width:100%;background:var(--fieldbg);border:1px solid var(--line);color:var(--text);",
      "  border-radius:12px;padding:12px;font-size:13px;font-family:inherit;box-sizing:border-box}",
      ".sx-ta{min-height:92px;resize:vertical;line-height:1.85}",
      ".sx-row{display:flex;gap:8px;margin-top:12px}",
      ".sx-row .btn{margin-top:0;flex:1}",
      ".sx-pin{letter-spacing:8px;text-align:center;font-size:20px;font-variant-numeric:tabular-nums;direction:ltr}",
      ".sx-in:focus,.sx-ta:focus,.sx-sel:focus{outline:none;border-color:var(--gold);box-shadow:0 0 0 3px var(--accentsoft)}",
      ".sx-warn{border-color:var(--gold);color:var(--gold-soft);font-weight:600}",
      ".sx-pre{background:var(--fieldbg);border:1px solid var(--line2);border-radius:12px;padding:10px 11px;font-size:11.5px;",
      "  color:var(--text);white-space:pre-wrap;line-height:1.85;max-height:168px;overflow:auto;margin-top:8px;font-family:inherit}",
      ".sx-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}",
      ".sx-kid{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:18px 10px;",
      "  border-radius:20px;border:1px solid var(--line);background:linear-gradient(180deg,var(--card2),var(--card));",
      "  color:var(--text);cursor:pointer;min-height:106px;font-family:inherit}",
      ".sx-kid:active{transform:scale(.985)}",
      ".sx-kid .g{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:var(--accentsoft2);",
      "  border:1px solid var(--line);color:var(--gold-soft)}",
      ".sx-kid .g svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
      ".sx-kid span.lb{font-size:12.5px}",
      ".sx-badge{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:var(--gold-soft);",
      "  background:var(--accentsoft);border:1px solid var(--line);border-radius:99px;padding:5px 11px;margin-bottom:10px}",
      ".sx-badge i{width:6px;height:6px;border-radius:50%;background:var(--gold)}",
      ".sx-tapwrap{display:flex;justify-content:center;margin:14px 0 4px}",
      ".sx-tap{position:relative;width:208px;height:208px;border-radius:50%;border:1px solid var(--line);",
      "  background:radial-gradient(circle at 50% 40%,var(--card2),var(--card));color:var(--text);",
      "  display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;font-family:inherit;",
      "  box-shadow:0 18px 40px -28px var(--shadow);user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
      ".sx-tap:active{transform:scale(.985)}",
      ".sx-tap .n{font-size:54px;font-weight:700;color:var(--gold-soft);font-variant-numeric:tabular-nums;line-height:1}",
      ".sx-tap .t{font-size:11.5px;color:var(--muted);margin-top:8px;max-width:150px;text-align:center;line-height:1.6}",
      ".sx-ring{position:absolute;inset:-1px;width:calc(100% + 2px);height:calc(100% + 2px);pointer-events:none}",
      ".sx-arc{fill:none;stroke:var(--gold);stroke-width:3;stroke-linecap:round;transition:stroke-dashoffset .18s}",
      ".sx-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:14px}",
      ".sx-chips .chip{font-size:12px;padding:8px 12px;min-height:38px}",
      ".sx-chips .chip.sel{font-weight:700;box-shadow:inset 0 0 0 1px var(--gold)}",
      ".sx-l5{display:flex;flex-direction:column;gap:9px}",
      ".sx-l5i{display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;border:1px solid var(--line);",
      "  background:linear-gradient(180deg,var(--card2),var(--card));cursor:pointer;text-align:start;color:var(--text);",
      "  width:100%;font-family:inherit}",
      ".sx-l5i:active{transform:scale(.99)}",
      ".sx-l5i .num{width:26px;height:26px;flex:0 0 auto;border-radius:9px;display:grid;place-items:center;font-size:11.5px;",
      "  color:var(--gold-soft);background:var(--accentsoft2);border:1px solid var(--line)}",
      ".sx-l5i .m{min-width:0;flex:1}",
      ".sx-l5i .nm{font-size:12.5px;color:var(--text)}",
      ".sx-l5i .tx{font-size:11px;color:var(--muted);margin-top:3px;line-height:1.75;overflow:hidden;",
      "  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
      ".sx-l5i .tm{font-size:10.5px;color:var(--muted2);flex:0 0 auto;align-self:flex-start;margin-top:2px}",
      ".sx-empty{font-size:12px;color:var(--muted);text-align:center;padding:26px 12px;line-height:2}",
      ".sx-arow{display:flex;justify-content:space-between;gap:10px;padding:10px 2px;border-bottom:1px solid var(--line2);font-size:12px}",
      ".sx-arow:last-child{border-bottom:none}",
      ".sx-arow span{color:var(--muted)}",
      ".sx-arow b{font-weight:600;font-variant-numeric:tabular-nums}",
      ".sx-kv{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--muted)}",
      ".sx-chipst{font-size:10.5px;color:var(--gold-soft);background:var(--accentsoft);border:1px solid var(--line);",
      "  border-radius:99px;padding:3px 8px;margin-inline-start:8px;flex:0 0 auto}",
      "/* وضع الأطفال: إخفاء المتقدم */",
      "html.kids-on .morelist button[data-sx-adv]{display:none}",
      "/* سهم «المزيد» عند مسار الصوت معكوس — بنعدّله بالعرض بس */",
      "#view-more .morelist button[data-axgo] .chev svg{transform:scaleX(-1)}",
      "/* شارة الحالة جنب اسم السطر مش في النص */",
      "#view-more .morelist button .sx-rowlbl{margin-inline-end:auto;color:var(--text)}",
      "/* الوضع الغامق: أزرار .on كانت نص على خلفية قرينة (تحت 4.5:1) */",
      "html[data-theme=\"navy\"] #view-settings .darkrow button.on,",
      "html[data-theme=\"green\"] #view-settings .darkrow button.on{",
      "  color:var(--text)!important}",
      "html[data-theme=\"navy\"] #view-settings #vfTintRow button.on,",
      "html[data-theme=\"green\"] #view-settings #vfTintRow button.on{",
      "  color:var(--bg)!important}",
      "/* زر التصفير القديم بتاع app.js — بقى مكرر، والمسح الشامل واحد */",
      "#view-settings #resetBtn{display:none!important}",
      "html.kids-on #view-home .v2-t[data-sx-adv]{display:none}",
      "html.kids-on #homeSearchBtn{display:none}",
      "html.kids-on #view-settings .card[data-sx-adv]{display:none}",
      "@media(min-width:600px){.sx-box{border-radius:22px;margin-bottom:8vh}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------------- شيت (نافذة من تحت) ---------------- */
  var sheetBox = null;
  function openSheet(title, build) {
    closeSheet();
    var wrapEl = mk("div", "sx-sheet");
    wrapEl.id = "sxSheet";
    var box = mk("div", "sx-box");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    var head = mk("div", "sx-h");
    var b = mk("b", null, title);
    var x = mk("button", "sx-x", "✕");
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", closeSheet);
    head.appendChild(b); head.appendChild(x);
    box.appendChild(head);
    wrapEl.appendChild(box);
    wrapEl.addEventListener("click", function (e) { if (e.target === wrapEl) closeSheet(); });
    document.body.appendChild(wrapEl);
    sheetBox = wrapEl;
    requestAnimationFrame(function () { wrapEl.classList.add("show"); });
    build(box);
    return box;
  }
  function closeSheet() {
    if (!sheetBox) return;
    var el = sheetBox;
    sheetBox = null;
    el.classList.remove("show");
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 140);
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

  /* ---------------- بناء الشاشات ---------------- */
  function makeView(id, title, backTo) {
    var v = mk("div", "view");
    v.id = "view-" + id;
    var head = mk("div", "vhead");
    var back = mk("button", "vback");
    back.setAttribute("aria-label", "رجوع");
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
    back.addEventListener("click", function () { go(backTo || "more"); });
    var t = mk("b", null, title);
    var sp = mk("span", "vsp");
    head.appendChild(back); head.appendChild(t); head.appendChild(sp);
    v.appendChild(head);
    var body = mk("div");
    v.appendChild(body);
    var host = document.querySelector(".wrap") || document.body;
    host.appendChild(v);
    return { root: v, body: body };
  }
  function iconSVG(paths) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>';
  }

  /* ================================================================
     ١) وضع الأطفال
     ================================================================ */
  var KKEY = "qr_x_kids";
  var KIDS = readJSON(KKEY, { on: false, pin: "" });
  var KIDS_ALLOW = ["kids", "radio", "quran", "adhkar", "qibla", "reciters",
    "reciter", "stories", "favorites", "more", "search", "tasbih"];

  function kidsSave() { writeJSON(KKEY, KIDS); }
  function kidsApply() {
    document.documentElement.classList.toggle("kids-on", !!KIDS.on);
    var row = document.querySelector('[data-sx="kids"]');
    if (row) {
      var st = row.querySelector(".sx-chipst");
      if (!st) { st = mk("span", "sx-chipst"); row.appendChild(st); }
      st.textContent = KIDS.on ? "مفعّل" : "مقفول";
      st.style.display = "";
    }
    var meta = $("sxKidsMeta");
    if (meta) meta.textContent = KIDS.on ? "مفعّل" : "مقفول";
    var sw = $("sxKidsSw");
    if (sw) {
      sw.classList.toggle("on", !!KIDS.on);
      sw.setAttribute("aria-checked", KIDS.on ? "true" : "false");
    }
    var chg = $("sxKidsPinBtn");
    if (chg) chg.textContent = KIDS.pin ? "تغيير الرقم السري" : "تحديد رقم سري";
    markAdvanced();
  }
  /* تعليم العناصر المتقدمة في «المزيد» والرئيسية */
  function markAdvanced() {
    var keepText = ["الأذكار", "القبلة", "رواد الإذاعة", "قصص الأنبياء", "المسبحة", "وضع الأطفال"];
    all("#view-more .morelist button").forEach(function (b) {
      if (b.getAttribute("data-sx")) return;                 /* صفوفنا بنقررها بنفسنا */
      var tx = (b.textContent || "").trim();
      var keep = keepText.some(function (k) { return tx.indexOf(k) === 0; });
      b.toggleAttribute("data-sx-adv", !keep);
    });
    all("#view-home .v2-t").forEach(function (t) {
      var v = t.getAttribute("data-view");
      var ok = v && ["adhkar", "qibla", "reciters", "quran", "stories"].indexOf(v) > -1;
      t.toggleAttribute("data-sx-adv", !ok);
    });
    all("#view-settings .card").forEach(function (c) {
      var tx = (c.textContent || "").trim();
      var basic = tx.indexOf("الوضع الليلي") === 0 || tx.indexOf("المظهر") === 0;
      c.toggleAttribute("data-sx-adv", !basic);
    });
  }
  /* حارس: مفيش وصول لشاشة متقدمة والوضع شغال */
  var guardLock = false;
  var guardFires = 0;
  function kidsGuard() {
    if (!KIDS.on || guardLock) return;
    var v = nowView();
    if (!v || KIDS_ALLOW.indexOf(v) > -1) return;
    guardLock = true;
    guardFires++;
    go("kids");
    toast("وضع الأطفال مفعّل");
    setTimeout(function () { guardLock = false; }, 600);
  }
  function kidsStart() {
    var obs = new MutationObserver(function () { kidsGuard(); });
    obs.observe(document.querySelector(".wrap") || document.body, {
      subtree: true, attributes: true, attributeFilter: ["class"]
    });
  }
  function buildKidsView() {
    var v = makeView("kids", "وضع الأطفال", "home");
    var badge = mk("div");
    badge.innerHTML = '<span class="sx-badge"><i></i>وضع الأطفال مفعّل — المحتوى المتقدم مخفي</span>';
    v.body.appendChild(badge);
    var grid = mk("div", "sx-grid");
    var items = [
      { lb: "إذاعة القرآن", to: "radio", p: '<path d="M4 9.5h16V20H4z"/><path d="M4 9.5 17.5 5v4.5"/><circle cx="12" cy="14.6" r="2.4"/>' },
      { lb: "المصحف", to: "quran", p: '<path d="M4 5.6c3-1 6-1 8 .8 2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8-2-1.8-5-1.8-8-.8z"/><path d="M12 6.4v13.4"/>' },
      { lb: "قصص الأنبياء", to: "stories", p: '<path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M8 20a3 3 0 0 1 0-6h9"/>' },
      { lb: "الأذكار", to: "adhkar", p: '<circle cx="12" cy="12" r="8"/><path d="M12 8.6v4.2l2.8 1.8"/>' },
      { lb: "المسبحة", to: "tasbih", p: '<circle cx="12" cy="5.6" r="1.6"/><circle cx="6.2" cy="9" r="1.6"/><circle cx="17.8" cy="9" r="1.6"/><circle cx="6.2" cy="15.6" r="1.6"/><circle cx="17.8" cy="15.6" r="1.6"/><circle cx="12" cy="19" r="1.6"/>' },
      { lb: "القبلة", to: "qibla", p: '<circle cx="12" cy="12" r="8"/><path d="M15.4 8.6l-2 4.8-4.8 2 2-4.8z"/>' }
    ];
    items.forEach(function (it) {
      var b = mk("button", "sx-kid");
      b.setAttribute("aria-label", it.lb);
      b.innerHTML = '<span class="g">' + iconSVG(it.p) + '</span><span class="lb">' + it.lb + '</span>';
      b.addEventListener("click", function () { go(it.to); });
      grid.appendChild(b);
    });
    v.body.appendChild(grid);
    var out = mk("button", "btn", "الخروج من وضع الأطفال");
    out.style.marginTop = "14px";
    out.addEventListener("click", function () { kidsAskPin(); });
    v.body.appendChild(out);
    v.body.appendChild(mk("div", "noterow", "المحتوى المتقدم (الإعدادات، الأسماء الحسنى، التقويم، الأدعية) مخفي. الخروج محتاج الرقم السري."));
  }

  function pinInput(box, label) {
    if (label) box.appendChild(mk("label", "sx-lbl", label));
    var inp = mk("input", "sx-in sx-pin");
    inp.type = "tel";
    inp.inputMode = "numeric";
    inp.maxLength = 4;
    inp.setAttribute("autocomplete", "off");
    inp.setAttribute("placeholder", "----");
    inp.addEventListener("input", function () { inp.value = inp.value.replace(/[^0-9]/g, "").slice(0, 4); });
    box.appendChild(inp);
    return inp;
  }

  function kidsSetPin(change) {
    openSheet(change ? "تغيير رقم وضع الأطفال" : "وضع الأطفال", function (box) {
      box.appendChild(mk("div", "sx-p", change
        ? "اكتب رقم سري جديد من 4 أرقام. الرقم القديم مش هيتغير غير لما تحفظ الجديد."
        : "اكتب رقم سري من 4 أرقام. هتحتاجه عشان تقفل وضع الأطفال وترجع للتطبيق كامل."));
      var inp = pinInput(box, "الرقم السري");
      var row = mk("div", "sx-row");
      var cancel = mk("button", "btn", "إلغاء");
      cancel.addEventListener("click", closeSheet);
      var ok = mk("button", "btn gold", change ? "احفظ الرقم" : "تفعيل وضع الأطفال");
      ok.addEventListener("click", function () {
        var p = inp.value.replace(/[^0-9]/g, "");
        if (p.length !== 4) { toast("الرقم لازم 4 أرقام"); inp.focus(); return; }
        KIDS.pin = p;
        if (!change) KIDS.on = true;
        kidsSave();
        closeSheet(); kidsApply();
        if (!change) go("kids");
        toast(change ? "الرقم السري اتغير" : "وضع الأطفال اتفعّل");
      });
      row.appendChild(cancel); row.appendChild(ok);
      box.appendChild(row);
      box.appendChild(mk("div", "sx-p", "الرقم بيتحفظ على الجهاز بس، ومفيش سيرفر بيشوفه. لو نسيته، فيه مخرج جوه شاشة القفل نفسها."));
      setTimeout(function () { inp.focus(); }, 180);
    });
  }

  /* 5 محاولات غلط = استنى 30 ثانية. العدّاد في الذاكرة بس. */
  var pinFails = 0, pinWait = 0;

  function kidsAskPin(onOk) {
    openSheet("قفل وضع الأطفال", function (box) {
      box.appendChild(mk("div", "sx-p", "اكتب الرقم السري اللي عملته وقت تفعيل وضع الأطفال."));
      var inp = pinInput(box);
      var err = mk("div", "sx-p", "");
      err.style.color = "var(--gold-soft)";
      box.appendChild(err);
      var row = mk("div", "sx-row");
      var cancel = mk("button", "btn", "إلغاء");
      cancel.addEventListener("click", closeSheet);
      var ok = mk("button", "btn gold", "قفل");
      ok.addEventListener("click", function () {
        if (pinWait > Date.now()) {
          err.textContent = "استنى " + Math.ceil((pinWait - Date.now()) / 1000) + " ثانية وجرب تاني";
          return;
        }
        if (inp.value === KIDS.pin) {
          pinFails = 0;
          KIDS.on = false; kidsSave(); closeSheet(); kidsApply(); go("more");
          toast("وضع الأطفال اتقفل");
          if (typeof onOk === "function") { try { onOk(); } catch (e) { } }
          return;
        }
        pinFails++;
        if (pinFails >= 5) {
          pinFails = 0;
          pinWait = Date.now() + 30000;
          err.textContent = "5 محاولات غلط — استنى 30 ثانية";
          buzz(60);
        } else {
          err.textContent = "الرقم غلط، جرّب تاني (" + pinFails + " من 5)";
          buzz(30);
        }
        inp.value = ""; inp.focus();
      });
      row.appendChild(cancel); row.appendChild(ok);
      box.appendChild(row);

      /* مخرج لو الرقم اتنسي — بيمسح وضع الأطفال لوحده */
      var forgot = mk("button", "btn", "نسيت الرقم السري؟");
      forgot.style.marginTop = "10px";
      forgot.addEventListener("click", function () { kidsForgot(); });
      box.appendChild(forgot);
      setTimeout(function () { inp.focus(); }, 180);
    });
  }

  function kidsForgot() {
    openSheet("نسيت رقم وضع الأطفال", function (box) {
      box.appendChild(mk("div", "sx-p", "مفيش طريقة نعرف بيها الرقم (بيتحفظ على جهازك بس). الحل إننا نقفل وضع الأطفال ونمسح رقمه، وكل حاجة تانية تفضل زي ما هي: المفضلة، الإحصائيات، الإعدادات."));
      box.appendChild(mk("label", "sx-lbl", "للتأكيد اكتب كلمة «مسح»"));
      var inp = mk("input", "sx-in");
      inp.setAttribute("placeholder", "مسح");
      inp.setAttribute("autocomplete", "off");
      box.appendChild(inp);
      var row = mk("div", "sx-row");
      var cancel = mk("button", "btn", "إلغاء");
      cancel.addEventListener("click", closeSheet);
      var yes = mk("button", "btn sx-warn", "اقفل وضع الأطفال");
      yes.disabled = true;
      yes.style.opacity = ".55";
      inp.addEventListener("input", function () {
        var good = inp.value.trim() === "مسح";
        yes.disabled = !good;
        yes.style.opacity = good ? "1" : ".55";
      });
      yes.addEventListener("click", function () {
        if (inp.value.trim() !== "مسح") { buzz(30); return; }
        KIDS.on = false; KIDS.pin = ""; kidsSave();
        pinFails = 0; pinWait = 0;
        closeSheet(); kidsApply(); go("more");
        toast("وضع الأطفال اتقفل والرقم اتمسح");
      });
      row.appendChild(cancel); row.appendChild(yes);
      box.appendChild(row);
      box.appendChild(mk("div", "sx-p", "لو عايز ترجع وضع الأطفال تاني، حدد رقم جديد من الإعدادات ← وضع الأطفال."));
      setTimeout(function () { inp.focus(); }, 180);
    });
  }

  function kidsOpen() {
    if (KIDS.on) { kidsAskPin(); return; }
    if (!KIDS.pin) { kidsSetPin(); return; }
    openSheet("وضع الأطفال", function (box) {
      box.appendChild(mk("div", "sx-p", "وضع الأطفال بيخفي المحتوى المتقدم ويسيب الأساسيات بس: الإذاعة، المصحف، القصص، الأذكار، المسبحة، القبلة."));
      var row = mk("div", "sx-row");
      var cancel = mk("button", "btn", "إلغاء");
      cancel.addEventListener("click", closeSheet);
      var ok = mk("button", "btn gold", "تفعيل");
      ok.addEventListener("click", function () {
        KIDS.on = true; kidsSave(); closeSheet(); kidsApply(); go("kids");
        toast("وضع الأطفال اتفعّل");
      });
      row.appendChild(cancel); row.appendChild(ok);
      box.appendChild(row);
    });
  }

  /* ================================================================
     ٦أ) المسبحة
     ================================================================ */
  var TKEY = "qr_x_tasbih";
  var TAS = readJSON(TKEY, { n: 0, target: 33, total: 0, dhikr: 0 });
  var DHIKR = [
    { t: "سُبْحَانَ اللَّه", g: 33 },
    { t: "الْحَمْدُ لِلَّه", g: 33 },
    { t: "اللَّهُ أَكْبَر", g: 34 },
    { t: "لَا إِلَهَ إِلَّا اللَّه", g: 100 },
    { t: "أَسْتَغْفِرُ اللَّه", g: 100 }
  ];
  function tasSave() { writeJSON(TKEY, TAS); }

  function buildTasbihView() {
    var v = makeView("tasbih", "المسبحة", "more");
    var card = mk("div", "card");
    var head = mk("div", "shead");
    var t = mk("div", "stitle", "عدّاد التسبيح");
    var m = mk("div", "smeta");
    m.id = "sxTasMeta";
    head.appendChild(t); head.appendChild(m);
    card.appendChild(head);

    var wrapTap = mk("div", "sx-tapwrap");
    var btn = mk("button", "sx-tap");
    btn.id = "sxTap";
    btn.setAttribute("aria-label", "سبّح");
    btn.innerHTML = '<svg class="sx-ring" viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle class="sx-arc" id="sxArc" cx="50" cy="50" r="47" transform="rotate(-90 50 50)" stroke-dasharray="295.3" stroke-dashoffset="295.3"/></svg>' +
      '<span class="n" id="sxCount">0</span><span class="t" id="sxDhikr">سُبْحَانَ اللَّه</span>';
    btn.addEventListener("click", function () {
      TAS.n++; TAS.total++;
      buzz(12);
      if (TAS.target > 0 && TAS.n >= TAS.target) { buzz([40, 60, 40]); toast("تمّ العدد " + TAS.target); }
      tasSave(); tasRender();
    });
    wrapTap.appendChild(btn);
    card.appendChild(wrapTap);

    var chips = mk("div", "sx-chips");
    chips.id = "sxDhikrChips";
    DHIKR.forEach(function (d, i) {
      var c = mk("button", "chip", d.t);
      c.setAttribute("data-d", String(i));
      c.addEventListener("click", function () {
        TAS.dhikr = i; TAS.target = d.g; TAS.n = 0; tasSave(); tasRender();
      });
      chips.appendChild(c);
    });
    card.appendChild(chips);

    var tchips = mk("div", "sx-chips");
    [33, 99, 100, 0].forEach(function (n) {
      var c = mk("button", "chip", n ? "الهدف " + n : "بدون هدف");
      c.setAttribute("data-t", String(n));
      c.addEventListener("click", function () { TAS.target = n; tasSave(); tasRender(); });
      tchips.appendChild(c);
    });
    card.appendChild(tchips);

    var row = mk("div", "sx-row");
    var zero = mk("button", "btn", "تصفير العدّاد");
    zero.addEventListener("click", function () {
      TAS.n = 0; tasSave(); tasRender(); toast("العدّاد اتصفّر");
    });
    row.appendChild(zero);
    card.appendChild(row);
    v.body.appendChild(card);
    v.body.appendChild(mk("div", "noterow", "العدّاد بيتحفظ لوحده، وبيكمل من حيث وقفت حتى لو قفلت التطبيق."));
    return v;
  }
  function tasRender() {
    var n = $("sxCount"), arc = $("sxArc"), dk = $("sxDhikr"), meta = $("sxTasMeta");
    if (n) n.textContent = String(TAS.n);
    if (dk) dk.textContent = DHIKR[TAS.dhikr] ? DHIKR[TAS.dhikr].t : DHIKR[0].t;
    if (meta) meta.textContent = TAS.target > 0 ? ("من " + TAS.target + " · إجمالي " + TAS.total) : ("إجمالي " + TAS.total);
    if (arc) {
      var pct = TAS.target > 0 ? Math.min(1, TAS.n / TAS.target) : 0;
      arc.setAttribute("stroke-dashoffset", String(Math.round(295.3 * (1 - pct) * 10) / 10));
    }
    all("#sxDhikrChips .chip").forEach(function (c) {
      c.classList.toggle("sel", Number(c.getAttribute("data-d")) === Number(TAS.dhikr));
    });
    all("#view-tasbih .sx-chips .chip[data-t]").forEach(function (c) {
      c.classList.toggle("sel", Number(c.getAttribute("data-t")) === Number(TAS.target));
    });
  }
  /* ================================================================
     ٦ب) آخر ٥ آيات — من موضع القراءة اللي التطبيق بيسجّله
     ================================================================ */
  var LKEY = "qr_x_last5";
  var LAST = readJSON(LKEY, []);
  if (!Array.isArray(LAST)) LAST = [];
  var lastKey = "";

  function lastSave() { writeJSON(LKEY, LAST.slice(0, 5)); }
  function sname(n) {
    try { return QR.surahName ? QR.surahName(Number(n)) : ("سورة " + n); }
    catch (e) { return "سورة " + n; }
  }
  function ago(ts) {
    var d = Math.max(0, Date.now() - Number(ts || 0));
    var mn = Math.floor(d / 60000);
    if (mn < 1) return "دلوقتي";
    if (mn < 60) return "من " + mn + " د";
    var h = Math.floor(mn / 60);
    if (h < 24) return "من " + h + " س";
    return "من " + Math.floor(h / 24) + " ي";
  }
  function lastTrack() {
    var st = null;
    try { st = QR.state ? QR.state() : null; } catch (e) { st = null; }
    if (!st || !st.S || !st.S.quran) return;
    var s = Number((st.surah && st.surah.number) || st.S.quran.surah || 0);
    var a = Number(st.S.quran.ayah || 0);
    if (!s || s < 1) return;
    if (!a && st.ayahs && st.ayahs.length) a = Number(st.ayahs[0].numberInSurah || 0);
    if (!a) a = 1;
    var k = s + ":" + a;
    if (k === lastKey) return;
    lastKey = k;
    var txt = "";
    var arr = st.ayahs || [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && Number(arr[i].numberInSurah) === a) { txt = String(arr[i].text || ""); break; }
    }
    LAST = LAST.filter(function (x) { return (x.s + ":" + x.a) !== k; });
    LAST.unshift({ s: s, a: a, t: Date.now(), x: txt.slice(0, 160) });
    LAST = LAST.slice(0, 5);
    lastSave();
    lastRender();
  }
  function buildLastView() {
    var v = makeView("last5", "آخر 5 آيات", "more");
    var card = mk("div", "card");
    var head = mk("div", "shead");
    head.appendChild(mk("div", "stitle", "آخر المواضع اللي وقفت عندها"));
    card.appendChild(head);
    var host = mk("div", "sx-l5");
    host.id = "sxLastList";
    card.appendChild(host);
    v.body.appendChild(card);
    v.body.appendChild(mk("div", "noterow", "بيتسجّل تلقائيًا كل ما تفتح آية أو تتنقل في المصحف. اضغط على أي واحدة تفتحها."));
    return v;
  }
  function lastRender() {
    var host = $("sxLastList");
    if (!host) return;
    host.innerHTML = "";
    if (!LAST.length) {
      host.appendChild(mk("div", "sx-empty", "لسه مفتحتش المصحف. أول ما تقرا آية هتظهر هنا."));
      return;
    }
    LAST.forEach(function (x, i) {
      var b = mk("button", "sx-l5i");
      b.setAttribute("aria-label", sname(x.s) + " آية " + x.a);
      var nm = sname(x.s) + " · آية " + x.a;
      b.innerHTML = '<span class="num">' + (i + 1) + '</span>' +
        '<span class="m"><span class="nm">' + nm + '</span>' +
        (x.x ? '<span class="tx">' + x.x.replace(/</g, "&lt;") + '</span>' : '') + '</span>' +
        '<span class="tm">' + ago(x.t) + '</span>';
      b.addEventListener("click", function () {
        try { QR.openSurah(Number(x.s), Number(x.a)); } catch (e) { toast("مش عارف أفتح الآية"); }
      });
      host.appendChild(b);
    });
  }

  /* ================================================================
     ٥) مشاركة التطبيق · ٤) تقييم التطبيق
     ================================================================ */
  /* لما التطبيق ينزل على المتجر، حط رابط الصفحة هنا —
     زر التقييم بيتحوّل لوحده لرابط المتجر، من غير أي تعديل تاني. */
  var STORE_URL = "";
  var SHARE_TXT = "إذاعة القرآن الكريم — بث مباشر، مصحف بالصوت، أذكار، قبلة، ومواقيت الصلاة. بيشتغل من غير حساب.";

  function shareApp() {
    share({ title: "إذاعة القرآن الكريم", text: SHARE_TXT, url: appUrl() }, "اتنسخ رابط التطبيق");
  }
  function shareOpen() {
    openSheet("مشاركة التطبيق", function (box) {
      box.appendChild(mk("div", "sx-p", "ابعت الرابط لحد تحبه — بيفتح على طول من غير تثبيت."));
      var pre = mk("div", "sx-pre", appUrl());
      pre.id = "sxShareUrl";
      pre.dir = "ltr";
      box.appendChild(pre);
      var row = mk("div", "sx-row");
      var cp = mk("button", "btn", "نسخ الرابط");
      cp.addEventListener("click", function () { copyText(appUrl(), "اتنسخ رابط التطبيق", "مش عارف أنسخ — حدد الرابط بإيدك"); });
      var sh = mk("button", "btn gold", "مشاركة");
      sh.addEventListener("click", function () { shareApp(); });
      row.appendChild(cp); row.appendChild(sh);
      box.appendChild(row);
      var row2 = mk("div", "sx-row");
      var wa = mk("button", "btn", "واتساب");
      wa.addEventListener("click", function () {
        window.open("https://wa.me/?text=" + encodeURIComponent(SHARE_TXT + "\n" + appUrl()), "_blank", "noopener");
      });
      var close = mk("button", "btn", "إغلاق");
      close.addEventListener("click", closeSheet);
      row2.appendChild(wa); row2.appendChild(close);
      box.appendChild(row2);
      box.appendChild(mk("div", "sx-p", "لو المتصفح مش بيدعم المشاركة الأصلية، «مشاركة» بتنسخ الرابط وتبعته بنفسك."));
    });
  }
  function rateApp() {
    share({
      title: "إذاعة القرآن الكريم",
      text: "التطبيق ده بسمع عليه القرآن كل يوم: إذاعة مباشرة ومصحف وأذكار ومواقيت. جرّبه وقولّي رأيك.",
      url: appUrl()
    }, "اتنسخ نص التقييم");
  }
  function rateOpen() {
    openSheet("تقييم التطبيق", function (box) {
      if (STORE_URL) {
        box.appendChild(mk("div", "sx-p", "التطبيق على المتجر — التقييم هناك بيساعد ناس تانية تلاقيه."));
        var goStore = mk("button", "btn gold", "افتح صفحة التطبيق في المتجر");
        goStore.addEventListener("click", function () { window.open(STORE_URL, "_blank", "noopener"); });
        box.appendChild(goStore);
        var cp0 = mk("button", "btn", "نسخ رابط المتجر");
        cp0.addEventListener("click", function () { copyText(STORE_URL, "اتنسخ رابط المتجر", "مش عارف أنسخ"); });
        box.appendChild(cp0);
        return;
      }
      box.appendChild(mk("div", "sx-p", "التطبيق لسه مش على App Store ولا Google Play، فمفيش صفحة تقييم رسمية دلوقتي. أول ما ينزل، الزرار هنا بيفتح صفحة المتجر على طول."));
      box.appendChild(mk("div", "sx-p", "لحد ما ينزل: شارك التطبيق مع حد يعرفه، وده أحسن تقييم دلوقتي."));
      var row = mk("div", "sx-row");
      var close = mk("button", "btn", "إغلاق");
      close.addEventListener("click", closeSheet);
      var sh = mk("button", "btn gold", "شارك التطبيق");
      sh.addEventListener("click", function () { closeSheet(); shareOpen(); });
      row.appendChild(close); row.appendChild(sh);
      box.appendChild(row);
    });
  }
  /* ================================================================
     ٣) الإبلاغ عن مشكلة
     ================================================================ */
  /* وجهة التقارير — غيّرها من هنا وبس. */
  var REPORT_TO = { mail: "seragsayed29@gmail.com", wa: "" };
  var KINDS = ["مشكلة في التشغيل أو الصوت", "مشكلة في المصحف أو القراءة", "مشكلة في المواقيت أو الأذان",
    "مشكلة في الشكل أو الواجهة", "مشكلة في الإعدادات", "حاجة تانية"];

  function diagBlock() {
    return [
      "— بيانات الجهاز —",
      "النسخة: " + appVersion(),
      "الكاش: " + DIAG.cache,
      "الجهاز: " + deviceLine(),
      "المتصفح: " + String(navigator.userAgent || "—").slice(0, 180),
      "المظهر: " + modeLine(),
      "المدينة: " + cityLine(),
      "النت: " + netLine(),
      "المساحة المستخدمة: " + (DIAG.space || "—"),
      "الشاشة الحالية: " + viewAr(nowView()),
      "آخر الشاشات: " + (DIAG.views.length ? DIAG.views.map(viewAr).join(" ← ") : "—"),
      "آخر خطأ: " + (DIAG.err || "مفيش"),
      "الوقت: " + stamp(),
      "الرابط: " + appUrl().replace(/^https?:\/\//, "")
    ].join("\n");
  }
  function reportText(kind, desc) {
    return "إبلاغ عن مشكلة — إذاعة القرآن الكريم\n" +
      "النوع: " + (kind || KINDS[0]) + "\n" +
      "الوصف: " + (desc || "—") + "\n\n" + diagBlock();
  }
  function reportOpen() {
    openSheet("الإبلاغ عن مشكلة", function (box) {
      box.appendChild(mk("div", "sx-p", "قول إيه اللي حصل. البيانات تحت بتتكتب لوحدها (النسخة، الجهاز، الشاشة اللي حصل فيها المشكلة، آخر خطأ)."));

      box.appendChild(mk("label", "sx-lbl", "نوع المشكلة"));
      var sel = mk("select", "sx-sel");
      KINDS.forEach(function (k, i) {
        var o = mk("option", null, k);
        o.value = String(i);
        sel.appendChild(o);
      });
      box.appendChild(sel);

      box.appendChild(mk("label", "sx-lbl", "الوصف"));
      var ta = mk("textarea", "sx-ta");
      ta.setAttribute("placeholder", "مثال: الصوت بيفصل لما أفتح المصحف");
      box.appendChild(ta);

      box.appendChild(mk("label", "sx-lbl", "الرسالة اللي هتتبعت"));
      var pre = mk("div", "sx-pre");
      pre.id = "sxRepPre";
      box.appendChild(pre);

      function refresh() { pre.textContent = reportText(KINDS[Number(sel.value)] || KINDS[0], ta.value.trim()); }
      sel.addEventListener("change", refresh);
      ta.addEventListener("input", refresh);
      refresh();

      var row = mk("div", "sx-row");
      var ml = mk("button", "btn gold", "إرسال بإيميل");
      ml.addEventListener("click", function () {
        var sub = encodeURIComponent("إبلاغ — إذاعة القرآن — v" + appVersion());
        var body = encodeURIComponent(pre.textContent);
        location.href = "mailto:" + REPORT_TO.mail + "?subject=" + sub + "&body=" + body;
      });
      var wa = mk("button", "btn", "واتساب");
      wa.addEventListener("click", function () {
        var url = REPORT_TO.wa ? ("https://wa.me/" + REPORT_TO.wa + "?text=" + encodeURIComponent(pre.textContent))
          : ("https://wa.me/?text=" + encodeURIComponent(pre.textContent));
        window.open(url, "_blank", "noopener");
      });
      row.appendChild(ml); row.appendChild(wa);
      box.appendChild(row);

      var row2 = mk("div", "sx-row");
      var cp = mk("button", "btn", "نسخ الرسالة");
      cp.addEventListener("click", function () { copyText(pre.textContent, "اتنسخت الرسالة", "مش عارف أنسخ — حدد النص وانسخه بإيدك"); });
      var cpd = mk("button", "btn", "نسخ بيانات الجهاز");
      cpd.addEventListener("click", function () { copyText(diagBlock(), "اتنسخت بيانات الجهاز", "مش عارف أنسخ"); });
      row2.appendChild(cp); row2.appendChild(cpd);
      box.appendChild(row2);

      box.appendChild(mk("div", "sx-p", "الإيميل بيفتح تطبيق البريد على جهازك ومعاه الرسالة جاهزة — مش بيتبعت لوحده. مفيش سيرفر بياخد بياناتك."));
    });
  }

  /* ================================================================
     قسم «حول» — فيه التقييم والمشاركة والإبلاغ
     ================================================================ */
  function buildAboutView() {
    var v = makeView("about", "حول التطبيق", "more");
    var card = mk("div", "card");
    var head = mk("div", "shead");
    head.appendChild(mk("div", "stitle", "إذاعة القرآن الكريم"));
    head.appendChild(mk("div", "smeta", "v" + appVersion()));
    card.appendChild(head);
    card.appendChild(mk("div", "sx-p", "بث مباشر لإذاعة القرآن الكريم، مصحف بالصوت، أذكار، قبلة، ومواقيت الصلاة. صوت فقط، بلا موسيقى."));

    function arow(label, val) {
      var r = mk("div", "sx-arow");
      r.appendChild(mk("span", null, label));
      r.appendChild(mk("b", null, val));
      card.appendChild(r);
    }
    arow("النسخة", "v" + appVersion());   /* رقم النسخة لاتيني (استثناء مقصود) */
    arow("الجهاز", deviceLine());
    arow("الرابط", appUrl().replace(/^https?:\/\//, "").replace(/\/$/, ""));
    v.body.appendChild(card);

    var store = mk("div", "sx-arow");
    store.appendChild(mk("span", null, "لينك المتجر"));
    store.appendChild(mk("b", null, STORE_URL ? "متاح" : "مؤقت — لسه مش منشور"));
    card.appendChild(store);
    v.body.appendChild(card);

    var acts = mk("div", "card");
    var ah = mk("div", "shead");
    ah.appendChild(mk("div", "stitle", "شارك التطبيق"));
    acts.appendChild(ah);
    var rate = mk("button", "btn gold", STORE_URL ? "قيّم التطبيق على المتجر" : "تقييم التطبيق (مؤقت)");
    rate.addEventListener("click", rateOpen);
    acts.appendChild(rate);
    var sh = mk("button", "btn", "مشاركة التطبيق");
    sh.addEventListener("click", shareOpen);
    acts.appendChild(sh);
    var rp = mk("button", "btn", "الإبلاغ عن مشكلة");
    rp.addEventListener("click", reportOpen);
    acts.appendChild(rp);
    acts.appendChild(mk("div", "noterow", "لو المتصفح مش بيدعم المشاركة، الرابط بيتنسخ وتبعته بنفسك."));
    v.body.appendChild(acts);
    return v;
  }
  /* ================================================================
     ٢) إعادة تعيين التطبيق — جوه «البيانات» في الإعدادات
     ================================================================ */
  function resetOpen() {
    openSheet("إعادة تعيين التطبيق", function (box) {
      box.appendChild(mk("div", "sx-p", "هيتشال كل حاجة ويرجع التطبيق زي أول مرة:"));
      var list = mk("div", "sx-pre",
        "• المظهر والوضع الليلي\n" +
        "• المدينة وطريقة الحساب\n" +
        "• التنبيهات قبل الأذان\n" +
        "• المفضلة وإحصائيات القراءة وآخر موضع\n" +
        "• المسبحة وآخر ٥ آيات\n" +
        "• وضع الأطفال والرقم السري\n" +
        "• أي بيانات محفوظة من الإضافات");
      list.style.whiteSpace = "pre-wrap";
      box.appendChild(list);
      box.appendChild(mk("div", "sx-p", "مش هينفع ترجع اللي اتمسح. النسخة المحفوظة على الجهاز هتتشال كمان."));
      var row = mk("div", "sx-row");
      var cancel = mk("button", "btn gold", "إلغاء");
      cancel.addEventListener("click", closeSheet);
      var ok = mk("button", "btn sx-warn", "امسح كل حاجة");
      ok.addEventListener("click", function () {
        closeSheet();
        toast("جارٍ إعادة التعيين…");
        try { localStorage.clear(); } catch (e) { }
        try { sessionStorage.clear(); } catch (e) { }
        var jobs = [];
        if (window.caches && caches.keys) {
          jobs.push(caches.keys().then(function (ks) {
            return Promise.all(ks.map(function (k) { return caches.delete(k); }));
          }).catch(function () { }));
        }
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
            return Promise.all(rs.map(function (r) { return r.unregister(); }));
          }).catch(function () { }));
        }
        Promise.all(jobs).then(function () { location.reload(); }, function () { location.reload(); });
      });
      row.appendChild(cancel); row.appendChild(ok);
      box.appendChild(row);
    });
  }
  function installSettings() {
    var old = $("resetBtn");
    if (!old || $("sxResetBtn")) return;
    var card = old.closest(".card") || old.parentNode;
    var b = mk("button", "btn", "إعادة تعيين التطبيق (مسح كل حاجة)");
    b.id = "sxResetBtn";
    b.style.marginTop = "8px";
    b.addEventListener("click", resetOpen);
    if (old.nextSibling) card.insertBefore(b, old.nextSibling); else card.appendChild(b);
    var note = mk("div", "noterow", "المسح الشامل بيشيل كل حاجة: المفضلة، الإحصائيات، المسبحة، وضع الأطفال ورقمه، والنسخة المحفوظة — وبيرجع التطبيق زي أول مرة. محتاج تأكيد بكلمة مكتوبة.");
    card.appendChild(note);
  }

  /* ================================================================
     كارت وضع الأطفال في الإعدادات (قسم الخصوصية)
     ================================================================ */
  function buildKidsCard() {
    if ($("sxKidsCard")) return;
    var view = $("view-settings");
    if (!view) return;
    var c = mk("div", "card");
    c.id = "sxKidsCard";
    c.setAttribute("data-sh-sec", "privacy");
    var head = mk("div", "shead");
    head.appendChild(mk("div", "stitle", "وضع الأطفال"));
    var meta = mk("div", "smeta", KIDS.on ? "مفعّل" : "مقفول");
    meta.id = "sxKidsMeta";
    head.appendChild(meta);
    c.appendChild(head);

    var row = mk("div", "srow2");
    row.appendChild(mk("label", null, "الأساسيات بس + قفل بالرقم"));
    var sw = mk("button", "sw" + (KIDS.on ? " on" : ""));
    sw.id = "sxKidsSw";
    sw.type = "button";
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-checked", KIDS.on ? "true" : "false");
    sw.setAttribute("aria-label", "وضع الأطفال");
    sw.appendChild(mk("i"));
    sw.addEventListener("click", function () {
      if (KIDS.on) { kidsAskPin(); return; }
      if (!KIDS.pin) { kidsSetPin(false); return; }
      KIDS.on = true; kidsSave(); kidsApply(); go("kids");
      toast("وضع الأطفال اتفعّل");
    });
    row.appendChild(sw);
    c.appendChild(row);

    var pin = mk("button", "btn", KIDS.pin ? "تغيير الرقم السري" : "تحديد رقم سري");
    pin.id = "sxKidsPinBtn";
    pin.addEventListener("click", function () {
      if (!KIDS.pin) { kidsSetPin(false); return; }
      kidsAskPin(function () { kidsSetPin(true); });
    });
    c.appendChild(pin);

    var open = mk("button", "btn", "افتح شاشة الأطفال");
    open.addEventListener("click", function () {
      if (!KIDS.on) { toast("فعّل وضع الأطفال الأول"); return; }
      go("kids");
    });
    c.appendChild(open);
    c.appendChild(mk("div", "noterow", "بيخفي الإعدادات والبحث والمفضلة والأدوات المتقدمة (الأسماء الحسنى، التقويم، الأدعية، الختمة، التلاوات) وبيسيب: الإذاعة، المصحف، القصص، الأذكار، المسبحة، القبلة. الخروج منه محتاج الرقم السري."));
    view.appendChild(c);
  }

  /* حارس الأوفلاين: مينفعش نمسح الكاش والنسخة المحفوظة وإحنا مش متصلين —
     التطبيق مش هيلاقي حاجة يفتح بيها بعد الريلود. */
  function resetGuard() {
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("#shSheet .sx-warn, #sxSheet .sx-warn") : null;
      if (!b) return;
      if (!/امسح كل حاجة/.test(b.textContent || "")) return;
      if (navigator.onLine === false) {
        e.preventDefault();
        e.stopPropagation();
        toast("محتاج نت قبل المسح — بنمسح النسخة المحفوظة، والتطبيق مش هيفتح من غير نت");
      }
    }, true);
  }

  /* ================================================================
     ٦) صفوف «المزيد» + تنظيمها في أقسام
     ================================================================ */
  function moreRow(attr, label, fn, adv) {
    var b = mk("button");
    b.setAttribute(attr, "1");
    b.innerHTML = label + '<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    if (adv) b.setAttribute("data-sx-adv", "");
    b.addEventListener("click", fn);
    return b;
  }
  /* مسار ٢٢ ساب نسخة من «آخر ٥ آيات» في «المزيد». الشاشة هنا هي المرجع،
     فبنشيل سطره المكرر (لو شاله هو، السطر ده مش بيعمل حاجة). */
  function dedupe22() {
    var dup = document.querySelector('#view-more .morelist button[data-m22="recent"]');
    if (dup && dup.parentNode) dup.parentNode.removeChild(dup);
  }

  /* الأقسام — كل سطر بيتعرف بمفتاح ثابت، فالترتيب بيمشي لو أي ملف
     تاني (صوت/اجتماعي/أسماء/تقويم/ختمة) ضاف سطر بعدنا. */
  var MOREGROUPS = [
    { t: "الاستماع", k: ["ax:recitations", "ax:queue", "ax:compare", "view:reciters", "p21:dl"] },
    { t: "العبادات والذكر", k: ["sx:tasbih", "view:adhkar", "view:qibla", "sx:last5", "sgo:duas", "names", "q24:khatma", "worship"] },
    { t: "القرآن والورد", k: ["sgo:verse", "sgo:challenge", "sgo:quiz", "sgo:badges", "sgo:share", "view:stories", "view:sira", "view:tajweed", "cal", "sgo:ask"] },
    { t: "التطبيق", k: ["kids", "sx:report", "sx:share", "sx:about", "view:settings"] }
  ];
  function rowKey(b) {
    if (b.hasAttribute("data-axgo")) return "ax:" + b.getAttribute("data-axgo");
    if (b.hasAttribute("data-q24")) return "q24:" + b.getAttribute("data-q24");
    if (b.hasAttribute("data-px-cal")) return "cal";
    if (b.hasAttribute("data-px-names")) return "names";
    if (b.hasAttribute("data-px-worship")) return "worship";
    if (b.hasAttribute("data-p21")) return "p21:" + b.getAttribute("data-p21");
    if (b.hasAttribute("data-sgo")) return "sgo:" + b.getAttribute("data-sgo");
    if (b.hasAttribute("data-sx")) {
      var v = b.getAttribute("data-sx");
      if (v === "kids") return "kids";
      return v && v !== "1" ? "sx:" + v : "sx:?";
    }
    if (b.hasAttribute("data-view")) return "view:" + b.getAttribute("data-view");
    return "raw:" + (b.textContent || "").replace(/\s+/g, " ").trim();
  }
  function organizeMore() {
    var list = document.querySelector("#view-more .morelist");
    if (!list || list.__org) return;
    var rows = all("#view-more .morelist > button");
    if (!rows.length) return;
    var byKey = {};
    rows.forEach(function (b) { var k = rowKey(b); (byKey[k] = byKey[k] || []).push(b); });
    var taken = [], seq = [];
    MOREGROUPS.forEach(function (g) {
      var items = [];
      g.k.forEach(function (k) {
        (byKey[k] || []).forEach(function (b) {
          if (taken.indexOf(b) < 0) { taken.push(b); items.push(b); }
        });
      });
      if (items.length) seq.push({ t: g.t, items: items });
    });
    var rest = rows.filter(function (b) { return taken.indexOf(b) < 0; });
    if (rest.length) seq.push({ t: "حاجات تانية", items: rest });

    var want = [];
    seq.forEach(function (g) {
      want.push("T:" + g.t);
      g.items.forEach(function (b) { want.push(b); });
    });
    var cur = [];
    Array.prototype.slice.call(list.children).forEach(function (c) {
      if (c.tagName === "BUTTON") cur.push(c);
      else if (c.getAttribute && c.getAttribute("data-sx-sec")) cur.push("T:" + c.getAttribute("data-sx-sec"));
    });
    var same = cur.length === want.length && want.every(function (w, i) { return w === cur[i]; });
    if (same) { updateMoreSecs(); return; }

    list.__org = true;
    all("#view-more .morelist > .secttl").forEach(function (t) { if (t.parentNode) t.parentNode.removeChild(t); });
    seq.forEach(function (g) {
      var t = mk("div", "secttl", g.t);
      t.setAttribute("data-sx-sec", g.t);
      list.appendChild(t);
      g.items.forEach(function (b) { list.appendChild(b); });
    });
    list.__org = false;
    updateMoreSecs();
  }
  /* عنوان قسم مالوش ولا سطر ظاهر (وضع الأطفال) بيتشال هو كمان */
  function updateMoreSecs() {
    var kids = document.documentElement.classList.contains("kids-on");
    all("#view-more .morelist > .secttl").forEach(function (t) {
      var any = false, n = t.nextElementSibling;
      while (n && !(n.classList && n.classList.contains("secttl"))) {
        if (n.tagName === "BUTTON" && !(kids && n.hasAttribute("data-sx-adv"))) any = true;
        n = n.nextElementSibling;
      }
      t.style.display = any ? "" : "none";
    });
  }

  /* home-extra.js بيعمل sortMore(): بياخد كل أزرار «المزيد» وبيعيد ترتيبها
     حسب الاستخدام وبيرميها كلها في آخر القايمة — فالعناوين تفضل فوق لوحدها
     والقايمة تتلخبط تاني بعد أي ضغطة. عشان مفيش صراع: بنبني قايمة واحدة
     بإيدنا، بننقلها كل الأزرار بنفس عناصرها (نفس المستمعين)، وأي سطر ييجي
     بعد كده من الملفات اللي كانت ماسكة القايمة القديمة بيتنقل هنا. */
  function isolateMore() {
    var old = document.querySelector("#view-more .morelist");
    if (!old || !old.parentNode) return;
    var fresh = mk("div", "morelist");
    fresh.id = "sxMoreList";
    old.parentNode.insertBefore(fresh, old);
    while (old.firstChild) fresh.appendChild(old.firstChild);
    if (old.parentNode) old.parentNode.removeChild(old);
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!old.children.length) return;
        Array.prototype.slice.call(old.children).forEach(function (c) { fresh.appendChild(c); });
        organizeMore();
      }).observe(old, { childList: true });
    }
    organizeMore();
  }

  function installMore() {
    var more = document.querySelector("#view-more .morelist");
    if (!more || more.querySelector("[data-sx]")) return;
    var rows = [
      moreRow("data-sx", "المسبحة", function () { go("tasbih"); tasRender(); }, false),
      moreRow("data-sx", "آخر 5 آيات", function () { go("last5"); lastRender(); }, true),
      moreRow("data-sx", "وضع الأطفال", kidsOpen, false),
      moreRow("data-sx", "الإبلاغ عن مشكلة", reportOpen, true),
      moreRow("data-sx", "مشاركة التطبيق", shareOpen, true)
    ];
    rows[0].setAttribute("data-sx", "tasbih");
    rows[1].setAttribute("data-sx", "last5");
    rows[2].setAttribute("data-sx", "kids");
    rows[3].setAttribute("data-sx", "report");
    rows[4].setAttribute("data-sx", "share");
    /* علامة الحالة على صف وضع الأطفال */
    var kidsRow = rows[2];
    kidsRow.innerHTML = '<span class="sx-rowlbl">وضع الأطفال</span>' +
      '<span class="sx-chipst">' + (KIDS.on ? "مفعّل" : "مقفول") + '</span>' +
      '<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    var about = moreRow("data-sx", "حول التطبيق", function () { go("about"); }, true);
    about.setAttribute("data-sx", "about");
    rows.concat([about]).forEach(function (r) { more.appendChild(r); });
    dedupe22();
    isolateMore();
    organizeMore();
  }

  /* ================================================================
     التشغيل
     ================================================================ */
  function navGuard() {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    nav.addEventListener("click", function (e) {
      if (!KIDS.on) return;
      var b = e.target && e.target.closest ? e.target.closest('button[data-view="home"]') : null;
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      go("kids");
    }, true);
  }
  /* أي تنقّل بيمر من QR.showView بيتحرس هنا كمان، مش بس من المراقب */
  function wrapShow() {
    if (!QR.showView || QR.showView.__sxWrapped) return;
    var orig = QR.showView;
    var wrapped = function (name) {
      if (KIDS.on && KIDS_ALLOW.indexOf(String(name)) < 0) { guardFires++; return orig.call(QR, "kids"); }
      trackView(name);
      return orig.apply(QR, arguments);
    };
    wrapped.__sxWrapped = true;
    QR.showView = wrapped;
  }
  function watchMore() {
    var more = document.querySelector("#view-more .morelist");
    if (!more || !window.MutationObserver) return;
    var t = null;
    var mo = new MutationObserver(function () {
      markAdvanced(); dedupe22(); updateMoreSecs();
      if (t) clearTimeout(t);
      t = setTimeout(function () { organizeMore(); }, 80);
    });
    mo.observe(more, { childList: true });
  }

  function init() {
    css();
    buildKidsView();
    buildTasbihView();
    buildLastView();
    buildAboutView();
    buildKidsCard();
    installMore();
    installSettings();
    kidsApply();
    tasRender();
    lastRender();
    watchMore();
    navGuard();
    kidsStart();
    wrapShow();
    resetGuard();
    diagAsync();
    trackView(nowView());
    setInterval(kidsGuard, 900);
    setTimeout(markAdvanced, 400);
    setTimeout(markAdvanced, 1400);
    setTimeout(markAdvanced, 2800);
    setTimeout(organizeMore, 900);
    setTimeout(organizeMore, 2200);
    setTimeout(function () { isolateMore(); organizeMore(); }, 3000);
    setTimeout(function () { isolateMore(); organizeMore(); }, 4500);
    setTimeout(function () { buildKidsCard(); }, 1600);
    if (KIDS.on) setTimeout(function () { go("kids"); }, 260);
    /* متابعة موضع القراءة لـ«آخر ٥ آيات» */
    setInterval(function () {
      if (document.visibilityState === "hidden") return;
      lastTrack();
    }, 1500);
  }

  /* للتجربة والتصوير من برّه */
  window.SX = {
    kids: function () { return KIDS; },
    kidsOpen: kidsOpen, kidsAskPin: kidsAskPin, kidsApply: kidsApply,
    kidsForgot: kidsForgot, kidsCard: buildKidsCard,
    report: reportOpen, reset: resetOpen, share: shareOpen, rate: rateOpen,
    reportText: reportText, diag: diagBlock,
    tasbih: function () { return TAS; }, last: function () { return LAST; },
    text: function (k, d) { return reportText(k, d); },
    organizeMore: organizeMore, moreRows: function () { return all("#view-more .morelist > button"); },
    markAdvanced: markAdvanced, closeSheet: closeSheet,
    guardFires: function () { return guardFires; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
