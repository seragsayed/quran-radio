/* ============================================================================
   mfx.js — تخطيط صفحة المصحف الثابت (fixed design + transform: scale)
   ----------------------------------------------------------------------------
   القرار المعتمد (٢٦ ديسمبر): مقاس تصميم واحد، والصفحة تتكبّر كوحدة واحدة
   بـtransform: scale. مفيش أي حساب خط لكل جهاز، ومفيش تمديد سطور.

   النتيجة: نفس الصفحة بالحرف على كل الشاشات، والصفحة كاملة دايماً —
   من غير سكرول ومن غير زووم.

   كل الأرقام هنا ثوابت تصميم بالبكسل. مفيش قياس جهاز بيدخل فيها.
   ============================================================================ */
(function () {
  'use strict';

  /* ---------- مقاسات التصميم ---------- */
  var DW = 430;                 /* عرض الصفحة في التصميم */
  var ROWS = 15;                /* شبكة المصحف المطبوع */
  var FS = 23;                  /* مقاس خط التصميم */
  var LH = 2.15;                /* ارتفاع السطر = ٢٫١٥ × الخط */
  var PITCH = FS * LH;          /* ٤٩٫٤٥px بين السطر واللي بعده */
  var PADX = 8, PADT = 6, BAND = 30, PADB = 24;
  var DH = Math.round(PADT + BAND + ROWS * PITCH + PADB);   /* ٨٠٢px */
  var CW = DW - PADX * 2;       /* ٤١٤px عرض النص */
  var BASMALA = 0.72;           /* بسملة السطر المستقل: ٧٢٪ من عرض النص زي المطبوع */

  /* بيقفل حسابات app.js / vf.js / mushaf-extra.js القديمة (سطر واحد في كل ملف) */
  window.__mfxOn = true;

  function $(id) { return document.getElementById(id); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* البطاقة اللي فيها #qtext — بتفضل هي نفسها مهما لفّينا الصفحة */
  function cardOf(el) {
    var p = el;
    while (p && !(p.classList && p.classList.contains('card'))) p = p.parentNode;
    return p || (el && el.parentNode);
  }

  /* ---------- ١) الهيكل: مسرح بمقاس التصميم + الصفحة جواه ---------- */
  function ensure() {
    var host = $('qtext');
    if (!host) return null;
    var card = cardOf(host);
    if (!card) return null;
    var stage = $('mfxStage');
    var page = $('mfxPage');

    /* شبكة أمان: لو اتكرر الهيكل (لفّ مزدوج) نرجّع المحتوى للبطاقة ونبني من جديد */
    if (document.querySelectorAll('#mfxStage').length > 1 || document.querySelectorAll('#mfxPage').length > 1) {
      card.appendChild(host);
      var pn0 = document.querySelector('.mpageno');
      if (pn0) card.appendChild(pn0);
      qa('#mfxStage,#mfxPage').forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
      stage = null; page = null;
    }
    if (!stage) { stage = document.createElement('div'); stage.id = 'mfxStage'; }
    if (!page) { page = document.createElement('div'); page.id = 'mfxPage'; }
    if (stage.parentNode !== card) card.appendChild(stage);
    if (page.parentNode !== stage) stage.appendChild(page);
    if (host.parentNode !== page) page.appendChild(host);

    /* الترويسة ورقم الصفحة جوه الصفحة نفسها — يتكبّروا معاها وميتقصّوش */
    var pg = host.querySelector('.mpage');
    var mh = host.querySelector('.mhead');
    if (mh && pg && mh.parentNode !== pg) pg.insertBefore(mh, pg.firstChild);
    var pn = host.querySelector('.mpageno') || card.querySelector('.mpageno') || page.querySelector('.mpageno');
    if (pn && pn.parentNode !== page) page.appendChild(pn);
    /* v224: رقم الصفحة يبقى رقم واحد نضيف — نشيل أي نسخة زيادة وأي نص غريب */
    fixPageno();
    /* vf.js كان بيلف البطاقة flex عشان رقم الصفحة — بنفكّ ده في الوضع الثابت */
    if (card.style.display === 'flex') { card.style.display = ''; card.style.flexDirection = ''; }
    host.style.flex = '';
    host.style.minHeight = '';
    return { card: card, stage: stage, page: page, host: host };
  }

  /* ---------- ٢) تنسيق الصفحة على مقاس التصميم (ثوابت) ---------- */
  function design() {
    var host = $('qtext');
    if (!host) return;
    var pg = host.querySelector('.mpage.mlines.qcf') || host.querySelector('.mpage');
    if (!pg) return;
    pg.classList.remove('vf-tiny');

    var lines = qa('.mline', pg);
    lines.forEach(function (l) {
      l.style.letterSpacing = '0px';
      l.style.wordSpacing = '0px';
      l.style.paddingLeft = '0px';
      l.style.paddingRight = '0px';
      l.style.boxSizing = 'border-box';
      l.style.textAlign = 'center';
      l.style.textAlignLast = 'center';
    });
    /* بسملة الفاتحة (١:١) بتتوسّط سطرها زي المطبوع */
    lines.forEach(function (l) {
      if (l.querySelector('[data-ayah="1:1"]')) l.classList.add('mcenter');
    });

    /* وردة رقم الآية: مقاس ثابت من إيقاع السطر */
    var ns = Math.round(PITCH * 0.74), nfs = Math.round(PITCH * 0.40), nva = -Math.round(PITCH * 0.10);
    qa('.num,.qcfnum', pg).forEach(function (n) {
      n.style.setProperty('height', ns + 'px', 'important');
      n.style.setProperty('width', ns + 'px', 'important');
      n.style.setProperty('font-size', nfs + 'px', 'important');
      n.style.setProperty('vertical-align', nva + 'px', 'important');
    });

    /* بسملة السطر المستقل: بتتظبط على نسبة من عرض النص. القياس هنا على مقاس
       التصميم نفسه، فالنتيجة واحدة على كل الأجهزة. */
    qa('.mline.hdr:not(.band) .qrun', pg).forEach(function (run) {
      run.style.removeProperty('font-size');
      void run.offsetWidth;
      var w = run.offsetWidth;
      if (!w) return;
      var cur = parseFloat(getComputedStyle(run).fontSize) || FS;
      var fs = Math.round(cur * (CW * BASMALA) / w * 100) / 100;
      if (!isFinite(fs) || fs <= 0) return;
      /* حماية من قياس مبكر (الخط لسه ما اتحمّلش): المقاس لازم يفضل قريب من مقاس النص */
      if (fs > FS * 2.2) return;
      if (fs < FS * 0.5) return;
      run.style.setProperty('font-size', fs + 'px', 'important');
    });
  }

  /* ---------- ٣) الصفحة تتكبّر كوحدة وتتوسّط ---------- */
  function setK(o, k) {
    o.page.style.width = DW + 'px';
    o.page.style.height = DH + 'px';
    o.page.style.transform = 'scale(' + k + ')';
    o.stage.style.width = Math.round(DW * k) + 'px';
    o.stage.style.height = Math.round(DH * k) + 'px';
  }

  /* v224: رقم الصفحة رقم واحد نضيف — أي نسخة زيادة أو نص غريب يتشال */
  function fixPageno() {
    var pns = document.querySelectorAll('.mpageno');
    if (!pns.length) return;
    for (var pi = 1; pi < pns.length; pi++) { if (pns[pi].parentNode) pns[pi].parentNode.removeChild(pns[pi]); }
    var pn = pns[0];
    var curPage = (window.QR && QR.state && QR.state().page) || 0;
    if (!curPage) return;
    var want = (typeof toArNum === 'function') ? toArNum(curPage) : String(curPage);
    if (String(pn.textContent || '').trim() !== want) pn.textContent = want;
  }
  window.__mfxFixPageno = fixPageno;

  function apply() {
    var o = ensure();
    if (!o) return;
    var qv = $('view-quran');
    var reading = !!(qv && qv.classList.contains('reading'));
    if (reading) {
      document.documentElement.classList.add('vf-noscroll');
      document.body.classList.add('vf-noscroll');
    } else {
      /* v222: لازم يتشال في كل مسارات الخروج، وإلا الصفحة بتتجمد بعد «خروج» */
      document.documentElement.classList.remove('vf-noscroll');
      document.body.classList.remove('vf-noscroll');
    }
    var qbar = document.querySelector('#view-quran .qbar');
    var barTop = qbar ? qbar.getBoundingClientRect().top : window.innerHeight;
    var rv = document.getElementById('readerView');
    var rb = document.querySelector('#readerView .readerbar');
    var rvTop = rv ? rv.getBoundingClientRect().top : o.card.getBoundingClientRect().top;
    var rbH = rb ? rb.getBoundingClientRect().height : 0;
    var limit = barTop - 4;
    /* ارتفاع شاشة القراءة بيتظبط على المساحة الحقيقية — عشان مفيش أب يقصّ الصفحة */
    if (rv && reading) {
      var rh = Math.max(200, Math.round(limit - rvTop));
      if (Math.abs(rv.clientHeight - rh) > 1) rv.style.height = rh + 'px';
    }
    var availH = limit - rvTop - rbH - 10;
    var availW = o.card.clientWidth - 12;
    if (!(availH > 80)) availH = Math.max(120, window.innerHeight - 160);
    if (!(availW > 80)) availW = DW;
    var k = Math.min(availW / DW, availH / DH);
    if (!(k > 0.05)) k = 0.05;

    /* حلقة تصحيح واحدة: لو البطاقة (بحشوها) لسه بتعدّي حدّ سطر التحكم،
       بنصغّر بنفس النسبة. مفيش أي قياس خط هنا — بس مقاس الصفحة كوحدة. */
    for (var i = 0; i < 3; i++) {
      setK(o, k);
      var over = o.card.getBoundingClientRect().bottom - limit;
      if (over <= 0.5) break;
      var nh = DH * k - over;
      if (nh < 120) break;
      k = Math.round(k * (nh / (DH * k)) * 10000) / 10000;
    }
  }

  /* ---------- ٤) التشغيل ---------- */
  var lastPg = null, timer = 0;
  function run() {
    try {
      var host = $('qtext');
      var pg = host && host.querySelector('.mpage');
      if (pg && pg !== lastPg) { lastPg = pg; design(); }
      apply();
    } catch (e) { }
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(run, ms || 40); }

  function boot() {
    var host = $('qtext');
    if (host && window.MutationObserver) {
      new MutationObserver(function () { soon(30); }).observe(host, { childList: true });
    }
    var card = host && host.parentNode;
    if (card && window.ResizeObserver) {
      try { new ResizeObserver(function () { soon(90); }).observe(card); } catch (e) { }
    }
    window.addEventListener('resize', function () { soon(120); });
    window.addEventListener('orientationchange', function () { soon(320); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { lastPg = null; soon(60); });
    [0, 150, 500, 1100, 2000].forEach(function (ms) { setTimeout(run, ms); });
    setInterval(run, 1200);       /* شبكة أمان: أي إعادة رسم أو تغيّر في الشرائط */
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
