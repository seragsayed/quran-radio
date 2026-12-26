/* ============================================================================
   p25-home.js — مسار ٢٥ / البندين ١ و٤ (الرئيسية)

   ١) «ذكر اليوم» الموجود في home-extra.js بيفضل زي ما هو — هنا بس اللي ناقص:
      • زرار نسخ للنص (ومعاه المصدر: أذكار الصباح/المساء)
      • عدّاد «اذكره X مرات» — بتحسب اللي قلته النهاردة، وبيتصفّر مع يوم جديد
        أو لما الذكر نفسه يتغيّر. بيتخزن في localStorage لوحده (qr_p25_dhikr_v1).
   ٤) «مشاركة الورد»: زرار «نص جاهز للمشاركة» في كارت ورد اليوم — النص فيه عدد
      الصفحات والسورة والنسبة (وصورة الورد موجودة أصلاً في social-extra.js).

   مفيش أي تعديل في ملف تاني، ومفيش نص ذكر مكتوب بإيد هنا: النص بيتقرا من
   كارت «ذكر اليوم» اللي التطبيق راسمه، والسورة من quran/surahs.json.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__p25h) return;
  window.__p25h = 1;

  var U = window.P25UI;
  if (!U) return;
  var QR = window.QR || {};
  var $ = U.$, mk = U.mk, esc = U.esc;

  function state() { try { return (QR.state && QR.state()) || {}; } catch (e) { return {}; } }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003;
    return "h" + h;
  }

  /* ---------------- السور (اسم السورة لسطر المشاركة) ---------------- */
  var SUR = null, SUR_ASKED = false, SUR_WAIT = [];
  function loadSurahs(cb) {
    if (SUR) { cb(SUR); return; }
    SUR_WAIT.push(cb);
    if (SUR_ASKED) return;
    SUR_ASKED = true;
    fetch("quran/surahs.json").then(function (r) { return r.json(); }).then(function (j) {
      SUR = (j && j.length === 114) ? j : null;
      SUR_ASKED = false;
      var w = SUR_WAIT; SUR_WAIT = [];
      w.forEach(function (f) { try { f(SUR); } catch (e) { } });
    }).catch(function () {
      SUR_ASKED = false;
      var w = SUR_WAIT; SUR_WAIT = [];
      w.forEach(function (f) { try { f(null); } catch (e) { } });
    });
  }
  function surahTitle(n, cb) {
    n = Number(n) || 1;
    loadSurahs(function (list) {
      var nm = list && list[n - 1] ? String(list[n - 1].name) : "";
      if (!nm) { try { nm = QR.surahName ? String(QR.surahName(n) || "") : ""; } catch (e) { nm = ""; } }
      if (!nm) nm = String(n);
      cb(nm.indexOf("سورة") === 0 ? nm : "سورة " + nm);
    });
  }

  /* ==========================================================================
     ١) ذكر اليوم: نسخ + عدّاد
     ========================================================================== */
  var DK = "qr_p25_dhikr_v1";
  function dkLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(DK) || "null");
      if (o && typeof o === "object") return { d: o.d || "", k: o.k || "", n: Number(o.n) || 0 };
    } catch (e) { }
    return { d: "", k: "", n: 0 };
  }
  function dkSave(o) { try { localStorage.setItem(DK, JSON.stringify(o)); } catch (e) { } }

  function dhikrNow() {
    var card = $("hnDhikr");
    if (!card) return null;
    var txtEl = $("hnDhikrTxt"), refEl = $("hnDhikrRef"), tagEl = $("hnDhikrTag");
    var text = txtEl ? String(txtEl.textContent || "").trim() : "";
    if (!text) return null;
    var m = U.latin(refEl ? refEl.textContent : "").match(/(\d+)/);
    var n = m ? Number(m[1]) : 1;
    if (!n || n < 1) n = 1;
    var period = tagEl ? String(tagEl.textContent || "").trim() : "";
    return { text: text, n: n, period: period, key: hash(text) };
  }

  var bar = null, busy = false;
  function paintBar() {
    if (busy) return;
    var card = $("hnDhikr");
    var info = dhikrNow();
    if (!card || !info) { if (bar) bar.style.display = "none"; return; }
    if (!bar) {
      bar = mk("div", "p25-dhrow");
      bar.id = "p25Dhikr";
      var bCopy = mk("button", "p25-btn");
      bCopy.type = "button";
      bCopy.id = "p25Copy";
      bCopy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M15 5.6A1.6 1.6 0 0 0 13.4 4H5.6A1.6 1.6 0 0 0 4 5.6v7.8A1.6 1.6 0 0 0 5.6 15"/></svg><span id="p25CopyLbl">نسخ الذكر</span>';
      bCopy.addEventListener("click", onCopy);
      var bCount = mk("button", "p25-btn");
      bCount.type = "button";
      bCount.id = "p25Count";
      bCount.addEventListener("click", onCount);
      var bReset = mk("button", "p25-btn p25-mini");
      bReset.type = "button";
      bReset.id = "p25Reset";
      bReset.setAttribute("aria-label", "تصفير عدّاد الذكر");
      bReset.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 12a7.4 7.4 0 1 0 2.3-5.3"/><path d="M4.4 4.6v4.6h4.6"/></svg>';
      bReset.addEventListener("click", onReset);
      bar.appendChild(bCopy);
      bar.appendChild(bCount);
      bar.appendChild(bReset);
      card.parentNode.insertBefore(bar, card.nextSibling);
    }
    if (bar.previousSibling !== card && card.parentNode) {
      card.parentNode.insertBefore(bar, card.nextSibling);
    }
    bar.style.display = "";
    var o = dkLoad();
    if (o.d !== dayKey() || o.k !== info.key) { o = { d: dayKey(), k: info.key, n: 0 }; dkSave(o); }
    paintCount(info, o);
  }

  function paintCount(info, o) {
    var b = $("p25Count");
    if (!b) return;
    var done = o.n >= info.n;
    b.classList.toggle("p25-on", done);
    b.setAttribute("aria-pressed", done ? "true" : "false");
    b.setAttribute("aria-label", done
      ? ("خلصت ذكر النهاردة — " + U.times(info.n))
      : ("عدّاد الذكر — اذكره " + U.times(info.n)));
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      (done ? '<path d="M5 12.5l4.4 4.4L19 6.8"/>' : '<path d="M12 5v14M5 12h14"/>') +
      '</svg><span>' + (done ? "خلصت النهاردة" : ("اذكره " + U.times(info.n))) + '</span>' +
      '<b class="p25-num">' + o.n + "/" + info.n + '</b>';
    var r = $("p25Reset");
    if (r) r.style.display = o.n > 0 ? "" : "none";
  }

  function onCount() {
    var info = dhikrNow();
    if (!info) return;
    var o = dkLoad();
    if (o.d !== dayKey() || o.k !== info.key) o = { d: dayKey(), k: info.key, n: 0 };
    if (o.n >= info.n) { U.toast("الذكر كامل النهاردة — تصفير من الزرار اللي جنبه"); return; }
    o.n = o.n + 1;
    dkSave(o);
    paintCount(info, o);
    if (o.n === info.n) U.toast("تم الذكر النهاردة — تقبّل الله");
  }
  function onReset() {
    var info = dhikrNow();
    if (!info) return;
    dkSave({ d: dayKey(), k: info.key, n: 0 });
    paintCount(info, { n: 0 });
    U.toast("العدّاد اتصفّر");
  }
  function onCopy() {
    var info = dhikrNow();
    if (!info) return;
    var label = info.period ? ("أذكار " + info.period) : "";
    var t = info.text + (label ? "\n\n— " + label + " · تطبيق إذاعة القرآن الكريم" : "");
    var b = $("p25Copy"), lbl = $("p25CopyLbl");
    U.copy(t).then(function (ok) {
      if (!ok) { U.toast("مش قادر أنسخ دلوقتي"); return; }
      if (lbl) lbl.textContent = "اتنسخ";
      if (b) b.classList.add("p25-on");
      setTimeout(function () {
        if (lbl) lbl.textContent = "نسخ الذكر";
        if (b) b.classList.remove("p25-on");
      }, 1800);
    });
  }

  /* ==========================================================================
     ٤) مشاركة الورد كنص جاهز
     ========================================================================== */
  function wirdData() {
    var st = state(), S = st.S || {};
    var w = S.wird || {};
    var days = w.days || {};
    var today = dayKey();
    var n = Number(days[today]) || 0;
    var target = Number(w.target) || 20;
    var pct = target ? Math.min(100, Math.round(n / target * 100)) : 0;
    var keys = Object.keys(days).filter(function (k) { return Number(days[k]) > 0; });
    var streak = 0, d = new Date();
    while (true) {
      if ((Number(days[dayKey(d)]) || 0) >= target) { streak++; d.setDate(d.getDate() - 1); }
      else break;
    }
    /* السورة = اللي هو واقف عندها في المصحف */
    var q = S.quran || {};
    var surahNo = Number(q.surah) || 1;
    var page = Number(q.page || st.page || 0);
    return { n: n, target: target, pct: pct, days: keys.length, streak: streak, surah: surahNo, page: page };
  }
  function wirdText(cb) {
    var d = wirdData();
    surahTitle(d.surah, function (name) {
      var lines = [
        "وردي النهاردة: " + d.n + " من " + d.target + " صفحة (" + d.pct + "%)",
        "السورة: " + name.replace(/^سورة\s+/, "")
      ];
      if (d.streak > 0) lines.push("متواصل: " + d.streak + (d.streak === 1 ? " يوم" : " أيام"));
      lines.push("من تطبيق إذاعة القرآن الكريم");
      cb(lines.join("\n"), d);
    });
  }
  function openWirdSheet() {
    wirdText(function (txt) {
      U.sheet("شارك وردك", function (body) {
        body.appendChild(mk("div", "p25-ready", esc(txt)));
        var row = mk("div", "p25-actions");
        var bCopy = mk("button", "p25-btn", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M15 5.6A1.6 1.6 0 0 0 13.4 4H5.6A1.6 1.6 0 0 0 4 5.6v7.8A1.6 1.6 0 0 0 5.6 15"/></svg><span>نسخ النص</span>');
        bCopy.type = "button";
        bCopy.addEventListener("click", function () {
          U.copy(txt).then(function (ok) {
            var sp = bCopy.querySelector("span");
            if (!ok) { U.toast("مش قادر أنسخ دلوقتي"); return; }
            if (sp) sp.textContent = "اتنسخ";
            setTimeout(function () { if (sp) sp.textContent = "نسخ النص"; }, 1800);
          });
        });
        var bShare = mk("button", "p25-btn p25-on", '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.4"/><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="19" r="2.4"/><path d="M8.2 10.9 15.8 6.2M8.2 13.1l7.6 4.7"/></svg><span>مشاركة</span>');
        bShare.type = "button";
        bShare.addEventListener("click", function () {
          if (navigator.share) {
            try { navigator.share({ title: "وردي", text: txt }).catch(function () { }); return; } catch (e) { }
          }
          U.copy(txt).then(function (ok) { U.toast(ok ? "النص اتنسخ — الصقه في أي مكان" : "مش قادر يشارك دلوقتي"); });
        });
        row.appendChild(bCopy);
        row.appendChild(bShare);
        body.appendChild(row);
        body.appendChild(mk("div", "p25-note", "النص من بيانات وردك على الجهاز. صورة الورد موجودة كمان في زرار «شارك تقدمك كصورة» اللي تحت."));
      });
    });
  }

  function mountWird() {
    var plus = $("wirdPlus");
    if (!plus) return;
    var card = plus.closest ? plus.closest(".card") : null;
    if (!card) return;
    /* الكارت مكانه الرئيسية تحت شريط المواقيت — بننقل نفس الـDOM node
       (نفس الـIDs والكلاسات) ومنسيبش نسخة في شاشة الإذاعة. */
    var home = $("view-home");
    if (home && card.parentElement !== home) {
      var strip = home.querySelector(".v2-strip");
      if (strip && strip.parentElement === home) home.insertBefore(card, strip.nextSibling);
      else home.insertBefore(card, home.firstChild);
    }
    if ($("p25WirdTxt")) return;
    var b = mk("button", "s-btn");
    b.id = "p25WirdTxt";
    b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 4.6h14v10.6L14.2 20H5z"/><path d="M14 20v-4.8h5"/><path d="M8.2 9h7.6M8.2 12.2h5"/></svg>نص جاهز للمشاركة';
    b.addEventListener("click", openWirdSheet);
    card.appendChild(b);
  }

  /* ---------------- التركيب ---------------- */
  var t = null;
  function refresh() {
    clearTimeout(t);
    t = setTimeout(function () { paintBar(); mountWird(); }, 40);
  }
  function init() {
    paintBar();
    mountWird();
    var home = $("view-home");
    if (home && window.MutationObserver) {
      new MutationObserver(function () { refresh(); }).observe(home, { childList: true });
    }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    /* تغيّر اليوم أو فترة الذكر (صباح/مساء) */
    setInterval(function () { paintBar(); }, 60000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* واجهة صغيرة للاختبار والتسليم — مالهاش أي تأثير على التطبيق */
  window.P25HOME = { bar: paintBar, wird: openWirdSheet, text: wirdText };
})();
