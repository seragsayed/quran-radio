/* ============================================================================
   design-system.js — مسار ١: الجزء الحيّ من نظام التصميم
   شغلته حاجتين بس:
     ١) بيستبدل الرموز النصية (۩ ◉ ✧ ⚙ ★ ❁ ⌂ ⌕ ♥ ✕) بأيقونات SVG inline
        بتاخد اللون من العنصر نفسه (currentColor). بيشتغل مرة عند التحميل
        وبعد كده بيراقب أي HTML جديد (قوايم بتترسم من JS) من غير ما يلمس
        صفحة المصحف ولا التفسير.
     ٢) حالات التحميل: DS.loading(zorar, true/false) بتحط سبينر جوّه الزرار،
        ومربوطة تلقائيًا بمشغّلات الصوت (بفرّغ/بيحمّل).

   مفيش أي وظيفة قديمة اتغيّرت: الأيقونات بصرية بس، والكلاسات القديمة شغالة.
   ============================================================================ */
(function(){
  "use strict";

  var ICONS = {
    "mushaf": {d:"<path d=\"M4 5.6c3-1 6-1 8 .8 2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8-2-1.8-5-1.8-8-.8z\"/><path d=\"M12 6.4v13.4\"/>", f:false},
    "radio": {d:"<circle cx=\"12\" cy=\"12\" r=\"2.6\"/><path d=\"M7.4 7.4a6.5 6.5 0 0 0 0 9.2M16.6 7.4a6.5 6.5 0 0 1 0 9.2\"/><path d=\"M4.6 4.6a10.4 10.4 0 0 0 0 14.8M19.4 4.6a10.4 10.4 0 0 1 0 14.8\"/>", f:false},
    "adhkar": {d:"<path d=\"M12 2.8v2.4\"/><circle cx=\"12\" cy=\"8\" r=\"2.1\"/><circle cx=\"12\" cy=\"13.4\" r=\"2.1\"/><circle cx=\"12\" cy=\"18.8\" r=\"2.1\"/><path d=\"M9.9 21.4h4.2\"/>", f:false},
    "prayer": {d:"<circle cx=\"12\" cy=\"12\" r=\"8.2\"/><path d=\"M12 7.4V12l3.1 1.9\"/>", f:false},
    "search": {d:"<circle cx=\"11\" cy=\"11\" r=\"6.4\"/><path d=\"M15.8 15.8 20.4 20.4\"/>", f:false},
    "play": {d:"<path d=\"M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z\"/>", f:true},
    "pause": {d:"<path d=\"M7 5h3.2v14H7zM13.8 5H17v14h-3.2z\"/>", f:true},
    "next": {d:"<path d=\"M15 5l-7 7 7 7\"/>", f:false},
    "prev": {d:"<path d=\"M9 5l7 7-7 7\"/>", f:false},
    "star": {d:"<path d=\"M12 3.4 13.9 9h5.7l-4.6 3.4 1.8 5.6L12 14.6 7.2 18l1.8-5.6L4.4 9h5.7z\"/>", f:false},
    "star-fill": {d:"<path d=\"M12 3.4 13.9 9h5.7l-4.6 3.4 1.8 5.6L12 14.6 7.2 18l1.8-5.6L4.4 9h5.7z\"/>", f:true},
    "heart": {d:"<path d=\"M12 20.5S4 15 4 9.6A4.4 4.4 0 0 1 12 6.9a4.4 4.4 0 0 1 8 2.7c0 5.4-8 10.9-8 10.9z\"/>", f:false},
    "share": {d:"<circle cx=\"18\" cy=\"5\" r=\"2.4\"/><circle cx=\"6\" cy=\"12\" r=\"2.4\"/><circle cx=\"18\" cy=\"19\" r=\"2.4\"/><path d=\"M8.2 10.9 15.8 6.2M8.2 13.1l7.6 4.7\"/>", f:false},
    "qibla": {d:"<circle cx=\"12\" cy=\"12\" r=\"8.2\"/><path d=\"M15.2 8.8 10 10.6 8.8 15.2 14 13.4z\"/>", f:false},
    "settings": {d:"<circle cx=\"12\" cy=\"12\" r=\"3.1\"/><path d=\"M19.3 14.2a7.7 7.7 0 0 0 0-4.4l1.6-1.2-1.6-2.8-1.9.8a7.7 7.7 0 0 0-3.8-2.2L13.2 2.4h-2.4l-.4 2a7.7 7.7 0 0 0-3.8 2.2l-1.9-.8L3.1 8.6l1.6 1.2a7.7 7.7 0 0 0 0 4.4l-1.6 1.2 1.6 2.8 1.9-.8a7.7 7.7 0 0 0 3.8 2.2l.4 2h2.4l.4-2a7.7 7.7 0 0 0 3.8-2.2l1.9.8 1.6-2.8z\"/>", f:false},
    "mic": {d:"<rect x=\"9.2\" y=\"2.8\" width=\"5.6\" height=\"10.4\" rx=\"2.8\"/><path d=\"M5.8 11.4a6.2 6.2 0 0 0 12.4 0M12 17.6V21M9 21h6\"/>", f:false},
    "story": {d:"<path d=\"M4.4 4.6h6.2a3 3 0 0 1 3 3V20a2.4 2.4 0 0 0-2.4-2.4H4.4z\"/><path d=\"M19.6 4.6h-3.2a3 3 0 0 0-3 3V20a2.4 2.4 0 0 1 2.4-2.4h3.8z\"/>", f:false},
    "home": {d:"<path d=\"M12 3.4 3.1 11.3h2.6v9.3h5.1v-5.3h2.4v5.3h5.1v-9.3h2.6z\"/>", f:false},
    "alert": {d:"<circle cx=\"12\" cy=\"12\" r=\"8.4\"/><path d=\"M12 7.8v5.2\"/><path d=\"M12 16.4v.1\"/>", f:false},
    "check": {d:"<path d=\"M4.8 12.6l4.4 4.4 10-10.2\"/>", f:false},
    "info": {d:"<circle cx=\"12\" cy=\"12\" r=\"8.4\"/><path d=\"M12 11v5.2\"/><path d=\"M12 7.8v.1\"/>", f:false},
    "queue": {d:"<path d=\"M4 7h10M4 12h10M4 17h6\"/><path d=\"M17.6 10.4v6.2\"/><path d=\"M15.2 14.4l2.4 2.4 2.4-2.4\"/>", f:false},
    "chevron": {d:"<path d=\"M15 5l-7 7 7 7\"/>", f:false},
    "close": {d:"<path d=\"M6 6l12 12M18 6L6 18\"/>", f:false},
  };

  /* ---------- ١) الأيقونات ---------- */
  function svg(name){
    var it = ICONS[name] || ICONS.chevron;
    var ns = "http://www.w3.org/2000/svg";
    var el = document.createElementNS(ns, "svg");
    el.setAttribute("viewBox", "0 0 24 24");
    el.setAttribute("class", "ds-svg");
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("focusable", "false");
    if(it.f) el.setAttribute("data-fill", "1");
    el.innerHTML = it.d;
    return el;
  }

  /* الرمز النصي → اسم الأيقونة */
  var GLYPHS = {
    "\u06E9": "mushaf",      /* ۩ */
    "\u25C9": "radio",       /* ◉ */
    "\u2727": "qibla",       /* ✧ */
    "\u2699": "settings",    /* ⚙ */
    "\u2605": "star",        /* ★ */
    "\u2606": "star",        /* ☆ */
    "\u2741": "adhkar",      /* ❁ */
    "\u2302": "home",        /* ⌂ */
    "\u2315": "search",      /* ⌕ */
    "\u2665": "heart",       /* ♥ */
    "\u2715": "close",       /* ✕ */
    "\u00D7": "close"        /* × — بس لو كانت لوحدها في الزرار */
  };

  /* حاجات ليها أيقونة من CSS (mask) — منلمسهاش هنا، وكمان صفحة المصحف والتفسير */
  var SKIP = ".splogo,.vhglyph,.star,#readerView,.qtext,.tafpanel,#tafPanel,#tafBody,#tafAyah," +
             ".m22-sheet,.m22-back,.mushaf-page,.spchip,.speedrow";

  function replaceIn(node){
    if(!node || node.nodeType !== 3) return false;
    var raw = node.nodeValue;
    if(!raw) return false;
    var t = raw.trim();
    if(!t) return false;
    var name = GLYPHS[t];
    var cut = 0;
    if(name){ cut = raw.indexOf(t) + t.length; }               /* الرمز لوحده في العنصر */
    else if(t.charAt(0) === "\u2605" && t.charAt(1) === " "){   /* ★ في أول نص زي «★ للمفضلة» */
      name = "star"; cut = raw.indexOf("\u2605") + 1;
    }
    if(!name) return false;
    var parent = node.parentNode;
    if(!parent || (parent.closest && parent.closest(SKIP))) return false;
    var frag = document.createDocumentFragment();
    var start = raw.indexOf(t) >= 0 ? raw.indexOf(t) : 0;
    if(start > 0) frag.appendChild(document.createTextNode(raw.slice(0, start)));
    frag.appendChild(svg(name));
    var rest = raw.slice(cut).replace(/^\s+/, "");
    if(rest) frag.appendChild(document.createTextNode(" " + rest));
    parent.replaceChild(frag, node);
    return true;
  }

  function scan(root){
    if(!root || root.nodeType !== 1 || !root.isConnected) return;
    if(root.closest && root.closest(SKIP)) return;
    var kids = root.childNodes;
    for(var i = kids.length - 1; i >= 0; i--){
      if(kids[i].nodeType === 3) replaceIn(kids[i]);
    }
    if(!root.querySelectorAll) return;
    var all = root.querySelectorAll("*");
    for(var j = 0; j < all.length; j++){
      var el = all[j];
      if(el.closest && el.closest(SKIP)) continue;
      var ch = el.childNodes;
      for(var k = ch.length - 1; k >= 0; k--){
        if(ch[k].nodeType === 3) replaceIn(ch[k]);
      }
    }
  }

  var queued = [];
  var raf = 0;
  function flush(){
    raf = 0;
    var list = queued; queued = [];
    for(var i = 0; i < list.length; i++){ scan(list[i]); emptyIcons(list[i]); }
  }
  function enqueue(el){
    if(!el) return;
    if(queued.indexOf(el) > -1) return;
    queued.push(el);
    if(!raf) raf = requestAnimationFrame(flush);
  }

  function startObserver(){
    if(!window.MutationObserver) return;
    var mo = new MutationObserver(function(muts){
      for(var i = 0; i < muts.length; i++){
        var add = muts[i].addedNodes;
        for(var j = 0; j < add.length; j++){
          if(add[j].nodeType === 1) enqueue(add[j]);
        }
      }
    });
    mo.observe(document.body, {childList: true, subtree: true});
  }

  /* ---------- ٢) حالات التحميل ---------- */
  function loading(target, on){
    var list = !target ? [] : (target.nodeType === 1 ? [target] : Array.prototype.slice.call(target));
    for(var i = 0; i < list.length; i++){
      var el = list[i];
      if(!el || !el.classList) continue;
      if(on){ el.classList.add("ds-loading"); el.setAttribute("aria-busy", "true"); }
      else { el.classList.remove("ds-loading"); el.removeAttribute("aria-busy"); }
    }
  }

  /* المشغّلات: أول ما الصوت يفرّغ أو يحمّل، الزرار بيلفّ — وأول ما يشتغل بيرجع */
  function bindAudio(){
    var pairs = [
      ["audio", ["playBtn", "homePlayBtn", "miniBtn"]],
      ["qAudio", ["qPlayBtn"]]
    ];
    pairs.forEach(function(pair){
      var a = document.getElementById(pair[0]);
      if(!a) return;
      var btns = pair[1].map(function(id){ return document.getElementById(id); }).filter(Boolean);
      if(!btns.length) return;
      var timer = 0;
      function on(){ loading(btns, true); clearTimeout(timer); timer = setTimeout(function(){ loading(btns, false); }, 12000); }
      function off(){ clearTimeout(timer); loading(btns, false); }
      a.addEventListener("waiting", on);
      a.addEventListener("loadstart", on);
      a.addEventListener("playing", off);
      a.addEventListener("canplay", off);
      a.addEventListener("pause", off);
      a.addEventListener("ended", off);
      a.addEventListener("error", off);
    });
  }

  /* ---------- ٣) الحالات والرسائل ---------- */
  function mk(tag, cls, txt){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(txt != null) e.textContent = txt;
    return e;
  }

  /* توست موحّد: نجاح (✓) / خطأ (!) / معلومة (i) — بيستخدم #toast الموجود */
  var toastTimer = 0;
  function toast(text, type){
    var el = document.getElementById("toast");
    if(!el) return;
    el.textContent = text || "";
    if(type) el.setAttribute("data-type", type); else el.removeAttribute("data-type");
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ el.classList.remove("show"); }, 2400);
  }

  /* تصنيف توستات التطبيق القديمة من نصها — نجاح / خطأ — عشان تاخد أيقونة */
  var OK_WORDS = ["اتضافت", "اتشالت", "اتمسح", "اتنقل", "اتنسخ", "اتصدّر", "تم النسخ", "تم الحفظ", "تم"];
  var ERR_WORDS = ["فشل", "مش قادر", "مفيش نت", "خطأ", "حصلت مشكلة"];
  function classifyToast(){
    var el = document.getElementById("toast");
    if(!el || el.hasAttribute("data-type")) return;
    var t = el.textContent || "";
    for(var i = 0; i < ERR_WORDS.length; i++) if(t.indexOf(ERR_WORDS[i]) > -1){ el.setAttribute("data-type", "err"); return; }
    for(var j = 0; j < OK_WORDS.length; j++) if(t.indexOf(OK_WORDS[j]) > -1){ el.setAttribute("data-type", "ok"); return; }
  }

  /* تأكيد قبل الحذف — شيت من تحت، بيرجّع Promise<boolean> */
  function confirmSheet(opt){
    opt = opt || {};
    return new Promise(function(resolve){
      var back = mk("div", "ds-confirm-back");
      var box = mk("div", "ds-confirm");
      box.setAttribute("role", "alertdialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-label", opt.title || "تأكيد");
      var cancel = mk("button", null, opt.cancel || "إلغاء");
      var ok = mk("button", "ds-ok", opt.ok || "تأكيد");
      var row = mk("div", "ds-confirm-btns");
      row.appendChild(cancel);
      row.appendChild(ok);
      box.appendChild(mk("h3", null, opt.title || "متأكد؟"));
      if(opt.text) box.appendChild(mk("p", null, opt.text));
      box.appendChild(row);
      back.appendChild(box);
      document.body.appendChild(back);
      cancel.focus();
      function done(v){
        document.removeEventListener("keydown", onKey);
        if(back.parentNode) back.parentNode.removeChild(back);
        resolve(v);
      }
      function onKey(e){ if(e.key === "Escape" || e.keyCode === 27){ e.preventDefault(); done(false); } }
      cancel.addEventListener("click", function(){ done(false); });
      ok.addEventListener("click", function(){ done(true); });
      back.addEventListener("click", function(e){ if(e.target === back) done(false); });
      document.addEventListener("keydown", onKey);
    });
  }

  /* الأزرار اللي بتمسح حاجة: تأكيد قبل التنفيذ */
  var CONFIRMS = {
    resetBtn: {title: "تصفير كل البيانات", text: "هيتمسح كل حاجة: المفضلة، آخر موضع قراءة، الإحصائيات والإعدادات. مش هينفع ترجع.", ok: "امسح"},
    resetStatsBtn: {title: "تصفير الإحصائيات", text: "عدد الصفحات والآيات والأيام المتتابعة هيرجع صفر.", ok: "صفّر"},
    clearPosBtn: {title: "مسح آخر موضع قراءة", text: "«أكمل من حيث وقفت» مش هيظهر تاني لحد ما تفتح صفحة جديدة.", ok: "امسح"},
    axQClear: {title: "مسح قائمة الاستماع", text: "كل اللي في القائمة هيتشال.", ok: "امسح"}
  };
  var CONFIRM_SEL = "#resetBtn,#resetStatsBtn,#clearPosBtn,#axQClear,[data-ds-confirm]";
  var bypass = null;
  function bindConfirms(){
    document.addEventListener("click", function(e){
      var t = e.target && e.target.closest ? e.target.closest(CONFIRM_SEL) : null;
      if(!t) return;
      if(bypass === t){ bypass = null; return; }
      e.preventDefault();
      e.stopImmediatePropagation();
      var cfg = CONFIRMS[t.id] || {
        title: t.getAttribute("data-ds-title") || "متأكد؟",
        text: t.getAttribute("data-ds-text") || "",
        ok: t.getAttribute("data-ds-ok") || "تأكيد"
      };
      confirmSheet(cfg).then(function(ok){
        if(!ok) return;
        bypass = t;
        t.dispatchEvent(new MouseEvent("click", {bubbles: true, cancelable: true, view: window}));
        bypass = null;
      });
    }, true);
  }

  /* Skeleton للقوايم */
  function skeleton(host, rows){
    if(!host) return;
    var old = host.querySelector(".ds-skel");
    if(old) old.parentNode.removeChild(old);
    var n = rows | 0;
    if(!n){ host.removeAttribute("aria-busy"); host.classList.remove("ds-skel-host"); return; }
    var wrap = mk("div", "ds-skel");
    wrap.setAttribute("aria-hidden", "true");
    for(var i = 0; i < n; i++){
      var r = mk("div", "ds-skel-row");
      r.appendChild(mk("i", "ds-sk-av"));
      var lines = mk("div", "ds-sk-lines");
      lines.appendChild(mk("i", "ds-sk-l1"));
      lines.appendChild(mk("i", "ds-sk-l2"));
      r.appendChild(lines);
      wrap.appendChild(r);
    }
    host.classList.add("ds-skel-host");
    host.setAttribute("aria-busy", "true");
    host.appendChild(wrap);
  }

  /* حالة فاضية موحّدة: أيقونة + سطر + زرار واحد */
  function empty(host, opt){
    if(!host) return;
    opt = opt || {};
    host.innerHTML = "";
    var wrap = mk("div", "ds-empty");
    if(opt.icon) wrap.setAttribute("data-ds-empty", opt.icon);
    if(opt.text) wrap.appendChild(mk("div", null, opt.text));
    if(opt.action && opt.action.label){
      var b = mk("button", "ds-empty-btn", opt.action.label);
      if(opt.action.onClick) b.addEventListener("click", opt.action.onClick);
      wrap.appendChild(b);
    }
    host.appendChild(wrap);
  }

  /* ---------- ٤) إمكانية الوصول ---------- */
  var LABELS = {
    homePlayBtn: "تشغيل أو إيقاف البث", homeShare: "مشاركة التطبيق", homeBell: "تنبيه الأذان",
    playBtn: "تشغيل أو إيقاف البث", miniBtn: "تشغيل أو إيقاف", miniOpen: "فتح المشغل",
    shareAyah: "مشاركة الآية", uniClear: "مسح البحث", compClose: "إغلاق",
    qPlayBtn: "تشغيل التلاوة", readerBack: "رجوع", qExit: "خروج من وضع القراءة"
  };
  function a11y(root){
    Object.keys(LABELS).forEach(function(id){
      var el = document.getElementById(id);
      if(el && !el.getAttribute("aria-label")) el.setAttribute("aria-label", LABELS[id]);
    });
    var t = document.getElementById("toast");
    if(t && !t.getAttribute("aria-live")){ t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite"); }
    var live = document.querySelectorAll(".status,.sleepnote,.ds-msg");
    for(var i = 0; i < live.length; i++){
      if(!live[i].getAttribute("aria-live")) live[i].setAttribute("aria-live", "polite");
    }
    if(!root || !root.querySelectorAll) return;
    var btns = root.querySelectorAll("button");
    for(var j = 0; j < btns.length; j++){
      var b = btns[j];
      if(b.getAttribute("aria-label") || b.getAttribute("title")) continue;
      if((b.textContent || "").trim()) continue;
      var lbl = b.getAttribute("data-ds-label");
      if(lbl) b.setAttribute("aria-label", lbl);
    }
  }

  /* أيقونة الحالة الفاضية حسب النص */
  function emptyIcons(root){
    var list = [];
    if(root && root.nodeType === 1 && root.classList && root.classList.contains("dempty")) list.push(root);
    if(root && root.querySelectorAll) list = list.concat(Array.prototype.slice.call(root.querySelectorAll(".dempty")));
    list.forEach(function(d){
      if(d.hasAttribute("data-ds-empty")) return;
      var t = d.textContent || "";
      var k = /مفضل/.test(t) ? "star" : (/قائمة|انتظار|استمع/.test(t) ? "queue" : (/إذاع|بث|راديو/.test(t) ? "radio" : "search"));
      d.setAttribute("data-ds-empty", k);
    });
  }

  /* ---------- ٥) التشغيل ---------- */
  function boot(){
    scan(document.body);
    startObserver();
    bindAudio();
    bindConfirms();
    a11y(document.body);
    emptyIcons(document.body);
    var t = document.getElementById("toast");
    if(t && window.MutationObserver){
      new MutationObserver(classifyToast).observe(t, {childList: true, characterData: true, subtree: true});
    }
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.DS = {
    icon: svg,
    html: function(name){ return svg(name).outerHTML; },
    loading: loading,
    toast: toast,
    confirm: confirmSheet,
    skeleton: skeleton,
    empty: empty,
    a11y: a11y,
    scan: scan,
    names: Object.keys(ICONS)
  };
})();
