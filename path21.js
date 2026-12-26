/* ============================================================================
   path21.js — المسار ٢١: التحميل أوفلاين · إدارة التخزين · موفّر البيانات ·
                إشعار «حان وقت وردك»
   ----------------------------------------------------------------------------
   الملف مستقل: بيستخدم جسر window.QR اللي app.js بيصدّره (showView / state /
   toast / save) وبس. مفيش أي لمس لـ player-extra.js ولا mushaf-extra.js ولا
   settings-hub.js ولا app.js.

   فين بيتخزن الصوت؟ كاش المتصفح باسم qr-offline-v1، والمفتاح هو نفس رابط
   cdn.mp3quran.net اللي المشغّل بيطلبه. عشان كده sw.js (سطر واحد مضاف) بيلاقي
   الملف محمّل ويرجّعه من الكاش — يعني التشغيل أوفلاين بيشتغل من غير ما نلمس
   المشغّل نفسه.
   التحميل الناقص بيتحفظ في IndexedDB (qr21/parts) ويتكمل بـRange request.

   الأرقام كلها لاتينية. الأحجام في شاشة التخزين بتتقري من الكاش نفسه.
   ========================================================================= */
(function () {
  "use strict";

  var B = window.QR;
  if (!B) return;                              /* من غير جسر app.js: الملف بيسكت */

  var REC = (window.AX_RECITERS || []).slice();
  /* بند ١٣٦: نفس helper الصور بتاع app.js (WebP + JPG احتياطي) */
  function p21pic(src){
    if(window.QR_PIC) return window.QR_PIC(src, "");
    return '<img src="' + esc(src) + '" alt="" loading="lazy">';
  }
  var DATA = window.P21_DATA || {};

  var CACHE_NAME = "qr-offline-v1";
  var DB_NAME = "qr21", STORE = "parts";
  var K_IDX = "qr21_idx", K_SET = "qr21_set", K_WIRD = "qr21_wird";
  var CAP_KBPS = 96;                           /* سقف موفّر البيانات */

  /* ------------------------------ أدوات ------------------------------ */
  function $(id) { return document.getElementById(id); }
  function el(t, c, h) { var d = document.createElement(t); if (c) d.className = c; if (h != null) d.innerHTML = h; return d; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  function pad3(n) { return ("00" + n).slice(-3); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function toast(m, t) {
    try { if (window.DS && DS.toast) return DS.toast(m, t); } catch (e) { }
    try { B.toast(m); } catch (e) { }
  }
  function ask(o) {
    try { if (window.DS && DS.confirm) return DS.confirm(o); } catch (e) { }
    return Promise.resolve(window.confirm((o && o.title) || "متأكد؟"));
  }
  function showView(v) { try { B.showView(v); } catch (e) { } }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  function fmtB(b) {
    b = +b || 0;
    if (b < 1024) return num(b) + " بايت";
    if (b < 1048576) return (b / 1024).toFixed(0) + " KB";
    if (b < 1073741824) return (b / 1048576).toFixed(1) + " MB";
    return (b / 1073741824).toFixed(2) + " GB";
  }
  function fmtKB(kb) { return fmtB((+kb || 0) * 1024); }

  function recById(id) { for (var i = 0; i < REC.length; i++) if (REC[i].id === id) return REC[i]; return null; }
  function urlFor(rid, s) { var r = recById(rid); return r ? r.server + pad3(s) + ".mp3" : ""; }
  function sizeKB(rid, s) { var d = DATA[rid]; return d && d.s ? (+d.s.split(",")[s - 1] || 0) : 0; }
  function totalKB(rid) { var d = DATA[rid]; return d ? Math.round(d.total / 1024) : 0; }
  function kbpsOf(rid) { var d = DATA[rid]; return d ? d.k : 0; }

  /* --------------------------- الإعدادات --------------------------- */
  function cfg() { var c = lsGet(K_SET, null) || {}; return { saver: c.saver ? 1 : 0, autoNext: c.autoNext == null ? 1 : (c.autoNext ? 1 : 0) }; }
  function setCfg(o) { var c = cfg(); for (var k in o) c[k] = o[k]; lsSet(K_SET, c); }
  function saver() { return !!cfg().saver; }
  function metered() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || "")));
  }

  /* ---------------------------- الفهرسة ---------------------------- */
  function idx() { var i = lsGet(K_IDX, null); if (!i || !i.items) i = { items: {} }; return i; }
  function idxHas(rid, s) { return !!idx().items[rid + ":" + s]; }
  function idxAdd(rid, s, u) { var i = idx(); i.items[rid + ":" + s] = { u: u, t: Date.now() }; lsSet(K_IDX, i); }
  function idxDel(rid, s) { var i = idx(); delete i.items[rid + ":" + s]; lsSet(K_IDX, i); }
  function idxList(rid) {
    var it = idx().items, out = [];
    for (var k in it) if (k.indexOf(rid + ":") === 0) out.push(+k.split(":")[1]);
    return out.sort(function (a, b) { return a - b; });
  }

  /* -------------------------- IndexedDB (الناقص) -------------------------- */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open(DB_NAME, 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () { var d = rq.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: "k" }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return dbp;
  }
  function idb(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var tx = d.transaction(STORE, mode), st = tx.objectStore(STORE), out = null, rq = fn(st);
        if (rq) { rq.onsuccess = function () { out = rq.result; }; rq.onerror = function () { rej(rq.error); }; }
        tx.oncomplete = function () { res(out); };
        tx.onerror = function () { rej(tx.error); };
      });
    }).catch(function () { return null; });
  }
  function partGet(u) { return idb("readonly", function (st) { return st.get(u); }); }
  function partPut(u, blob, total) { return idb("readwrite", function (st) { return st.put({ k: u, b: blob, t: total || 0, ts: Date.now() }); }); }
  function partDel(u) { return idb("readwrite", function (st) { return st.delete(u); }); }
  function partClear() { return idb("readwrite", function (st) { return st.clear(); }); }

  /* ---------------------------- الكاش ---------------------------- */
  function cache() { return caches.open(CACHE_NAME); }
  var sizeMemo = {};
  function cacheBytes(u) {
    if (sizeMemo[u] != null) return Promise.resolve(sizeMemo[u]);
    return cache().then(function (c) { return c.match(u); }).then(function (r) {
      if (!r) return 0;
      var cl = +(r.headers.get("Content-Length") || 0);
      if (cl) { sizeMemo[u] = cl; return cl; }
      return r.blob().then(function (b) { sizeMemo[u] = b.size; return b.size; });
    }).catch(function () { return 0; });
  }
  function cachedCount() { return Object.keys(idx().items).length; }

  /* ------------------------ محرّك التحميل ------------------------ */
  var queue = [], byKey = {}, active = 0, ctrl = {}, tickTimer = 0;

  function itemOf(k) { return byKey[k]; }
  function queueCount(st) { return queue.filter(function (x) { return !st || x.state === st; }).length; }

  function enqueue(rid, s, quiet) {
    var k = rid + ":" + s;
    if (byKey[k]) {
      var ex = byKey[k];
      if (ex.state === "pause" || ex.state === "err") { ex.state = "queued"; ex.err = ""; pump(); }
      return ex;
    }
    var it = { k: k, rid: rid, s: s, state: "queued", got: 0, total: (sizeKB(rid, s) * 1024) || 0, err: "" };
    queue.push(it); byKey[k] = it;
    if (!quiet) paintQueue();
    pump();
    return it;
  }

  function pump() {
    var max = saver() ? 1 : 2;
    while (active < max) {
      var next = null;
      for (var i = 0; i < queue.length; i++) if (queue[i].state === "queued") { next = queue[i]; break; }
      if (!next) break;
      start(next);
    }
    tick();
  }

  function start(it) {
    var u = urlFor(it.rid, it.s), k = it.k;
    if (!u) { it.state = "err"; it.err = "قارئ مش معروف"; return; }
    var ac = new AbortController(); ctrl[k] = ac;
    var acc = null, chunks = [], total = it.total || 0, lastFlush = 0;
    it.state = "run"; it.err = ""; active++;

    function got() { var n = acc ? acc.size : 0; for (var i = 0; i < chunks.length; i++) n += chunks[i].length; return n; }
    function flush() {
      if (!chunks.length) return Promise.resolve();
      var arr = []; if (acc) arr.push(acc);
      for (var i = 0; i < chunks.length; i++) arr.push(chunks[i]);
      acc = new Blob(arr, { type: "audio/mpeg" }); chunks = []; lastFlush = acc.size;
      return partPut(u, acc, total);
    }

    partGet(u).then(function (p) {
      if (p && p.b && p.b.size) { acc = p.b; total = p.t || total; }
      var headers = acc ? { "Range": "bytes=" + acc.size + "-" } : {};
      return fetch(u, { headers: headers, signal: ac.signal, mode: "cors", credentials: "omit", cache: "no-store" });
    }).then(function (res) {
      if (!res || (!res.ok && res.status !== 206)) throw new Error("HTTP " + (res ? res.status : "?"));
      if (res.status === 206) {
        var m = /\/(\d+)\s*$/.exec(res.headers.get("Content-Range") || "");
        if (m) total = +m[1];
      } else {
        acc = null; total = +(res.headers.get("Content-Length") || 0);
      }
      it.total = total;
      var reader = res.body.getReader();
      return (function read() {
        return reader.read().then(function (r) {
          if (r.done) return;
          if (r.value && r.value.length) {
            chunks.push(r.value);
            it.got = got();
            if (it.got - lastFlush > 1048576) { lastFlush = it.got; flush(); }
            tick();
          }
          return read();
        });
      })();
    }).then(function () {
      return flush().then(function () {
        var blob = acc || new Blob([], { type: "audio/mpeg" });
        return cache().then(function (c) {
          return c.put(u, new Response(blob, { headers: { "Content-Type": "audio/mpeg", "Content-Length": String(blob.size), "Accept-Ranges": "bytes" } }));
        }).then(function () { return partDel(u); }).then(function () {
          sizeMemo[u] = blob.size;
          idxAdd(it.rid, it.s, u);
          it.state = "done"; it.got = blob.size; it.total = blob.size;
        });
      });
    }).catch(function (e) {
      if (e && e.name === "AbortError") { it.state = "pause"; it.got = got(); return flush(); }
      it.state = "err"; it.err = (e && e.message) || "خطأ في الشبكة"; it.got = got();
      return flush();
    }).then(function () {
      active--; delete ctrl[k];
      tick(); paintQueue(); pump();
    });
  }

  function pauseItem(k) { var it = byKey[k]; if (!it) return; if (it.state === "queued") { it.state = "pause"; paintQueue(); tick(); return; } var ac = ctrl[k]; if (ac) ac.abort(); }
  function resumeItem(k) { var it = byKey[k]; if (!it) return; if (it.state === "pause" || it.state === "err") { it.state = "queued"; it.err = ""; paintQueue(); pump(); } }
  function dropItem(k) {
    var it = byKey[k]; if (!it) return;
    if (it.state === "run" && ctrl[k]) ctrl[k].abort();
    queue = queue.filter(function (x) { return x.k !== k; });
    delete byKey[k];
    paintQueue(); paint();
  }
  function delFile(rid, s) {
    var u = urlFor(rid, s);
    return cache().then(function (c) { return c.delete(u); }).then(function () { return partDel(u); }).then(function () {
      delete sizeMemo[u]; idxDel(rid, s); dropItem(rid + ":" + s);
    });
  }
  function pauseAll() { queue.forEach(function (it) { if (it.state === "run" || it.state === "queued") pauseItem(it.k); }); paintQueue(); }
  function resumeAll() { queue.forEach(function (it) { if (it.state === "pause" || it.state === "err") { it.state = "queued"; it.err = ""; } }); paintQueue(); pump(); }
  function clearQueue() {
    queue.slice().forEach(function (it) { if (it.state === "run" && ctrl[it.k]) ctrl[it.k].abort(); });
    queue = queue.filter(function (it) { return it.state === "run"; });
    paintQueue(); paint();
  }

  /* السورة اللي بعدها تتجدول لوحدها (بيتقفل في موفّر البيانات) */
  var lastPlayed = null;
  function autoNext(it) {
    var s = it.s + 1;
    if (s > 114) return;
    if (idxHas(it.rid, s)) return;
    if (byKey[it.rid + ":" + s]) return;
    enqueue(it.rid, s, true);
    toast("بنزّل «" + surahName(s) + "» بعد " + recName(it.rid), "info");
  }
  function recName(id) { var r = recById(id); return r ? r.name : id; }
  var SURAHS = null;
  function surahName(n) {
    if (SURAHS && SURAHS[n - 1]) return SURAHS[n - 1].name;
    return "سورة " + n;
  }
  function surahAyahs(n) { return (SURAHS && SURAHS[n - 1]) ? SURAHS[n - 1].numberOfAyahs : 0; }
  function loadSurahs(cb) {
    if (SURAHS) { cb(); return; }
    fetch("quran/surahs.json").then(function (r) { return r.json(); }).then(function (j) { if (j && j.length) SURAHS = j; cb(); }).catch(function () { cb(); });
  }

  /* ================================ الواجهة ================================ */
  var tab = "rec";        /* rec | store | wird */
  var sub = "";           /* "" = قايمة القرّاء · rid = سور قارئ · rid|juz */
  var storeRows = [];     /* آخر قياس أحجام من الكاش */

  var IC_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  var IC_DL = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10"/><path d="M7.6 9.8 12 14.2l4.4-4.4"/><path d="M5 18.4h14"/></svg>';
  var IC_TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14"/><path d="M9.6 7V5.4h4.8V7"/><path d="M7 7l.8 12h8.4L17 7"/></svg>';
  var IC_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 12.6l4.4 4.4 10-10.2"/></svg>';
  var IC_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z"/></svg>';
  var IC_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg>';
  var IC_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function buildView() {
    if ($("view-downloads")) return;
    var more = $("view-more");
    if (!more || !more.parentNode) return;
    var v = el("div", "view");
    v.id = "view-downloads";
    v.innerHTML =
      '<div class="vhead"><button class="vback" id="p21Back" data-act="back" aria-label="رجوع">' + IC_BACK + '</button>' +
        '<b id="p21Title">التنزيلات</b><span class="vsp"></span><span class="p21-headchip" id="p21HeadChip" hidden></span></div>' +
      '<div class="p21-tabs" role="tablist">' +
        '<button type="button" data-act="tab" data-tab="rec" class="on">التلاوات</button>' +
        '<button type="button" data-act="tab" data-tab="store">التخزين</button>' +
        '<button type="button" data-act="tab" data-tab="wird">الورد</button>' +
      '</div>' +
      '<div id="p21Body"></div>';
    more.parentNode.insertBefore(v, more.nextSibling);
    v.addEventListener("click", onClick);
    v.addEventListener("change", onChange);
    loadSurahs(function () { paint(); });
  }

  function moreButton() {
    var more = document.querySelector("#view-more .morelist");
    if (!more || more.querySelector('[data-p21="dl"]')) return;
    var b = el("button");
    b.setAttribute("data-p21", "dl");
    b.innerHTML = 'تنزيل التلاوات الكاملة<span class="p21-mchip" id="p21MoreChip" hidden>موفّر البيانات</span><span class="chev">' + IC_BACK + '</span>';
    b.addEventListener("click", function () { open("rec"); });
    var anchor = more.querySelector('[data-view="settings"]');
    if (anchor) more.insertBefore(b, anchor); else more.appendChild(b);
  }

  function open(what) {
    if (what === "store" || what === "wird" || what === "rec") { tab = what; sub = ""; }
    else { tab = "rec"; sub = what || ""; }
    showView("downloads");
    paint();
  }

  function headChip() {
    var c = $("p21HeadChip"), m = $("p21MoreChip");
    var on = saver();
    if (c) { c.hidden = !on; c.textContent = "موفّر البيانات"; }
    if (m) m.hidden = !on;
  }

  function paint() {
    headChip();
    var body = $("p21Body");
    if (!body) return;
    var t = $("p21Title");
    if (t) t.textContent = tab === "store" ? "التخزين" : tab === "wird" ? "وردك" : (sub ? recName(sub) : "تنزيل التلاوات الكاملة");
    Array.prototype.forEach.call(document.querySelectorAll("#view-downloads .p21-tabs button"), function (b) {
      b.classList.toggle("on", b.getAttribute("data-tab") === tab);
    });
    if (tab === "store") return paintStore();
    if (tab === "wird") return paintWird();
    body.innerHTML = (sub ? detailHTML(sub) : recitersHTML());
    paintQueue();
  }

  /* --------------------------- تبويب التلاوات --------------------------- */
  function recitersHTML() {
    var h = '<div class="p21-note p21-why">ده بينزّل تلاوة السورة كاملة وتشتغل من غير نت. المصحف نفسه بيقرا آية آية من النت.</div>' + saverStrip() + queueCard() + '<div class="secttl">القرّاء<span class="p21-cnt">' + num(REC.length) + ' قارئ</span></div>';
    h += '<div class="p21-recs">';
    REC.forEach(function (r) {
      var n = idxList(r.id).length, k = kbpsOf(r.id);
      h += '<button type="button" class="p21-rec" data-act="rec" data-rid="' + r.id + '">' +
        '<span class="p21-rph">' + (r.img ? p21pic(r.img) : '<span class="p21-rini">۩</span>') + '</span>' +
        '<span class="p21-rtx"><b>' + esc(r.name) + '</b>' +
          '<span>' + (n ? num(n) + ' سورة محمّلة · ' : '') + 'جودة ' + num(k) + ' ك.ب/ث</span></span>' +
        '<span class="p21-chev">' + IC_BACK + '</span></button>';
    });
    return h + '</div>';
  }

  function saverStrip() {
    var on = saver();
    return '<div class="p21-strip' + (on ? ' on' : '') + '">' +
      '<span class="p21-stripic">' + (on ? IC_CHECK : IC_DL) + '</span>' +
      '<span class="p21-striptx"><b>' + (on ? 'موفّر البيانات شغال' : 'موفّر البيانات مقفول') + '</b>' +
      '<span>' + (on ? 'التحميل التلقائي والجماعي مقفولين · سقف ' + num(CAP_KBPS) + ' ك.ب/ث' : 'بيسمح بالتحميل التلقائي والجماعي') + '</span></span>' +
      '<button type="button" class="p21-sw' + (on ? ' on' : '') + '" data-act="saver" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="موفّر البيانات"><i></i></button>' +
      '</div>';
  }

  function queueCard() {
    if (!queue.length) return '';
    return '<div class="card p21-q" id="p21Q"></div>';
  }

  function paintQueue() {
    var box = $("p21Q");
    if (!box) return;
    if (!queue.length) { box.parentNode && box.parentNode.removeChild(box); return; }
    var done = queueCount("done"), tot = queue.length;
    var got = 0, all = 0;
    queue.forEach(function (it) { got += it.got || 0; all += it.total || 0; });
    var pct = all ? Math.min(100, Math.round(got * 100 / all)) : 0;
    var h = '<div class="shead"><div class="stitle">التحميلات</div><div class="smeta" id="p21QMeta">' +
      num(done) + ' من ' + num(tot) + ' · ' + num(pct) + '%</div></div>' +
      '<div class="p21-bar"><i id="p21QBar" style="width:' + pct + '%"></i></div><div class="p21-qlist">';
    queue.forEach(function (it) {
      var p = it.total ? Math.min(100, Math.round((it.got || 0) * 100 / it.total)) : 0;
      var st = it.state === "done" ? "خلصت" : it.state === "run" ? num(p) + "%" :
        it.state === "pause" ? "متوقفة" : it.state === "err" ? "خطأ" : "في الطابور";
      var act = it.state === "done" ? "qdel" : it.state === "run" ? "qpause" : "qresume";
      h += '<div class="p21-qrow" data-qrow="' + it.k + '">' +
        '<span class="p21-qn">' + num(it.s) + '</span>' +
        '<span class="p21-qtx"><b>' + esc(surahName(it.s)) + '</b><span>' + esc(recName(it.rid)) + ' · ' + st +
          (it.total ? ' · ' + fmtB(it.got || 0) + ' / ' + fmtB(it.total) : '') + '</span>' +
          '<span class="p21-sbar"><i style="width:' + p + '%"></i></span></span>' +
        '<button type="button" class="p21-qbtn" data-act="' + act + '" data-k="' + it.k + '" aria-label="' +
          (it.state === "run" ? "إيقاف مؤقت" : it.state === "done" ? "حذف" : "استكمال") + '">' +
          (it.state === "run" ? IC_PAUSE : it.state === "done" ? IC_TRASH : it.state === "queued" ? IC_PAUSE : IC_PLAY) + '</button>' +
        '</div>';
    });
    h += '</div><div class="p21-qacts">' +
      '<button type="button" class="btn" data-act="qpauseall">إيقاف الكل</button>' +
      '<button type="button" class="btn" data-act="qresumeall">استكمال</button>' +
      '<button type="button" class="btn" data-act="qclear">مسح الطابور</button></div>';
    box.innerHTML = h;
  }

  /* ------------------------- شاشة قارئ واحد ------------------------- */
  function detailHTML(rid) {
    var r = recById(rid);
    if (!r) return '<div class="card"><div class="p21-note">القارئ مش موجود.</div></div>';
    var have = idxList(rid).length, tot = DATA[rid] ? Math.round(DATA[rid].total) : 0;
    var h = '<div class="card p21-rhead">' +
      '<div class="p21-rh1"><span class="p21-rph big">' + (r.img ? p21pic(r.img) : '<span class="p21-rini">۩</span>') + '</span>' +
      '<span class="p21-rtx"><b>' + esc(r.name) + '</b><span>' + esc(r.riwaya || "") + ' · جودة ' + num(kbpsOf(rid)) + ' ك.ب/ث</span></span></div>' +
      '<div class="p21-rh2"><span id="p21RCount">' + num(have) + ' من ' + num(114) + ' سورة</span><span id="p21RSize">' + (have ? '' : fmtB(tot) + ' للقرآن كامل') + '</span></div>' +
      '<div class="p21-rhacts">' +
        '<button type="button" class="btn gold" data-act="all" data-rid="' + rid + '">تحميل كل السور</button>' +
        '<button type="button" class="btn" data-act="juz" data-rid="' + rid + '">تحميل جزء</button>' +
      '</div>' +
      (saver() ? '<div class="p21-note warn">موفّر البيانات شغال: التحميل الجماعي مقفول. نزّل سورة سورة، أو اقفل الموفّر الأول.</div>' : '') +
      '</div>';
    if (sub.indexOf("juz:") === 0) h += juzHTML(rid);
    h += '<div class="secttl">السور</div><div class="p21-slist">';
    for (var s = 1; s <= 114; s++) h += surahRow(rid, s);
    return h + '</div>';
  }

  function surahRow(rid, s) {
    var k = rid + ":" + s, it = byKey[k], has = idxHas(rid, s), kb = sizeKB(rid, s);
    var st, cls = "";
    if (it && it.state === "run") { st = (it.total ? num(Math.min(100, Math.round(it.got * 100 / it.total))) + "%" : "…"); cls = " run"; }
    else if (it && it.state === "queued") { st = "في الطابور"; cls = " run"; }
    else if (it && it.state === "pause") { st = "متوقفة"; cls = " run"; }
    else if (it && it.state === "err") { st = "خطأ — دوس"; cls = " err"; }
    else if (has) { st = "محمّلة · " + fmtKB(kb); cls = " on"; }
    else st = "تنزيل · " + fmtKB(kb);
    var p = (it && it.total) ? Math.min(100, Math.round((it.got || 0) * 100 / it.total)) : 0;
    return '<button type="button" class="p21-srow' + cls + '" data-act="toggle" data-rid="' + rid + '" data-s="' + s + '" data-srow="' + k + '">' +
      '<span class="p21-sn">' + num(s) + '</span>' +
      '<span class="p21-stx"><b>' + esc(surahName(s)) + '</b><span>' + num(surahAyahs(s)) + ' آية</span></span>' +
      '<span class="p21-st" data-st="' + k + '">' + st + '</span>' +
      '<span class="p21-sbar" data-sb="' + k + '"><i style="width:' + p + '%"></i></span>' +
      '</button>';
  }

  function juzHTML(rid) {
    var h = '<div class="card"><div class="shead"><div class="stitle">اختار الجزء</div><div class="smeta">' + esc(recName(rid)) + '</div></div><div class="p21-juz">';
    for (var j = 1; j <= 30; j++) {
      var list = juzSurahs(j), have = list.filter(function (s) { return idxHas(rid, s); }).length;
      h += '<button type="button" class="p21-jz' + (have === list.length ? ' on' : '') + '" data-act="juzdo" data-rid="' + rid + '" data-j="' + j + '">' +
        '<b>' + num(j) + '</b><small>' + num(list.length) + ' سورة</small></button>';
    }
    return h + '</div><div class="p21-note">الملفات بالسورة، فالجزء بينزّل السور اللي فيه كاملة.</div></div>';
  }

  var JUZ = null;
  function juzSurahs(j) {
    /* من quran/juz.json: أول (سورة/آية) لكل جزء — بنحوّلها لقايمة سور */
    if (!JUZ) return [];
    var start = JUZ[j - 1], next = JUZ[j];
    var from = start ? start.surah : 1, to = next ? next.surah : 114;
    if (next && next.ayah === 1) to = next.surah - 1;
    var out = [];
    for (var s = from; s <= to; s++) out.push(s);
    return out;
  }
  function loadJuz(cb) {
    if (JUZ) { cb(); return; }
    fetch("quran/juz.json").then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.length) JUZ = j.sort(function (a, b) { return a.juz - b.juz; });
      cb();
    }).catch(function () { cb(); });
  }

  /* ---------------------------- تبويب التخزين ---------------------------- */
  function paintStore() {
    var body = $("p21Body");
    if (!body) return;
    var recs = REC.filter(function (r) { return idxList(r.id).length; });
    body.innerHTML = '<div class="card p21-store">' +
      '<div class="p21-big" id="p21Tot">…</div>' +
      '<div class="p21-sub" id="p21TotSub">بنقرا الأحجام من الكاش…</div>' +
      '<div class="p21-bar big"><i id="p21TotBar" style="width:0%"></i></div>' +
      '<div class="p21-quota" id="p21Quota"></div>' +
      '</div>' +
      (recs.length ? '<div class="secttl">لكل قارئ</div><div class="p21-storelist" id="p21StoreList">' +
        recs.map(function (r) {
          var n = idxList(r.id).length;
          return '<div class="p21-strow" data-strow="' + r.id + '">' +
            '<span class="p21-rtx"><b>' + esc(r.name) + '</b><span>' + num(n) + ' سورة</span></span>' +
            '<span class="p21-sz" data-sz="' + r.id + '">…</span>' +
            '<button type="button" class="p21-qbtn" data-act="delrec" data-rid="' + r.id + '" aria-label="حذف تلاوات ' + esc(r.name) + '">' + IC_TRASH + '</button>' +
            '</div>';
        }).join('') + '</div>' : '') +
      '<div class="p21-note">الحجم المقروء ده من كاش الجهاز نفسه — مش تقدير من بيانات الـCDN.</div>' +
      (cachedCount() ? '<button type="button" class="btn p21-danger" data-act="cleanall">تنضيف كل التحميلات</button>' : '');

    var sums = {}, total = 0;
    var jobs = recs.map(function (r) {
      var list = idxList(r.id), acc = 0;
      return Promise.all(list.map(function (s) { return cacheBytes(urlFor(r.id, s)); })).then(function (arr) {
        arr.forEach(function (b) { acc += b; });
        sums[r.id] = acc; total += acc;
      });
    });
    Promise.all(jobs).then(function () {
      var tot = $("p21Tot"), sub = $("p21TotSub"), bar = $("p21TotBar");
      if (!tot) return;
      tot.innerHTML = (total ? fmtB(total).replace(/ (B|KB|MB|GB)$/, ' <small>$1</small>') : '0 <small>MB</small>');
      var nf = cachedCount();
      sub.textContent = num(recs.length) + ' قارئ · ' + num(nf) + ' سورة محمّلة';
      recs.forEach(function (r) {
        var n = $("p21StoreList") ? $("p21StoreList").querySelector('[data-sz="' + r.id + '"]') : null;
        if (n) n.textContent = fmtB(sums[r.id] || 0);
      });
      if (bar) bar.style.width = total ? "100%" : "0%";
      if (navigator.storage && navigator.storage.estimate) {
        navigator.storage.estimate().then(function (e) {
          var q = $("p21Quota");
          if (!q || !e) return;
          q.textContent = 'المتاح على الجهاز: ' + fmtB((e.quota || 0) - (e.usage || 0)) + ' · مستخدم في التطبيق: ' + fmtB(e.usage || 0);
        }).catch(function () { });
      }
    });
  }

  /* ----------------------------- تبويب الورد ----------------------------- */
  function paintWird() {
    var body = $("p21Body"), w = wirdCfg(), p = permState();
    var pTxt = p === "granted" ? "مسموح" : p === "denied" ? "مرفوض من إعدادات الموبايل" : p === "default" ? "لسه مطلوب" : "المتصفح مش بيدعمه";
    body.innerHTML = '<div class="card">' +
      '<div class="shead"><div class="stitle">إشعار «حان وقت وردك»</div><div class="smeta">' + (w.on ? 'شغال' : 'مقفول') + '</div></div>' +
      '<div class="srow2"><label for="p21WirdTime">الوقت</label><input type="time" id="p21WirdTime" value="' + esc(w.time) + '" step="60"></div>' +
      '<div class="p21-wrow"><span>الإشعار</span><button type="button" class="p21-sw' + (w.on ? ' on' : '') + '" data-act="wirdon" role="switch" aria-checked="' + (w.on ? 'true' : 'false') + '" aria-label="تشغيل إشعار الورد"><i></i></button></div>' +
      '<div class="p21-perm">الإذن: <b>' + pTxt + '</b>' + (p === "default" ? '<button type="button" class="p21-link" data-act="wirdperm">اطلب الإذن</button>' : '') + '</div>' +
      '<button type="button" class="btn" data-act="wirdtest">جرّب الإشعار دلوقتي</button>' +
      '<div class="p21-note">' + (w.last ? 'آخر إشعار: ' + esc(w.last) + ' · ' : '') +
        'بيتبعت مرة واحدة في اليوم في الوقت اللي تختاره، وبيتجاهل لو وردك خلص خلاص. على الآيفون الإشعار بيوصل والتطبيق مفتوح أو في الخلفية القريبة — مفيش سيرفر بيدفع إشعارات.</div>' +
      '</div>';
  }

  function wirdCfg() { var w = lsGet(K_WIRD, null) || {}; return { on: w.on ? 1 : 0, time: w.time || "06:30", last: w.last || "" }; }
  function wirdSave(w) { lsSet(K_WIRD, w); }
  function permState() { try { return Notification.permission; } catch (e) { return "unsupported"; } }
  function wirdDoneToday() {
    try {
      var s = B.state ? B.state() : null;
      var days = (s && s.S && s.S.wird && s.S.wird.days) || {};
      var d = days[dayKey()];
      return !!(d && d.pages && d.pages.length);
    } catch (e) { return false; }
  }

  function fireWird(test) {
    var title = "حان وقت وردك";
    var body = test ? "كده شكل الإشعار. بكرة هيجيلك في نفس الوقت." : "افتح المصحف واقرا صفحة على الأقل — وردك مستنيك.";
    var opts = { body: body, icon: "./icon-192.png", badge: "./icon-192.png", dir: "rtl", lang: "ar", tag: "p21-wird", renotify: false, data: { url: "./index.html" } };
    var done = false;
    function fallback() { if (!done) banner(title, body); }
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg && reg.showNotification) { done = true; reg.showNotification(title, opts); }
          else fallback();
        }).catch(fallback);
        setTimeout(fallback, 1200);
        return;
      }
    } catch (e) { }
    fallback();
  }

  function banner(title, body) {
    var old = $("p21Banner"); if (old && old.parentNode) old.parentNode.removeChild(old);
    var b = el("div", "p21-banner");
    b.id = "p21Banner";
    b.innerHTML = '<span class="p21-bico">۩</span><span class="p21-btx"><b>' + esc(title) + '</b><span>' + esc(body) + '</span></span>' +
      '<button type="button" class="p21-bgo" data-act="bgo">افتح المصحف</button>' +
      '<button type="button" class="p21-bx" data-act="bclose" aria-label="قفل">' + IC_CLOSE + '</button>';
    b.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-act]") : null;
      if (!t) return;
      if (t.getAttribute("data-act") === "bgo") { showView("quran"); }
      b.parentNode && b.parentNode.removeChild(b);
    });
    document.body.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 12000);
  }

  function checkWird() {
    var w = wirdCfg();
    if (!w.on) return;
    var now = new Date(), t = (w.time || "06:30").split(":");
    var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +t[0] || 0, +t[1] || 0, 0, 0);
    if (now < due) return;
    if (w.last === dayKey(now)) return;
    if (wirdDoneToday()) { w.last = dayKey(now); wirdSave(w); paint(); return; }
    w.last = dayKey(now); wirdSave(w);
    fireWird(false);
    if (tab === "wird") paint();
  }

  /* ----------------------------- الأحداث ----------------------------- */
  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-act]") : null;
    if (!t) return;
    var act = t.getAttribute("data-act");
    var rid = t.getAttribute("data-rid") || "";

    if (act === "tab") { tab = t.getAttribute("data-tab"); sub = ""; return paint(); }
    if (act === "back") { if (sub) { sub = ""; return paint(); } return showView("more"); }
    if (act === "saver") {
      var on = !saver();
      setCfg({ saver: on ? 1 : 0 });
      paint();
      toast(on ? "موفّر البيانات شغال — مفيش تحميل تلقائي أو جماعي" : "موفّر البيانات اتقفل", on ? "info" : "ok");
      return;
    }
    if (act === "rec") { sub = rid; loadJuz(function () { paint(); }); return; }
    if (act === "juz") { sub = rid + ":juz"; loadJuz(function () { paint(); }); return; }

    if (act === "toggle") {
      var s = +t.getAttribute("data-s"), k = rid + ":" + s;
      if (idxHas(rid, s)) {
        ask({ title: "تحذف «" + surahName(s) + "»؟", text: "هتتشال من الجهاز وهتحتاج نت تاني عشان تسمعها.", ok: "احذف", cancel: "سيبها" })
          .then(function (ok) { if (ok) delFile(rid, s).then(function () { toast("اتشالت", "ok"); if (tab === "rec") paint(); }); });
        return;
      }
      var it = byKey[k];
      if (it && (it.state === "pause" || it.state === "err")) { resumeItem(k); paint(); return; }
      if (it) return;
      if (saver() && kbpsOf(rid) > CAP_KBPS) {
        ask({ title: "جودة " + num(kbpsOf(rid)) + " ك.ب/ث", text: "موفّر البيانات شغال والسقف " + num(CAP_KBPS) + " ك.ب/ث. تنزّل السورة دي برضه؟", ok: "نزّلها", cancel: "بلاش" })
          .then(function (ok) { if (ok) { enqueue(rid, s); paint(); } });
        return;
      }
      enqueue(rid, s); paint(); return;
    }

    if (act === "all" || act === "juzdo") {
      if (saver()) { toast("موفّر البيانات شغال — التحميل الجماعي مقفول", "err"); return; }
      var list;
      if (act === "all") { list = []; for (var i = 1; i <= 114; i++) list.push(i); }
      else list = juzSurahs(+t.getAttribute("data-j"));
      var todo = list.filter(function (x) { return !idxHas(rid, x) && !byKey[rid + ":" + x]; });
      if (!todo.length) { toast("كله محمّل خلاص", "info"); return; }
      var bytes = todo.reduce(function (a, x) { return a + sizeKB(rid, x) * 1024; }, 0);
      ask({
        title: (act === "all" ? "تحميل القرآن كامل" : "تحميل الجزء") + " — " + recName(rid),
        text: num(todo.length) + " سورة · " + fmtB(bytes) + " تقريبًا. تقدر توقف وتكمل في أي وقت.",
        ok: "ابدأ التحميل", cancel: "بلاش"
      }).then(function (ok) {
        if (!ok) return;
        todo.forEach(function (x) { enqueue(rid, x, true); });
        paint(); toast("التحميل بدأ — " + num(todo.length) + " سورة", "ok");
      });
      return;
    }

    if (act === "qpause") { pauseItem(t.getAttribute("data-k")); return; }
    if (act === "qresume") { resumeItem(t.getAttribute("data-k")); return; }
    if (act === "qdel") {
      var kk = t.getAttribute("data-k"), pr = kk.split(":");
      delFile(pr[0], +pr[1]).then(function () { toast("اتشالت", "ok"); if (tab === "rec") paint(); });
      return;
    }
    if (act === "qpauseall") { pauseAll(); toast("الطابور اتوقف", "info"); return; }
    if (act === "qresumeall") { resumeAll(); return; }
    if (act === "qclear") { clearQueue(); toast("الطابور اتمسح", "ok"); return; }

    if (act === "delrec") {
      var n = idxList(rid).length;
      ask({ title: "حذف تلاوات " + recName(rid) + "؟", text: num(n) + " سورة هتتشال من الجهاز.", ok: "احذف", cancel: "سيبها" }).then(function (ok) {
        if (!ok) return;
        Promise.all(idxList(rid).map(function (x) { return delFile(rid, x); })).then(function () { toast("اتشالت", "ok"); paintStore(); });
      });
      return;
    }
    if (act === "cleanall") {
      ask({ title: "تنضيف كل التحميلات؟", text: "كل التلاوات المحمّلة (" + num(cachedCount()) + " سورة) هتتشال من الجهاز.", ok: "نضّف", cancel: "بلاش" }).then(function (ok) {
        if (!ok) return;
        cache().then(function (c) { return c.keys().then(function (ks) { return Promise.all(ks.map(function (x) { return c.delete(x); })); }); })
          .then(function () { return partClear(); })
          .then(function () { lsSet(K_IDX, { items: {} }); sizeMemo = {}; queue = []; byKey = {}; toast("اتنضّف", "ok"); paintStore(); });
      });
      return;
    }

    if (act === "wirdon") {
      var w = wirdCfg();
      w.on = w.on ? 0 : 1;
      if (w.on && permState() === "default") { try { Notification.requestPermission().then(function () { paint(); }); } catch (err) { } }
      wirdSave(w); paint(); checkWird();
      toast(w.on ? "إشعار الورد شغال" : "إشعار الورد اتقفل", w.on ? "ok" : "info");
      return;
    }
    if (act === "wirdperm") { try { Notification.requestPermission().then(function () { paint(); }); } catch (err) { toast("المتصفح مش بيدعم الإذن ده", "err"); } return; }
    if (act === "wirdtest") { fireWird(true); toast("بعتنا إشعار تجريبي", "info"); return; }
  }

  function onChange(e) {
    var t = e.target;
    if (t && t.id === "p21WirdTime") {
      var w = wirdCfg();
      w.time = t.value || "06:30";
      if (!w.on) w.on = 1;
      wirdSave(w); paint(); checkWird();
      toast("ميعاد الورد: " + w.time, "ok");
    }
  }

  /* ------------------------ تحديث الأرقام الحيّة ------------------------ */
  var lastDone = -1;
  function tick() {
    if (tickTimer) return;
    tickTimer = setTimeout(function () { tickTimer = 0; live(); }, 220);
  }
  function live() {
    if (tab !== "rec") return;
    var d = queueCount("done");
    if (d !== lastDone) {
      lastDone = d;
      if (sub && idxList(sub).length) { /* عداد القارئ */ }
      if (!queue.length) { paint(); return; }
    }
    var meta = $("p21QMeta"), bar = $("p21QBar");
    if (meta) {
      var got = 0, all = 0;
      queue.forEach(function (it) { got += it.got || 0; all += it.total || 0; });
      var pct = all ? Math.min(100, Math.round(got * 100 / all)) : 0;
      meta.textContent = num(queueCount("done")) + " من " + num(queue.length) + " · " + num(pct) + "%";
      if (bar) bar.style.width = pct + "%";
    }
    queue.forEach(function (it) {
      var row = document.querySelector('[data-qrow="' + it.k + '"]');
      var p = it.total ? Math.min(100, Math.round((it.got || 0) * 100 / it.total)) : 0;
      if (row) {
        var sub2 = row.querySelector(".p21-qtx span");
        var sb = row.querySelector(".p21-sbar i");
        var st = it.state === "done" ? "خلصت" : it.state === "run" ? num(p) + "%" : it.state === "pause" ? "متوقفة" : it.state === "err" ? "خطأ" : "في الطابور";
        if (sub2) sub2.textContent = recName(it.rid) + " · " + st + (it.total ? " · " + fmtB(it.got || 0) + " / " + fmtB(it.total) : "");
        if (sb) sb.style.width = p + "%";
      }
      var srow = document.querySelector('[data-srow="' + it.k + '"]');
      if (srow) {
        var stx = srow.querySelector(".p21-st"), spi = srow.querySelector(".p21-sbar i");
        var s2 = it.state === "done" ? "محمّلة · " + fmtKB(sizeKB(it.rid, it.s)) : it.state === "run" ? num(p) + "%" : it.state === "pause" ? "متوقفة" : it.state === "err" ? "خطأ — دوس" : "في الطابور";
        if (stx) stx.textContent = s2;
        if (spi) spi.style.width = p + "%";
        srow.classList.toggle("on", it.state === "done");
        srow.classList.toggle("err", it.state === "err");
      }
    });
    var rc = $("p21RCount"), rs = $("p21RSize");
    if (rc && sub) rc.textContent = num(idxList(sub).length) + " من " + num(114) + " سورة";
    if (rs && sub) {
      var h = idxList(sub).reduce(function (a, x) { return a + (sizeMemo[urlFor(sub, x)] || 0); }, 0);
      if (h) rs.textContent = fmtB(h) + " محمّل";
    }
  }

  /* ---------------------- التحميل التلقائي وقت السماع ---------------------- */
  function watchMedia() {
    document.addEventListener("play", function (e) {
      var a = e.target;
      if (!a || a.tagName !== "AUDIO" || a.__p21) return;
      var src = a.currentSrc || a.src || "", rid = null;
      for (var i = 0; i < REC.length; i++) if (src.indexOf(REC[i].server) === 0) { rid = REC[i].id; break; }
      if (!rid) return;
      var m = /(\d{3})\.mp3/.exec(src);
      if (!m) return;
      var s = +m[1];
      a.__p21 = 1;
      a.addEventListener("ended", function () {
        if (saver() || !cfg().autoNext) return;
        if (!idxHas(rid, s)) return;
        if (s >= 114) return;
        autoNext({ rid: rid, s: s });
      });
    }, true);
  }

  /* ------------------------------- الإقلاع ------------------------------- */
  function boot() {
    buildView();
    moreButton();
    loadJuz(function () { if (sub) paint(); });
    watchMedia();
    setInterval(checkWird, 30000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) { checkWird(); tick(); }
    });
    hashOpen();
    window.addEventListener("hashchange", hashOpen);
  }
  function hashOpen() {
    var h = (location.hash || "").replace(/^#/, "");
    if (h.indexOf("downloads") === 0) open(h.split("/")[1] || "");
  }

  window.P21 = {
    open: open, enqueue: enqueue, del: delFile, pause: pauseItem, resume: resumeItem,
    saver: saver, setSaver: function (v) { setCfg({ saver: v ? 1 : 0 }); paint(); },
    cached: function () { return Object.keys(idx().items).length; },
    bytes: function () { var t = 0; for (var k in sizeMemo) t += sizeMemo[k]; return t; },
    check: checkWird, refresh: function () { paint(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
