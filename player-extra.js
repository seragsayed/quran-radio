/* ============================================================================
   player-extra.js — المسار ٣: المشغل
   تطبيق إذاعة القرآن الكريم — ملف مستقل بيتحمّل من index.html بعد app.js

   الوظيفة بس — مفيش أي ستايل جديد هنا ولا ملف CSS.
   كل عنصر واخد كلاس موجود في التطبيق أصلًا:
     • صف التحكم: .skiprow + .skipbtn (نفس أزرار السابق/التالي في المشغل)
     • زرار التشغيل الكبير: #playBtn الأصلي زي ما هو (104px)
     • صف الأدوات: .sleeprow + .chip  (ونشاط المفضلة بـ .chip.sel)
     • الشيت: .m22-back / .m22-sheet / .m22-hd / .m22-body / .m22-tool / .m22-x
       (نفس مكوّن شيت «أدوات» المصحف — نفس الفتح والقفل والأنيميشن)
   الكلاسات الجديدة اللي محتاجة ستايل من مسار ١ مكتوبة في التقرير.

   اللي بيعمله:
   ١) شريط التقدم = نفس شريط المشغل الموجود (#elapsed / #scrub)، والوقت
      المتبقي بيتكتب في #totalTime بصيغة mm:ss. البث المباشر مالوش شريط
      أصلًا (scrubBlock مخفي) وعلامة «على الهواء» الموجودة هي اللي بتبان.
   ٢) أزرار: السابق / 10 ث / (تشغيل-إيقاف) / 10 ث / التالي.
   ٣) قائمة انتظار في شيت: حذف + إعادة ترتيب، وبتشتغل مع «استمع لاحقاً».
   ٤) التالي/السابق بيمشوا في القائمة بترتيبها، وآخر السورة بيكمّل عليها.
   ٥) عشوائي من نفس القسم (نفس القائمة).
   ٦) مفضلة: بيضغط زرار ★ الموجود في صف المحطة — نفس التخزين والسلوك.
   ٧) مشاركة اللي شغال: الاسم + لينك التطبيق.

   الجسر الوحيد: window.QRA (من app.js) و window.AX (من audio-extra.js).
   مفيش أي تعديل في منطق التشغيل: التشغيل نفسه بيتم بنفس زرار المحطة الموجود،
   فالـseek والتلاوات والإذاعات وإيقاف التلاوة عند تشغيل الإذاعة زي ما هم،
   ومؤقت النوم بيفضل شغال على أي حاجة بتتشغل من هنا.
   ============================================================================ */
(function () {
  "use strict";

  var B = window.QRA;
  if (!B || !B.audio) { return; }

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var APP_URL = location.href.split("?")[0];
  var KQ = "qr_p3q_v1";

  /* ---------------- أدوات صغيرة ---------------- */
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function toast(m) { try { B.toast(m); } catch (e) { } }
  function state() { try { return B.state || {}; } catch (e) { return {}; } }
  function saveState() { try { B.save(); } catch (e) { } }
  function stations() { try { return B.stations() || []; } catch (e) { return []; } }
  function byId(id) { var L = stations(); for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function curStation() { return byId(state().station) || stations()[0] || null; }
  function isRec(s) { return !!(s && s.type === "reciter"); }
  function surahNo() { return Number(state().reciterSurah) || 1; }
  function surahName(n) { try { var t = B.surahName(+n); if (t) { return t; } } catch (e) { } return "سورة " + n; }
  function surahTitle(n) { var nm = surahName(n); return nm.indexOf("سورة") === 0 ? nm : "سورة " + nm; }
  function mmss(sec) {
    if (!isFinite(sec) || sec < 0) { sec = 0; }
    sec = Math.floor(sec);
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function sleepRemain() {
    var e = Number(state().sleepEnd) || 0;
    if (!e) { return 0; }
    var r = e - Date.now();
    return r > 0 ? r : 0;
  }
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }
  function icon(paths, w) {
    return '<svg viewBox="0 0 24 24" width="' + (w || 18) + '" height="' + (w || 18) +
      '" aria-hidden="true" fill="currentColor">' + paths + '</svg>';
  }
  var IC = {
    prev: icon('<path d="M7.4 5.4h2.3v13.2H7.4zM18.6 5.9v12.2L9.6 12z"/>'),
    next: icon('<path d="M14.3 5.4h2.3v13.2h-2.3zM5.4 5.9v12.2L14.4 12z"/>'),
    back10: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5.6a6.6 6.6 0 1 1-6.5 5.4"/><path d="M12.3 3.2 8.6 5.7l3.7 2.5" fill="currentColor" stroke="none"/></svg>',
    fwd10: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5.6a6.6 6.6 0 1 0 6.5 5.4"/><path d="M11.7 3.2l3.7 2.5-3.7 2.5" fill="currentColor" stroke="none"/></svg>',
    shuffle: icon('<path d="M4 6.6h3.1c1.7 0 2.7.9 3.7 2.4l2.4 3.7c1 1.5 2 2.4 3.7 2.4H20v2.2h-3.1c-1.7 0-2.7-.9-3.7-2.4l-2.4-3.7c-1-1.5-2-2.4-3.7-2.4H4z"/><path d="M15.9 3.3 20 6.6l-4.1 3.3z"/><path d="M15.9 14.2 20 17.5l-4.1 3.3z"/>', 16),
    list: icon('<path d="M4.6 6.4h14.8v1.9H4.6zM4.6 11.1h14.8v1.9H4.6zM4.6 15.8h9.4v1.9H4.6z"/>', 16),
    heart: icon('<path d="M12 20.1S4.2 15 4.2 9.9A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.8 2.7c0 5.1-7.8 10.2-7.8 10.2z"/>', 16),
    plus: icon('<path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/>', 16),
    share: icon('<path d="M17.7 3.1a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.3 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.7 15.9a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.6 11.1l6.8-3.5 1 1.9-6.8 3.5zM8.6 12.9l6.8 3.5 1-1.9-6.8-3.5z"/>', 16),
    up: icon('<path d="M12 7.4 19 14.4l-1.4 1.4L12 10.2l-5.6 5.6L5 14.4z"/>', 16),
    down: icon('<path d="M12 16.6 5 9.6l1.4-1.4L12 13.8l5.6-5.6L19 9.6z"/>', 16),
    x: icon('<path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/>', 15)
  };

  /* ================================================================
     قائمة الانتظار
     القائمة بتتبني لوحدها من القسم اللي شغال:
       الإذاعات → الإذاعات المباشرة بالترتيب
       قارئ    → سوره الـ114 بالترتيب
     وأي حذف أو إعادة ترتيب بيعمله المستخدم بيفضل محفوظ.
     ================================================================ */
  var Q = lsGet(KQ, null);
  if (!Q || !Q.list || !Q.list.length || typeof Q.i !== "number") { Q = { kind: "", list: [], i: 0 }; }
  function saveQ() { lsSet(KQ, { kind: Q.kind, list: Q.list, i: Q.i }); }
  function liveStations() { return stations().filter(function (s) { return s.type === "live"; }); }
  function currentItem() {
    var s = curStation();
    if (!s) { return null; }
    return isRec(s) ? { id: s.id, surah: surahNo() } : { id: s.id };
  }
  function clampI() {
    if (Q.i < 0) { Q.i = 0; }
    if (Q.i > Q.list.length - 1) { Q.i = Q.list.length - 1; }
  }
  function syncQueue() {
    var s = curStation();
    if (!s) { return; }
    var kind = isRec(s) ? ("surah:" + s.id) : "live";
    if (Q.kind !== kind) {
      Q.kind = kind;
      if (isRec(s)) {
        Q.list = [];
        for (var n = 1; n <= 114; n++) { Q.list.push({ id: s.id, surah: n }); }
        Q.i = surahNo() - 1;
      } else {
        Q.list = liveStations().map(function (x) { return { id: x.id }; });
        Q.i = 0;
        for (var j = 0; j < Q.list.length; j++) { if (Q.list[j].id === s.id) { Q.i = j; } }
      }
      clampI();
      saveQ();
      return;
    }
    var k = -1, m, it;
    for (m = 0; m < Q.list.length; m++) {
      it = Q.list[m];
      if (isRec(s)) { if (it.id === s.id && it.surah === surahNo()) { k = m; break; } }
      else if (it.id === s.id) { k = m; break; }
    }
    if (k > -1) { Q.i = k; return; }
    var c = currentItem();
    if (c) { Q.list.splice(Math.min(Q.i, Q.list.length), 0, c); saveQ(); }
  }

  function rowFor(s) {
    if (!s) { return null; }
    var rows = $$("#stationList .srow");
    for (var i = 0; i < rows.length; i++) { if (rows[i].getAttribute("aria-label") === s.name) { return rows[i]; } }
    return null;
  }
  /* التشغيل بيتم بنفس زرار المحطة الموجود في القائمة، عشان كل منطق التطبيق
     (إيقاف التلاوة، markStation، بدائل البث، mediaSession، مؤقت النوم) يشتغل
     زي ما هو. زرار المحطة بيعمل toggle لو نفس المحطة، فبنحط محطة مؤقتة الأول
     عشان المسار يبقى «محطة جديدة» ويبدأ من الأول. */
  function playItem(it) {
    if (!it) { return false; }
    var s = byId(it.id);
    var row = rowFor(s);
    if (!row) { return false; }
    state().station = "__p3";
    if (it.surah) { state().reciterSurah = it.surah; }
    saveState();
    row.click();
    return true;
  }

  function step(d) {
    syncQueue();
    var n = Q.list.length;
    if (!n) { return; }
    var wrap = (Q.kind === "live");
    var j = Q.i + d;
    if (j < 0) { if (!wrap) { toast("دي أول حاجة في القائمة"); return; } j = n - 1; }
    if (j > n - 1) { if (!wrap) { toast("دي آخر حاجة في القائمة"); return; } j = 0; }
    var it = Q.list[j];
    if (!it) { return; }
    Q.i = j;
    saveQ();
    if (playItem(it)) { paint(); }
  }

  function shuffleNow() {
    syncQueue();
    var n = Q.list.length;
    if (n < 2) { toast("مفيش غير مصدر واحد في القسم ده"); return; }
    var j = -1, k, t;
    for (t = 0; t < 40; t++) { k = Math.floor(Math.random() * n); if (k !== Q.i) { j = k; break; } }
    if (j < 0) { j = (Q.i + 1) % n; }
    var it = Q.list[j];
    Q.i = j;
    saveQ();
    if (!playItem(it)) { return; }
    var s = byId(it.id);
    toast("عشوائي: " + (it.surah ? surahTitle(it.surah) : (s ? s.name : "")));
    paint();
  }

  /* ---------------- مفضلة (نفس زرار ★ الموجود) ---------------- */
  function favOn() {
    var s = curStation();
    return !!(s && (state().favs || []).indexOf(s.id) > -1);
  }
  function favToggle() {
    var row = rowFor(curStation());
    var star = row ? row.querySelector(".star") : null;
    if (!star) { return; }
    star.click();
    paint();
  }

  /* ---------------- مشاركة اللي شغال ---------------- */
  function shareNow() {
    var s = curStation();
    if (!s) { return; }
    var what = isRec(s) ? (surahTitle(surahNo()) + " بصوت " + s.name) : (s.name + " — بث مباشر");
    var txt = "بسمع " + what + "\nمن تطبيق إذاعة القرآن الكريم\n" + APP_URL;
    if (navigator.share) {
      try { navigator.share({ title: "إذاعة القرآن الكريم", text: txt }).catch(function () { }); return; } catch (e) { }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast("اتنسخ — الصقه في أي مكان"); }, function () { toast("مش قادر يشارك دلوقتي"); });
      return;
    }
    toast("مش قادر يشارك دلوقتي");
  }

  /* ---------------- «استمع لاحقاً» (audio-extra.js) ---------------- */
  function AXapi() { return window.AX || null; }
  function laterAdd() {
    var s = curStation();
    if (!s) { return; }
    var A = AXapi();
    if (!A || !A.add) { toast("«استمع لاحقاً» مش متاح دلوقتي"); return; }
    A.add(isRec(s) ? { k: "surah", rid: s.id, s: surahNo() } : { k: "live", id: s.id });
  }

  /* ================================================================
     واجهة المشغل
     ================================================================ */
  var deck = null, badge = null, chipFav = null, btnPrev = null, btnNext = null, sheetOn = false;

  function buildDeck() {
    var card = document.querySelector("#view-radio .card.player");
    if (!card || deck) { return; }

    deck = mk("div", "p3-deck");
    deck.id = "p3deck";
    deck.innerHTML =
      '<div class="skiprow p3-ctl">' +
        '<button type="button" class="skipbtn" id="p3prev" aria-label="اللي قبله">' + IC.prev + '</button>' +
        '<button type="button" class="skipbtn" id="p3back" aria-label="رجوع 10 ثوان">' + IC.back10 + '<span>10</span></button>' +
        '<button type="button" class="skipbtn" id="p3fwd" aria-label="تقديم 10 ثوان"><span>10</span>' + IC.fwd10 + '</button>' +
        '<button type="button" class="skipbtn" id="p3next" aria-label="اللي بعده">' + IC.next + '</button>' +
      '</div>' +
      '<div class="sleeprow p3-acts">' +
        '<button type="button" class="chip" id="p3shuffle">' + IC.shuffle + ' عشوائي</button>' +
        '<button type="button" class="chip" id="p3queue">' + IC.list + ' القائمة <b class="p3-badge" id="p3badge">0</b></button>' +
        '<button type="button" class="chip" id="p3fav" aria-pressed="false">' + IC.heart + ' <span id="p3favTxt">مفضلة</span></button>' +
        '<button type="button" class="chip" id="p3later">' + IC.plus + ' استمع لاحقاً</button>' +
        '<button type="button" class="chip" id="p3share">' + IC.share + ' مشاركة</button>' +
      '</div>';

    var anchor = $("retryBtn");
    if (anchor && anchor.parentNode === card) { card.insertBefore(deck, anchor.nextSibling); }
    else { card.appendChild(deck); }

    /* صف الأزرار القديم (10 ث / السابقة / التالية / 10 ث) بقى مكرر:
       نفس الوظايف موجودة في صف التحكم الجديد. بنشيله من الشاشة، وبنحتفظ
       بزرارَي الـ10 ث عشان نضغطهم برمجيًا (نفس المنطق بالظبط). */
    var oldBack = $("skipBack"), oldFwd = $("skipFwd");
    var oldRow = document.querySelector("#view-radio .card.player .skiprow:not(.p3-ctl)");
    if (oldRow && oldRow.parentNode) { oldRow.parentNode.removeChild(oldRow); }

    badge = $("p3badge");
    chipFav = $("p3fav");
    btnPrev = $("p3prev");
    btnNext = $("p3next");

    $("p3prev").addEventListener("click", function () { step(-1); });
    $("p3next").addEventListener("click", function () { step(1); });
    $("p3back").addEventListener("click", function () { if (oldBack) { oldBack.click(); } });
    $("p3fwd").addEventListener("click", function () { if (oldFwd) { oldFwd.click(); } });
    $("p3shuffle").addEventListener("click", shuffleNow);
    $("p3queue").addEventListener("click", openSheet);
    $("p3fav").addEventListener("click", favToggle);
    $("p3later").addEventListener("click", laterAdd);
    $("p3share").addEventListener("click", shareNow);
  }

  /* ---------------- الشيت ---------------- */
  var sBack = null, sSheet = null;

  function sheetEls() {
    if (sSheet) { return; }
    sBack = mk("div", "m22-back");
    sBack.addEventListener("click", closeSheet);
    sSheet = mk("div", "m22-sheet");
    sSheet.id = "p3sheet";
    sSheet.setAttribute("role", "dialog");
    sSheet.setAttribute("aria-modal", "true");
    sSheet.setAttribute("aria-label", "قائمة الانتظار");
    document.body.appendChild(sBack);
    document.body.appendChild(sSheet);
  }

  function openSheet() {
    sheetEls();
    syncQueue();
    sSheet.innerHTML = "";

    var hd = mk("div", "m22-hd");
    hd.appendChild(mk("b", null, "قائمة الانتظار"));
    var x = mk("button", "m22-x");
    x.type = "button";
    x.innerHTML = IC.x;
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", closeSheet);
    hd.appendChild(x);
    sSheet.appendChild(hd);

    var body = mk("div", "m22-body");
    sSheet.appendChild(body);

    var s = curStation();
    body.appendChild(mk("div", "m22-note",
      (isRec(s) ? ("سور " + s.name) : "الإذاعات") + " — اللي جاي بالترتيب، و«التالي» بيمشي عليه"));

    if (!Q.list.length) { body.appendChild(mk("div", "m22-note", "القائمة فاضية.")); }

    Q.list.slice(Q.i).forEach(function (it, n) {
      var i = Q.i + n;
      var st = byId(it.id);
      if (!st) { return; }
      var isNow = (i === Q.i);
      var row = mk("div", "m22-tool p3-row" + (isNow ? " p3-now" : ""));
      row.appendChild(mk("span", "p3-n", String(i + 1)));

      var tx = mk("div", "p3-tx");
      var l1 = mk("div");
      l1.appendChild(mk("b", null, it.surah ? surahTitle(it.surah) : st.name));
      var l2 = mk("div");
      l2.appendChild(mk("span", "smeta", it.surah ? ("بصوت " + st.name) : (st.tag || "بث مباشر")));
      tx.appendChild(l1);
      tx.appendChild(l2);
      row.appendChild(tx);

      if (isNow) {
        row.appendChild(mk("span", "smeta", "شغال دلوقتي"));
      } else {
        if (n > 1) {
          var up = mk("button", "rshare");
          up.type = "button";
          up.innerHTML = IC.up;
          up.setAttribute("aria-label", "اطلع فوق");
          up.addEventListener("click", function () { moveItem(i, -1); });
          row.appendChild(up);
        }
        if (i < Q.list.length - 1) {
          var dn = mk("button", "rshare");
          dn.type = "button";
          dn.innerHTML = IC.down;
          dn.setAttribute("aria-label", "انزل تحت");
          dn.addEventListener("click", function () { moveItem(i, 1); });
          row.appendChild(dn);
        }
        var del = mk("button", "rshare");
        del.type = "button";
        del.innerHTML = IC.x;
        del.setAttribute("aria-label", "شيل من القائمة");
        del.addEventListener("click", function () { removeItem(i); });
        row.appendChild(del);
      }
      body.appendChild(row);
    });

    laterSection(body);

    var rem = sleepRemain();
    if (rem > 0) {
      body.appendChild(mk("div", "m22-note", "مؤقت النوم شغال — فاضل " + mmss(rem / 1000) + "، وهيوقف الصوت لوحده"));
    }
    body.appendChild(mk("div", "m22-note", "الترتيب اللي فوق هو ترتيب التشغيل. «السابق» بيرجع في نفس القائمة."));

    sBack.classList.add("on");
    sSheet.classList.add("on");
    sheetOn = true;
    paint();

    /* أسماء السور بتيجي بعد التحميل — لو لسه، نعيد الرسم مرة بعد شوية */
    if (isRec(s) && namesPending() && (openSheet.tries = (openSheet.tries || 0) + 1) <= 6) {
      setTimeout(function () { if (sheetOn) { openSheet(); } }, 600);
    } else { openSheet.tries = 0; }
  }

  /* قسم «استمع لاحقاً» — نفس القائمة اللي في التطبيق، من غير نسخة تانية */
  function laterSection(body) {
    var A = AXapi();
    if (!A || !A.state) { return; }
    var stt = A.state() || {};
    var list = stt.queue || [];
    var now = stt.now || null;

    var head = mk("div", "shead");
    head.appendChild(mk("div", "stitle", "استمع لاحقاً"));
    head.appendChild(mk("div", "smeta", list.length ? (list.length + " في القائمة") : "فاضية"));
    body.appendChild(head);

    if (now) {
      var r0 = mk("div", "m22-tool p3-row");
      var t0 = mk("div", "p3-tx");
      var q1 = mk("div"); q1.appendChild(mk("b", null, laterTitle(A, now)));
      var q2 = mk("div"); q2.appendChild(mk("span", "smeta", "شغال من «استمع لاحقاً»"));
      t0.appendChild(q1); t0.appendChild(q2);
      r0.appendChild(t0);
      body.appendChild(r0);
    }

    list.slice(0, 4).forEach(function (it, i) {
      var r = mk("div", "m22-tool p3-row");
      r.appendChild(mk("span", "p3-n", String(i + 1)));
      var t = mk("div", "p3-tx");
      var s1 = mk("div"); s1.appendChild(mk("b", null, laterTitle(A, it)));
      var s2 = mk("div"); s2.appendChild(mk("span", "smeta", laterSub(A, it)));
      t.appendChild(s1); t.appendChild(s2);
      r.appendChild(t);
      body.appendChild(r);
    });
    if (list.length > 4) { body.appendChild(mk("div", "m22-note", "و" + (list.length - 4) + " كمان في القائمة")); }

    var acts = mk("div", "sleeprow");
    if (list.length) {
      var play = mk("button", "chip", "شغّل «استمع لاحقاً»");
      play.type = "button";
      play.addEventListener("click", function () {
        try { A.play(list[0]); closeSheet(); } catch (e) { toast("مش قادر يشغّل"); }
      });
      acts.appendChild(play);
    }
    var open = mk("button", "chip", "افتح «استمع لاحقاً»");
    open.type = "button";
    open.addEventListener("click", function () {
      try { closeSheet(); A.go("queue"); } catch (e) { }
    });
    acts.appendChild(open);
    body.appendChild(acts);

    if (!list.length && !now) {
      body.appendChild(mk("div", "m22-note", "زرار «استمع لاحقاً» جنب التحكم بيضيف اللي شغال هنا."));
    }
  }

  /* أسماء عناصر «استمع لاحقاً» من غير ما نعيد بناء منطقها */
  function laterTitle(A, it) {
    if (!it) { return ""; }
    if (it.k === "surah") { return surahTitle(it.s); }
    if (it.k === "live") { var st = byId(it.id); return st ? st.name : "بث مباشر"; }
    if (it.k === "story") { return "قصة"; }
    if (it.k === "ayah") { return surahTitle(it.s) + " — آية " + it.a; }
    return "عنصر";
  }
  function laterSub(A, it) {
    if (!it) { return ""; }
    if (it.k === "surah") { var st = byId(it.rid); return st ? ("بصوت " + st.name) : "تلاوة"; }
    if (it.k === "live") { return "بث مباشر"; }
    if (it.k === "story") { return "قصص الأنبياء"; }
    if (it.k === "ayah") { return "آية"; }
    return "";
  }

  /* أسماء السور لسه بتتحمّل؟ (التطبيق بيرجّع «سورة 1» لحد ما القائمة توصل) */
  function namesPending() {
    return surahName(1) === "سورة 1" || surahName(2) === "سورة 2";
  }

  function closeSheet() {
    if (sBack) { sBack.classList.remove("on"); }
    if (sSheet) { sSheet.classList.remove("on"); }
    sheetOn = false;
  }

  function moveItem(i, d) {
    var j = i + d;
    if (j < 0 || j > Q.list.length - 1) { return; }
    var t = Q.list[i];
    Q.list[i] = Q.list[j];
    Q.list[j] = t;
    if (Q.i === i) { Q.i = j; }
    else if (Q.i === j) { Q.i = i; }
    saveQ();
    openSheet();
  }

  function removeItem(i) {
    if (i === Q.i) { return; }               /* اللي شغال مش بيتشال */
    Q.list.splice(i, 1);
    if (i < Q.i) { Q.i -= 1; }
    clampI();
    saveQ();
    openSheet();
    toast("اتشال من القائمة");
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sheetOn) { closeSheet(); }
  });

  /* ================================================================
     الرسم والمزامنة
     ================================================================ */
  /* الوقت المتبقي بيتكتب في #totalTime نفسه (بعد ما app.js بيكتب الإجمالي)،
     فمافيش عنصر جديد ولا ستايل جديد، والشريط هو شريط المشغل الأصلي. */
  function paintTime() {
    if (!deck) { return; }
    var s = curStation();
    if (!s || !isRec(s)) { return; }
    var a = B.audio;
    var d = isFinite(a.duration) ? a.duration : 0;
    var c = a.currentTime || 0;
    var tot = $("totalTime");
    if (tot && d > 0) {
      if (tot.getAttribute("dir") !== "ltr") { tot.setAttribute("dir", "ltr"); }
      tot.textContent = "-" + mmss(Math.max(0, d - c));
    }
  }

  function paint() {
    if (!deck) { return; }
    var s = curStation();
    if (!s) { return; }
    syncQueue();
    var rec = isRec(s);

    var up = Math.max(0, Q.list.length - 1 - Q.i);
    if (badge) {
      badge.textContent = String(up);
      badge.style.display = up ? "" : "none";
    }
    var on = favOn();
    if (chipFav) {
      chipFav.classList.toggle("sel", on);
      chipFav.setAttribute("aria-pressed", on ? "true" : "false");
      var t = $("p3favTxt");
      if (t) { t.textContent = on ? "في المفضلة" : "مفضلة"; }
    }
    /* أزرار السابق/التالي بتتقفل عند آخر القائمة (سور)، والإذاعات بتلف */
    if (btnPrev && btnNext) {
      if (rec) {
        btnPrev.disabled = (Q.i <= 0);
        btnNext.disabled = (Q.i >= Q.list.length - 1);
      } else {
        btnPrev.disabled = false;
        btnNext.disabled = false;
      }
    }
    /* الـ10 ث مالهاش معنى في البث المباشر */
    var b10 = $("p3back"), f10 = $("p3fwd");
    if (b10) { b10.style.display = rec ? "" : "none"; }
    if (f10) { f10.style.display = rec ? "" : "none"; }

    if (rec) { paintTime(); }
    if (sheetOn) { markNow(); }
  }

  function markNow() {
    if (!sSheet) { return; }
    var rows = sSheet.querySelectorAll(".p3-row");
    for (var i = 0; i < rows.length; i++) { rows[i].classList.toggle("p3-now", i === Q.i); }
  }

  /* ================================================================
     آخر سورة: التطبيق بيروح للسورة اللي بعدها لوحده — بنخليها تمشي على
     القائمة بالترتيب (عشان الحذف والترتيب يبقى له معنى)، ولو مفيش جاي
     بنسيبه يتصرف زي ما هو.
     ================================================================ */
  document.addEventListener("ended", function (e) {
    if (e.target !== B.audio) { return; }
    try {
      var s = curStation();
      if (!isRec(s)) { return; }
      if (sleepRemain() === 0 && Number(state().sleepEnd) > 0) { return; }  /* المؤقت قافل */
      syncQueue();
      var j = Q.i + 1;
      if (j > Q.list.length - 1) { return; }
      var it = Q.list[j];
      if (!it || it.id !== s.id || it.surah === surahNo()) { return; }
      if (!rowFor(byId(it.id))) { return; }
      e.stopPropagation();                 /* من غير ما app.js يقلب على السورة اللي بعدها */
      Q.i = j;
      saveQ();
      playItem(it);
      paint();
    } catch (err) { }
  }, true);

  /* ================================================================
     التشغيل
     ================================================================ */
  function init() {
    buildDeck();
    if (!deck) { return; }
    var a = B.audio;
    a.addEventListener("timeupdate", paintTime);
    a.addEventListener("loadedmetadata", paint);
    a.addEventListener("durationchange", paint);
    a.addEventListener("playing", paint);
    a.addEventListener("pause", paint);
    var nm = $("stationName");
    if (nm && window.MutationObserver) {
      new MutationObserver(function () { paint(); }).observe(nm, { childList: true, characterData: true, subtree: true });
    }
    var pick = $("surahPick");
    if (pick) { pick.addEventListener("change", function () { setTimeout(paint, 60); }); }
    syncQueue();
    paint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
