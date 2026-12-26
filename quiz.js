/* ============================================================================
   quiz.js — بند ١٤٩: مسابقة تفاعلية
   ----------------------------------------------------------------------------
   ملف مستقل. مفيش أي تعديل على app.js ولا على whatsnew.js ولا على badges.js.
   الجسر الوحيد: window.QR (toast / showView).

   الأسئلة كلها بتتولد من بيانات التطبيق نفسها (quiz-bank.json):
     • عدد آيات السورة ............ quran/surahs.json
     • مكية ولا مدنية ............. quran/surahs.json
     • ترتيب السور في المصحف ...... quran/surahs.json
     • أول آية في السورة .......... quran/text/uthmani.json
     • معنى الآية ................. tafsir.json.gz (التفسير الميسر)
   البنك بيتولّد بسكربت scripts/build-quiz-bank.py — مفيش سؤال ولا إجابة
   مكتوبة بإيد في الملف ده، فمفيش سؤال فيه احتمال غلط من عندنا.

   النتيجة: 10 نقاط للسؤال الصح، أفضل نتيجة محفوظة في localStorage،
   وشارات المسابقة بتتخزن معاها (شارة المسابقة هنا جوه الشاشة، مش في
   شاشة «الشارات» لأن badges.js ملف مقفول علينا).
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "qr_quiz_v1";
  var ROUND = 10;              /* عدد أسئلة الجولة */
  var PTS = 10;                /* نقاط السؤال الصح */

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
  function toast(m) { try { if (window.QR && QR.toast) { QR.toast(m); } } catch (e) { } }
  function go(v) { try { if (window.QR && QR.showView) { QR.showView(v); } } catch (e) { } }
  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; }
    catch (e) { return d; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ------------------------------ العداد ------------------------------ */
  function store() {
    var s = read(KEY, null);
    if (!s || typeof s !== "object") { s = {}; }
    if (typeof s.best !== "number") { s.best = 0; }
    if (typeof s.plays !== "number") { s.plays = 0; }
    if (typeof s.asked !== "number") { s.asked = 0; }
    if (typeof s.correct !== "number") { s.correct = 0; }
    if (!s.badges || typeof s.badges !== "object") { s.badges = {}; }
    return s;
  }
  function saveStore(s) { write(KEY, s); }

  /* ------------------------------ البنك ------------------------------ */
  var BANK = null, loading = false, waiters = [];

  function loadBank(cb) {
    if (BANK) { cb(BANK); return; }
    waiters.push(cb);
    if (loading) { return; }
    loading = true;
    fetch("./quiz-bank.json").then(function (r) {
      if (!r.ok) { throw new Error("http " + r.status); }
      return r.json();
    }).then(function (j) {
      BANK = normalize(j);
      loading = false;
      var w = waiters.slice(); waiters = [];
      for (var i = 0; i < w.length; i++) { w[i](BANK); }
    }).catch(function () {
      loading = false;
      waiters = [];
      toast("بنك الأسئلة مش بيتحمّل دلوقتي — جرّب تاني وانت متصل");
    });
  }

  function normalize(j) {
    var out = { surahs: [], first: [], taf: [] };
    if (!j) { return out; }
    (j.surahs || []).forEach(function (s) {
      if (s && s.n && s.name && s.ayahs) {
        out.surahs.push({ n: +s.n, name: String(s.name), ayahs: +s.ayahs, place: String(s.place || "") });
      }
    });
    var seen = {};
    (j.first || []).forEach(function (f) {
      if (f && f.n && f.text) { seen[f.text] = (seen[f.text] || 0) + 1; }
    });
    (j.first || []).forEach(function (f) {
      if (!f || !f.n || !f.text) { return; }
      /* أول آية مكررة (الم، حم، الر…) متصلحش لسؤال «إيه أول آية» —
         لأن الإجابة الصح بتبقى موجودة في أكتر من اختيار */
      if (seen[f.text] !== 1) { return; }
      out.first.push({ n: +f.n, text: String(f.text) });
    });
    (j.tafsir || []).forEach(function (t) {
      if (t && t.k && t.a && t.t) { out.taf.push({ k: String(t.k), a: String(t.a), t: String(t.t) }); }
    });
    return out;
  }

  /* ------------------------------ أدوات عشوائية ------------------------------ */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sample(arr, n, skip) {
    var pool = arr.filter(function (x) { return !skip || !skip(x); });
    return shuffle(pool.slice()).slice(0, n);
  }
  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { var k = String(x); if (!seen[k]) { seen[k] = 1; out.push(x); } });
    return out;
  }

  /* ------------------------------ الأسئلة ------------------------------ */
  var TYPES = {
    count: "عدد الآيات",
    place: "مكية ومدنية",
    order: "ترتيب السور",
    first: "أول آية",
    taf: "معنى الآية"
  };

  function opt(t, ok) { return { t: String(t), ok: !!ok }; }

  /* ١) كم عدد آيات سورة …؟ */
  function qCount(B) {
    var s = pick(B.surahs);
    var near = B.surahs.filter(function (x) {
      return x.n !== s.n && x.ayahs !== s.ayahs && Math.abs(x.ayahs - s.ayahs) <= 30;
    });
    var pool = near.length >= 3 ? near : B.surahs;
    var vals = uniq([s.ayahs].concat(sample(pool, 6, function (x) { return x.ayahs === s.ayahs; })
      .map(function (x) { return x.ayahs; }))).slice(0, 4);
    if (vals.length < 4) { return null; }
    return {
      sig: "count:" + s.n,
      type: "count",
      q: "كم عدد آيات سورة " + s.name + "؟",
      opts: shuffle(vals.map(function (v) { return opt(v, v === s.ayahs); })),
      note: "سورة " + s.name + " فيها " + s.ayahs + " آية."
    };
  }

  /* ٢) أي السور دي نزلت في مكة / المدينة؟ */
  function qPlace(B) {
    var wantMakkan = Math.random() < 0.5;
    var want = wantMakkan ? "مكية" : "مدنية";
    var same = B.surahs.filter(function (x) { return x.place === want; });
    var other = B.surahs.filter(function (x) { return x.place && x.place !== want; });
    if (same.length < 1 || other.length < 3) { return null; }
    var target = pick(same);
    var opts = [opt(target.name, true)].concat(sample(other, 3).map(function (x) { return opt(x.name, false); }));
    return {
      sig: "place:" + target.n,
      type: "place",
      q: "أي السور دي نزلت في " + (wantMakkan ? "مكة" : "المدينة") + "؟",
      opts: shuffle(opts),
      note: "سورة " + target.name + " " + want + "."
    };
  }

  /* ٣) ترتيب السور — بالرقم أو بالاسم */
  function qOrder(B) {
    var s = pick(B.surahs);
    if (Math.random() < 0.5) {
      var near = B.surahs.filter(function (x) {
        return x.n !== s.n && Math.abs(x.n - s.n) <= 9;
      });
      var pool = near.length >= 3 ? near : B.surahs;
      var vals = uniq([s.n].concat(sample(pool, 6, function (x) { return x.n === s.n; })
        .map(function (x) { return x.n; }))).slice(0, 4);
      if (vals.length < 4) { return null; }
      return {
        sig: "orderN:" + s.n,
        type: "order",
        q: "سورة " + s.name + " رقم كام في ترتيب المصحف؟",
        opts: shuffle(vals.map(function (v) { return opt(v, v === s.n); })),
        note: "سورة " + s.name + " هي السورة رقم " + s.n + " في المصحف."
      };
    }
    var opts2 = [opt(s.name, true)].concat(sample(B.surahs, 3, function (x) { return x.n === s.n; })
      .map(function (x) { return opt(x.name, false); }));
    return {
      sig: "orderName:" + s.n,
      type: "order",
      q: "إيه السورة رقم " + s.n + " في ترتيب المصحف؟",
      opts: shuffle(opts2),
      note: "السورة رقم " + s.n + " هي سورة " + s.name + "."
    };
  }

  /* ٤) أول آية — بالآية أو بالسورة */
  function qFirst(B) {
    if (!B.first.length) { return null; }
    var t = pick(B.first);
    var name = "";
    for (var i = 0; i < B.surahs.length; i++) { if (B.surahs[i].n === t.n) { name = B.surahs[i].name; } }
    if (!name) { return null; }
    if (Math.random() < 0.5) {
      var others = sample(B.first, 6, function (x) { return x.n === t.n || x.text === t.text; });
      var texts = uniq([t.text].concat(others.map(function (x) { return x.text; }))).slice(0, 4);
      if (texts.length < 4) { return null; }
      return {
        sig: "firstA:" + t.n,
        type: "first",
        q: "إيه أول آية في سورة " + name + "؟",
        opts: shuffle(texts.map(function (x) { return opt(x, x === t.text); })),
        quran: true,
        note: "أول آية في سورة " + name + ": " + t.text
      };
    }
    var opts2 = [opt(name, true)].concat(sample(B.surahs, 3, function (x) { return x.n === t.n; })
      .map(function (x) { return opt(x.name, false); }));
    return {
      sig: "firstB:" + t.n,
      type: "first",
      q: "السورة اللي بتفتتح بـ:",
      sub: t.text,
      subQuran: true,
      opts: shuffle(opts2),
      note: "دي أول آية في سورة " + name + "."
    };
  }

  /* ٥) معنى الآية — من التفسير الميسر */
  function qTaf(B) {
    if (B.taf.length < 5) { return null; }
    var it = pick(B.taf);
    var pool = B.taf.filter(function (x) {
      return x.t !== it.t && Math.abs(x.t.length - it.t.length) <= 35;
    });
    if (pool.length < 3) { pool = B.taf.filter(function (x) { return x.t !== it.t; }); }
    var texts = uniq([it.t].concat(sample(pool, 6).map(function (x) { return x.t; }))).slice(0, 4);
    if (texts.length < 4) { return null; }
    return {
      sig: "taf:" + it.k,
      type: "taf",
      q: "إيه معنى الآية دي؟",
      sub: it.a,
      subQuran: true,
      opts: shuffle(texts.map(function (x) { return opt(x, x === it.t); })),
      note: "معناها في التفسير الميسر: " + it.t
    };
  }

  var MAKERS = { count: qCount, place: qPlace, order: qOrder, first: qFirst, taf: qTaf };

  function makeOne(B, type) {
    for (var i = 0; i < 8; i++) {
      var q = MAKERS[type](B);
      if (q && q.opts && q.opts.length >= 2) { return q; }
    }
    return null;
  }

  /* جولة = سؤالين من كل نوع، مخلوطين، من غير تكرار */
  function buildRound(B) {
    var types = shuffle(Object.keys(MAKERS));
    var qs = [], sigs = {};
    types.forEach(function (t) {
      for (var k = 0; k < 2; k++) {
        var q = null;
        for (var i = 0; i < 10; i++) {
          var cand = makeOne(B, t);
          if (cand && !sigs[cand.sig]) { q = cand; break; }
        }
        if (q) { sigs[q.sig] = 1; qs.push(q); }
      }
    });
    return shuffle(qs).slice(0, ROUND);
  }

  /* ============================== الشاشة ============================== */
  var view = null, stage = null;
  var round = null, idx = 0, score = 0, answered = false;

  function buildView() {
    if ($("view-quiz")) { view = $("view-quiz"); stage = $("qzStage"); return; }
    var wrap = document.querySelector(".wrap");
    if (!wrap) { return; }
    view = mk("div", "view");
    view.id = "view-quiz";
    view.innerHTML =
      '<div class="vhead">' +
      '<button class="vback" id="qzBack" aria-label="رجوع">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<b>مسابقة تفاعلية</b><span class="vsp"></span></div>' +
      '<div id="qzStage"></div>';
    wrap.appendChild(view);
    stage = $("qzStage");
    $("qzBack").addEventListener("click", function () { go("more"); });
  }

  function bankReady() { return BANK && BANK.surahs.length >= 100; }

  /* ---------- شاشة البداية ---------- */
  function renderStart() {
    if (!stage) { return; }
    var st = store();
    var acc = st.asked ? Math.round(st.correct / st.asked * 100) : 0;
    stage.innerHTML =
      '<div class="qz-hero">' +
      '<div class="qz-kicker">10 أسئلة · 100 نقطة</div>' +
      '<div class="qz-title">قد إيه تعرف عن كتاب الله؟</div>' +
      '<p class="qz-lead">أسئلة من جوّه التطبيق: عدد آيات السور، مكية ولا مدنية، الترتيب، أول آية، ومعنى الآية من التفسير الميسر.</p>' +
      '<div class="qz-stats">' +
      '<div class="qz-stat"><span>أفضل نتيجة</span><b id="qzBest">' + (st.best ? st.best + " / 100" : "—") + '</b></div>' +
      '<div class="qz-stat"><span>جولات خلّصتها</span><b>' + st.plays + '</b></div>' +
      '<div class="qz-stat"><span>إجابات صح</span><b>' + (st.asked ? acc + "٪" : "—") + '</b></div>' +
      '</div>' +
      '<button class="qz-btn qz-primary" id="qzStart" type="button">ابدأ المسابقة</button>' +
      '</div>' +
      medalsHTML(st) +
      '<div class="qz-note"><b>الأسئلة من بيانات التطبيق.</b> كل سؤال بيتولّد من نص المصحف والتفسير الميسر الموجودين جوه التطبيق — مفيش سؤال مكتوب بالإيد. نتيجتك بتتخزن على جهازك بس، مفيش سيرفر ولا حساب.</div>';

    var b = $("qzStart");
    if (b) { b.addEventListener("click", startRound); }
  }

  function medalsHTML(st) {
    var list = [
      { id: "first", name: "أول مسابقة", hint: "خلّص جولة كاملة" },
      { id: "solid", name: "7 من 10", hint: "7 إجابات صح في جولة" },
      { id: "full", name: "العلامة الكاملة", hint: "10 من 10 في جولة" }
    ];
    var on = 0;
    list.forEach(function (m) { if (st.badges[m.id]) { on++; } });
    var html = '<div class="qz-mh"><b>شارات المسابقة</b><span>' + on + " من " + list.length + '</span></div>' +
      '<div class="qz-medals">';
    list.forEach(function (m) {
      var got = !!st.badges[m.id];
      html += '<div class="qz-medal' + (got ? " on" : "") + '">' +
        '<span class="qz-medal-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<circle cx="12" cy="10" r="6.2"/><path d="M8.4 15.4 7 21.6l5-2.4 5 2.4-1.4-6.2"/></svg></span>' +
        '<b>' + esc(m.name) + '</b><span>' + esc(got ? "اتفتحت" : m.hint) + '</span></div>';
    });
    html += "</div>";
    return html;
  }

  /* ---------- جولة ---------- */
  function startRound() {
    if (!bankReady()) {
      stage.innerHTML = '<div class="qz-note">بيجهّز الأسئلة…</div>';
      loadBank(function () { startRound(); });
      return;
    }
    round = buildRound(BANK);
    if (!round.length) {
      stage.innerHTML = '<div class="qz-note">بنك الأسئلة مش مكتمل دلوقتي.</div>';
      return;
    }
    idx = 0; score = 0;
    renderQuestion();
  }

  function renderQuestion() {
    var q = round[idx];
    if (!q) { finish(); return; }
    answered = false;
    var pct = Math.round(idx / round.length * 100);
    var html = '<div class="qz-top">' +
      '<span class="qz-step">سؤال ' + (idx + 1) + " من " + round.length + '</span>' +
      '<span class="qz-type">' + esc(TYPES[q.type] || "") + '</span>' +
      '</div>' +
      '<div class="qz-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="qz-card">' +
      '<div class="qz-q">' + esc(q.q) + '</div>' +
      (q.sub ? '<div class="qz-sub' + (q.subQuran ? " qz-quran" : "") + '">' + esc(q.sub) + '</div>' : "") +
      '<div class="qz-opts" id="qzOpts">';
    q.opts.forEach(function (o, i) {
      html += '<button class="qz-opt' + (q.quran ? " qz-opt-quran" : "") + '" type="button" data-i="' + i + '">' +
        '<span class="qz-key">' + (i + 1) + '</span>' +
        '<span class="qz-txt">' + esc(o.t) + '</span></button>';
    });
    html += '</div>' +
      '<div class="qz-fb" id="qzFb" hidden>' +
      '<div class="qz-fb-h" id="qzFbH">—</div>' +
      '<div class="qz-fb-n" id="qzFbN">—</div>' +
      '<button class="qz-btn qz-primary" id="qzNext" type="button">' +
      (idx === round.length - 1 ? "شوف النتيجة" : "السؤال اللي بعده") + '</button>' +
      '</div>' +
      '</div>';
    stage.innerHTML = html;

    var host = $("qzOpts");
    Array.prototype.forEach.call(host.querySelectorAll(".qz-opt"), function (b) {
      b.addEventListener("click", function () { answer(Number(b.getAttribute("data-i"))); });
    });
    var nx = $("qzNext");
    if (nx) { nx.addEventListener("click", function () { idx++; if (idx >= round.length) { finish(); } else { renderQuestion(); } }); }
  }

  function answer(i) {
    if (answered) { return; }
    answered = true;
    var q = round[idx];
    var ok = !!(q.opts[i] && q.opts[i].ok);
    if (ok) { score += PTS; }
    var host = $("qzOpts");
    Array.prototype.forEach.call(host.querySelectorAll(".qz-opt"), function (b) {
      var j = Number(b.getAttribute("data-i"));
      b.disabled = true;
      var k = b.querySelector(".qz-key");
      if (q.opts[j].ok) { b.classList.add("ok"); if (k) { k.textContent = "\u2713"; } }
      else if (j === i) { b.classList.add("no"); if (k) { k.textContent = "\u2715"; } }
    });
    var fb = $("qzFb"), h = $("qzFbH"), n = $("qzFbN");
    if (fb) { fb.hidden = false; }
    if (h) { h.textContent = ok ? "صح" : "غلط"; h.className = "qz-fb-h " + (ok ? "ok" : "no"); }
    if (n) { n.textContent = q.note || ""; }
    var bar = stage.querySelector(".qz-bar i");
    if (bar) { bar.style.width = Math.round((idx + 1) / round.length * 100) + "%"; }
    var nx = $("qzNext");
    if (nx && nx.scrollIntoView) {
      try { nx.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { }
    }
  }

  /* ---------- النتيجة ---------- */
  function finish() {
    var st = store();
    var total = round.length;
    var right = Math.round(score / PTS);
    var fresh = [];

    st.plays += 1;
    st.asked += total;
    st.correct += right;
    if (score > st.best) { st.best = score; st.bestAt = new Date().toISOString(); }
    if (!st.badges.first) { st.badges.first = 1; fresh.push("أول مسابقة"); }
    if (right >= 7 && !st.badges.solid) { st.badges.solid = 1; fresh.push("7 من 10"); }
    if (right === total && !st.badges.full) { st.badges.full = 1; fresh.push("العلامة الكاملة"); }
    saveStore(st);

    var msg;
    if (right === total) { msg = "ما شاء الله — كل الأسئلة صح."; }
    else if (right >= 8) { msg = "ممتاز، قريب جدًا من العلامة الكاملة."; }
    else if (right >= 5) { msg = "نتيجة كويسة، وفيها مجال تتحسن."; }
    else if (right >= 3) { msg = "بداية كويسة — جرّب تاني."; }
    else { msg = "متزعلش، الأسئلة بتيجي من نص المصحف — جرّب جولة تانية."; }

    stage.innerHTML =
      '<div class="qz-res">' +
      '<div class="qz-res-k">نتيجتك</div>' +
      '<div class="qz-res-num">' + right + '<span>/' + total + '</span></div>' +
      '<div class="qz-res-msg">' + esc(msg) + '</div>' +
      '<div class="qz-res-pts">' + score + " من " + (total * PTS) + " نقطة</div>" +
      (fresh.length ? '<div class="qz-res-new">شارة جديدة: ' + esc(fresh.join(" · ")) + '</div>' : "") +
      '<button class="qz-btn qz-primary" id="qzAgain" type="button">جولة تانية</button>' +
      '<button class="qz-btn" id="qzHome" type="button">ارجع</button>' +
      '</div>' +
      medalsHTML(st) +
      '<div class="qz-note">أفضل نتيجة ليك: <b>' + (st.best ? st.best + " من " + (total * PTS) : "—") + '</b>. النتيجة محفوظة على جهازك.</div>';

    var a = $("qzAgain");
    if (a) { a.addEventListener("click", startRound); }
    var h = $("qzHome");
    if (h) { h.addEventListener("click", function () { go("more"); }); }
    if (fresh.length) { toast("شارة جديدة: " + fresh[fresh.length - 1]); }
  }

  /* ============================== التركيب ============================== */
  function injectEntry() {
    var list = document.querySelector("#view-more .morelist");
    if (!list || $("qzMoreRow")) { return !!list; }
    var row = mk("button");
    row.id = "qzMoreRow";
    row.type = "button";
    /* settings-extra.js بيرتّب «المزيد» في أقسام بمفاتيح data-*، والمفتاح ده
       بيحط السطر في قسم «القرآن والورد» جنب الشارات والتحدي. لو الترتيب
       ماشتغلش، السطر بيفضل في القائمة زي أي سطر تاني — مفيش كسر. */
    row.setAttribute("data-sgo", "quiz");
    row.textContent = "مسابقة تفاعلية";
    var ch = mk("span", "chev");
    ch.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    row.appendChild(ch);
    row.addEventListener("click", function () {
      go("quiz");
      if (bankReady()) { renderStart(); }
      else { stage.innerHTML = '<div class="qz-note">بيجهّز الأسئلة…</div>'; loadBank(renderStart); }
    });
    list.appendChild(row);
    return true;
  }

  function boot() {
    buildView();
    if (!injectEntry()) {
      /* «المزيد» بيتعمل بعدنا في بعض الحالات — بنجرّب تاني بعد لحظة */
      setTimeout(injectEntry, 600);
      setTimeout(injectEntry, 2000);
    }
    /* تحميل البنك في الخلفية أول ما الجهاز يفضى — أول فتحة تبقى جاهزة */
    if ("requestIdleCallback" in window) {
      requestIdleCallback(function () { loadBank(function () { }); }, { timeout: 6000 });
    } else {
      setTimeout(function () { loadBank(function () { }); }, 2500);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
