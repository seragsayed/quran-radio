/* ============================================================================
   badges.js — بند ١٤٧ (شارات إنجازات) + بند ١٦٤ (badge على أيقونة التطبيق)
   ----------------------------------------------------------------------------
   ملف مستقل. مفيش أي لمس لـ app.js: الجسر الوحيد window.QR
   (state / toast / showView).

   كل شارة مربوطة برقم مسجّل فعلًا في التطبيق، مفيش رقم مخترع:
     • الإحصائيات ....... S.stats.days (صفحات وآيات لكل يوم) + السلسلة
     • الورد ............ S.wird.days / S.wird.target
     • تحدي ٣٠ يوم ...... qr_s_chal.start + S.wird.days
     • الحفظ ............ qr_f_memo
     • الختمة ........... مجموع الصفحات ÷ ٦٠٤ (نفس حساب p26.js)
     • الأذكار .......... S.adhkar (عدّادات الصباح والمساء)

   الشارة الجديدة = توست واحد خفيف، مش مودال بيقاطع.
   الشارة المقفولة بتقول «3 من 7» مش قفل مبهم.
   الشارة اللي اتفتحت بتفضل مفتوحة (بتتخزن في qr_badges) حتى لو الإحصائيات اتصفّرت.

   ٢) badge على الأيقونة: navigator.setAppBadge / clearAppBadge.
      بيشتغل بس لو الإشعارات مسموحة، وبيتنضّف أول ما التطبيق يبقى في المقدمة.
      المتصفحات اللي مش داعمة (Safari/iOS القديم) بتعدّي من غير أي رسالة خطأ.
   ========================================================================== */
(function () {
  "use strict";

  var Q = window.QB = window.QB || { version: 1 };

  var K_BADGES = "qr_badges";
  var K_MEMO = "qr_f_memo";
  var K_CHAL = "qr_s_chal";
  var KHATMA_PAGES = 604;             /* نفس رقم p26.js */

  /* نفس أرقام ADHKAR في app.js — المعرّف وعدد التكرارات بس (النصوص هناك) */
  var ADH_ITEMS = {
    morning: [["m1", 1], ["m2", 1], ["m3", 1], ["m4", 3], ["m5", 3], ["m6", 3], ["m7", 7], ["m8", 100], ["m9", 100], ["m10", 10]],
    evening: [["e1", 1], ["e2", 1], ["e3", 1], ["e4", 3], ["e5", 3], ["e6", 3], ["e7", 7], ["e8", 100], ["e9", 100], ["e10", 10]]
  };

  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  /* ------------------------------ أدوات ------------------------------ */
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(m) { try { if (window.QR && QR.toast) QR.toast(m); } catch (e) { } }
  function go(v) { try { if (window.QR && QR.showView) QR.showView(v); } catch (e) { } }
  function read(k, dflt) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? dflt : v; }
    catch (e) { return dflt; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0); }
  function dayText(k) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k || ""));
    if (!m) return "";
    return parseInt(m[3], 10) + " " + (MONTHS[parseInt(m[2], 10) - 1] || "");
  }
  /* الأرقام لاتينية زي باقي التطبيق */
  function n2(v) { return String(Math.max(0, Math.round(+v || 0))); }

  /* ------------------------------ قراءة البيانات ------------------------------ */
  function appS() {
    try { var s = window.QR && QR.state ? QR.state() : null; return (s && s.S) || null; }
    catch (e) { return null; }
  }
  function statsDays() {
    var s = appS(), d = s && s.stats && s.stats.days;
    return (d && typeof d === "object") ? d : {};
  }
  function dayUsed(v) {
    if (!v || typeof v !== "object") return false;
    return !!((v.pages && v.pages.length) || (v.ayahs || 0));
  }
  function totalPages() {
    var m = statsDays(), t = 0;
    for (var k in m) { var v = m[k]; if (v && v.pages && v.pages.length) t += v.pages.length; }
    return t;
  }
  function totalAyahs() {
    var m = statsDays(), t = 0;
    for (var k in m) { var v = m[k]; if (v && v.ayahs) t += +v.ayahs || 0; }
    return t;
  }
  function daysRead() {
    var m = statsDays(), t = 0;
    for (var k in m) if (dayUsed(m[k])) t++;
    return t;
  }
  function streakNow() {
    var m = statsDays(), t = new Date(), n = 0, i;
    if (!dayUsed(m[dayKey(t)])) t = addDays(t, -1);
    for (i = 0; i < 400; i++) {
      if (!dayUsed(m[dayKey(t)])) break;
      n++;
      t = addDays(t, -1);
    }
    return n;
  }
  function wirdDays() {
    var s = appS(), d = s && s.wird && s.wird.days;
    return (d && typeof d === "object") ? d : {};
  }
  function wirdTarget() {
    var s = appS(), t = s && s.wird ? +s.wird.target : 0;
    return t > 0 ? t : 20;
  }
  function bestDayPages() {
    var m = statsDays(), best = 0;
    for (var k in m) {
      var v = m[k];
      var p = (v && v.pages && v.pages.length) ? v.pages.length : 0;
      if (p > best) best = p;
    }
    return best;
  }
  function memoCount() {
    var v = read(K_MEMO, {});
    return (v && typeof v === "object") ? Object.keys(v).length : 0;
  }
  /* أيام التحدي المكتملة = أيام الورد اللي وصلت الهدف جوه الـ30 يوم (نفس حساب social-extra) */
  function chalDone() {
    var c = read(K_CHAL, {}), start = (c && c.start) ? new Date(c.start + "T00:00:00") : null;
    if (!start || isNaN(start.getTime())) return 0;
    var days = wirdDays(), target = wirdTarget(), n = 0;
    for (var i = 0; i < 30; i++) {
      var k = dayKey(addDays(start, i));
      if ((+days[k] || 0) >= target) n++;
    }
    return n;
  }
  function adhCounts(period) {
    var s = appS(), ad = s && s.adhkar;
    if (!ad || ad.date !== dayKey()) return {};
    var c = ad[period];
    return (c && typeof c === "object") ? c : {};
  }
  function adhDone(period) {
    var c = adhCounts(period), n = 0;
    ADH_ITEMS[period].forEach(function (it) { if ((+c[it[0]] || 0) >= it[1]) n++; });
    return n;
  }
  /* أذكار اليوم كاملة: الصباح أو المساء */
  function adhBest() { return Math.max(adhDone("morning"), adhDone("evening")); }
  function adhPeriodNow() { return new Date().getHours() < 15 ? "morning" : "evening"; }
  function adhRemaining() {
    var p = adhPeriodNow(), c = adhCounts(p), n = 0;
    ADH_ITEMS[p].forEach(function (it) { if ((+c[it[0]] || 0) < it[1]) n++; });
    return n;
  }

  /* ------------------------------ الشارات ------------------------------ */
  var ICON = {
    book: '<path d="M4 5.6c3-1 6-1 8 .8 2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8-2-1.8-5-1.8-8-.8z"/><path d="M12 6.4v13.4"/>',
    sun: '<circle cx="12" cy="12" r="4.1"/><path d="M12 3.4v2.2M12 18.4v2.2M3.4 12h2.2M18.4 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18"/>',
    stack: '<path d="M12 3.8 3.4 8.2 12 12.6l8.6-4.4z"/><path d="M3.4 12.6 12 17l8.6-4.4"/><path d="M3.4 16.8 12 21.2l8.6-4.4"/>',
    seal: '<circle cx="12" cy="12" r="8.2"/><path d="M8.2 12.3l2.7 2.7 5-5.2"/>',
    flame: '<path d="M12 3.4c3.2 3.6 5.4 6.5 5.4 9.2a5.4 5.4 0 0 1-10.8 0c0-2.7 2.2-5.6 5.4-9.2z"/><path d="M12 17.4a2.4 2.4 0 0 1-2.4-2.4c0-1.2 1-2.4 2.4-3.8 1.4 1.4 2.4 2.6 2.4 3.8a2.4 2.4 0 0 1-2.4 2.4z"/>',
    star: '<path d="M12 3.4 13.9 9h5.7l-4.6 3.4 1.8 5.6L12 14.6 7.2 18l1.8-5.6L4.4 9h5.7z"/>',
    cal: '<path d="M5 6.4h14v13.2H5z"/><path d="M8.6 3.8v3.4M15.4 3.8v3.4M5 10.4h14"/><path d="M9.4 14.8l1.9 1.9 3.4-3.7"/>',
    mark: '<path d="M7 4.4h10v15.4l-5-3.6-5 3.6z"/>',
    target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1.1"/>',
    lines: '<path d="M4.6 7.2h14.8M4.6 12h14.8M4.6 16.8h9.6"/>',
    grid: '<path d="M4.8 4.8h6v6h-6zM13.2 4.8h6v6h-6zM4.8 13.2h6v6h-6zM13.2 13.2h6v6h-6z"/>',
    beads: '<path d="M12 2.8v2.2"/><circle cx="12" cy="8" r="2.1"/><circle cx="12" cy="13.4" r="2.1"/><circle cx="12" cy="18.8" r="2.1"/><path d="M9.9 21.6h4.2"/>'
  };

  /* g: 0 = الورد والقراءة · 1 = المواظبة · 2 = الحفظ والذكر */
  var BADGES = [
    { id: "first_page", g: 0, name: "أول صفحة", unit: "صفحة", goal: 1, icon: "book", val: totalPages },
    { id: "wird_day", g: 0, name: "ورد كامل", unit: "صفحة", goal: wirdTarget, icon: "sun", val: bestDayPages },
    { id: "pages_100", g: 0, name: "100 صفحة", unit: "صفحة", goal: 100, icon: "stack", val: totalPages },
    { id: "pages_300", g: 0, name: "300 صفحة", unit: "صفحة", goal: 300, icon: "grid", val: totalPages },
    { id: "ayahs_1000", g: 0, name: "1000 آية", unit: "آية", goal: 1000, icon: "lines", val: totalAyahs },
    { id: "khatma_1", g: 0, name: "أول ختمة", unit: "صفحة", goal: KHATMA_PAGES, icon: "seal", val: totalPages },
    { id: "streak_7", g: 1, name: "7 أيام مواظبة", unit: "يوم", goal: 7, icon: "flame", val: streakNow },
    { id: "streak_30", g: 1, name: "30 يوم", unit: "يوم", goal: 30, icon: "star", val: streakNow },
    { id: "chal_10", g: 1, name: "10 أيام من التحدي", unit: "يوم", goal: 10, icon: "cal", val: chalDone },
    { id: "memo_1", g: 2, name: "أول آية محفوظة", unit: "آية", goal: 1, icon: "mark", val: memoCount },
    { id: "memo_50", g: 2, name: "50 آية محفوظة", unit: "آية", goal: 50, icon: "target", val: memoCount },
    { id: "adh_day", g: 2, name: "أذكار اليوم كاملة", unit: "ذكر", goal: 10, icon: "beads", val: adhBest }
  ];
  var GROUPS = ["الورد والقراءة", "المواظبة", "الحفظ والذكر"];

  /* الحالة المخزّنة: { v:1, at:{id:dateKey}, seen:{id:1} } */
  function store() {
    var s = read(K_BADGES, null);
    if (!s || typeof s !== "object") s = {};
    if (!s.at || typeof s.at !== "object") s.at = {};
    if (!s.seen || typeof s.seen !== "object") s.seen = {};
    s.v = 1;
    return s;
  }
  function model() {
    var st = store();
    return BADGES.map(function (b) {
      var goal = Math.max(1, Math.round(typeof b.goal === "function" ? b.goal() : b.goal));
      var v = 0;
      try { v = +b.val() || 0; } catch (e) { v = 0; }
      return {
        b: b, goal: goal, v: v,
        reached: v >= goal,
        on: !!st.at[b.id] || v >= goal,
        at: st.at[b.id] || ""
      };
    });
  }

  /* ------------------------------ الشاشة ------------------------------ */
  var CHEV = '<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';

  function buildView() {
    if ($("view-badges")) return $("view-badges");
    var wrap = document.querySelector(".wrap");
    if (!wrap) return null;
    var v = el("div", "view");
    v.id = "view-badges";
    v.innerHTML =
      '<div class="vhead"><button class="vback" id="bgBack" aria-label="رجوع">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<b>الشارات</b><span class="vsp"></span></div>' +
      '<div class="bg-hero">' +
      '<div class="bg-hero-top"><b id="bgOn">0 من 0</b><span>شارة مفتوحة</span></div>' +
      '<div class="bg-bar"><i id="bgBar"></i></div>' +
      '<p class="bg-hero-foot" id="bgFoot">—</p>' +
      '</div>' +
      GROUPS.map(function (t, i) {
        return '<div class="secttl">' + esc(t) + '</div><div class="bg-grid" data-bg-g="' + i + '"></div>';
      }).join("") +
      '<div class="bg-note"><b>كل شارة من رقمك إنت.</b> الأرقام دي هي نفسها اللي في «إحصائيات القراءة»، وورد اليوم، وتحدي 30 يوم، والمحفوظ، والأذكار. المقفولة بتقولك فاضل كام، ومفيش زرار تفعيل.</div>';
    wrap.appendChild(v);
    var back = $("bgBack");
    if (back) back.addEventListener("click", function () { go("more"); });
    return v;
  }

  function cardHTML(m) {
    var b = m.b;
    var prog = m.on
      ? (m.at ? ("اتفتحت " + dayText(m.at)) : "اتفتحت")
      : (n2(Math.min(m.v, m.goal)) + " من " + n2(m.goal) + " " + b.unit);
    var pct = m.on ? 100 : Math.min(100, Math.round(m.v / m.goal * 100));
    return '<div class="bg-card' + (m.on ? " on" : "") + '">' +
      '<span class="bg-medal"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[b.icon] || ICON.star) + '</svg></span>' +
      '<b class="bg-name">' + esc(b.name) + '</b>' +
      '<span class="bg-prog">' + esc(prog) + '</span>' +
      '<span class="bg-mini"><i style="width:' + pct + '%"></i></span>' +
      '</div>';
  }

  function render() {
    var v = buildView();
    if (!v) return;
    var m = model();
    var on = m.filter(function (x) { return x.on; }).length;
    if ($("bgOn")) $("bgOn").textContent = n2(on) + " من " + n2(m.length);
    if ($("bgBar")) $("bgBar").style.width = Math.round(on / m.length * 100) + "%";
    if ($("bgFoot")) {
      $("bgFoot").textContent = on === m.length
        ? "كل الشارات مفتوحة. اللي جاي أرقام أكبر، مش شارات أكتر."
        : (on === 0
          ? "لسه مفيش شارة. أول صفحة في المصحف بتفتح أول واحدة."
          : "فاضل " + n2(m.length - on) + (m.length - on >= 3 && m.length - on <= 10 ? " شارات" : " شارة") + ". كل واحدة مكتوب جنبها فاضل كام.");
    }
    GROUPS.forEach(function (t, gi) {
      var host = v.querySelector('[data-bg-g="' + gi + '"]');
      if (!host) return;
      host.innerHTML = m.filter(function (x) { return x.b.g === gi; }).map(cardHTML).join("");
    });
    var en = $("bgEntryN");
    if (en) en.textContent = n2(on) + " من " + n2(m.length);
  }

  /* ------------------------------ التوست ------------------------------ */
  function checkNotify(silent) {
    var st = store(), m = model(), fresh = [];
    m.forEach(function (x) {
      if (x.reached && !st.at[x.b.id]) { st.at[x.b.id] = dayKey(); fresh.push(x.b); }
    });
    if (!fresh.length) { write(K_BADGES, st); return; }
    write(K_BADGES, st);
    render();
    if (silent) return;
    if (fresh.length === 1) toast("شارة جديدة: " + fresh[0].name);
    else toast(n2(fresh.length) + " شارات جديدة — من «المزيد» ← الشارات");
  }

  /* ------------------------------ المداخل ------------------------------ */
  function mountEntries() {
    /* سطر في «المزيد» */
    var list = document.querySelector("#view-more .morelist");
    if (list && !list.querySelector('[data-sgo="badges"]')) {
      var b = el("button");
      b.type = "button";
      b.setAttribute("data-sgo", "badges");
      b.innerHTML = "الشارات" + CHEV;
      b.addEventListener("click", function () { open(); });
      var settings = list.querySelector('[data-view="settings"]');
      if (settings) list.insertBefore(b, settings); else list.appendChild(b);
    }
    /* زرار في كارت الإحصائيات */
    var foot = $("statFoot");
    var card = foot && foot.closest ? foot.closest(".card") : null;
    if (card && !$("bgEntry")) {
      var btn = el("button", "bg-entry");
      btn.id = "bgEntry";
      btn.type = "button";
      btn.setAttribute("aria-label", "شاراتي");
      btn.innerHTML = "<span>شاراتي</span><b id=\"bgEntryN\">—</b>" +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
      btn.addEventListener("click", function () { open(); });
      card.appendChild(btn);
    }
  }

  function open() {
    render();
    go("badges");
    checkNotify(true);
    render();
  }

  /* ======================================================================
     ٢) badge على أيقونة التطبيق — عدد الأذكار المتبقية في الفترة الحالية
     ----------------------------------------------------------------------
     ليه ده مش «الصلاة الجاية»: رقم الصلاة الجاية لازم يتغيّر كل دقيقة،
     ومش واضح هو ساعات ولا دقايق. الأذكار رقم بيقل لما تخلّص ذكر، وبيوصل
     صفر لما تخلص، فالأيقونة بتنضف لوحدها من غير أي كود زيادة.
     ====================================================================== */
  function badgeApi() {
    return !!(navigator && typeof navigator.setAppBadge === "function" && typeof navigator.clearAppBadge === "function");
  }
  function notifAllowed() {
    try { return ("Notification" in window) && Notification.permission === "granted"; }
    catch (e) { return false; }
  }
  function setBadge(n) {
    if (!badgeApi()) return;
    try { var p = navigator.setAppBadge(n); if (p && p.catch) p.catch(function () { }); } catch (e) { }
  }
  function clearBadge() {
    if (!badgeApi()) return;
    try { var p = navigator.clearAppBadge(); if (p && p.catch) p.catch(function () { }); } catch (e) { }
  }
  function syncAppBadge() {
    if (!badgeApi()) return;                 /* مش مدعوم: مفيش رسالة خطأ، مفيش أي حاجة */
    if (!notifAllowed()) { clearBadge(); return; }   /* الإشعارات مرفوضة/متسألتش: مفيش badge */
    if (!document.hidden) { clearBadge(); return; }  /* التطبيق في المقدمة: المستخدم شايف كل حاجة */
    var n = adhRemaining();
    if (n > 0) setBadge(n); else clearBadge();
  }

  /* رقم الزرار في كارت الإحصائيات بيتحدّث مع أي تغيير في الأرقام */
  function watchStats() {
    if (!window.MutationObserver) return;
    var busy = false, ids = ["statPagesToday", "statPagesTotal", "statAyahs", "statStreak"];
    var tick = function () {
      if (busy) return;
      busy = true;
      setTimeout(function () { busy = false; var en = $("bgEntryN"); if (en) { var m = model(); en.textContent = n2(m.filter(function (x) { return x.on; }).length) + " من " + n2(m.length); } }, 80);
    };
    var mo = new MutationObserver(tick);
    ids.forEach(function (id) { var n = $(id); if (n) mo.observe(n, { childList: true, characterData: true, subtree: true }); });
  }

  /* ------------------------------ التشغيل ------------------------------ */
  function init() {
    buildView();
    mountEntries();
    render();
    watchStats();
    document.addEventListener("visibilitychange", function () {
      syncAppBadge();
      if (!document.hidden) { checkNotify(); render(); }
    });
    setTimeout(function () { checkNotify(); }, 1600);
    setTimeout(function () { mountEntries(); render(); syncAppBadge(); }, 2200);
  }

  Q.open = open;
  Q.render = render;
  Q.check = checkNotify;
  Q.syncAppBadge = syncAppBadge;
  Q.remaining = adhRemaining;
  Q.model = model;
  Q.BADGES = BADGES;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
