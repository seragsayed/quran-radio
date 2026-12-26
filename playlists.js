/* ============================================================================
   playlists.js — بند ١٥٨: قوائم التشغيل في المشغل
   ----------------------------------------------------------------------------
   ملف مستقل. مفيش أي تعديل على app.js ولا player-extra.js ولا audio-extra.js.
   الجسر الوحيد: window.QR (state / save / stations / surahName / toast / stopRadio).

   اللي بيعمله:
     • تبويب «قوائم التشغيل» جوه شاشة المشغل، جنب المشغل نفسه.
     • المستخدم يعمل قوائم، يضيف تلاوات (قارئ + سورة)، يرتّبها (فوق/تحت)،
       يشغّلها بالترتيب، يحذف بند أو قائمة كاملة.
     • كله محلي في localStorage (qr_pl_v1) ويفضل بعد ما التطبيق يتقفل.
     • التشغيل نفسه بنفس زرار المحطة الموجود في «اختر مصدر» — يعني كل منطق
       التطبيق (إيقاف التلاوة عند تشغيل الإذاعة، مؤقت النوم، mediaSession)
       شغال زي ما هو، مفيش مشغل تاني.
     • آخر السورة: بنكمّل على البند اللي بعدها في القائمة. لو خلصت القائمة
       بنوقف ونقول للمستخدم، بدل ما التطبيق يقلب على السورة اللي بعدها لوحده.

   ملاحظة ترتيب التحميل: الملف ده بيتحمّل قبل player-extra.js في index.html،
   عشان مستمع «ended» بتاعنا يبقى الأول. لو القائمة شغالة، هو اللي بيقرر
   اللي بعدها وبيوقف الباقي (stopImmediatePropagation) — عشان مايتشغّلش
   مصدرين ورا بعض.
   ========================================================================== */
(function () {
  "use strict";

  var Q = window.QR;          /* showView / toast (جسر app.js) */
  var A = window.QRA;         /* audio / stations / state (جسر المشغل) */
  if (!Q || !A || !A.audio) { return; }

  var K = "qr_pl_v1";
  var K_RESUME = "qr_ar_resume_v1";

  var $ = function (id) { return document.getElementById(id); };
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(m) { try { if (Q.toast) { Q.toast(m); } else if (A.toast) { A.toast(m); } } catch (e) { } }
  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; }
    catch (e) { return d; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ------------------------------ البيانات ------------------------------ */
  var D = read(K, null);
  if (!D || typeof D !== "object") { D = {}; }
  if (!D.lists || !D.lists.length || Object.prototype.toString.call(D.lists) !== "[object Array]") { D.lists = []; }
  if (!D.active || typeof D.active !== "object") { D.active = null; }
  if (typeof D.seq !== "number") { D.seq = D.lists.length; }
  if (!D.open || typeof D.open !== "string") { D.open = D.lists.length ? D.lists[0].id : ""; }
  if (!D.tab) { D.tab = "lists"; }
  D.v = 1;

  function saveD() { write(K, D); }
  function listById(id) {
    for (var i = 0; i < D.lists.length; i++) { if (D.lists[i].id === id) { return D.lists[i]; } }
    return null;
  }
  function newId() { D.seq += 1; return "l" + D.seq.toString(36) + Math.floor(Math.random() * 900 + 100).toString(36); }

  /* ------------------------------ السور ------------------------------ */
  var SURAHS = null;
  function loadSurahs(cb) {
    if (SURAHS) { cb(); return; }
    fetch("./quran/surahs.json").then(function (r) {
      if (!r.ok) { throw new Error("http"); }
      return r.json();
    }).then(function (j) {
      SURAHS = (j || []).map(function (s) {
        return { n: +s.number, name: String(s.name), ayahs: +s.numberOfAyahs };
      }).filter(function (s) { return s.n && s.name; });
      cb();
    }).catch(function () {
      SURAHS = [];
      cb();
    });
  }
  function surahName(n) {
    n = +n;
    if (SURAHS) {
      for (var i = 0; i < SURAHS.length; i++) { if (SURAHS[i].n === n) { return SURAHS[i].name; } }
    }
    try { var t = A.surahName(n); if (t) { return t; } } catch (e) { }
    return "سورة " + n;
  }

  /* ------------------------------ المصادر ------------------------------ */
  function stations() { try { return A.stations() || []; } catch (e) { return []; } }
  function reciters() {
    return stations().filter(function (s) { return s.type === "reciter"; });
  }
  function stationById(id) {
    var L = stations();
    for (var i = 0; i < L.length; i++) { if (L[i].id === id) { return L[i]; } }
    return null;
  }
  function appState() { try { return A.state || {}; } catch (e) { return {}; } }
  function rowFor(s) {
    if (!s) { return null; }
    var rows = document.querySelectorAll("#stationList .srow");
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].getAttribute("aria-label") === s.name) { return rows[i]; }
    }
    return null;
  }
  function countTxt(n) {
    if (n === 1) { return "تلاوة واحدة"; }
    if (n === 2) { return "تلاوتين"; }
    if (n >= 3 && n <= 10) { return n + " تلاوات"; }
    return n + " تلاوة";
  }
  function surahTitle(n) { return "سورة " + surahName(n); }
  function isRecPlaying() {
    var st = appState();
    var s = stationById(st.station);
    return !!(s && s.type === "reciter");
  }
  function curItem() {
    var st = appState();
    var s = stationById(st.station);
    if (!s || s.type !== "reciter") { return null; }
    return { id: s.id, s: Number(st.reciterSurah) || 1 };
  }

  /* ------------------------------ التشغيل ------------------------------ */
  /* بنشغّل بنفس زرار المحطة الموجود، زي player-extra.js بالظبط: نحط محطة
     مؤقتة عشان الزرار يبقى «محطة جديدة» وميعملش toggle ويوقف الصوت. */
  function playItem(it) {
    if (!it) { return false; }
    var s = stationById(it.id);
    var row = rowFor(s);
    if (!row) { return false; }
    var st = appState();
    st.station = "__qpl";
    st.reciterSurah = Number(it.s) || 1;
    try { A.save(); } catch (e) { }
    row.click();
    return true;
  }

  function activeInfo() {
    if (!D.active) { return null; }
    var list = listById(D.active.lid);
    if (!list || !list.items.length) { return null; }
    var i = Math.max(0, Math.min(Number(D.active.i) || 0, list.items.length - 1));
    return { list: list, i: i, item: list.items[i] };
  }
  /* هل اللي شغال دلوقتي هو بند القائمة فعلًا؟ (لو المستخدم غيّر المحطة بنفسه
     بنسيب القائمة، ما بنخطفش الصوت) */
  function stillOnItem() {
    var a = activeInfo();
    if (!a) { return false; }
    var c = curItem();
    return !!(c && c.id === a.item.id && c.s === Number(a.item.s));
  }

  function playList(lid, from) {
    var list = listById(lid);
    if (!list || !list.items.length) { toast("القائمة فاضية — ضيف تلاوة الأول"); return; }
    var i = Math.max(0, Math.min(Number(from) || 0, list.items.length - 1));
    D.active = { lid: lid, i: i };
    saveD();
    if (playItem(list.items[i])) {
      var s = stationById(list.items[i].id);
      toast("بيشغّل «" + list.name + "» — " + surahTitle(list.items[i].s) + (s ? " · " + s.name : ""));
    } else {
      D.active = null;
      saveD();
      toast("مش قادر يشغّل دلوقتي — جرّب تاني");
    }
    render();
  }

  function clearActive() {
    if (!D.active) { return; }
    D.active = null;
    saveD();
  }

  /* نفس اللي audio-resilience.js بيعمله في ended: بنشيل موضع الاستئناف
     للسورة اللي خلصت، عشان «كمّل من حيث ما وقفت» مايفضلش عند آخرها */
  function dropResume(id, s) {
    try {
      var rec = read(K_RESUME, {}) || {};
      var key = id + "|" + s;
      if (rec[key]) { delete rec[key]; write(K_RESUME, rec); }
    } catch (e) { }
  }

  /* ------------------------------ آخر السورة ------------------------------ */
  document.addEventListener("ended", function (e) {
    if (!e.target || e.target !== A.audio) { return; }
    var a = activeInfo();
    if (!a) { return; }
    if (!stillOnItem()) { clearActive(); return; }
    e.stopImmediatePropagation();

    dropResume(a.item.id, a.item.s);
    var nxt = a.i + 1;
    if (nxt < a.list.items.length) {
      D.active = { lid: a.list.id, i: nxt };
      saveD();
      var ok = playItem(a.list.items[nxt]);
      if (!ok) { clearActive(); }
      render();
      return;
    }
    clearActive();
    try { if (A.stopRadio) { A.stopRadio(); } } catch (err) { }
    toast("خلصت «" + a.list.name + "»");
    render();
  }, true);

  /* ============================== الواجهة ============================== */
  var card = null, body = null, nameRow = null;

  function buildCard() {
    if (card || $("qplCard")) { card = $("qplCard"); body = $("qplBody"); return; }
    var player = document.querySelector("#view-radio .card.player");
    if (!player || !player.parentNode) { return; }
    card = mk("div", "card qpl");
    card.id = "qplCard";
    card.innerHTML =
      '<div class="qpl-seg" role="tablist" aria-label="المشغل وقوائم التشغيل">' +
      '<button type="button" class="on" role="tab" aria-selected="true" data-qpl-tab="lists">قوائم التشغيل</button>' +
      '<button type="button" role="tab" aria-selected="false" data-qpl-tab="add">إضافة تلاوة</button>' +
      '</div>' +
      '<div id="qplBody"></div>';
    player.parentNode.insertBefore(card, player.nextSibling);
    body = $("qplBody");

    Array.prototype.forEach.call(card.querySelectorAll("[data-qpl-tab]"), function (b) {
      b.addEventListener("click", function () { setTab(b.getAttribute("data-qpl-tab")); });
    });
    body.addEventListener("click", onBodyClick);
    body.addEventListener("change", onBodyChange);
  }

  function setTab(t) {
    D.tab = (t === "add") ? "add" : "lists";
    saveD();
    Array.prototype.forEach.call(card.querySelectorAll("[data-qpl-tab]"), function (b) {
      var on = b.getAttribute("data-qpl-tab") === D.tab;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    render();
  }

  /* ---------- تبويب القوائم ---------- */
  function renderLists() {
    var a = activeInfo();
    var html = '<div class="qpl-head">' +
      '<div class="qpl-h"><b>قوائمي</b><span>' + D.lists.length + '</span></div>' +
      '<button type="button" class="qpl-new" id="qplNew">+ قائمة جديدة</button>' +
      '</div>' +
      '<div class="qpl-name" id="qplNameRow" hidden>' +
      '<input id="qplNameInp" type="text" maxlength="40" placeholder="اسم القائمة" aria-label="اسم القائمة">' +
      '<button type="button" class="qpl-ok" id="qplNameOk">حفظ</button>' +
      '<button type="button" class="qpl-cancel" id="qplNameCancel">إلغاء</button>' +
      '</div>';

    if (!D.lists.length) {
      html += '<div class="qpl-empty"><b>لسه مفيش قوائم.</b><span>اعمل قائمة، ضيف فيها تلاوات، وشغّلها بالترتيب.</span></div>';
      return html;
    }

    html += '<div class="qpl-lists">';
    D.lists.forEach(function (list) {
      var on = !!(a && a.list.id === list.id);
      var open = D.open === list.id;
      var first = list.items.length ? (surahName(list.items[0].s)) : "";
      var sub = list.items.length
        ? (countTxt(list.items.length) + (on ? " · شغال دلوقتي" : "") + (first ? " · يبدأ بـ" + first : ""))
        : "فاضية — ضيف تلاوة";
      html += '<div class="qpl-row' + (on ? " on" : "") + '">' +
        '<button type="button" class="qpl-play" data-play="' + esc(list.id) + '" aria-label="شغّل ' + esc(list.name) + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg></button>' +
        '<button type="button" class="qpl-meta" data-open="' + esc(list.id) + '" aria-expanded="' + (open ? "true" : "false") + '">' +
        '<b>' + esc(list.name) + '</b><span>' + esc(sub) + '</span></button>' +
        '<button type="button" class="qpl-ren" data-ren="' + esc(list.id) + '" aria-label="تغيير الاسم">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 19.4l.9-3.6 9.1-9.1 2.7 2.7-9.1 9.1z"/><path d="M14 5.3l1.6-1.6a1.4 1.4 0 0 1 2 0l1.7 1.7a1.4 1.4 0 0 1 0 2L17.7 9z"/></svg></button>' +
        '<button type="button" class="qpl-x" data-del="' + esc(list.id) + '" aria-label="حذف القائمة">✕</button>' +
        '</div>';
      if (open) {
        html += '<div class="qpl-open">';
        if (!list.items.length) {
          html += '<div class="qpl-open-empty">مفيش تلاوات في القائمة دي. افتح تبويب «إضافة تلاوة».</div>';
        } else {
          list.items.forEach(function (it, i) {
            var st = stationById(it.id);
            var now = !!(a && a.list.id === list.id && a.i === i);
            html += '<div class="qpl-t' + (now ? " now" : "") + '">' +
              '<span class="qpl-n">' + (i + 1) + '</span>' +
              '<button type="button" class="qpl-go" data-go="' + esc(list.id) + ":" + i + '">' +
              '<b>' + esc(surahName(it.s)) + '</b><span>' + esc(st ? st.name : it.id) + '</span></button>' +
              '<span class="qpl-mv">' +
              '<button type="button" data-up="' + esc(list.id) + ":" + i + '" aria-label="فوق"' + (i === 0 ? " disabled" : "") + '>▲</button>' +
              '<button type="button" data-dn="' + esc(list.id) + ":" + i + '" aria-label="تحت"' + (i === list.items.length - 1 ? " disabled" : "") + '>▼</button>' +
              '</span>' +
              '<button type="button" class="qpl-rm" data-rm="' + esc(list.id) + ":" + i + '" aria-label="حذف">✕</button>' +
              '</div>';
          });
        }
        html += '</div>';
      }
    });
    html += '</div>';
    return html;
  }

  /* ---------- تبويب الإضافة ---------- */
  function renderAdd() {
    var recs = reciters();
    if (!recs.length) { return '<div class="qpl-empty"><b>مفيش قرّاء متاحين دلوقتي.</b></div>'; }
    var cur = curItem();
    var html = '<div class="qpl-add">' +
      '<label class="qpl-lb" for="qplRec">القارئ</label>' +
      '<select id="qplRec" class="qpl-sel">' +
      recs.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join("") +
      '</select>' +
      '<label class="qpl-lb" for="qplSur">السورة</label>' +
      '<select id="qplSur" class="qpl-sel">' +
      (SURAHS && SURAHS.length
        ? SURAHS.map(function (s) { return '<option value="' + s.n + '">' + s.n + " — " + esc(s.name) + '</option>'; }).join("")
        : '<option value="1">1 — الفاتحة</option>') +
      '</select>' +
      '<label class="qpl-lb" for="qplList">القائمة</label>' +
      '<select id="qplList" class="qpl-sel">' +
      (D.lists.length
        ? D.lists.map(function (l) { return '<option value="' + esc(l.id) + '"' + (D.open === l.id ? " selected" : "") + '>' + esc(l.name) + '</option>'; }).join("")
        : '<option value="">قائمة جديدة</option>') +
      '</select>' +
      '<div class="qpl-name" id="qplNewRow"' + (D.lists.length ? " hidden" : "") + '>' +
      '<input id="qplNewName" type="text" maxlength="40" placeholder="اسم القائمة الجديدة" aria-label="اسم القائمة الجديدة">' +
      '</div>' +
      '<button type="button" class="qpl-btn qpl-primary" id="qplAddBtn">أضف للقائمة</button>' +
      (cur ? '<button type="button" class="qpl-btn" id="qplAddNow">أضف اللي شغال دلوقتي (' + esc(surahTitle(cur.s)) + ')</button>' : "") +
      '<div class="qpl-hint">التلاوات محفوظة على جهازك بس، وبتفضل بعد ما تقفل التطبيق.</div>' +
      '</div>';
    return html;
  }

  function render() {
    if (!body) { return; }
    if (D.tab === "add") {
      if (!SURAHS) {
        body.innerHTML = '<div class="qpl-empty"><b>بيجهّز السور…</b></div>';
        loadSurahs(function () { render(); });
        return;
      }
      body.innerHTML = renderAdd();
      return;
    }
    body.innerHTML = renderLists();
  }

  /* ---------- الأحداث ---------- */
  function splitKey(v) {
    var p = String(v || "").split(":");
    return { id: p[0], i: Number(p[1]) || 0 };
  }

  function hitOf(node) {
    var t = node;
    while (t && t !== body) {
      if (t.nodeType === 1) {
        if (t.id === "qplNew" || t.id === "qplNameOk" || t.id === "qplNameCancel" ||
            t.id === "qplAddBtn" || t.id === "qplAddNow") { return t; }
        if (t.getAttribute("data-play") || t.getAttribute("data-open") || t.getAttribute("data-ren") ||
            t.getAttribute("data-del") || t.getAttribute("data-go") || t.getAttribute("data-up") ||
            t.getAttribute("data-dn") || t.getAttribute("data-rm")) { return t; }
      }
      t = t.parentNode;
    }
    return null;
  }

  function onBodyClick(e) {
    var t = hitOf(e.target);
    if (!t) { return; }
    var g = function (a) { return t.getAttribute(a); };

    if (t.id === "qplNew") { showNameEditor("", true); return; }
    if (t.id === "qplNameOk") { commitName(); return; }
    if (t.id === "qplNameCancel") { hideNameEditor(); return; }

    if (g("data-play")) { playList(g("data-play"), 0); return; }
    if (g("data-open")) {
      var oid = g("data-open");
      D.open = (D.open === oid) ? "" : oid;
      saveD();
      render();
      return;
    }
    if (g("data-ren")) { showNameEditor(g("data-ren"), false); return; }
    if (g("data-del")) { askDelete(g("data-del")); return; }
    if (g("data-go")) { var k1 = splitKey(g("data-go")); playList(k1.id, k1.i); return; }
    if (g("data-up")) { move(splitKey(g("data-up")), -1); return; }
    if (g("data-dn")) { move(splitKey(g("data-dn")), 1); return; }
    if (g("data-rm")) { removeItem(splitKey(g("data-rm"))); return; }
    if (t.id === "qplAddBtn") { addItem(); return; }
    if (t.id === "qplAddNow") { addNow(); return; }
  }

  function onBodyChange(e) {
    if (e.target && e.target.id === "qplList") {
      var row = $("qplNewRow");
      if (row) { row.hidden = !!e.target.value; }
    }
  }

  /* ---------- إنشاء / تسمية ---------- */
  var editing = "";

  function showNameEditor(lid, isNew) {
    editing = isNew ? "__new" : lid;
    var row = $("qplNameRow");
    if (!row) { return; }
    var inp = $("qplNameInp");
    row.hidden = false;
    if (inp) {
      var l = lid ? listById(lid) : null;
      inp.value = l ? l.name : "";
      inp.placeholder = l ? "اسم القائمة" : "اسم القائمة الجديدة";
      try { inp.focus(); } catch (e) { }
    }
  }
  function hideNameEditor() {
    editing = "";
    var row = $("qplNameRow");
    if (row) { row.hidden = true; }
  }
  function commitName() {
    var inp = $("qplNameInp");
    var name = inp ? String(inp.value || "").trim() : "";
    if (!name) { toast("اكتب اسم للقائمة"); return; }
    if (editing === "__new") {
      var l = { id: newId(), name: name, items: [], at: Date.now() };
      D.lists.push(l);
      D.open = l.id;
      toast("اتعملت «" + name + "»");
    } else if (editing) {
      var old = listById(editing);
      if (old) { old.name = name; toast("اتغيّر الاسم"); }
    }
    saveD();
    hideNameEditor();
    render();
  }

  /* ---------- حذف ---------- */
  var delArm = "", delTimer = null;

  function askDelete(lid) {
    var list = listById(lid);
    if (!list) { return; }
    if (delArm !== lid) {
      delArm = lid;
      toast("اضغط ✕ تاني عشان تحذف «" + list.name + "»");
      clearTimeout(delTimer);
      delTimer = setTimeout(function () { delArm = ""; }, 4000);
      return;
    }
    delArm = "";
    clearTimeout(delTimer);
    var a = activeInfo();
    if (a && a.list.id === lid) { clearActive(); }
    for (var i = 0; i < D.lists.length; i++) {
      if (D.lists[i].id === lid) { D.lists.splice(i, 1); break; }
    }
    if (D.open === lid) { D.open = D.lists.length ? D.lists[0].id : ""; }
    saveD();
    toast("اتحذفت «" + list.name + "»");
    render();
  }

  /* ---------- ترتيب / حذف بند ---------- */
  function move(key, d) {
    var list = listById(key.id);
    if (!list) { return; }
    var i = key.i, j = i + d;
    if (j < 0 || j >= list.items.length) { return; }
    var t = list.items[i];
    list.items[i] = list.items[j];
    list.items[j] = t;
    if (D.active && D.active.lid === list.id) {
      if (D.active.i === i) { D.active.i = j; }
      else if (D.active.i === j) { D.active.i = i; }
    }
    saveD();
    render();
  }

  function removeItem(key) {
    var list = listById(key.id);
    if (!list) { return; }
    var it = list.items[key.i];
    if (!it) { return; }
    list.items.splice(key.i, 1);
    if (D.active && D.active.lid === list.id) {
      if (!list.items.length) { D.active = null; }
      else if (D.active.i > key.i) { D.active.i -= 1; }
      else if (D.active.i === key.i) { D.active.i = Math.min(D.active.i, list.items.length - 1); }
    }
    saveD();
    toast("اتشالت " + surahTitle(it.s) + " من «" + list.name + "»");
    render();
  }

  /* ---------- إضافة ---------- */
  function targetList() {
    var sel = $("qplList");
    var lid = sel ? String(sel.value || "") : "";
    if (lid) { return listById(lid); }
    var inp = $("qplNewName");
    var name = inp ? String(inp.value || "").trim() : "";
    if (!name) { name = "قائمتي " + (D.lists.length + 1); }
    var l = { id: newId(), name: name, items: [], at: Date.now() };
    D.lists.push(l);
    D.open = l.id;
    return l;
  }

  function push(list, item) {
    var last = list.items[list.items.length - 1];
    if (last && last.id === item.id && Number(last.s) === Number(item.s)) {
      toast("دي آخر حاجة في القائمة أصلًا");
      return false;
    }
    list.items.push(item);
    saveD();
    toast("اتضافت " + surahTitle(item.s) + " لـ«" + list.name + "»");
    return true;
  }

  function addItem() {
    var rec = $("qplRec"), sur = $("qplSur");
    if (!rec || !sur) { return; }
    var list = targetList();
    if (push(list, { id: String(rec.value), s: Number(sur.value) || 1 })) {
      D.tab = "lists";
      saveD();
      setTab("lists");
    } else {
      render();
    }
  }

  function addNow() {
    var c = curItem();
    if (!c) { toast("مفيش تلاوة شغالة دلوقتي"); return; }
    var list = targetList();
    if (push(list, c)) {
      D.tab = "lists";
      saveD();
      setTab("lists");
    } else {
      render();
    }
  }

  /* ============================== التركيب ============================== */
  function boot() {
    buildCard();
    if (!card) { return; }
    /* التاب الافتراضي = قوائم التشغيل */
    Array.prototype.forEach.call(card.querySelectorAll("[data-qpl-tab]"), function (b) {
      var on = b.getAttribute("data-qpl-tab") === D.tab;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    render();
    loadSurahs(function () { if (D.tab === "add") { render(); } });

    /* لو المستخدم غيّر المصدر بنفسه، القائمة بتتوقف عن التحكم في اللي بعدها */
    document.addEventListener("click", function (e) {
      var t = e.target, hit = null;
      while (t && t !== document) {
        if (t.nodeType === 1 && t.classList && t.classList.contains("srow")) { hit = t; break; }
        t = t.parentNode;
      }
      if (!hit) { return; }
      setTimeout(function () { if (D.active && !stillOnItem()) { clearActive(); render(); } }, 80);
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
