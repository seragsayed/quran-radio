/* ============================================================================
   p26.js — المسار ٢٦: الأذكار والمواقيت
   ١) أذكار الحج والعمرة      → تبويب جوه شاشة الأذكار (نفس بنية adhkar-extra)
   ٢) أذكار الطعام والنوم     → نفس التبويبات
   ٣) أذكار السفر             → نفس التبويبات
   ٤) مواقيت الجمع            → كارت جديد جوه شاشة «الراديو» جنب مواقيت الصلاة
   ٥) دعاء ختم القرآن         → تبويب، مربوط بالورد وإحصائيات القراءة

   قواعد الملف:
   - مفيش لمس لأي ملف تاني. الجسر الوحيد window.QR (state / toast / showView).
   - مفيش نص ديني مكتوب هنا: كل النصوص من p26-data.js المتحقَّق منها.
   - أرقام لاتينية (0-9) في كل الواجهة.
   - شاشة الأذكار «ورق كريمي» في الوضعين، فكل ألوانها مكتوبة صريحة ومقيسة.
   ========================================================================== */
(function () {
  "use strict";

  var D = window.P26_DATA || {};
  var Q = window.Q26 = window.Q26 || {};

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
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function apiDate(d) {
    return pad(d.getDate()) + "-" + pad(d.getMonth() + 1) + "-" + d.getFullYear();
  }
  function read(k, dflt) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? dflt : v; }
    catch (e) { return dflt; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(m) { try { if (window.QR && QR.toast) QR.toast(m); } catch (e) { } }
  function showView(v) { try { if (window.QR && QR.showView) QR.showView(v); } catch (e) { } }
  function appState() {
    try { var s = window.QR && QR.state ? QR.state() : null; return s && s.S ? s.S : null; }
    catch (e) { return null; }
  }

  /* ======================= ١–٣) تبويبات الأذكار ======================= */
  var TABS = [
    { k: "hajj", n: "حج وعمرة", d: "أذكار المناسك: التلبية، الطواف، الصفا والمروة، ورمي الجمار." },
    { k: "food", n: "طعام ونوم", d: "قبل الأكل وبعده، وقبل النوم والاستيقاظ." },
    { k: "travel", n: "سفر", d: "دعاء السفر والركوب، والنزول في الطريق، ودخول البلد، والرجوع." },
    { k: "khatm", n: "ختم القرآن", d: "دعاء ختم القرآن، ومتابعة وردك وختمتك." }
  ];

  var tabNow = "hajj";
  var mineOn = false;

  function tabsHTML() {
    return '<div class="p26-tabs" role="tablist">' + TABS.map(function (t) {
      return '<button type="button" class="p26-tab' + (t.k === tabNow ? " on" : "") +
        '" role="tab" data-tab="' + t.k + '" aria-selected="' + (t.k === tabNow) + '">' + esc(t.n) + "</button>";
    }).join("") + "</div>";
  }

  function dhikrCard(it) {
    return '<div class="p26-card">' +
      '<p class="p26-t">' + esc(it.t) + "</p>" +
      (it.rep ? '<div class="p26-rep">' + esc(it.rep) + "</div>" : "") +
      '<div class="p26-src">' + esc(it.src) + "</div>" +
      "</div>";
  }

  function listHTML(k) {
    var t = TABS.filter(function (x) { return x.k === k; })[0] || TABS[0];
    var items = D[k] || [];
    return '<div class="p26-hd">' + esc(t.d) + "</div>" + items.map(dhikrCard).join("");
  }

  function wirdToday() {
    var s = appState();
    var days = s && s.wird && s.wird.days ? s.wird.days : {};
    var n = Number(days[dayKey()] || 0);
    var target = Number((s && s.wird && s.wird.target) || 20);
    if (!(target > 0)) target = 20;
    return { n: n, target: target };
  }
  function pagesTotal() {
    var s = appState();
    var days = s && s.stats && s.stats.days ? s.stats.days : {};
    var tot = 0;
    for (var k in days) {
      var v = days[k];
      if (v && v.pages && v.pages.length) tot += v.pages.length;
    }
    return tot;
  }

  function khatmHTML() {
    var K = D.khatm || { duas: [] };
    var w = wirdToday();
    var tot = pagesTotal();
    var full = Math.floor(tot / 604), cur = tot % 604;
    var pct = Math.min(100, Math.round(cur / 604 * 100));
    var wpct = Math.min(100, Math.round(w.n / w.target * 100));

    return '<div class="p26-hd">' + esc((TABS[3] || {}).d || "") + "</div>" +

      '<div class="p26-card p26-kcard">' +
        '<div class="p26-krow"><span class="p26-klb">ورد النهاردة</span>' +
          '<b class="p26-kv">' + w.n + " من " + w.target + " صفحة</b></div>" +
        '<div class="p26-bar"><i style="width:' + wpct + '%"></i></div>' +
        '<div class="p26-krow"><span class="p26-klb">الختمة الحالية</span>' +
          '<b class="p26-kv">' + cur + " من 604 صفحة</b></div>" +
        '<div class="p26-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="p26-kfoot">' + (full ? "خلصت " + full + " ختمة كاملة. " : "") +
          "الصفحات دي محسوبة من قراءتك في المصحف (" + tot + " صفحة إجمالًا).</div>" +
        '<div class="p26-kbtns">' +
          '<button type="button" class="p26-btn" id="p26GoQuran">افتح المصحف</button>' +
          '<button type="button" class="p26-btn ghost" id="p26GoWird">افتح الورد</button>' +
        "</div>" +
      "</div>" +

      '<div class="p26-note"><b>ملاحظة:</b> ' + esc(K.note || "") +
        '<span class="p26-note-src">' + esc(K.noteSrc || "") + "</span></div>" +

      (K.duas || []).map(function (d) {
        return '<div class="p26-card">' +
          '<p class="p26-t">' + esc(d.t) + "</p>" +
          '<div class="p26-src">' + esc(d.src) + "</div>" +
          "</div>";
      }).join("");
  }

  function wireKhatm() {
    var q = $("p26GoQuran"), w = $("p26GoWird");
    if (q) q.addEventListener("click", function () { showView("quran"); });
    if (w) w.addEventListener("click", function () {
      showView("radio");
      setTimeout(function () {
        var c = $("wirdCount");
        var card = c && c.closest ? c.closest(".card") : null;
        if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 120);
    });
  }

  function renderTab(k) {
    tabNow = k;
    var host = $("p26Body");
    if (!host) return;
    var tabs = document.querySelectorAll("#p26Wrap .p26-tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-tab") === k;
      tabs[i].classList.toggle("on", on);
      tabs[i].setAttribute("aria-selected", on ? "true" : "false");
    }
    host.innerHTML = (k === "khatm") ? khatmHTML() : listHTML(k);
    if (k === "khatm") wireKhatm();
  }

  function setMine(on) {
    var view = $("view-adhkar");
    if (!view) return;
    mineOn = !!on;
    view.classList.toggle("p26-on", mineOn);
    /* مفيش أي كتابة في شيب الهيدر: عنوان القسم جوه اللوحة بس،
       والشيب بيتخبى وهو مفتوح عشان مفيش تكرار على الشاشة. */
    var btns = view.querySelectorAll(".seg button");
    for (var i = 0; i < btns.length && mineOn; i++) btns[i].classList.remove("on");
    if (mineOn) renderTab(tabNow);
  }

  function markHidden(view, wrap) {
    var cards = view.querySelectorAll(".card");
    for (var i = 0; i < cards.length; i++) {
      if (!wrap.contains(cards[i])) cards[i].classList.add("p26-hide");
    }
    ["adhkarList", "pxPostWrap", "p26Portal", "adhkarChip"].forEach(function (id) {
      var n = $(id);
      if (n) n.classList.add("p26-hide");
    });
  }

  function mountAdhkar() {
    var view = $("view-adhkar");
    if (!view || $("p26Wrap")) return;
    var seg = view.querySelector(".seg");
    var list = $("adhkarList");
    if (!seg || !list) return;

    /* مدخل «أذكار أخرى» تحت الشريط: الشريط عنده 3 أزرار بالفعل،
       والرابع كان بيتقص في الشاشات الصغيرة، فبقى كارت مستقل. */
    var portal = el("button");
    portal.id = "p26Portal";
    portal.type = "button";
    portal.className = "p26-portal";
    portal.innerHTML = '<span class="p26-portal-x">' +
        '<span class="p26-portal-t">أذكار أخرى</span>' +
        '<span class="p26-portal-s">حج وعمرة · طعام ونوم · سفر · ختم القرآن</span>' +
      "</span>" +
      '<span class="p26-portal-c" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></span>';
    portal.addEventListener("click", function () { setMine(true); });
    seg.parentNode.insertBefore(portal, seg.nextSibling);

    var wrap = el("div");
    wrap.id = "p26Wrap";
    wrap.innerHTML =
      '<div class="p26-top">' +
        '<button type="button" class="p26-back" id="p26Back">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
          '<span>الأذكار</span>' +
        "</button>" +
        '<span class="p26-top-t">أذكار أخرى</span>' +
      "</div>" +
      tabsHTML() + '<div id="p26Body"></div>';
    view.appendChild(wrap);

    $("p26Back").addEventListener("click", function () { setMine(false); });

    wrap.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(".p26-tab") : null;
      if (t) { renderTab(t.getAttribute("data-tab")); }
    });

    markHidden(view, wrap);
    renderTab(tabNow);
  }

  /* ======================= ٤) مواقيت الجمع ======================= */
  var JK = "qr26_jumu_set";
  var jumuAt = null;      /* Date لصلاة الجمعة الجاية */
  var jumuStr = "";       /* "12:14" */

  function jumuSettings() {
    var s = read(JK, null);
    if (!s || typeof s !== "object") s = { on: true, min: 30, fired: "" };
    if (typeof s.on !== "boolean") s.on = true;
    if (!(Number(s.min) > 0)) s.min = 30;
    if (typeof s.fired !== "string") s.fired = "";
    return s;
  }

  function cityInfo() {
    var s = appState();
    var id = s && s.settings ? s.settings.city : "benisuef";
    var list = D.cities || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || { id: "benisuef", name: "بني سويف", lat: 29.0661, lon: 31.0994 };
  }
  function methodId() {
    var s = appState();
    var m = s && s.settings ? Number(s.settings.method) : 5;
    return m || 5;
  }
  function methodName(m) { return (D.methods || {})[String(m)] || "طريقة الحساب المختارة"; }

  /* جمعة الأسبوع الجاي (أو النهاردة لو لسه ما عدّتش) */
  function fridayTarget(now) {
    now = now || new Date();
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
    var add = (5 - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + add);
    return d;
  }

  function hm2date(day, hhmm) {
    var p = String(hhmm || "").split(":");
    if (p.length < 2) return null;
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(p[0]), Number(p[1]), 0, 0);
  }

  function todayCachedDhuhr() {
    var c = cityInfo(), m = methodId();
    var v = read("qr_prayer_" + dayKey() + "_" + c.id + "_" + m, null);
    if (v && v.timings && v.timings.Dhuhr) return String(v.timings.Dhuhr).split(" ")[0];
    var x = read("qr_x_timings", null);
    if (x && x.day === dayKey() && x.t && x.t.Dhuhr) return String(x.t.Dhuhr).split(" ")[0];
    return "";
  }

  function jumuCacheKey(day) { return "qr26_jumu_" + dayKey(day) + "_" + cityInfo().id + "_" + methodId(); }

  function jumuResolve(cb) {
    var day = fridayTarget(new Date());
    var today = dayKey() === dayKey(day);
    var cached = read(jumuCacheKey(day), null);
    if (cached && cached.t) { cb(cached.t, true); return; }
    if (today) {
      var t = todayCachedDhuhr();
      if (t) { write(jumuCacheKey(day), { t: t }); cb(t, true); return; }
    }
    var c = cityInfo(), m = methodId();
    var url = "https://api.aladhan.com/v1/timings/" + apiDate(day) +
      "?latitude=" + c.lat + "&longitude=" + c.lon + "&method=" + m + "&school=0";
    fetch(url, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      var t = j && j.data && j.data.timings ? String(j.data.timings.Dhuhr).split(" ")[0] : "";
      if (!t) throw new Error("bad");
      write(jumuCacheKey(day), { t: t });
      cb(t, true);
    }).catch(function () {
      cb(today ? todayCachedDhuhr() : "", false);
    });
  }

  function clock12(hhmm) {
    var p = String(hhmm || "").split(":");
    if (p.length < 2) return "—";
    var h = Number(p[0]), mm = p[1];
    if (isNaN(h)) return "—";
    var half = h < 12 ? "ص" : "م";
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + mm + " " + half;
  }

  function cdText(ms) {
    if (ms <= 0) return "دخل وقتها";
    var m = Math.floor(ms / 60000);
    var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    if (d > 0) return "باقي " + d + (d === 1 ? " يوم" : " أيام") + " و" + h + (h === 1 ? " ساعة" : " ساعات");
    if (h > 0) return "باقي " + h + (h === 1 ? " ساعة" : " ساعات") + " و" + mm + (mm === 1 ? " دقيقة" : " دقيقة");
    return "باقي " + mm + (mm === 1 ? " دقيقة" : " دقيقة");
  }

  function paintJumu() {
    var box = $("p26Jumu");
    if (!box) return;
    var c = cityInfo();
    var cityEl = $("p26JumuCity");
    if (cityEl) cityEl.textContent = c.name;
    var tEl = $("p26JumuTime");
    if (tEl) tEl.textContent = jumuStr ? clock12(jumuStr) : "—";
    var cdEl = $("p26JumuCd");
    if (cdEl) {
      if (jumuAt) {
        var now = new Date();
        var sameDay = dayKey(now) === dayKey(jumuAt);
        cdEl.textContent = sameDay ? (now < jumuAt ? cdText(jumuAt - now) : "الجمعة النهاردة") : cdText(jumuAt - now);
      } else {
        cdEl.textContent = "—";
      }
    }
    var st = $("p26JumuState");
    if (st) {
      var s = jumuSettings();
      st.textContent = s.on ? ("التنبيه قبلها بـ " + s.min + " دقيقة") : "التنبيه مقفول";
    }
    var sw = $("p26JumuSw");
    if (sw) {
      sw.classList.toggle("on", !!jumuSettings().on);
      sw.setAttribute("aria-label", jumuSettings().on ? "إيقاف تنبيه الجمعة" : "تشغيل تنبيه الجمعة");
    }
    var src = $("p26JumuSrc");
    if (src) src.textContent = "المواقيت من Aladhan — " + methodName(methodId());
  }

  function computeJumu() {
    var day = fridayTarget(new Date());
    jumuResolve(function (t) {
      jumuStr = t || "";
      jumuAt = jumuStr ? hm2date(day, jumuStr) : null;
      /* لو النهاردة جمعة ووقتها عدّى بكتير، نعرض جمعة الأسبوع الجاي */
      if (jumuAt) {
        var now = new Date();
        if (now - jumuAt > 3 * 3600 * 1000) {
          var nx = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 7, 12, 0, 0, 0);
          jumuResolve2(nx);
          return;
        }
      }
      paintJumu();
    });
  }
  function jumuResolve2(day) {
    var cached = read(jumuCacheKey(day), null);
    if (cached && cached.t) { jumuStr = cached.t; jumuAt = hm2date(day, jumuStr); paintJumu(); return; }
    var c = cityInfo(), m = methodId();
    var url = "https://api.aladhan.com/v1/timings/" + apiDate(day) +
      "?latitude=" + c.lat + "&longitude=" + c.lon + "&method=" + m + "&school=0";
    fetch(url, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      var t = j && j.data && j.data.timings ? String(j.data.timings.Dhuhr).split(" ")[0] : "";
      if (!t) throw new Error("bad");
      write(jumuCacheKey(day), { t: t });
      jumuStr = t; jumuAt = hm2date(day, t); paintJumu();
    }).catch(function () { paintJumu(); });
  }

  function notify(title, body) {
    try {
      if (window.Notification && Notification.permission === "granted") {
        new Notification(title, { body: body, dir: "rtl", lang: "ar", tag: "qr-p26-jumu" });
      }
    } catch (e) { }
  }

  function tickJumu() {
    if (!jumuAt) return;
    var s = jumuSettings();
    if (!s.on) return;
    var now = new Date();
    var at = new Date(jumuAt.getTime() - s.min * 60000);
    if (now < at || now > jumuAt) return;
    var tag = dayKey(jumuAt);
    if (s.fired === tag) return;
    s.fired = tag; write(JK, s);
    /* لو التطبيق كان مقفول أول المدة، بنقول الوقت الفاضل الحقيقي مش عدد الدقايق المضبوط */
    var left = Math.max(0, Math.round((jumuAt - now) / 60000));
    var msg = left > 0 ? ("فاضل " + left + (left === 1 ? " دقيقة" : " دقيقة") + " على صلاة الجمعة")
                       : "دخل وقت صلاة الجمعة";
    toast(msg);
    notify("صلاة الجمعة", left > 0 ? (msg + " — " + clock12(jumuStr)) : (clock12(jumuStr) + " — " + msg));
  }

  function mountJumu() {
    if ($("p26Jumu")) return;
    var plist = $("plist");
    var card = plist && plist.closest ? plist.closest(".card") : null;
    var view = $("view-radio");
    if (!card || !view) return;

    var box = el("div", "card p26-jumu");
    box.id = "p26Jumu";
    box.innerHTML =
      '<div class="shead"><div class="stitle">صلاة الجمعة</div>' +
        '<div class="smeta" id="p26JumuCity">—</div></div>' +
      '<div class="p26-j-top">' +
        '<div class="p26-j-time"><b id="p26JumuTime">—</b>' +
          '<small>نفس وقت الظهر</small></div>' +
        '<div class="p26-j-cd" id="p26JumuCd">—</div>' +
      "</div>" +
      '<div class="p26-j-row">' +
        '<label for="p26JumuMin">تنبيه قبلها</label>' +
        '<select id="p26JumuMin" class="p26-sel">' +
          [10, 15, 30, 60].map(function (v) { return '<option value="' + v + '">' + v + " دقيقة</option>"; }).join("") +
        "</select>" +
        '<button type="button" class="sw" id="p26JumuSw" aria-label="تنبيه الجمعة"><i></i></button>' +
      "</div>" +
      '<div class="p26-j-state" id="p26JumuState">—</div>' +
      '<div class="p26-j-note">التنبيه بيشتغل والتطبيق مفتوح. لو قفلته مش هيوصلك.</div>' +
      '<div class="p26-j-src" id="p26JumuSrc">—</div>';

    card.parentNode.insertBefore(box, card.nextSibling);

    var sel = $("p26JumuMin"), sw = $("p26JumuSw");
    var s = jumuSettings();
    sel.value = String(s.min);
    sel.addEventListener("change", function () {
      var st = jumuSettings(); st.min = Number(this.value) || 30; st.fired = ""; write(JK, st);
      toast("التنبيه قبل الجمعة بـ " + st.min + " دقيقة");
      paintJumu();
    });
    sw.addEventListener("click", function () {
      var st = jumuSettings(); st.on = !st.on; st.fired = ""; write(JK, st);
      if (st.on) {
        try {
          if (window.Notification && Notification.permission === "default") Notification.requestPermission();
        } catch (e) { }
      }
      toast(st.on ? "تنبيه الجمعة شغال" : "تنبيه الجمعة مقفول");
      paintJumu();
    });

    paintJumu();
    computeJumu();
  }

  /* ======================= التشغيل ======================= */
  function boot() {
    mountAdhkar();
    mountJumu();
    setInterval(tickJumu, 30000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  Q.setMine = setMine;
  Q.renderTab = renderTab;
  Q.repaintJumu = function () { computeJumu(); };
})();
