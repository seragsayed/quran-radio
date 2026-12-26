/* ============================================================================
   v177 — تلات أدوات مستقلة (مفيش لمس لمنطق التطبيق غير سطر واحد في app.js)
   ١) تكرار الآية/السورة في مشغل المصحف  ٢) مقارنة قارئين A/B على نفس الآية
   ٣) اختصارات الكيبورد للويب + شاشة مساعدة
   ========================================================================== */
(function () {
  "use strict";

  var K_REP = "qr_repeat";
  var K_AB  = "qr_ab";

  /* نفس قايمة القرّاء اللي في app.js — المعرّفات والبت ريت من cdn.islamic.network */
  var REC = [
    { id: "ar.alafasy",            name: "مشاري العفاسي",     br: 128 },
    { id: "ar.husary",             name: "محمود الحصري",      br: 128 },
    { id: "ar.minshawi",           name: "المنشاوي",          br: 128 },
    { id: "ar.mahermuaiqly",       name: "ماهر المعيقلي",     br: 128 },
    { id: "ar.abdulbasitmurattal", name: "عبد الباسط (مرتل)", br: 64  },
    { id: "ar.abdurrahmaansudais", name: "عبد الرحمن السديس", br: 64  }
  ];

  function $(id) { return document.getElementById(id); }
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }
  function qstate() { try { return (window.QR && QR.state) ? QR.state() : null; } catch (e) { return null; } }
  function toast(m) { try { if (window.QR && QR.toast) QR.toast(m); } catch (e) { } }

  /* ========================================================================
     ١) التكرار
     ====================================================================== */
  var MODES = [
    { k: "1",  n: 1,  label: "مرة" },
    { k: "3",  n: 3,  label: "٣" },
    { k: "5",  n: 5,  label: "٥" },
    { k: "a",  n: 0,  label: "آية" },   /* ٠ = مستمر على الآية */
    { k: "s",  n: -1, label: "السورة" } /* -١ = مستمر على السورة */
  ];
  var rep = read(K_REP, { k: "1", c: 0 });
  if (!rep || typeof rep !== "object") rep = { k: "1", c: 0 };

  function repMode() {
    for (var i = 0; i < MODES.length; i++) if (MODES[i].k === rep.k) return MODES[i];
    return MODES[0];
  }

  function paintRep() {
    var row = $("repRow");
    if (!row) return;
    var m = repMode();
    [].forEach.call(row.querySelectorAll("button"), function (b) {
      var on = b.getAttribute("data-rep") === m.k;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var note = $("repNote");
    if (note) {
      note.textContent = (m.n === 1) ? "" :
        (m.n === 0 ? "بتتكرر على طول" : (m.n === -1 ? "السورة بتلف من أولها" : "بتتكرر " + ar(m.n) + " مرات"));
    }
  }

  function setRep(k) {
    /* v179: مفيش توست — كان بيقع فوق صفحة المصحف. السطر تحت الشرائح هو اللي بيقول الحالة */
    rep.k = k; rep.c = 0; write(K_REP, rep); paintRep();
  }

  function buildRep() {
    var bar = document.querySelector("#readerView .readerbar");
    if (!bar || $("repRow")) return;
    var row = el("div", "rep-wrap");
    row.id = "repRow";
    var line = el("div", "rep-line");
    row.appendChild(line);
    MODES.forEach(function (m) {
      var b = el("button", "rep-b", m.label);
      b.type = "button";
      b.setAttribute("data-rep", m.k);
      b.addEventListener("click", function () { setRep(m.k); });
      line.appendChild(b);
    });
    var note = el("span", "rep-note");
    note.id = "repNote";
    row.appendChild(note);
    bar.parentNode.insertBefore(row, bar.nextSibling);
    paintRep();
  }

  /* بينادي عليه app.js عند نهاية الآية — لو رجّع true يبقى التطبيق ميكمّلش */
  function onEnded() {
    var m = repMode();
    if (m.n === 1) return false;
    var qa = $("qAudio");
    if (!qa) return false;
    if (m.n === 0) { qa.currentTime = 0; qa.play(); return true; }          /* آية مستمرة */
    if (m.n > 0) {
      rep.c = (rep.c || 0) + 1;
      if (rep.c < m.n) { write(K_REP, rep); qa.currentTime = 0; qa.play(); return true; }
      rep.c = 0; write(K_REP, rep); return false;
    }
    /* السورة: لو دي آخر آية في السورة نرجّعها من أول آية ونكمّل */
    var cur = document.querySelector("#qtext .cur");
    var key = cur ? cur.getAttribute("data-ayah") : null;
    if (!key || key.indexOf(":") < 0) return false;
    var ss = +key.split(":")[0], aa = +key.split(":")[1];
    var meta = (window.QR && QR.surahMeta) ? QR.surahMeta(ss) : null;
    var total = meta && meta.numberOfAyahs;
    if (!total || aa < total) return false;          /* لسه فيه آيات بعدها */
    playFromAyah(ss, 1);
    return true;
  }

  /* يشغّل آية محددة (سورة/آية) من غير ما يفتح صفحة غلط — بيستنى الصفحة تحمّل بعدين بينادي playAyah */
  function playFromAyah(s, a) {
    try { QR.openSurah(s, a); } catch (e) { return; }
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var st = qstate();
      if (st && st.ayahs && st.ayahs.length && window.QR && QR.playAyah) {
        for (var i = 0; i < st.ayahs.length; i++) {
          var x = st.ayahs[i];
          if (x.surah === s && x.numberInSurah === a) { clearInterval(iv); QR.playAyah(i); return; }
        }
      }
      if (tries > 25) clearInterval(iv);
    }, 200);
  }

  window.QREP = { onEnded: onEnded, set: setRep, mode: function () { return repMode(); } };

  /* ========================================================================
     ٢) مقارنة قارئين A/B
     ====================================================================== */
  var ab = read(K_AB, { a: REC[0].id, b: REC[1].id, alt: true });
  if (!ab || !ab.a) ab = { a: REC[0].id, b: REC[1].id, alt: true };
  var abAudio = null, abTurn = "a", abAyahNo = 0, abSurah = 0, abAyah = 0, abWanted = false;

  function recById(id) { for (var i = 0; i < REC.length; i++) if (REC[i].id === id) return REC[i]; return REC[0]; }
  function urlFor(r, num) { return "https://cdn.islamic.network/quran/audio/" + r.br + "/" + r.id + "/" + num + ".mp3"; }

  function abTarget() {
    var st = qstate();
    if (!st || !st.ayahs || !st.ayahs.length) return null;
    /* الآية المقصودة: المعلّمة في الصفحة، وإلا آخر آية اتسمعت، وإلا أول آية في الصفحة */
    var s = 0, a = 0;
    var cur = document.querySelector("#qtext .cur");
    var key = cur ? cur.getAttribute("data-ayah") : null;
    if (key && key.indexOf(":") > 0) { s = +key.split(":")[0]; a = +key.split(":")[1]; }
    if ((!s || !a) && st.S && st.S.quran && st.S.quran.ayah) { s = st.S.quran.surah; a = st.S.quran.ayah; }
    var hit = null;
    for (var i = 0; i < st.ayahs.length; i++) {
      var x = st.ayahs[i];
      if (s && a && x.surah === s && x.numberInSurah === a) hit = x;
    }
    if (!hit) hit = st.ayahs[0];
    return hit;
  }

  function abPlay(which) {
    var t = abTarget();
    if (!t) { toast("افتح صفحة من المصحف الأول"); return; }
    abSurah = t.surah; abAyah = t.numberInSurah; abAyahNo = t.number;
    if (!abAudio) { abAudio = new Audio(); abAudio.preload = "auto"; abAudio.addEventListener("ended", function () { if (ab.alt && abWanted) abPlay(abTurn === "a" ? "b" : "a"); }); }
    abWanted = true;
    abTurn = which || "a";
    var r = recById(ab[abTurn]);
    abAudio.src = urlFor(r, abAyahNo);
    abAudio.play().catch(function () { toast("تعذّر تشغيل " + r.name); });
    paintAB();
  }

  function paintAB() {
    var na = $("abNameA"), nb = $("abNameB"), t = $("abTarget");
    if (na) na.textContent = recById(ab.a).name;
    if (nb) nb.textContent = recById(ab.b).name;
    if (t) {
      var showS = abSurah, showA = abAyah, showN = "";
      if (!showS) { var qq = abTarget(); if (qq) { showS = qq.surah; showA = qq.numberInSurah; } }
      var st0 = qstate();
      if (showS && st0 && st0.surah && st0.surah.number === showS) showN = st0.surah.name;
      t.textContent = showS ? ("الآية " + ar(showA) + (showN ? (" · سورة " + showN) : "")) : "افتح صفحة من المصحف الأول";
    }
    var ba = $("abPlayA"), bb = $("abPlayB");
    if (ba) ba.classList.toggle("on", abTurn === "a" && abWanted && abAudio && !abAudio.paused);
    if (bb) bb.classList.toggle("on", abTurn === "b" && abWanted && abAudio && !abAudio.paused);
    var tx = $("abText");
    if (tx) {
      var tg = abTarget(), tx2 = (tg && tg.text) ? String(tg.text) : "";
      if (tx2.length > 320) tx2 = tx2.slice(0, 320) + "…";
      tx.textContent = tx2; tx.style.display = tx2 ? "" : "none";
    }
    var alt = $("abAlt");
    if (alt) { alt.classList.toggle("on", !!ab.alt); alt.setAttribute("aria-pressed", ab.alt ? "true" : "false"); }
  }

  function buildAB() {
    if ($("view-cmpab")) return;
    var wrap = document.querySelector(".wrap") || document.body;
    var v = el("div", "view");
    v.id = "view-cmpab";
    v.innerHTML =
      '<div class="vhead"><button class="vback" id="abBack" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><b>قارن قارئين</b><span class="vsp"></span></div>' +
      '<div class="ab-note">نفس الآية بصوت قارئين، واحدة ورا التانية. الاختيار بيتحفظ، والصوت شغال بره الشاشة كمان.</div>' +
      '<div class="ab-target" id="abTarget">—</div>' +
      '<div class="ab-pick"><label>القارئ أ<select id="abSelA"></select></label><label>القارئ ب<select id="abSelB"></select></label></div>' +
      '<div class="ab-btns">' +
        '<button class="ab-btn" id="abPlayA" type="button"><b>أ</b><span id="abNameA">—</span></button>' +
        '<button class="ab-btn" id="abPlayB" type="button"><b>ب</b><span id="abNameB">—</span></button>' +
      '</div>' +
      '<div class="ab-text" id="abText" dir="rtl"></div>' +
      '<button class="ab-alt" id="abAlt" type="button">بدّل بينهم أوتوماتيك</button>' +
      '<button class="ab-stop" id="abStop" type="button">وقّف المقارنة</button>';
    wrap.appendChild(v);
    var sa = $("abSelA"), sb = $("abSelB");
    REC.forEach(function (r) {
      var o1 = el("option", null, r.name); o1.value = r.id; if (r.id === ab.a) o1.selected = true; sa.appendChild(o1);
      var o2 = el("option", null, r.name); o2.value = r.id; if (r.id === ab.b) o2.selected = true; sb.appendChild(o2);
    });
    sa.addEventListener("change", function () { ab.a = sa.value; write(K_AB, ab); paintAB(); });
    sb.addEventListener("change", function () { ab.b = sb.value; write(K_AB, ab); paintAB(); });
    $("abPlayA").addEventListener("click", function () { abPlay("a"); });
    $("abPlayB").addEventListener("click", function () { abPlay("b"); });
    $("abAlt").addEventListener("click", function () { ab.alt = !ab.alt; write(K_AB, ab); paintAB(); });
    $("abStop").addEventListener("click", function () { abWanted = false; if (abAudio) abAudio.pause(); paintAB(); });
    $("abBack").addEventListener("click", function () { try { QR.showView("more"); } catch (e) { } });
    paintAB();
  }

  window.QAB = { audio: function () { return abAudio; }, target: function () { return abTarget(); }, play: abPlay };

  function openAB() { buildAB(); try { QR.showView("cmpab"); } catch (e) { } paintAB(); }

  /* ========================================================================
     ٣) اختصارات الكيبورد
     ====================================================================== */
  var muted = false, prevVol = 1;

  function audios() {
    var out = [];
    ["audio", "qAudio", "stAudio"].forEach(function (id) { var a = $(id); if (a && a.tagName === "AUDIO") out.push(a); });
    [].forEach.call(document.querySelectorAll("audio"), function (a) { if (out.indexOf(a) < 0) out.push(a); });
    return out;
  }
  function typing(e) {
    var t = e.target;
    if (!t) return false;
    var tag = (t.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable;
  }
  function isVisible(e) { return !!(e && e.offsetWidth && e.offsetHeight); }

  function togglePlay() {
    var b = $("qPlay");
    if (isVisible(b)) { b.click(); return; }
    var r = $("playBtn") || $("bigPlay") || document.querySelector("[data-play-main]");
    if (r) { r.click(); return; }
    var a = audios()[0];
    if (a) { a.paused ? a.play() : a.pause(); }
  }
  function step(d) {
    var b = $(d > 0 ? "qNext" : "qPrev");
    if (isVisible(b)) { b.click(); return; }
    var a = audios()[0];
    if (a && isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + d * 10));
  }
  function vol(d) {
    var list = audios();
    list.forEach(function (a) { a.volume = Math.max(0, Math.min(1, Math.round((a.volume + d) * 10) / 10)); });
    var v = list.length ? list[0].volume : 1;
    toast("الصوت " + ar(Math.round(v * 100)) + "٪");
  }
  function muteAll() {
    muted = !muted;
    var list = audios();
    if (muted) { prevVol = list.length ? list[0].volume : 1; list.forEach(function (a) { a.muted = true; }); toast("كتم"); }
    else { list.forEach(function (a) { a.muted = false; if (prevVol) a.volume = prevVol; }); toast("الصوت رجع"); }
  }
  function closeTop() {
    var sels = [".wn-back:not([hidden])", ".sheet:not([hidden])", ".ds-sheet", ".p11-sheet"];
    for (var i = 0; i < sels.length; i++) {
      var s = document.querySelector(sels[i]);
      if (isVisible(s)) { var x = s.querySelector(".wn-x,.close,[data-close]"); if (x) { x.click(); return; } }
    }
    try { QR.showView("home"); } catch (e) { }
  }

  function onKey(e) {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === " " || k === "Spacebar") { e.preventDefault(); togglePlay(); return; }
    if (k === "ArrowRight") { e.preventDefault(); step(-1); return; }   /* RTL: يمين = السابق */
    if (k === "ArrowLeft") { e.preventDefault(); step(1); return; }
    if (k === "+" || k === "=") { e.preventDefault(); vol(0.1); return; }
    if (k === "-" || k === "_") { e.preventDefault(); vol(-0.1); return; }
    if (k === "f" || k === "F") { e.preventDefault(); try { QR.showView("search"); } catch (x) { } setTimeout(function () { var i = $("uniSearch"); if (i) i.focus(); }, 120); return; }
    if (k === "m" || k === "M") { e.preventDefault(); muteAll(); return; }
    if (k === "Escape") { closeTop(); return; }
  }

  var SHORTCUTS = [
    ["مسافة", "تشغيل / إيقاف"],
    ["→ / ←", "الآية السابقة / التالية"],
    ["+ / −", "الصوت أعلى / أوطى"],
    ["F", "البحث"],
    ["M", "كتم الصوت"],
    ["Esc", "خروج / رجوع"]
  ];

  function openHelp() {
    try { var tt = $("toast"); if (tt) tt.classList.remove("show"); } catch (e) { }
    var back = $("kbdBack");
    if (!back) {
      back = el("div", "kbd-back");
      back.id = "kbdBack";
      back.innerHTML = '<div class="kbd-card" role="dialog" aria-modal="true" aria-label="اختصارات الكيبورد">' +
        '<button class="kbd-x" id="kbdX" aria-label="إغلاق">✕</button>' +
        '<div class="kbd-h">اختصارات الكيبورد</div>' +
        '<div class="kbd-s">بتشتغل على الكمبيوتر في المتصفح.</div>' +
        '<div class="kbd-list" id="kbdList"></div>' +
        '<button class="kbd-ok" id="kbdOk" type="button">تمام</button></div>';
      document.body.appendChild(back);
      var list = $("kbdList");
      SHORTCUTS.forEach(function (s) {
        var r = el("div", "kbd-row");
        r.appendChild(el("kbd", null, s[0]));
        r.appendChild(el("span", null, s[1]));
        list.appendChild(r);
      });
      $("kbdX").addEventListener("click", function () { back.hidden = true; });
      $("kbdOk").addEventListener("click", function () { back.hidden = true; });
      back.addEventListener("click", function (e) { if (e.target === back) back.hidden = true; });
    }
    back.hidden = false;
  }
  window.QKBD = { open: openHelp };

  function buildEntries() {
    /* سطر «قارن قارئين» في المزيد */
    var list = document.querySelector("#view-more .morelist");
    if (list && !list.querySelector('[data-ab="1"]')) {
      var b = el("button");
      b.type = "button";
      b.setAttribute("data-ab", "1");
      b.innerHTML = "قارن قارئين (أ/ب)" + '<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
      b.addEventListener("click", openAB);
      var listen = list.querySelector('[data-axgo="compare"]') || list.querySelector('[data-view="reciters"]');
      if (listen && listen.parentNode === list) list.insertBefore(b, listen.nextSibling); else list.appendChild(b);
    }
    /* سطر الاختصارات في الإعدادات */
    var set = $("view-settings");
    if (set && !$("kbdRow")) {
      var row = el("button", "sx-arow kbd-row-btn");
      row.id = "kbdRow";
      row.type = "button";
      row.innerHTML = '<span>اختصارات الكيبورد</span><b>؟</b>';
      row.addEventListener("click", openHelp);
      var card = set.querySelector(".card");
      if (card && card.parentNode) card.parentNode.insertBefore(row, card.nextSibling); else set.appendChild(row);
    }
  }

  function boot() {
    buildRep();
    buildEntries();
    document.addEventListener("keydown", onKey);
    /* «قارن» جوّه صف التكرار — مش في شريط المشغل عشان ما يزحمش القارئ */
    var row = $("repRow");
    if (row && !$("abFromBar")) {
      var b = el("button", "rep-b ab-from-bar", "قارن");
      b.id = "abFromBar";
      b.type = "button";
      b.setAttribute("aria-label", "قارن قارئين");
      b.addEventListener("click", openAB);
      (row.querySelector(".rep-line") || row).appendChild(b);
    }
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (t && t.closest && t.closest("[data-view]") && !$("view-cmpab")) return;
      if (t && t.closest && t.closest(".morelist")) setTimeout(buildEntries, 60);
    }, true);
    setTimeout(buildEntries, 1200);
    setTimeout(buildEntries, 4000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
