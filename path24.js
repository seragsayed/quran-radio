/* ============================================================================
   path24.js — المسار ٢٤
   ١) شارة الأيام المتتالية جوّه كارت إحصائيات القراءة (+ لينك تحدي 30 يوم)
   ٢) ختمة جماعية: قسم مستقل، من غير أي سيرفر — الحالة بتتنقل في رابط
   ٣) الأدعية: social-extra.js فيه «أدعية مختارة» أصلًا (آيات بس) — ضفنا
      عليه الأدعية النبوية من حصن المسلم من duas-data.js. مفيش قسم تاني.
   ٤) مناسبات التقويم: في prayer-extra.js (ملف extra، مش هنا)

   قواعد الملف: مفيش أي لمس لـ app.js أو vf.js. الجسر الوحيد window.QR
   (state / toast / showView / save). مفيش نص ديني مكتوب بإيد — النصوص
   كلها من duas-data.js (مولّد من quran/text/uthmani.json ومن hisnmuslim.com).
   ========================================================================== */
(function () {
  "use strict";

  var Q = window.Q24 = window.Q24 || { version: 24 };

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
  function showView(v) { try { if (window.QR && QR.showView) QR.showView(v); } catch (e) { } }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function addDays(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0);
  }
  function read(k, dflt) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? dflt : v; }
    catch (e) { return dflt; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ======================= ١) تحدي ٣٠ يوم ======================= */
  var CH = 30;

  function daysMap() {
    try {
      var s = window.QR && QR.state ? QR.state() : null;
      var d = s && s.S && s.S.stats && s.S.stats.days;
      return (d && typeof d === "object") ? d : {};
    } catch (e) { return {}; }
  }
  function readOn(map, key) {
    var v = map[key];
    if (!v || typeof v !== "object") return false;
    return !!((v.pages && v.pages.length) || (v.ayahs || 0));
  }
  function streakNow(map) {
    var t = new Date(), n = 0, i;
    if (!readOn(map, dayKey(t))) t = addDays(t, -1);
    for (i = 0; i < 400; i++) {
      if (!readOn(map, dayKey(t))) break;
      n++;
      t = addDays(t, -1);
    }
    return n;
  }
  function streakBest(map) {
    var keys = Object.keys(map).filter(function (k) { return readOn(map, k); }).sort();
    var best = 0, run = 0, prev = null;
    keys.forEach(function (k) {
      var d = new Date(k + "T12:00:00");
      if (isNaN(d.getTime())) return;
      if (prev && Math.round((d - prev) / 86400000) === 1) run++;
      else run = 1;
      if (run > best) best = run;
      prev = d;
    });
    return best;
  }

  function chalHTML() {
    var map = daysMap(), streak = streakNow(map), best = streakBest(map);
    var badge = streak >= CH ? "ختمت التحدي" :
      streak ? (streak + " يوم من " + CH) : "لسه ما بدأتش";
    var ms = [7, 14, 30].map(function (n) {
      return '<span class="' + (streak >= n ? "on" : "") + '">' + n + " يوم</span>";
    }).join("");
    var foot = streak >= CH ? "٣٠ يوم ورا بعض — ثبتهم بورد كل يوم." :
      streak ? ("فاضل " + (CH - streak) + " يوم على الشارة. أطول سلسلة عندك: " + best + " يوم.") :
      "افتح صفحة من المصحف النهاردة، وأول مربّع هيولّع.";
    return '<div class="q24-chal-h"><div class="q24-chal-t">شارة الأيام المتتالية</div>' +
      '<div class="q24-chal-b' + (streak >= CH ? " win" : "") + '">' + esc(badge) + "</div></div>" +
      '<div class="q24-ms">' + ms + "</div>" +
      '<div class="q24-chal-f">' + esc(foot) + "</div>" +
      '<button class="q24-chal-go" id="q24ChalGo" type="button">افتح تحدي 30 يوم</button>';
  }

  function chalRender() {
    var box = $("q24Chal");
    if (!box) return;
    box.innerHTML = chalHTML();
  }

  function chalMount() {
    if ($("q24Chal")) return;
    var st = $("statStreak");
    var card = st && st.closest ? st.closest(".card") : null;
    if (!card) return;
    var box = el("div", "q24-chal");
    box.id = "q24Chal";
    box.innerHTML = chalHTML();
    card.appendChild(box);
    box.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("#q24ChalGo") : null;
      if (!t) return;
      var entry = document.querySelector('#view-more .morelist [data-sgo="challenge"]');
      if (entry) entry.click();
      else showView("challenge");
    });
    /* إعادة الرسم كل ما app.js يحدّث أرقام الإحصائيات (renderStats).
       بنراقب أرقام الكارت بس — مش الكارت كله، عشان الرسم نفسه ميعملش لوب. */
    if (window.MutationObserver) {
      var busy = false;
      var tick = function () {
        if (busy) return;
        busy = true;
        setTimeout(function () { busy = false; chalRender(); }, 60);
      };
      var mo = new MutationObserver(tick);
      ["statStreak", "statPagesToday", "statPagesTotal", "statAyahs", "statsMeta", "statFoot"].forEach(function (id) {
        var n = $(id);
        if (n) mo.observe(n, { childList: true, characterData: true, subtree: true });
      });
    }
  }

  Q.chalRender = chalRender;

  /* ======================= ٢) ختمة جماعية ======================= */
  var KH_KEY = "qr24_kh", ME_KEY = "qr24_me", KH_PARTS = 30;

  function b64e(str) {
    var bytes = new TextEncoder().encode(str), bin = "", i;
    for (i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64d(s) {
    s = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), bytes = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function cleanName(n) {
    return String(n == null ? "" : n).replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 22);
  }
  function cleanDate(s) {
    s = String(s == null ? "" : s);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
  }
  function newId() {
    return Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
  }
  function khGet() {
    var s = read(KH_KEY, null);
    if (!s || typeof s !== "object" || !s.juz || typeof s.juz !== "object") return null;
    return s;
  }
  function khSet(s) { write(KH_KEY, s); }
  function khMe() { return cleanName(read(ME_KEY, "")); }

  /* الحالة اللي بتتنقل في الرابط — أسماء وأرقام أجزاء وتواريخ بس */
  function khPack(s) {
    var out = { v: 1, i: s.id, n: s.name, a: s.at, j: {} };
    Object.keys(s.juz).forEach(function (k) {
      var p = s.juz[k];
      if (!p || !p.n) return;
      out.j[k] = [p.n, p.s || "", p.d || ""];
    });
    return b64e(JSON.stringify(out));
  }
  function khUnpack(txt) {
    var raw = String(txt || "").trim();
    var m = raw.match(/khatma=([A-Za-z0-9_-]+)/);
    if (m) raw = m[1];
    var o;
    try { o = JSON.parse(b64d(raw)); } catch (e) { return null; }
    if (!o || typeof o !== "object" || !o.i) return null;
    var s = { v: 1, id: String(o.i).slice(0, 12), name: cleanName(o.n) || "ختمة", at: cleanDate(o.a) || dayKey(), juz: {} };
    var j = o.j || {};
    Object.keys(j).forEach(function (k) {
      var n = parseInt(k, 10);
      if (!(n >= 1 && n <= KH_PARTS)) return;
      var v = j[k];
      if (!Array.isArray(v)) return;
      var nm = cleanName(v[0]);
      if (!nm) return;
      s.juz[n] = { n: nm, s: cleanDate(v[1]), d: cleanDate(v[2]) };
    });
    return s;
  }
  /* دمج رابط جاي مع اللي على الجهاز: الأحدث في التاريخ بيكسب */
  function khMerge(a, b) {
    if (!a) return b;
    if (!b) return a;
    if (a.id !== b.id) return b;
    var out = { v: 1, id: a.id, name: b.name || a.name, at: a.at, juz: {} };
    var keys = Object.keys(a.juz).concat(Object.keys(b.juz));
    keys.forEach(function (k) {
      var x = a.juz[k], y = b.juz[k];
      if (!x) { out.juz[k] = y; return; }
      if (!y) { out.juz[k] = x; return; }
      var dx = x.d || x.s || "", dy = y.d || y.s || "";
      out.juz[k] = dy >= dx ? y : x;
    });
    return out;
  }
  function khDone(s) {
    return Object.keys(s.juz).filter(function (k) { return !!s.juz[k].d; }).length;
  }
  function khPeople(s) {
    var m = {};
    Object.keys(s.juz).forEach(function (k) {
      var p = s.juz[k];
      if (!m[p.n]) m[p.n] = { t: 0, d: 0 };
      m[p.n].t++;
      if (p.d) m[p.n].d++;
    });
    return m;
  }
  function khLink(s) {
    return location.origin + location.pathname + "#khatma=" + khPack(s);
  }

  function khRender() {
    var s = khGet();
    var empty = $("q24KhEmpty"), main = $("q24KhMain");
    if (!empty || !main) return;
    empty.style.display = s ? "none" : "block";
    main.style.display = s ? "block" : "none";
    if (!s) return;

    var done = khDone(s), pct = Math.round(done / KH_PARTS * 100);
    var ppl = Object.keys(khPeople(s)).length;
    if ($("q24KhTitle")) $("q24KhTitle").textContent = s.name;
    if ($("q24KhCnt")) $("q24KhCnt").textContent = ppl + (ppl === 1 ? " شخص" : " أشخاص");
    if ($("q24KhBig")) $("q24KhBig").innerHTML = done + "<small>من " + KH_PARTS + " جزء</small>";
    if ($("q24KhBar")) $("q24KhBar").style.width = pct + "%";

    var me = khMe(), grid = $("q24KhGrid"), html = "", i, p;
    for (i = 1; i <= KH_PARTS; i++) {
      p = s.juz[i];
      var cls = "q24-jz";
      if (p && p.d) cls += " done";
      else if (p) cls += " taken";
      if (p && me && p.n === me) cls += " mine";
      html += '<div class="' + cls + '" data-j="' + i + '" role="button" aria-label="الجزء ' + i + '">' +
        '<b>' + i + "</b>" +
        "<small>" + (p ? esc(p.n) : "فاضي") + "</small>" +
        (p && p.d ? '<span class="ok">✓</span>' : "") + "</div>";
    }
    grid.innerHTML = html;

    var mem = khPeople(s), rows = "";
    Object.keys(mem).sort(function (a, b) { return mem[b].d - mem[a].d; }).forEach(function (n) {
      rows += '<div class="q24-mem-r"><span>' + esc(n) + "</span><em>" +
        "خلّص " + mem[n].d + " من " + mem[n].t + "</em></div>";
    });
    $("q24KhMem").innerHTML = rows || "";
  }

  function khClaim(j) {
    var s = khGet();
    if (!s) return;
    var me = khMe();
    if (!me) { toast("اكتب اسمك تحت الأول"); khFocusMe(); return; }
    var p = s.juz[j], today = dayKey();
    if (!p) {
      s.juz[j] = { n: me, s: today, d: "" };
      toast("الجزء " + j + " بقى معاك");
    } else if (p.n !== me) {
      toast("الجزء " + j + " مع " + p.n);
      return;
    } else if (!p.d) {
      p.d = today;
      toast("تسلم — الجزء " + j + " خلص");
    } else {
      delete s.juz[j];
      toast("الجزء " + j + " رجع فاضي");
    }
    khSet(s);
    khRender();
  }

  function khFocusMe() {
    var inp = $("q24KhMe");
    if (inp) { inp.focus(); inp.scrollIntoView({ block: "center" }); }
  }

  function khCopy(s) {
    var link = khLink(s);
    if (navigator.share) {
      navigator.share({ title: s.name, text: s.name + " — ختمة جماعية", url: link }).catch(function () { khCopyPlain(link); });
      return;
    }
    khCopyPlain(link);
  }
  function khCopyPlain(link) {
    function ok() { toast("الرابط اتنسخ — ابعته للي معاك"); }
    function fb() {
      var ta = el("textarea");
      ta.value = link;
      ta.style.position = "fixed"; ta.style.top = "-1000px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { toast("مش قادر أنسخ — العلبة اللي تحت فيها الرابط"); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(ok).catch(fb);
    } else fb();
  }

  function khImport(txt) {
    var s = khUnpack(txt);
    if (!s) { toast("الرابط مش مفهوم"); return false; }
    var cur = khGet();
    var merged = khMerge(cur, s);
    khSet(merged);
    khRender();
    var msg = "اتفتحت ختمة: " + merged.name;
    if (cur && cur.id === merged.id) msg += " — " + khDone(merged) + " جزء خلص";
    toast(msg);
    return true;
  }

  function khFromHash() {
    var h = location.hash || "";
    if (h.indexOf("khatma=") === -1) return;
    if (khImport(h)) {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
    }
  }

  function khBuildView() {
    if ($("view-khatma")) return;
    var more = $("view-more");
    if (!more || !more.parentNode) return;
    var v = el("div", "view");
    v.id = "view-khatma";
    v.innerHTML =
      '<div class="vhead"><button class="vback" id="q24KhBack" aria-label="رجوع">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
        '<b>ختمة جماعية</b><span class="vsp"></span></div>' +
      '<div class="card" id="q24KhEmpty" style="display:none">' +
        '<div class="shead"><div class="stitle">ابدأ ختمة</div></div>' +
        '<div class="q24-note">المصحف 30 جزء. اقسمهم على اللي معاك، وكل واحد يعلّم جزئه أول ما يخلص. مفيش سيرفر ولا حساب — الحالة بتتنقل في رابط.</div>' +
        '<div class="srow2"><label>اسم الختمة</label><input class="q24-in" id="q24KhNewName" placeholder="ختمة العيلة"></div>' +
        '<div class="srow2"><label>اسمك</label><input class="q24-in" id="q24KhNewMe" placeholder="اسمك"></div>' +
        '<button class="btn gold" id="q24KhNew">ابدأ الختمة</button>' +
      "</div>" +
      '<div id="q24KhMain" style="display:none">' +
        '<div class="card">' +
          '<div class="shead"><div class="stitle" id="q24KhTitle">—</div><div class="smeta" id="q24KhCnt">—</div></div>' +
          '<div class="q24-bar"><i id="q24KhBar"></i></div>' +
          '<div class="q24-top"><div class="q24-big" id="q24KhBig">0</div><div class="q24-sub">اضغط على الجزء بتاعك، وبعد ما تخلص اضغطه تاني</div></div>' +
          '<div class="q24-juz" id="q24KhGrid"></div>' +
          '<div class="q24-mem" id="q24KhMem"></div>' +
          '<button class="btn gold" id="q24KhShare">ابعت رابط الدعوة</button>' +
          '<button class="btn" id="q24KhImp">عندك رابط من صاحبك؟</button>' +
          '<div class="q24-imp" id="q24KhImpRow" style="display:none">' +
            '<input class="q24-in" id="q24KhImpIn" placeholder="الصق الرابط هنا">' +
            '<button class="btn" id="q24KhImpGo">افتح</button>' +
          "</div>" +
          '<div class="noterow">الرابط بيشيل حالة الختمة وقت ما تنسخه. اللي يفتحه يشوف الأجزاء وياخد جزئه، وبيرجعلك رابط محدّث — انسخه من عنده وكمّل بيه. لو خدتوا روابط في نفس الوقت، آخر تحديث هو اللي بيكسب.</div>' +
        "</div>" +
        '<div class="card">' +
          '<div class="shead"><div class="stitle">اسمك في الختمة</div></div>' +
          '<div class="srow2"><label>الاسم</label><input class="q24-in" id="q24KhMe"></div>' +
          '<button class="btn" id="q24KhReset">مسح الختمة من الجهاز</button>' +
          '<div class="noterow">الاسم ده هو اللي بيتكتب على الأجزاء اللي بتاخدها، وبيتنقل مع الرابط.</div>' +
        "</div>" +
      "</div>";
    more.parentNode.insertBefore(v, more.nextSibling);

    $("q24KhBack").addEventListener("click", function () { showView("more"); });
    $("q24KhGrid").addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-j]") : null;
      if (t) khClaim(parseInt(t.getAttribute("data-j"), 10));
    });
    $("q24KhNew").addEventListener("click", function () {
      var nm = cleanName($("q24KhNewName").value) || "ختمة";
      var me = cleanName($("q24KhNewMe").value);
      if (!me) { toast("اكتب اسمك"); $("q24KhNewMe").focus(); return; }
      write(ME_KEY, me);
      khSet({ v: 1, id: newId(), name: nm, at: dayKey(), juz: {} });
      khRender();
      toast("الختمة بدأت — ابعت الرابط للي معاك");
    });
    $("q24KhShare").addEventListener("click", function () {
      var s = khGet();
      if (s) khCopy(s);
    });
    $("q24KhImp").addEventListener("click", function () {
      var r = $("q24KhImpRow");
      r.style.display = r.style.display === "none" ? "flex" : "none";
      if (r.style.display === "flex") $("q24KhImpIn").focus();
    });
    $("q24KhImpGo").addEventListener("click", function () {
      var inp = $("q24KhImpIn");
      if (khImport(inp.value)) { inp.value = ""; $("q24KhImpRow").style.display = "none"; }
    });
    $("q24KhMe").addEventListener("change", function () {
      var v2 = cleanName(this.value);
      write(ME_KEY, v2);
      khRender();
    });
    $("q24KhReset").addEventListener("click", function () {
      if (!window.confirm("تمسح الختمة من الجهاز؟")) return;
      try { localStorage.removeItem(KH_KEY); } catch (e) { }
      khRender();
      toast("اتمسحت");
    });
  }

  /* ======================= تركيب الأقسام ======================= */
  function moreButton(label, viewId, before) {
    var more = document.querySelector("#view-more .morelist");
    if (!more || more.querySelector('[data-q24="' + viewId + '"]')) return;
    var b = el("button");
    b.setAttribute("data-q24", viewId);
    b.innerHTML = esc(label) + '<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    b.addEventListener("click", function () { showView(viewId); });
    var anchor = before ? more.querySelector(before) : null;
    if (anchor) more.insertBefore(b, anchor); else more.appendChild(b);
  }

  function init() {
    chalMount();
    khBuildView();
    moreButton("ختمة جماعية", "khatma", '[data-view="settings"]');
    khRender();
    var me = $("q24KhMe");
    if (me) me.value = khMe();
    khFromHash();
  }

  Q.refresh = function () { chalRender(); khRender(); };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
