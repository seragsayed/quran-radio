/* ============================================================================
   whatsnew.js — نظام «إيه الجديد» + «آخر التحديثات» لتطبيق إذاعة القرآن الكريم
   ----------------------------------------------------------------------------
   ملف مستقل بالكامل. مفيش أي تعديل في أي ملف شغّال:
     • شاشة «إيه الجديد» بتظهر مرة واحدة بعد كل تحديث كبير، بعد تحميل الصفحة.
     • كارت «آخر تحديث» في الإعدادات (رقم النسخة + تاريخ النشر).
     • زرار «راجع التحديثات» في «حول التطبيق» بيفتح آخر 8 تحديثات، سطر لكل واحد.

   المطلوب وقت النشر (سطرين في index.html + سطر في sw.js):
     <link rel="stylesheet" href="./whatsnew.css?v=1">            (في <head>)
     <script src="./whatsnew.js?v=1"></script>                    (آخر <body>)
     "./whatsnew.js", "./whatsnew.css",                            (في SHELL في sw.js)

   كل تحديث جديد: غيّر VERSION و RELEASED تحت، وزوّد سطر في أول LOG،
   وحدّث NEW.items لو التحديث كبير (big: true).

   أرقام لاتينية · RTL · صفر اعتماد على مكتبات.
   ============================================================================ */
(function () {
  "use strict";

  /* ======================== ١) بيانات النسخة ======================== */
  var VERSION = "179";              /* رقم النسخة الحالية (زي sw.js CACHE) */
  var RELEASED = "2026-12-26";      /* تاريخ النشر */

  /* مصدر واحد للحقيقة لرقم النسخة: أي حاجة في التطبيق تقرأ ده.
     رقم app.js?v= رقم داخلي للـreload ومش بيتعرض للمستخدم. */
  window.QR_VERSION = VERSION;

  /* اللي بيتعرض في شاشة «إيه الجديد» — نسخة كبيرة بس */
  var NEW = {
    big: true,
    items: [
      "شارات إنجازات موحّدة: ١٢ شارة في ٣ مجموعات، من غير أي شارة مكرّرة.",
      "التطبيق بقى أخف: تحميل تدريجي للصور وWebP، والصفحات بتفتح أسرع.",
      "المسابقة التفاعلية وقوائم التشغيل: جاوب وكمّل من حيث ما وقفت.",
      "سيرة النبي ﷺ ودروس التجويد بقت في «المزيد».",
      "كل زرار وشريحة مساحة لمسها ٤٤px على الأقل — أسهل في الاستخدام بإيد واحدة.",
      "البحث بقى فيه حالة فاضية تقولك تكتب إيه، واقتراحات جاهزة تدوس عليها فتبحث على طول."
    ]
  };

  /* آخر التحديثات — الأحدث الأول. تاريخ واحد لكل يوم، وسطر لكل تغيير. */
  var LOG = [
    {
      d: "2026-12-26", v: "178", items: [
        "المصحف: تلوين التجويد ودليل ألوانه، وتفسير مسموع بصوت الجهاز، وترجمة إنجليزية، ووقفات، ووضع قراءة ليلي.",
        "أدوات العبادة: الصيام والقيام والدعاء والزكاة والمواريث، وأذكار الحج والعمرة.",
        "القبلة بكاميرا الهاتف، وعدّاد مباشر للصلاة الجاية.",
        "إعدادات أعمق: وضع بسيط، تخصيص الرئيسية، تنزيل التلاوات، ونسخة احتياطية.",
        "الشارات: ١٢ شارة في ٣ مجموعات، وكل شارة من رقمك إنت، ومن غير شارات مكرّرة.",
        "تحميل تدريجي للصور وWebP: الصفحات بتحمّل الصور اللي بتشوفها بس.",
        "المسابقة التفاعلية وقوائم التشغيل.",
        "سيرة النبي ﷺ ودروس التجويد في «المزيد».",
        "كل الأزرار والشرائح مساحة لمسها ٤٤px على الأقل، ومفيش نص متقطع على شاشة ٣٢٠px.",
        "preload للخط وخلفية الهيرو — أول ثانيتين بقوا أسرع.",
        "البحث: حالة فاضية باقتراحات جاهزة (الكهف · ياسين · أذكار الصباح · الحصري).",
        "دروس التجويد: «افتح في المصحف» بقى يوديك للآية نفسها ويعلّمها، مش لأول السورة.",
        "أدوات المصحف العميقة بقت شريحة جوه شريط الأدوات — مفيش حاجة بتغطي كلام المصحف.",
        "عناوين «سيرة النبي» و«درس تجويد»: العدد بقى نص جانب العنوان (٧ مراحل · ٦ أقسام) مش شكل زرار.",
        "نص الشارات الفاضية اتظبط: «أول صفحة في المصحف هتفتح أول شارة».",
        "تظليل الآية بقى على الآية كلها — كل سطر فيه جزء منها — ويفضل عليها لو قلبت ورجعت.",
        "كل أرقام الواجهة بقت عربي-هندي (التاريخ والعدادات والشارات والمسابقة)؛ رقم النسخة بس لاتيني.",
        "عدّاد الآيات بقى بيتزوّد لما تفتح صفحة من المصحف (مرة واحدة لكل صفحة في اليوم) — قبل كده كان بيفضل صفر.",
        "كروت الشارات: الأرقام كبرت لـ١٤px والشرائط بقت أتخن — الصفر بقى يتقري دايرة مش نقطة.",
        "تكرار في مشغل المصحف: مرة · ٣ · ٥ · آية مستمرة · السورة كلها، وبيتحفظ مع آخر موضع.",
        "«قارن قارئين (أ/ب)»: نفس الآية بصوت قارئين بالتبادل، من غير ما تسيب الشاشة.",
        "اختصارات كيبورد للويب (مسافة · ← → · + − · F · M · Esc) وشاشة مساعدة من الإعدادات."
      ]
    },
    {
      d: "2026-12-25", items: [
        "مشغّل صوت جديد: تلاوات كاملة، مؤقت نوم، سرعات، ومقارنة قراء.",
        "المصحف بشكل المصحف المطبوع: تقليب تفاعلي والتفسير الميسر كامل."
      ]
    },
    {
      d: "2026-12-24", items: [
        "الرئيسية الجديدة: «ستسمعون الآن»، شريط المواقيت، وقصص الأنبياء بصوتها."
      ]
    }
  ];

  function logCount() {
    var n = 0;
    for (var i = 0; i < LOG.length; i++) n += LOG[i].items.length;
    return n;
  }

  var K_SEEN = "qr_wn_seen";        /* آخر نسخة اتفرج عليها */

  /* ======================== ٢) أدوات ======================== */
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function $(id) { return document.getElementById(id); }

  /* 2026-12-26 → 26 ديسمبر 2026 (أرقام لاتينية) */
  function dateAr(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    var mo = MONTHS[parseInt(m[2], 10) - 1] || "";
    return parseInt(m[3], 10) + " " + mo + " " + m[1];
  }

  function readSeen() {
    try { return localStorage.getItem(K_SEEN) || ""; } catch (e) { return VERSION; }
  }
  function markSeen() {
    try { localStorage.setItem(K_SEEN, VERSION); } catch (e) { }
  }

  /* ======================== ٣) شاشة «إيه الجديد» ======================== */
  var back = null;

  /* v213: أرقام عربي-هندية للشاشة دي (تاريخ وعدد التحديثات) */
  function toArD(x) {
    return String(x).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); });
  }
  function dateArA(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    var mo = MONTHS[parseInt(m[2], 10) - 1] || "";
    return toArD(parseInt(m[3], 10)) + " " + mo + " " + toArD(m[1]);
  }

  function buildOverlay() {
    if (back) return back;
    back = el("div", "wn2-back");
    back.id = "wnBack";
    back.setAttribute("role", "dialog");
    back.setAttribute("aria-modal", "true");
    back.setAttribute("aria-labelledby", "wn2Title");

    var scr = el("div", "wn2-screen");

    /* ---- الهيدر: صف الهوية + شارة النسخة، ثم العنوان وزرار الإغلاق ---- */
    var head = el("div", "wn2-head");
    var idRow = el("div", "wn2-id");
    var idt = el("span", "wn2-idt");
    idt.appendChild(el("i", "wn2-dia"));
    idt.appendChild(document.createTextNode("إذاعة القرآن الكريم"));
    idRow.appendChild(idt);
    idRow.appendChild(el("span", "wn2-vb", "النسخة " + toArD(VERSION)));
    head.appendChild(idRow);

    var trow = el("div", "wn2-trow");
    var tb = el("div", "wn2-tb");
    var t = el("div", "wn2-title", "إيه الجديد");
    t.id = "wn2Title";
    tb.appendChild(t);
    tb.appendChild(el("div", "wn2-sub", "آخر " + toArD(Math.min(3, LOG.length)) + " تحديثات، الأحدث الأول"));
    trow.appendChild(tb);
    var x = el("button", "wn2-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", closeOverlay);
    trow.appendChild(x);
    head.appendChild(trow);
    scr.appendChild(head);

    /* ---- اللستة: آخر ٣ إصدارات ككروت، الأحدث الأول ---- */
    var list = el("div", "wn2-list");
    LOG.slice(0, 3).forEach(function (g, i) {
      var card = el("div", "wn2-card" + (i === 0 ? " fresh" : ""));
      var meta = el("div", "wn2-meta");
      var vv = g.v || (i === 0 ? VERSION : null);
      if (vv) meta.appendChild(el("span", "wn2-mver", "v" + vv));
      meta.appendChild(el("span", "wn2-mdate", dateArA(g.d)));
      if (i === 0) {
        var nb = el("span", "wn2-new");
        nb.appendChild(el("i"));
        nb.appendChild(document.createTextNode("جديد"));
        meta.appendChild(nb);
      }
      card.appendChild(meta);
      var ul = el("ul");
      (g.items || []).slice(0, 5).forEach(function (s) { ul.appendChild(el("li", null, s)); });
      card.appendChild(ul);
      list.appendChild(card);
    });
    scr.appendChild(list);

    /* ---- الفوتر الثابت ---- */
    var foot = el("div", "wn2-foot");
    var ok = el("button", "wn2-ok", "تمام");
    ok.type = "button";
    ok.addEventListener("click", closeOverlay);
    foot.appendChild(ok);
    var all = el("button", "wn2-link", "كل التحديثات");
    all.type = "button";
    all.addEventListener("click", function () { closeOverlay(); openLog(); });
    foot.appendChild(all);
    scr.appendChild(foot);

    back.appendChild(scr);
    return back;
  }

  function openOverlay() {
    var b = buildOverlay();
    if (!b.parentNode) document.body.appendChild(b);
    b.hidden = false;
    markSeen();
    try {
      var ok = b.querySelector(".wn2-ok");
      if (ok && ok.focus) ok.focus({ preventScroll: true });
    } catch (e) { }
  }

  function closeOverlay() {
    if (!back) return;
    back.hidden = true;
  }

  function isOpen() { return !!back && !back.hidden; }

  /* ======================== ٤) شيت «آخر التحديثات» ======================== */
  var sheet = null;

  function buildSheet() {
    if (sheet) return sheet;
    sheet = el("div", "wn-sheet");
    sheet.id = "wnSheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", "wnLogTitle");

    var box = el("div", "wn-sheetbox");

    var hd = el("div", "wn-sheethd");
    var t = el("b", null, "آخر التحديثات");
    t.id = "wnLogTitle";
    hd.appendChild(t);
    var x = el("button", "wn-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", closeLog);
    hd.appendChild(x);
    box.appendChild(hd);

    var list = el("div", "wn-log");
    LOG.forEach(function (g) {
      var group = el("div", "wn-group");
      group.appendChild(el("div", "wn-gdate", dateAr(g.d)));
      g.items.forEach(function (t) {
        group.appendChild(el("div", "wn-gitem", t));
      });
      list.appendChild(group);
    });
    box.appendChild(list);

    box.appendChild(el("div", "wn-foot", "النسخة الحالية v" + VERSION + " · " + dateAr(RELEASED)));

    sheet.appendChild(box);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) closeLog(); });
    return sheet;
  }

  function openLog() {
    var s = buildSheet();
    if (!s.parentNode) document.body.appendChild(s);
    s.hidden = false;
  }

  function closeLog() {
    if (sheet) sheet.hidden = true;
  }

  /* ======================== ٥) الإعدادات: كارت «آخر تحديث» ======================== */
  function buildSettingsCard() {
    var c = el("div", "card");
    c.id = "wnCard";
    /* عشان settings-hub يحطّه في قسم «حول» بدل ما يبعزقه في «البيانات» */
    c.setAttribute("data-sh-sec", "about");

    var head = el("div", "shead");
    head.appendChild(el("div", "stitle", "آخر تحديث"));
    head.appendChild(el("div", "smeta", "v" + VERSION));
    c.appendChild(head);

    var r1 = el("div", "srow2");
    r1.appendChild(el("label", null, "النسخة"));
    r1.appendChild(el("b", "wn-srowval", "v" + VERSION));
    c.appendChild(r1);

    var r2 = el("div", "srow2");
    r2.appendChild(el("label", null, "تاريخ النشر"));
    r2.appendChild(el("b", "wn-srowval", dateAr(RELEASED)));
    c.appendChild(r2);

    var btn = el("button", "btn", "راجع التحديثات");
    btn.type = "button";
    btn.id = "wnLogBtn";
    btn.addEventListener("click", openLog);
    c.appendChild(btn);

    return c;
  }

  function injectSettings() {
    var view = $("view-settings");
    if (!view || $("wnCard")) return;
    var card = buildSettingsCard();
    var about = $("shAboutCard");
    var foot = view.querySelector("footer");
    if (about && about.parentNode === view) view.insertBefore(card, about.nextSibling);
    else if (foot && foot.parentNode === view) view.insertBefore(card, foot);
    else view.appendChild(card);
  }

  /* ======================== ٦) «حول»: زرار «راجع التحديثات» ======================== */
  function injectAbout() {
    /* زرار «راجع التحديثات» بقى في about.js بس — واحد مش اتنين */
    return;
    var view = $("view-about");
    if (!view || view.querySelector("#wnAboutCard")) return;
    var body = view.querySelector(".vhead") ? view.querySelector(".vhead").parentNode : view;

    var card = el("div", "card");
    card.id = "wnAboutCard";
    var head = el("div", "shead");
    head.appendChild(el("div", "stitle", "التحديثات"));
    head.appendChild(el("div", "smeta", "v" + VERSION));
    card.appendChild(head);

    var btn = el("button", "btn", "راجع التحديثات");
    btn.type = "button";
    btn.id = "wnAboutBtn";
    btn.addEventListener("click", openLog);
    card.appendChild(btn);

    card.appendChild(el("div", "noterow", "آخر " + logCount() + " تحديثات، الأحدث الأول."));

    /* آخر كارت في الصفحة — بعد «شارك التطبيق» */
    body.appendChild(card);
  }

  /* ======================== ٧) رقم النسخة في «حول» والإعدادات ========================
     app.js?v=111 رقم داخلي للـreload ومش معناه حاجة للمستخدم —
     بنستبدله في العُقد النصية اللي فيها الرقم لوحده (111 أو v111) بـv158. */
  function appInternalVersion() {
    var ss = document.getElementsByTagName("script");
    for (var i = 0; i < ss.length; i++) {
      var m = String(ss[i].getAttribute("src") || "").match(/app\.js\?v=(\d+)/);
      if (m) return m[1];
    }
    return "";
  }

  function syncVersionLabels() {
    var old = appInternalVersion();
    if (!old || old === VERSION) return;
    var hosts = ["view-about", "shAboutCard"];
    hosts.forEach(function (id) {
      var root = $(id);
      if (!root || !document.createTreeWalker) return;
      var w = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */, null, false);
      var n;
      while ((n = w.nextNode())) {
        var t = (n.nodeValue || "").trim();
        if (t === old) n.nodeValue = (n.nodeValue || "").replace(old, VERSION);
        else if (t === "v" + old) n.nodeValue = (n.nodeValue || "").replace("v" + old, "v" + VERSION);
      }
    });
  }

  /* ======================== ٨) التشغيل ======================== */
  function injectAll() {
    try { injectSettings(); } catch (e) { }
    try { injectAbout(); } catch (e) { }
    try { syncVersionLabels(); } catch (e) { }
  }

  /* لو الإعدادات/حول اتبنوا بعدنا (settings-extra + settings-hub)، بنعيد المحاولة */
  function watch() {
    var n = 0;
    var t = setInterval(function () {
      n++;
      injectAll();
      if (n > 40) clearInterval(t);
    }, 500);
    /* وبعد أي ضغطة تنقّل، عشان لو صفحة اتبنت من جديد */
    document.addEventListener("click", function () {
      setTimeout(injectAll, 350);
    }, true);
  }

  function boot() {
    injectAll();
    watch();

    /* الشاشة بعد تحميل الصفحة، وبعد ما الـsplash يمشي — مش قبله */
    setTimeout(function () {
      if (readSeen() === VERSION) return;
      var tries = 0;
      (function waitSplash() {
        if (isOpen()) return;
        var sp = $("splash");
        if (sp && tries < 20) { tries++; setTimeout(waitSplash, 250); return; }
        openOverlay();
      })();
    }, 700);
  }

  /* Esc يقفل أي طبقة مفتوحة */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.keyCode !== 27) return;
    if (sheet && !sheet.hidden) { closeLog(); return; }
    if (isOpen()) closeOverlay();
  });

  if (document.readyState === "complete") setTimeout(boot, 0);
  else window.addEventListener("load", boot);

  /* للتجربة والتصوير من برّه */
  window.WN = {
    version: VERSION, released: RELEASED, log: LOG,
    open: openOverlay, close: closeOverlay,
    openLog: openLog, closeLog: closeLog,
    reset: function () { try { localStorage.removeItem(K_SEEN); } catch (e) { } },
    inject: injectAll
  };
})();
