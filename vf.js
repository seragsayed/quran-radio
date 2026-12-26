/* ============================================================================
   vf.js — طبقة الوفاء البصري (branch: visual-fidelity)
   ١) محاذاة الأسطر: الصفحة بتاخد نسبة المصحف المطبوع (١.٦٢)، وحجم الخط بيتظبط
      على أكبر سطر بالظبط، وكل سطر بيتمدّد letter-spacing بالمليمتر عشان يملأ
      الحدين — زي صفحة المصحف المطبوعة.
   ٢) الفراغ اللي تحت رقم الصفحة بيتقفل (vf.css) + الصفحة بتاخد الارتفاع المتاح.
   ٣) إطار وزخرفة بمقاسات صفحة تنزيل، مرسومين من الصفر (مفيش أي أرت محمي الحقوق).
   ٤) قايمة القراء الكبيرة بالبحث بالاسم.
   متلمسش كود التقليب التفاعلي ولا أي دالة من app.js — بس بنلفّ حول sizePage/fitPage.
   ============================================================================ */
(function () {
  'use strict';

  var RATIO = 1.89;                 /* نسبة صفحة تنزيل: ٣٧٥ عرض × ٧١٠ ارتفاع */
  var GOLD = '#c2ad78';
  var GOLD2 = '#e3d3a6';
  var TEAL = '#0e797f';
  var INK = '#0b3f42';

  function $(id) { return document.getElementById(id); }
  function px(n) { return (Math.round(n * 100) / 100) + 'px'; }
  function natW(el) {
    var r = document.createRange();
    r.selectNodeContents(el);
    var b = r.getBoundingClientRect();
    return b.width;
  }

  /* عرض السطر الحقيقي: بنخلي الصندوق max-content لحظة القياس، فالحشو اللي جوه
     عناصر الأرقام بيتحسب — Range كان بيقصّ حشو أول/آخر عنصر وده اللي كان
     بيخلي السطر يطلع ٢–٣px أوسع من الصفحة ووردة الرقم تتقص. */
  function lineW(el) {
    var ow = el.style.width;
    el.style.width = 'max-content';
    var w = el.getBoundingClientRect().width;
    el.style.width = ow;
    return w;
  }

  /* ---------- ١) محاذاة وتوزيع صفحة المصحف ---------- */

  function pageParts() {
    var host = $('qtext');
    if (!host) return null;
    var pg = host.querySelector('.mpage.mlines.qcf');
    if (!pg) return null;
    return { host: host, pg: pg };
  }

  /* زخرفة الزاوية: معيّن صغير + نقطتين، مرسومة بالمسارات */
  function cornerMark(x, y, sx, sy, s) {
    var p = '';
    p += '<path d="M' + x + ' ' + (y + sy * s) + ' l' + (sx * s) + ' ' + (-sy * s) + ' l' + (sx * s) + ' ' + (sy * s) + ' l' + (-sx * s) + ' ' + (sy * s) + ' z" fill="' + GOLD2 + '" stroke="' + GOLD + '" stroke-width=".9"/>';
    p += '<circle cx="' + (x + sx * s * 1.9) + '" cy="' + y + '" r="' + (s * 0.22) + '" fill="' + GOLD + '"/>';
    p += '<circle cx="' + x + '" cy="' + (y + sy * s * 1.9) + '" r="' + (s * 0.22) + '" fill="' + GOLD + '"/>';
    return p;
  }

  function frameSVG(W, H, padX, bandY) {
    /* مفيش برواز: صفحة تنزيل نضيفة على خلفية الورق — بس خط رفيع جدًا تحت الترويسة */
    if (!bandY) return '';
    var inset = Math.max(6, Math.round(W * 0.03));
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M' + inset + ' ' + bandY + ' H' + (W - inset) + '" stroke="' + GOLD + '" stroke-opacity=".28" stroke-width=".6"/></svg>';
  }

  /* وردة: دايرة + ٨ أوراق، مرسومة بالمسارات */
  function rosette(cx, cy, r) {
    var p = '<g fill="#fbf7ee" stroke="' + GOLD + '" stroke-width=".85">';
    p += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI * 2 / 8) * i;
      var px2 = cx + Math.cos(a) * r * 0.62, py2 = cy + Math.sin(a) * r * 0.62;
      p += '<circle cx="' + px2.toFixed(2) + '" cy="' + py2.toFixed(2) + '" r="' + (r * 0.22).toFixed(2) + '" fill="' + GOLD2 + '" stroke="none"/>';
    }
    p += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.28).toFixed(2) + '" fill="' + GOLD + '" stroke="none"/></g>';
    return p;
  }

  function diamond(cx, cy, r) {
    return '<path d="M' + cx + ' ' + (cy - r) + ' L' + (cx + r) + ' ' + cy + ' L' + cx + ' ' + (cy + r) + ' L' + (cx - r) + ' ' + cy + ' Z" fill="#fbf7ee" stroke="' + GOLD + '" stroke-width=".85"/>';
  }

  function corner(x, y, sx, sy, s) {
    var p = '';
    /* مربع الزاوية */
    p += '<path d="M' + x + ' ' + y + ' h' + (sx * s * 1.7) + ' v' + (sy * s * 1.7) + ' h' + (-sx * s * 1.7) + ' z" fill="#fbf7ee" stroke="' + GOLD + '" stroke-width=".9"/>';
    /* وردة صغيرة جوّاه */
    p += rosette(x + sx * s * 0.85, y + sy * s * 0.85, s * 0.5);
    /* خط رفيع مكمّل على الضلعين */
    p += '<path d="M' + (x + sx * s * 2.4) + ' ' + y + ' h' + (sx * s * 2.2) + '" stroke="' + GOLD2 + '" stroke-width=".8"/>';
    p += '<path d="M' + x + ' ' + (y + sy * s * 2.4) + ' v' + (sy * s * 2.2) + '" stroke="' + GOLD2 + '" stroke-width=".8"/>';
    return p;
  }

  function ensureFrame(pg) {
    var f = pg.querySelector('.vf-frame');
    if (!f) {
      f = document.createElement('div');
      f.className = 'vf-frame';
      pg.appendChild(f);
    }
    return f;
  }

  function moveHead(pg, host) {
    var h = host.querySelector('.mhead') || pg.querySelector('.mhead');
    if (!h) return null;
    if (h.parentNode !== pg) pg.insertBefore(h, pg.firstChild);
    return h;
  }

  /* v202: قفل سكرول المستند في وضع المصحف — كلاس «vf-noscroll» (مش vf-lock، ده اسم شاشة القفل) */
  /* v202: رقم الصفحة يطلع بره #qtext — كان بيتقصّ جوه حاوية السطور */
  function liftPageNo() {
    var qt = document.getElementById('qtext');
    if (!qt) return;
    var card = qt.parentNode;
    if (!card) return;
    var pn = qt.querySelector('.mpageno') || card.querySelector('.mpageno');
    if (!pn) return;
    if (pn.parentNode !== card) card.appendChild(pn);
    if (card.style.display !== 'flex') { card.style.display = 'flex'; card.style.flexDirection = 'column'; }
    qt.style.flex = '1 1 auto';
    qt.style.minHeight = '0';
    pn.style.flex = '0 0 auto';
    pn.style.padding = '0';
    pn.style.marginTop = '8px';
    pn.style.lineHeight = '1.2';
  }

  function lockView() {
    liftPageNo();
    var de = document.documentElement, bd = document.body;
    var on = document.querySelector('#view-quran.reading');
    var qv = document.getElementById('view-quran');
    if (on) {
      de.classList.add('vf-noscroll'); bd.classList.add('vf-noscroll');
      if (qv) {
        var qtop = Math.round(qv.getBoundingClientRect().top) || 0;
        qv.style.height = Math.max(200, window.innerHeight - qtop) + 'px';   /* v202: العرض ياخد باقي الشاشة — رقم الصفحة كان بيتقصّ تحته */
      }
    } else {
      de.classList.remove('vf-noscroll'); bd.classList.remove('vf-noscroll');
      if (qv) qv.style.height = '';
    }
  }

  function fit() {
    if (window.__mfxOn) {   /* v210: التخطيط الثابت (mfx.js) هو المسؤول عن مقاس صفحة المصحف */
      /* زرار «أدوات» كان بيتزرع من هنا في كل تخطيط — لازم يفضل يتزرع */
      try { toolsBtn(); } catch (e) { }
      return;
    }
    lockView();
    var o = pageParts();
    if (!o) return;
    var host = o.host, pg = o.pg;
    if (!pg.getClientRects().length) return;          /* مخفية */
    if (pg.getAttribute('data-vf') === '1') return;    /* بنشتغل خلاص */
    pg.setAttribute('data-vf', '1');
    try {
      var bar = document.querySelector('.qbar.fixedbar');
      var mini = document.querySelector('.mini.show');
      var rail = window.matchMedia('(orientation:landscape) and (max-height:620px)').matches;
      var limit = rail ? (window.innerHeight - 6) : window.innerHeight;
      /* أقرب شريط سفلي (المشغّل الصغير أو شريط الأدوات) هو حد الصفحة — عشان رقم الصفحة ميتغطاش */
      /* v199: لوحة الأدوات بقت شيت فوق الشريط، مش صف دايم — مش بتدخل في حساب المساحة */
      [bar, mini].forEach(function (el) {
        if (!el) return;
        var r = el.getBoundingClientRect();
        if (r.height > 4 && r.top > 60 && r.top < limit) limit = r.top;
      });
      var hostTop = host.getBoundingClientRect().top;
      /* v202: حد الصفحة هو نهاية البطاقة نفسها (رقم الصفحة بقى جواها تحت السطور) */
      var rvEl = document.getElementById('readerView');
      if (rvEl && rvEl.getBoundingClientRect) {
        var rb2 = Math.round(rvEl.getBoundingClientRect().bottom);
        if (rb2 > 100 && rb2 < limit) limit = rb2;
      }
      /* v202: المساحة الحقيقية = الشريط السفلي − أول الصفحة − رقم الصفحة − هامش ٨px */
      var pnEl = document.querySelector('#view-quran .mpageno');
      var pnH = pnEl ? Math.round(pnEl.getBoundingClientRect().height) : 0;
      var avail = limit - hostTop - pnH - 16;   /* ٨ فوق رقم الصفحة + ٨ تحته */
      if (avail < 200) avail = 200;
      var availW = host.clientWidth || 340;
      /* v190 (طلب سراج): الصفحة تاخد عرض الشاشة كامل — النص ميملاش نص الشاشة.
         الارتفاع يتبع نسبة المصحف، فالصفحة بتبقى أطول من الشاشة وبتتسكرول. */
      var W = availW;
      if (W < 180) W = 180;
      var H = Math.round(W * RATIO);
      /* v197: الصفحة تاخد المساحة المتاحة كلها — مفيش سكرول جوه الصفحة ولا قصّ
         لآخر سطر. العرض يفضل كامل، والخط بيتظبط على الارتفاع المتاح. */
      if (avail > 200 && H > avail) H = avail;   /* v202: الصفحة تاخد المساحة الحقيقية */
      /* v198: على الشاشات القصيرة (٣٢٠) المساحة مش بتكفي ١٥ سطر بخط مقروء — بنحافظ على
         أقل خط مقروء والصفحة تتسكرول بدل ما النص يبقى ٧px. */
      /* v202: الحد الثابت (٥١٠) اتشال */
      if (avail > 200 && H > avail) H = avail;

      var padX = Math.max(2, Math.round(W * 0.006));   /* v191: حشو جانبي أدنى — النص ياخد عرض الشاشة */
      var padT = Math.max(5, Math.round(H * 0.016));
      var bandH = Math.max(20, Math.round(H * 0.052));
      var padB = Math.max(6, Math.round(H * 0.024));

      /* v195: العرض بنسبة من الحاوية (١٠٠٪) مش رقم ثابت — لو التخطيط اشتغل والحاوية
         لسه بمقاس قديم، الصفحة مكانت بتطلع أوسع من الشاشة وبتتقصّ من الشمال في RTL. */
      pg.style.width = '100%';
      pg.style.maxWidth = '100%';
      pg.style.height = H + 'px';
      pg.style.setProperty('--vf-pt', px(padT + bandH));
      pg.style.setProperty('--vf-px', px(padX));
      pg.style.setProperty('--vf-pb', px(padB));
      pg.style.padding = px(padT + bandH) + ' ' + px(padX) + ' ' + px(padB);
      pg.style.marginLeft = 'auto';
      pg.style.marginRight = 'auto';

      var st0 = host.scrollTop;              /* v193: نحافظ على مكان السكرول بعد التخطيط */
      var cw = W - padX * 2;
      var ch = H - (padT + bandH) - padB;
      var lines0 = pg.querySelectorAll('.mline').length || 15;
      var rows = Math.min(15, Math.max(1, lines0));

      /* مقاسات تنزيل: ارتفاع السطر = ٢٫٣٢ × حجم الخط، ثابت في كل الصفحات.
         ممنوع أي تمديد للسطور — الصفحة القصيرة تفضل بنفس كثافة المطبوع. */
      var LH = 2.32;

      var lines = [].slice.call(pg.querySelectorAll('.mline'));
      /* بسملة الفاتحة (آية ١:١) بتتوسّط السطر زي المطبوع، ومش بتتمدّد */
      lines.forEach(function (l) {
        if ((l.getAttribute('data-ayah') || '') === '1:1' || l.querySelector('[data-ayah="1:1"]')) l.classList.add('mcenter');
      });
      lines.forEach(function (l) {
        l.style.letterSpacing = '0px'; l.style.wordSpacing = '0px';
        l.style.boxSizing = 'border-box';
        l.style.paddingLeft = '0px'; l.style.paddingRight = '0px';
      });
      void pg.offsetWidth;
      host.style.setProperty('--qsize', '24px');
      void pg.offsetWidth;
      var maxNat = 0;
      lines.forEach(function (l) {
        if (l.classList.contains('hdr') || l.classList.contains('band')) return;
        var w = lineW(l);
        if (w > maxNat) maxNat = w;
      });

      /* حجم الخط: أكبر سطر يملأ عرض الصفحة، بشرط إن ١٥ سطر × ٢٫٣٢ يفضلوا جوّه الصفحة */
      var fsW = maxNat > 0 ? 24 * (cw - 2) / maxNat : 24;   /* أكبر خط يملأ عرض الصفحة */
      var fsH = ch / (rows * LH);                            /* وأكبر خط يدخّل سطور الصفحة دي في ارتفاعها */
      var fs = Math.min(fsW, fsH);                           /* زي تنزيل: الخط بيتحسب لكل صفحة */
      /* لو الارتفاع هو القيد بناخد الرقم بالظبط، عشان النسبة تطلع ٢٫٣٢ مش ٢٫٣٤ */
      fs = (fsW <= fsH) ? Math.floor(fsW * 4) / 4 : Math.floor(fsH * 100) / 100;
      if (fs < 10) fs = 10;   /* v202: الأرضية ١٠px */
      /* v202: على الخط الصغير إطار اسم السورة بيتشال — كان البسملة بتتداخل معاه */
      /* v202: على الخط الصغير (٣٢٠) إطار اسم السورة بيتحوّل لنص عادي — كان البسملة بتتداخل معاه */
      var tiny = fs < 12;
      pg.classList.toggle('vf-tiny', tiny);
      var mh = pg.querySelector('.mhead');
      if (mh) {
        if (tiny) { mh.style.background = 'none'; mh.style.border = '0'; mh.style.boxShadow = 'none'; mh.style.height = 'auto'; }
        else { mh.style.background = ''; mh.style.border = ''; mh.style.boxShadow = ''; mh.style.height = ''; }
      }
      host.style.setProperty('--qsize', fs + 'px');

      var pitch = ch / rows;
      /* v197: وردة رقم الآية بتتقاس من الصف نفسه — كانت أطول من صفها فبتداخل السطر اللي تحته */
      var ns = Math.round(pitch * 0.74);
      lines.forEach(function (l) {
        [].forEach.call(l.querySelectorAll('.num, .qcfnum'), function (n) {
          n.style.setProperty('height', ns + 'px', 'important');
          n.style.setProperty('width', ns + 'px', 'important');
          n.style.setProperty('font-size', Math.round(pitch * 0.40) + 'px', 'important');
          n.style.setProperty('vertical-align', (-Math.round(pitch * 0.10)) + 'px', 'important');
        });
      });                     /* الصفوف متوزّعة على ارتفاع الصفحة؛ ولو ده أقل من ٢٫٣٢×الخط الخط بيصغر فوق */
      var pageH = H;                             /* مقاس صفحة موحّد ١٫٨٩ × العرض */
      pg.style.height = px(pageH);
      pg.style.gridTemplateRows = 'repeat(' + rows + ',' + px(pitch) + ')';
      pg.style.setProperty('--mpitch', px(pitch));
      pg.style.alignContent = 'start';
      H = pageH;

      /* كل سطر بياخد عرض محتوى الصفحة كامل، والتمديد بيملاه من الحد للحد */
      var padLine = 2;
      lines.forEach(function (l) {
        if (l.classList.contains('hdr') || l.classList.contains('band')) return;
        l.style.paddingLeft = px(padLine); l.style.paddingRight = px(padLine);
      });

      /* تبرير كل سطر: بنقيس ونعدّل لحد ما السطر يلمس الحدين (٣ محاولات كفاية) */
      lines.forEach(function (l) {
        if (l.classList.contains('hdr') || l.classList.contains('band') || l.classList.contains('mcenter')) {
          l.style.letterSpacing = '';
          l.style.wordSpacing = '';
          return;
        }
        var n = (l.textContent || '').length;
        l.style.letterSpacing = '0px';
        l.style.wordSpacing = '0px';
        void l.offsetWidth;
        if (n < 2) return;
        /* v202: التمديد لحد الحدين. السطر القصير جدًا (أقل من ٦٠٪ من العرض) بيتوسّط
           بدل ما يتفجّر — زي آخر سطر في السورة. */
        if (lineW(l) < cw * 0.60) {
          l.style.textAlign = 'center'; l.style.textAlignLast = 'center';
          l.style.letterSpacing = '0px'; l.style.wordSpacing = '0px';
          return;
        }
        l.style.textAlign = 'justify'; l.style.textAlignLast = 'justify';
        var ls = 0, LSMAX = 14;
        for (var k = 0; k < 8; k++) {
          var w = lineW(l), d = (cw - 1) - w;      /* ١px أمان ضد تقريب المتصفح */
          if (Math.abs(d) < 0.25) break;
          ls = Math.max(-1.2, ls + d / n);
          if (ls > LSMAX) { ls = LSMAX; l.style.letterSpacing = ls.toFixed(3) + 'px'; break; }
          l.style.letterSpacing = ls.toFixed(3) + 'px';
          void l.offsetWidth;
        }
        /* البسملة المتوسّطة: بنزحزحها بنص الفراغ لأن سطور QCF بتترسم من اليمين */
        if (l.classList.contains('mcenter')) {
          var free = cw - lineW(l);
          if (free > 0) { l.style.paddingRight = px(Math.round(free / 2)); l.style.paddingLeft = '0px'; }
          return;
        }
        /* لو التمديد بالحروف وقف عند السقف، نكمّل الفرق بمسافة الكلمات */
        var w2 = lineW(l), d2 = (cw - 1) - w2;
        if (d2 > 0.5) {
          var sp = (l.textContent.match(/\s/g) || []).length || 1;
          l.style.wordSpacing = Math.min(40, d2 / sp).toFixed(3) + 'px';
        }
      });

      /* v192: البسملة — لو جليفها طلع أوسع أو أطول من سطرها (فرق فونت بين الأجهزة،
         زي آيفون)، بنصغّر حجم خطها لحد ما تدخل السطر. مفيش أي قصّ للنص. */
      lines.forEach(function (l) {
        if (!/(^|\s)hdr(\s|$)/.test(l.className) || l.querySelector('.mband2')) return;
        var run = l.querySelector('.qrun') || l.querySelector('.mbasm');
        if (!run) return;
        run.style.transform = '';
        run.style.display = '';
        run.style.removeProperty('font-size');
        void l.offsetWidth;
        var maxW = cw - 4, maxH = pitch * 1.25;
        for (var it = 0; it < 3; it++) {
          var rr = run.getBoundingClientRect();
          if (!rr.width || !rr.height) break;
          var k = Math.min(1, maxW / rr.width, maxH / rr.height);
          if (k > 0.985) break;
          var fs = parseFloat(getComputedStyle(run).fontSize) || 16;
          run.style.setProperty('font-size', (Math.floor(fs * k * 0.97 * 100) / 100) + 'px', 'important');
          void l.offsetWidth;
        }
      });

      /* آخر سطر نص في الصفحة: لو مش مالي العرض يتمركز زي المطبوع */
      var textLines = lines.filter(function (l) { return !/hdr|band/.test(l.className); });
      var lastL = textLines[textLines.length - 1];
      if (lastL && !lastL.classList.contains('mcenter')) {
        var freeL = cw - lineW(lastL);
        if (freeL > 2) { lastL.style.paddingRight = px(Math.round(freeL / 2)); lastL.style.paddingLeft = '0px'; }
      }

      /* الإطار + الترويسة */
      var f = ensureFrame(pg);
      f.innerHTML = frameSVG(W, H, padX, padT + bandH);
      var h = moveHead(pg, host);
      if (h) {
        h.style.position = 'absolute';
        h.style.left = px(padX);
        h.style.right = px(padX);
        h.style.top = px(padT);
        h.style.height = px(bandH);
        h.style.width = 'auto';
      }
      fixPageNo(pg);
      fixSub(pg);
      if (Math.abs(host.scrollTop - st0) > 1) host.scrollTop = st0;
      try { bleed(); } catch (e) { }   /* v196: حالة القصّة الناعمة تتحدّث مع كل تخطيط */
      try { toolsBtn(); } catch (e) { } /* v199: زرار الأدوات يتزرع أول ما الصفحة تترسم */
      /* v191: ارتفاع الحاوية يقف فوق الشريط السفلي — عشان رقم الصفحة والزخرفة
         مايتغطوش، والصفحة الأطول من الشاشة تتسكرول جوّاها. */
      try {
        var hostTop2 = host.getBoundingClientRect().top;
        var hh = Math.round(limit - hostTop2 - 30);   /* v194: ٣٠px فراغ تحت الصفحة عشان رقم الصفحة والزخرفة مايتقصوش تحت الشريط */
        if (hh < 200) hh = 200;
        host.style.setProperty('--vf-hosth', hh + 'px');   /* b10.css بيفرض height:auto!important فبنمرّر المقاس كمتغير */
      } catch (e) { }
    } finally {
      pg.removeAttribute('data-vf');
    }
  }

  /* عدد الآيات اللي على الصفحة فعلاً: بنعدّ مفاتيح الآيات المرسومة نفسها،
     مش معادلة على بيانات السورة. */
  function ayahCount(pg) {
    var seen = {}, n = 0, els = pg.querySelectorAll('[data-ayah]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-ayah');
      if (k && k.indexOf(':') > 0 && !seen[k]) { seen[k] = 1; n++; }
    }
    return n;
  }
  function toAr(s) {
    return String(s == null ? '' : s).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }
  /* رقم الصفحة اللي جوه الصفحة عربي زي المطبوع — بره الصفحة (سطر البطاقة) لاتيني */
  function fixPageNo(pg) {
    /* رقم الصفحة شقيق للـ.mpage جوه #qtext — مش جوّاه */
    var pn = (pg.parentNode && pg.parentNode.querySelector('.mpageno')) || pg.querySelector('.mpageno');
    if (!pn) return;
    var ar = toAr(pn.textContent.trim());
    if (ar && pn.textContent !== ar) pn.textContent = ar;
  }
  function fixSub(pg) {
    var sub = $('readerSub');
    if (!sub) return;
    var m = /(\d+)/.exec(sub.textContent || '');
    if (!m) return;
    var c = ayahCount(pg);
    var want = 'صفحة ' + m[1] + (c ? ' · ' + c + ' آية' : '');
    if (sub.textContent !== want) sub.textContent = want;
  }

  /* ---------- لفّ دوال app.js عشان التخطيط بتاعنا يشتغل بعدها ---------- */

  function wrap(name) {
    var fn = window[name];
    if (typeof fn !== 'function' || fn.__vf) return;
    var w = function () {
      var r = fn.apply(this, arguments);
      try { fit(); } catch (e) { }
      return r;
    };
    w.__vf = 1;
    window[name] = w;
  }

  /* شبكة أمان: الصفحة ممكن تترسم في لحظة تكون فيها الحاوية لسه مش مقاسة،
     فبنعيد الضبط لحد ما تاخد مقاساتها (من غير ما نلمس أي حاجة في app.js). */
  /* v191: full-bleed — الشاشة كلها للصفحة وقت القراءة، والقصّة تحت بتخفّ نعومة */
  function bleed() {
    var o = pageParts();
    var on = !!(o && o.pg.getClientRects().length);
    document.body.classList.toggle('vf-bleed', on);
    var host = $('qtext');
    if (!host) return;
    /* v199: التدرّج بس لما يفضل كلام تحت بجد — كان بيعتّم رقم الصفحة على فرق ٥px */
    if (host.scrollHeight - host.clientHeight - host.scrollTop > 10) host.setAttribute('data-vf-more', '1');
    else host.removeAttribute('data-vf-more');
  }

  function ensure() {
    var o = pageParts();
    bleed();
    if (!o) return;
    if (!o.pg.style.getPropertyValue('--vf-pt')) { fit(); return; }
    /* لو الشرائط السفلية ظهرت بعد ما الصفحة اترسمت، الصفحة بتبقى أطول من المساحة
       (بتغطي رقم الصفحة) — بنعيد الضبط بمقاس المساحة الحقيقي */
    var lim = window.innerHeight, hs = o.host.getBoundingClientRect().top;
    [document.querySelector('.qbar.fixedbar'), document.querySelector('.mini.show')].forEach(function (el) {
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.height > 4 && r.top > 60 && r.top < lim) lim = r.top;
    });
    /* v193: الصفحة بقت أطول من الشاشة عن قصد (full-bleed)، فشرط «الصفحة أطول
       من المساحة» كان بيتحقق دايمًا وبيعيد التخطيط كل ٤٠٠ms — وده اللي كان
       بيرجّع السكرول لأعلى ويمنع الوصول لآخر الصفحة. اتشال. */
    fixPageNo(o.pg);
    fixSub(o.pg);
  }

  /* v199: لوحة الأدوات — شيت مستقل من الصفر، والأزرار القديمة بتتنادى مش بتتنقل */
  function buildSheet() {
    if (document.getElementById('vfSheet')) return;
    var src = document.getElementById('fFabs');
    if (!src) return;
    var sheet = document.createElement('div');
    sheet.id = 'vfSheet';
    var inner = document.createElement('div');
    inner.className = 'vf-sheet-in';
    [].forEach.call(src.querySelectorAll('.f-fab'), function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vf-sbtn';
      var icon = o.querySelector('svg');
      var tx = (o.textContent || '').trim().replace(/\s+/g, ' ');
      tx = tx.replace(/(\S+)\1$/, '$1');          /* «أعمقأعمق» ← «أعمق» */
      var short = tx.length > 8 ? tx.split(' ').pop() : tx;
      b.textContent = '';
      if (icon) b.appendChild(icon.cloneNode(true));
      var lab = document.createElement('span');
      lab.textContent = short;
      b.appendChild(lab);
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        try { o.click(); } catch (err) { }
        sheet.classList.remove('on');
      });
      inner.appendChild(b);
    });
    if (!inner.children.length) return;
    /* v201: «الصوت» — التكرار ومقارنة القرّاء في شيت، والشريط العلوي يفضل نضيف */
    var ab = document.createElement('button');
    ab.type = 'button';
    ab.className = 'vf-sbtn';
    ab.textContent = 'الصوت';
    ab.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      buildAudioSheet();
      sheet.classList.remove('on');
      var a2 = document.getElementById('vfAudio');
      if (a2) a2.classList.add('on');
    });
    inner.appendChild(ab);
    /* v202: أيقونتا «مشاركة» و«وضع السيارة» انتقلوا من الشريط العلوي للشيت */
    [['مشاركة', 'shareAyah'], ['قراءة متحركة', 'vfCarBtn']].forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vf-sbtn';
      b.setAttribute('data-moved', pair[1]);
      b.textContent = pair[0];
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var o = document.getElementById(pair[1]);
        try { if (o) o.click(); } catch (err) { }
        sheet.classList.remove('on');
      });
      inner.appendChild(b);
    });
    sheet.appendChild(inner);
    document.body.appendChild(sheet);
    document.addEventListener('click', function (e) {
      if (!sheet.classList.contains('on')) return;
      var t = e.target;
      if (t && t.closest && (t.closest('#vfSheet') || t.closest('#qbarTools'))) return;
      sheet.classList.remove('on');
    }, true);
  }

  /* v201: شيت الصوت — التكرار (مرة/٣/٥/آية/السورة) + مقارنة القرّاء */
  function buildAudioSheet() {
    if (document.getElementById('vfAudio')) return;
    var row = document.getElementById('repRow');
    if (!row) return;
    var sh = document.createElement('div');
    sh.id = 'vfAudio';
    sh.className = 'vf-sheet2';
    var inner = document.createElement('div');
    inner.className = 'vf-sheet-in';
    [].forEach.call(row.querySelectorAll('button'), function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vf-sbtn';
      var tx = (o.textContent || '').trim();
      b.textContent = (o.id === 'abFromBar') ? 'مقارنة القرّاء' : tx;
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        try { o.click(); } catch (err) { }
        sh.classList.remove('on');
      });
      inner.appendChild(b);
    });
    if (!inner.children.length) return;
    sh.appendChild(inner);
    document.body.appendChild(sh);
    document.addEventListener('click', function (e) {
      if (!sh.classList.contains('on')) return;
      var t = e.target;
      if (t && t.closest && t.closest('#vfAudio')) return;
      sh.classList.remove('on');
    }, true);
  }

  function toolsBtn() {
    buildSheet();
    var bar = document.querySelector('#view-quran.reading .qbar.fixedbar');
    if (!bar || document.getElementById('qbarTools')) return;
    var b = document.createElement('button');
    b.id = 'qbarTools';
    b.type = 'button';
    b.textContent = 'أدوات';
    b.addEventListener('click', function (e) {
      e.preventDefault();
      /* لو الأدوات زادت بعد أول بناء (ملفات تانية بتضيف صفوف)، بنعيد البناء */
      var src = document.getElementById('fFabs');
      var sh = document.getElementById('vfSheet');
      var want = src ? src.querySelectorAll('.f-fab').length : 0;
      var have = sh ? sh.querySelectorAll('.vf-sbtn').length : 0;
      if (want > have) { if (sh) sh.remove(); buildSheet(); sh = document.getElementById('vfSheet'); }
      if (sh) sh.classList.toggle('on');
    });
    bar.insertBefore(b, bar.firstChild);
  }

  function boot() {
    toolsBtn();
    setTimeout(toolsBtn, 1200);
    var h0 = $('qtext');
    /* v195: لو عرض الحاوية اتغيّر بعد الرسم (شريط تمرير، تدوير، شريط أدوات)، نعيد التخطيط */
    if (h0 && window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        clearTimeout(ro._t);
        ro._t = setTimeout(function () { fit(); }, 120);
      });
      try { ro.observe(h0); } catch (e) { }
    }
    if (h0) h0.addEventListener('scroll', function () { bleed(); }, { passive: true });
    wrap('sizePage');
    wrap('fitPage');
    fit();
    bleed();
    watchSub();
    ensure();
    setInterval(ensure, 400);
    var host = $('qtext');
    if (host && window.MutationObserver) {
      var t = 0;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () { fit(); fixSubSafe(); }, 120);
      }).observe(host, { childList: true, subtree: false });
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { fit(); });
    }
    [60, 250, 600, 1200, 2400].forEach(function (t) { setTimeout(fit, t); });
  }

  function fixSubSafe() {
    var o = pageParts();
    if (o) { fixPageNo(o.pg); fixSub(o.pg); }
  }
  function watchSub() {
    var sub = $('readerSub');
    if (!sub || sub.__vfw) return;
    sub.__vfw = 1;
    var o = pageParts();
    if (!o) return;
    var pg = o.pg;
    var sync = function () { fixPageNo(pg); fixSub(pg); };
    if (window.MutationObserver) new MutationObserver(sync).observe(sub, { childList: true, characterData: true, subtree: true });
    setInterval(sync, 1500);
  }

  window.addEventListener('resize', function () { setTimeout(function () { lockView(); fit(); }, 120); });
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingdone', function () {
      [80, 260, 700].forEach(function (t) { setTimeout(function () { fit(); }, t); });
    });
  }
  window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* صفحة جديدة = إعادة تخطيط */
  var mo = new MutationObserver(function () {
    clearTimeout(mo._t);
    mo._t = setTimeout(fit, 30);
  });
  function watch() {
    var host = $('qtext');
    if (host) mo.observe(host, { childList: true, subtree: false });
  }
  setTimeout(watch, 400);

  /* ---------- ٤) قايمة القراء الكبيرة بالبحث ---------- */

  var MORE = [
    { id: 'ar.hudhaify', name: 'علي الحذيفي' },
    { id: 'ar.muhammadayyoub', name: 'محمد أيوب' },
    { id: 'ar.shaatree', name: 'أبو بكر الشاطري' },
    { id: 'ar.ahmedajamy', name: 'أحمد بن علي العجمي' },
    { id: 'ar.husarymujawwad', name: 'الحصري (مجوّد)' }
  ];

  /* قايمة العرض: الستة الأساسيين + الزيادة (كلها ١٢٨kbps عشان الصوت يشتغل) */
  var BASE = [
    { id: 'ar.alafasy', name: 'مشاري العفاسي' },
    { id: 'ar.husary', name: 'محمود خليل الحصري' },
    { id: 'ar.minshawi', name: 'محمد صديق المنشاوي' },
    { id: 'ar.mahermuaiqly', name: 'ماهر المعيقلي' },
    { id: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد' },
    { id: 'ar.abdurrahmaansudais', name: 'عبد الرحمن السديس' }
  ];

  function addReciters() {
    var sel = $('reciterSel');
    if (!sel || sel.getAttribute('data-vf') === '1') return;
    sel.setAttribute('data-vf', '1');
    var list = ALL();
    MORE.forEach(function (r) {
      var known = list.some(function (x) { return x.id === r.id; });
      if (!known) list.push(r);
      if (!sel.querySelector('option[value="' + r.id + '"]')) {
        var o = document.createElement('option');
        o.value = r.id;
        o.textContent = r.name;
        sel.appendChild(o);
      }
    });
    window.RECITERS = list;
  }

  function ALL() { return BASE.concat(MORE); }

  function reciterName(id) {
    var list = ALL();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return 'القارئ';
  }

  function buildPicker() {
    var sel = $('reciterSel');
    if (!sel || $('vfRecBtn')) return;
    addReciters();

    var btn = document.createElement('button');
    btn.id = 'vfRecBtn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'قائمة القراء');
    btn.innerHTML = '<span class="nm"></span><span class="cv">▾</span>';
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    sel.classList.add('vf-hidden');

    var sheet = document.createElement('div');
    sheet.className = 'vf-sheet';
    sheet.innerHTML = '<div class="bd"></div><div class="pn">' +
      '<div class="hd"><b>القُرّاء</b><button type="button" data-x="1">إغلاق</button></div>' +
      '<div class="sr"><input type="search" placeholder="ابحث باسم القارئ…" aria-label="بحث باسم القارئ"></div>' +
      '<div class="ls"></div></div>';
    document.body.appendChild(sheet);

    var input = sheet.querySelector('input');
    var listEl = sheet.querySelector('.ls');

    function label() {
      btn.querySelector('.nm').textContent = reciterName(sel.value);
    }

    function paint() {
      var q = (input.value || '').trim();
      var list = ALL();
      var rows = list.filter(function (r) {
        if (!q) return true;
        return norm(r.name).indexOf(norm(q)) > -1;
      });
      listEl.innerHTML = '';
      if (!rows.length) {
        listEl.innerHTML = '<div class="empty">مفيش قارئ بالاسم ده</div>';
        return;
      }
      rows.forEach(function (r) {
        var it = document.createElement('div');
        it.className = 'it' + (r.id === sel.value ? ' on' : '');
        it.setAttribute('role', 'button');
        it.innerHTML = '<span>' + r.name + '</span><span class="br"><span class="tick">✓</span></span>';
        it.addEventListener('click', function () {
          sel.value = r.id;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          label();
          close();
        });
        listEl.appendChild(it);
      });
    }

    function norm(s) {
      return String(s || '')
        .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function open() {
      sheet.classList.add('on');
      input.value = '';
      paint();
      setTimeout(function () { try { input.focus(); } catch (e) { } }, 60);
    }
    function close() { sheet.classList.remove('on'); }

    btn.addEventListener('click', open);
    sheet.querySelector('[data-x]').addEventListener('click', close);
    sheet.querySelector('.bd').addEventListener('click', close);
    input.addEventListener('input', paint);
    sel.addEventListener('change', label);
    label();
  }


  /* ---------- ١٦) وضع السيارة ---------- */

  var CAR = null;

  function carState() {
    var p = $('qPauseIcon');
    return !!(p && getComputedStyle(p).display !== 'none');
  }

  function isDash(s) { s = String(s || '').trim(); return !s || s === '—' || s === '-' || s === '–'; }

  function carRefresh() {
    if (!CAR || !CAR.classList.contains('on')) return;
    var t = $('readerTitle'), sub = $('readerSub');
    var t1 = t ? t.textContent : '', s1 = sub ? sub.textContent : '';
    /* العنوان ما يطلعش شرطة: لو المصحف لسه ما رسمش صفحة بناخد اسم اللي شغال، وإلا «المصحف» */
    if (isDash(t1)) {
      var alt = $('miniName') || $('homeNowName') || $('qName');
      t1 = (alt && !isDash(alt.textContent)) ? alt.textContent.trim() : 'المصحف';
    }
    if (isDash(s1)) s1 = '';
    CAR.querySelector('.t1').textContent = t1;
    CAR.querySelector('.t2').textContent = s1;
    var playing = carState();
    CAR.querySelector('.play svg').innerHTML = playing
      ? '<path d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z"/>'
      : '<path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/>';
    var v = $('vol');
    CAR.querySelector('.lvl').textContent = v ? String(Math.round(v.value)) : '—';
  }

  function buildCar() {
    if ($('vfCar')) return;
    var rb = document.querySelector('.readerbar');
    if (!rb) return;

    var btn = document.createElement('button');
    btn.id = 'vfCarBtn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'وضع السيارة');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h1zm2.2 0h9.6l-1-3H8.2l-1 3z"/></svg>';
    var share = $('shareAyah');
    if (share) rb.insertBefore(btn, share); else rb.appendChild(btn);

    var el = document.createElement('div');
    el.className = 'vf-car';
    el.id = 'vfCar';
    el.innerHTML =
      '<div class="ct"><div><b class="t1">—</b><span class="t2"></span></div>' +
      '<button class="cx" type="button" data-a="exit">خروج</button></div>' +
      '<div class="cm">' +
      '<button class="cb" type="button" data-a="prev" aria-label="السابق"><svg viewBox="0 0 24 24"><path d="M17 5v14L8 12l9-7zM6 5h2.4v14H6z"/></svg></button>' +
      '<button class="cb play" type="button" data-a="play" aria-label="تشغيل"><svg viewBox="0 0 24 24"></svg></button>' +
      '<button class="cb" type="button" data-a="next" aria-label="التالي"><svg viewBox="0 0 24 24"><path d="M7 5v14l9-7-9-7zM15.6 5H18v14h-2.4z"/></svg></button>' +
      '</div>' +
      '<div class="cv"><button type="button" data-a="vdown" aria-label="صوت أقل">−</button>' +
      '<span class="lvl">—</span><span class="lb">الصوت</span>' +
      '<button type="button" data-a="vup" aria-label="صوت أعلى">+</button></div>';
    document.body.appendChild(el);
    CAR = el;

    function vol(d) {
      var v = $('vol');
      if (!v) return;
      var n = Math.max(0, Math.min(100, (Number(v.value) || 0) + d));
      v.value = n;
      v.dispatchEvent(new Event('input', { bubbles: true }));
      v.dispatchEvent(new Event('change', { bubbles: true }));
      carRefresh();
    }

    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-a]');
      if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'exit') { closeCar(); return; }
      if (a === 'prev') { var p = $('qPrev'); if (p) p.click(); }
      if (a === 'next') { var n = $('qNext'); if (n) n.click(); }
      if (a === 'play') { var q = $('qPlayBtn'); if (q) q.click(); }
      if (a === 'vup') vol(10);
      if (a === 'vdown') vol(-10);
      setTimeout(carRefresh, 350);
    });

    btn.addEventListener('click', openCar);
    setInterval(carRefresh, 1500);
  }

  function openCar() {
    if (!CAR) return;
    document.body.classList.add('vf-car-on');
    CAR.classList.add('on');
    carRefresh();
  }
  function closeCar() {
    if (!CAR) return;
    document.body.classList.remove('vf-car-on');
    CAR.classList.remove('on');
  }

  setTimeout(buildCar, 900);


  /* ================= مسار ٤: ثيمات · خطوط · إحصائيات · خلفيات ================= */

  var VFK = 'vf_prefs_v1';
  function prefs() { try { return JSON.parse(localStorage.getItem(VFK) || '{}') || {}; } catch (e) { return {}; } }
  function setPref(k, v) { var p = prefs(); p[k] = v; try { localStorage.setItem(VFK, JSON.stringify(p)); } catch (e) { } }

  var TINTS = [
    { id: 'ramadan', name: 'رمضان', base: 'navy', dark: 1, sw: 'linear-gradient(135deg,#221741 55%,#2E9A90 55%)' },
    { id: 'night', name: 'ليل', base: 'navy', dark: 1, sw: 'linear-gradient(135deg,#04060b 55%,#9fb4c7 55%)' },
    { id: 'day', name: 'نهاري', base: 'teal', dark: 0, sw: 'linear-gradient(135deg,#fbf7ee 55%,#0e797f 55%)' }
  ];

  function applyTint(id) {
    var t = null;
    for (var i = 0; i < TINTS.length; i++) if (TINTS[i].id === id) t = TINTS[i];
    if (!t) { document.documentElement.removeAttribute('data-vf-tint'); setPref('tint', ''); paintTintRow(); return; }
    document.documentElement.setAttribute('data-theme', t.base);
    if (t.dark) document.documentElement.setAttribute('data-dark', '');
    else document.documentElement.removeAttribute('data-dark');
    document.documentElement.setAttribute('data-vf-tint', t.id);
    setPref('tint', t.id);
    paintTintRow();
  }

  function paintTintRow() {
    var row = $('vfTintRow');
    if (!row) return;
    var cur = document.documentElement.getAttribute('data-vf-tint') || '';
    [].slice.call(row.querySelectorAll('button')).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-t') === cur);
    });
  }

  function applyFont(id) {
    if (id === 'uthmani') document.documentElement.removeAttribute('data-vf-font');
    else document.documentElement.setAttribute('data-vf-font', id);
    setPref('font', id);
    paintFontRow();
  }
  function paintFontRow() {
    var row = $('vfFontRow');
    if (!row) return;
    var cur = document.documentElement.getAttribute('data-vf-font') || 'uthmani';
    [].slice.call(row.querySelectorAll('button')).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-f') === cur);
    });
  }

  function applyBg(on) {
    if (on) document.documentElement.setAttribute('data-vf-bg', 'on');
    else document.documentElement.removeAttribute('data-vf-bg');
    setPref('bg', on ? 'on' : 'off');
    paintBgRow();
  }
  function paintBgRow() {
    var row = $('vfBgRow');
    if (!row) return;
    var on = document.documentElement.getAttribute('data-vf-bg') === 'on';
    [].slice.call(row.querySelectorAll('button')).forEach(function (b) {
      b.classList.toggle('on', (b.getAttribute('data-b') === 'on') === on);
    });
  }

  function dayKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function daysMap() {
    try { var s = JSON.parse(localStorage.getItem('qr_v2') || '{}'); return (s.stats && s.stats.days) || {}; } catch (e) { return {}; }
  }
  function totals(d) {
    var pages = 0, ayahs = 0, days = 0;
    for (var k in d) {
      var v = d[k] || {}, p = (v.pages || []).length, a = v.ayahs || 0;
      pages += p; ayahs += a; if (p || a) days++;
    }
    return { pages: pages, ayahs: ayahs, days: days };
  }
  function streak(d) {
    var t = new Date(), n = 0;
    function used(dt) { var v = d[dayKey(dt)]; return !!(v && (((v.pages || []).length) || (v.ayahs || 0))); }
    if (!used(t)) t.setDate(t.getDate() - 1);
    for (var i = 0; i < 400; i++) { if (!used(t)) break; n++; t.setDate(t.getDate() - 1); }
    return n;
  }

  var ARD = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n); }   /* v133: أرقام الواجهة لاتينية */

  var statsRange = 7;

  function paintStats() {
    var chart = $('vfChart');
    if (!chart) return;
    var d = daysMap(), now = new Date(), arr = [];
    for (var i = statsRange - 1; i >= 0; i--) {
      var dt = new Date(now); dt.setDate(dt.getDate() - i);
      var v = d[dayKey(dt)] || {};
      arr.push({ n: (v.pages || []).length, a: v.ayahs || 0, dt: dt });
    }
    var max = 1;
    arr.forEach(function (x) { if (x.n > max) max = x.n; });
    var W = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
    var html = '';
    arr.forEach(function (x, i) {
      var h = Math.max(4, Math.round((x.n / max) * 66));
      var today = i === arr.length - 1;
      var lb = statsRange <= 7 ? W[x.dt.getDay()] : (x.dt.getDate() % 5 === 0 || i === arr.length - 1 ? ar(x.dt.getDate()) : '');
      html += '<div class="b' + (today ? ' today' : '') + '"><div class="bar" style="height:' + h + 'px" title="' + ar(x.n) + ' صفحة"></div><div class="lb">' + lb + '</div></div>';
    });
    chart.innerHTML = html;

    /* الشارات اتنقلت لشاشة «الشارات» (badges.js) — نظام واحد بس في التطبيق.
       هنا فضل رسم القراءة على مدار الأيام لوحده. */
  }

  function buildDesign() {
    var themeRow = $('themeRow');
    if (themeRow && !$('vfTintCard')) {
      var card = themeRow.closest('.card');
      var box = document.createElement('div');
      box.className = 'card';
      box.id = 'vfTintCard';
      box.innerHTML = '<div class="shead"><div class="stitle">ثيمات زيادة</div><div class="smeta">رمضان · ليل · نهاري</div></div>' +
        '<div class="vf-row" id="vfTintRow"></div>' +
        '<div class="vf-note">الثيمات دي بتغيّر ألوان التطبيق كله. صفحة المصحف نفسها بتفضل بلون الورق المطبوع عشان القراءة.</div>';
      card.parentNode.insertBefore(box, card.nextSibling);
      var row = box.querySelector('#vfTintRow');
      var off = document.createElement('button');
      off.type = 'button'; off.setAttribute('data-t', ''); off.textContent = 'افتراضي';
      off.addEventListener('click', function () { applyTint(''); });
      row.appendChild(off);
      TINTS.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-t', t.id);
        b.innerHTML = '<i class="sw" style="background:' + t.sw + '"></i>' + t.name;
        b.addEventListener('click', function () { applyTint(t.id); });
        row.appendChild(b);
      });

      var fbox = document.createElement('div');
      fbox.className = 'card';
      fbox.innerHTML = '<div class="shead"><div class="stitle">خط المصحف</div><div class="smeta" id="vfFontName">عثماني</div></div>' +
        '<div class="vf-row" id="vfFontRow"></div>' +
        '<div class="vf-note">«عثماني» هو خط صفحة المصحف المطبوعة (الحروف مرسومة صفحة صفحة). «أميري» بيغيّر خط الترويسة والتفسير والأذكار والنصوص — صفحة المصحف نفسها بتبقى بالخط العثماني لأن حروفها مرسومة مش مكتوبة.</div>';
      box.parentNode.insertBefore(fbox, box.nextSibling);
      var frow = fbox.querySelector('#vfFontRow');
      [['uthmani', 'عثماني'], ['amiri', 'أميري']].forEach(function (f) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('data-f', f[0]); b.textContent = f[1];
        b.addEventListener('click', function () {
          applyFont(f[0]);
          var nm = $('vfFontName'); if (nm) nm.textContent = f[1];
        });
        frow.appendChild(b);
      });

      var bbox = document.createElement('div');
      bbox.className = 'card';
      bbox.innerHTML = '<div class="shead"><div class="stitle">خلفية زخرفية</div><div class="smeta">خفيفة واختيارية</div></div>' +
        '<div class="vf-row" id="vfBgRow"></div>' +
        '<div class="vf-note">زخرفة نجوم إسلامية خفيفة ورا الكروت. مقفولة افتراضيًا ومش بتلمس صفحة المصحف.</div>';
      fbox.parentNode.insertBefore(bbox, fbox.nextSibling);
      var brow = bbox.querySelector('#vfBgRow');
      [['off', 'مقفولة'], ['on', 'مفعّلة']].forEach(function (x) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('data-b', x[0]); b.textContent = x[1];
        b.addEventListener('click', function () { applyBg(x[0] === 'on'); });
        brow.appendChild(b);
      });
    }

    var foot = $('statFoot');
    if (foot && !$('vfStats')) {
      var st = document.createElement('div');
      st.className = 'vf-stats';
      st.id = 'vfStats';
      st.innerHTML = '<div class="hd"><b>القراءة على مدار الأيام</b>' +
        '<div class="seg"><button type="button" data-r="7" class="on">أسبوع</button><button type="button" data-r="30">شهر</button></div></div>' +
        '<div class="vf-chart" id="vfChart"></div>';
      foot.parentNode.appendChild(st);
      st.querySelector('.seg').addEventListener('click', function (e) {
        var b = e.target.closest('[data-r]');
        if (!b) return;
        statsRange = Number(b.getAttribute('data-r')) || 7;
        [].slice.call(st.querySelectorAll('.seg button')).forEach(function (x) { x.classList.toggle('on', x === b); });
        paintStats();
      });
      paintStats();
    }

    paintTintRow(); paintFontRow(); paintBgRow();
  }

  function restoreDesign() {
    var p = prefs();
    if (p.tint) applyTint(p.tint);
    if (p.font && (p.font === 'amiri')) applyFont(p.font);
    else if (p.font && p.font !== 'uthmani') { try { setPref('font', 'uthmani'); } catch (e) {} }
    if (p.bg === 'on') applyBg(true);
  }

  setTimeout(function () { buildDesign(); restoreDesign(); }, 1200);
  setTimeout(buildDesign, 2500);
  setInterval(function () {
    if (document.getElementById('themeRow') && !document.getElementById('vfTintCard')) buildDesign();
    if (document.getElementById('vfChart')) paintStats();
  }, 3000);


  /* ================= مسار ٥: بيانات وخصوصية ================= */

  var APP_KEY = 'qr_v2';
  function appState() { try { return JSON.parse(localStorage.getItem(APP_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function setAppState(o) { try { localStorage.setItem(APP_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }

  /* ---- نافذة تأكيد ---- */
  function ask(title, body, okText, onOk, danger) {
    var back = document.createElement('div');
    back.className = 'vf-sheet on';
    back.innerHTML = '<div class="bd"></div><div class="pn" style="max-height:70vh">' +
      '<div class="hd"><b>' + title + '</b><button type="button" data-x="1">إلغاء</button></div>' +
      '<div style="padding:14px;font-family:Cairo,sans-serif;font-size:13px;line-height:1.8;color:var(--text)">' + body + '</div>' +
      '<div style="padding:0 14px 16px;display:flex;gap:10px">' +
      '<button type="button" data-ok="1" style="flex:1;height:46px;border-radius:12px;border:0;background:' + (danger ? '#b3261e' : '#c2ad78') + ';color:' + (danger ? '#fff' : '#0b1a1d') + ';font-family:Cairo,sans-serif;font-weight:700;font-size:14px">' + okText + '</button>' +
      '<button type="button" data-x="1" style="flex:1;height:46px;border-radius:12px;border:1px solid var(--line);background:transparent;color:var(--text);font-family:Cairo,sans-serif;font-weight:700;font-size:14px">إلغاء</button>' +
      '</div></div>';
    document.body.appendChild(back);
    back.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]') || e.target.classList.contains('bd')) { back.remove(); return; }
      if (e.target.closest('[data-ok]')) { back.remove(); if (onOk) onOk(); }
    });
    return back;
  }

  /* ---- ٢٢) نسخ احتياطي ---- */
  function doExport() {
    var st = appState();
    var payload = { app: 'quran-radio', kind: 'backup', version: 1, exportedAt: new Date().toISOString(), data: st };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'quran-radio-backup-' + dayKey(new Date()) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { } a.remove(); }, 800);
  }

  function validateBackup(o) {
    if (!o || typeof o !== 'object') return 'الملف مش JSON صالح.';
    if (o.app !== 'quran-radio') return 'الملف ده مش نسخة احتياطية من التطبيق.';
    var d = o.data;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return 'الملف ناقص البيانات.';
    if (d.stats != null && (typeof d.stats !== 'object' || Array.isArray(d.stats))) return 'الإحصائيات في الملف بايظة.';
    if (d.stats && d.stats.days != null && (typeof d.stats.days !== 'object' || Array.isArray(d.stats.days))) return 'أيام الإحصائيات بايظة.';
    if (d.favs != null && !Array.isArray(d.favs)) return 'المفضلة في الملف بايظة.';
    if (d.quran != null && (typeof d.quran !== 'object' || Array.isArray(d.quran))) return 'آخر موضع في الملف بايظ.';
    if (d.quran && d.quran.page != null && !(typeof d.quran.page === 'number' || typeof d.quran.page === 'string')) return 'رقم الصفحة بايظ.';
    return '';
  }

  function doImport(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var obj = null;
      try { obj = JSON.parse(String(fr.result || '')); } catch (e) { obj = null; }
      var err = validateBackup(obj);
      if (err) { ask('الملف مرفوض', '<span class="vf-warn">' + err + '</span><br>مفيش أي حاجة اتغيرت في التطبيق.', 'تمام', null); return; }
      var d = obj.data;
      var pages = 0, days = 0, k;
      if (d.stats && d.stats.days) { for (k in d.stats.days) { days++; pages += (((d.stats.days[k] || {}).pages) || []).length; } }
      var favs = (d.favs || []).length;
      var pos = (d.quran && d.quran.page) ? ('صفحة ' + d.quran.page) : 'مش محدد';
      ask('استرجاع النسخة', 'هيتم استبدال الإعدادات والإحصائيات والمفضلة وآخر موضع باللي في الملف:<br>' +
        '• إحصائيات: ' + days + ' يوم · ' + pages + ' صفحة<br>' +
        '• المفضلة: ' + favs + '<br>• آخر موضع: ' + pos +
        '<br><br>مفيش أي حاجة هتتغير غير لما تدوس «استرجاع».', 'استرجاع', function () {
          if (setAppState(d)) location.reload();
          else ask('مش قادر', 'التخزين ممتلئ أو مقفول في المتصفح. مفيش حاجة اتغيرت.', 'تمام', null);
        });
    };
    fr.onerror = function () { ask('مش قادر أقرا الملف', 'جرّب تختار الملف تاني.', 'تمام', null); };
    fr.readAsText(file);
  }

  /* ---- ٢٣) قفل PIN ---- */
  var PIN_KEY = 'pinHash';
  function pinHash(pin) {
    var txt = 'vf|' + pin;
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    var h = 5381;
    for (var i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) >>> 0;
    return Promise.resolve('djb2-' + h.toString(16));
  }
  function getPin() { return prefs()[PIN_KEY] || ''; }
  function setPin(h) { setPref(PIN_KEY, h); }

  var pinBuf = '';
  function buildLock() {
    if ($('vfLock')) return;
    var el = document.createElement('div');
    el.className = 'vf-lock';
    el.id = 'vfLock';
    var keys = ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '،', '٠', '⌫'];
    var pad = '';
    for (var i = 0; i < keys.length; i++) {
      if (i === 9) { pad += '<span></span>'; continue; }
      var val = (i === 11) ? 'del' : String(i === 10 ? 0 : i + 1);
      pad += '<button type="button" data-k="' + val + '">' + keys[i] + '</button>';
    }
    el.innerHTML = '<div class="ttl">قفل التطبيق</div><div class="sub">اكتب الرقم السري</div>' +
      '<div class="dots"><i></i><i></i><i></i><i></i></div>' +
      '<div class="pad">' + pad + '</div><div class="err" id="vfPinErr"></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]');
      if (!b) return;
      var k = b.getAttribute('data-k');
      if (k === 'del') pinBuf = pinBuf.slice(0, -1);
      else if (pinBuf.length < 4) pinBuf += k;
      paintDots();
      if (pinBuf.length === 4) checkPin();
    });
  }
  function paintDots() {
    var el = $('vfLock');
    if (!el) return;
    var ds = el.querySelectorAll('.dots i');
    for (var i = 0; i < ds.length; i++) ds[i].classList.toggle('f', i < pinBuf.length);
  }
  function checkPin() {
    var entered = pinBuf;
    pinHash(entered).then(function (h) {
      if (h === getPin()) {
        $('vfLock').classList.remove('on');
        pinBuf = '';
        paintDots();
      } else {
        var e = $('vfPinErr');
        if (e) e.textContent = 'الرقم غلط — جرّب تاني';
        pinBuf = '';
        paintDots();
      }
    });
  }
  function lockApp() {
    buildLock();
    pinBuf = '';
    paintDots();
    var e = $('vfPinErr');
    if (e) e.textContent = '';
    $('vfLock').classList.add('on');
  }

  function promptPin() {
    var back = document.createElement('div');
    back.className = 'vf-sheet on';
    back.innerHTML = '<div class="bd"></div><div class="pn" style="max-height:70vh"><div class="hd"><b>رقم سري من ٤ أرقام</b><button type="button" data-x="1">إلغاء</button></div>' +
      '<div style="padding:14px"><input id="vfPinIn" type="tel" inputmode="numeric" maxlength="4" placeholder="••••" style="width:100%;height:48px;border-radius:12px;border:1px solid var(--line);background:var(--fieldbg);color:var(--text);text-align:center;font-size:22px;letter-spacing:10px"></div>' +
      '<div style="padding:0 14px 16px"><button type="button" data-ok="1" style="width:100%;height:46px;border-radius:12px;border:0;background:#c2ad78;color:#0b1a1d;font-family:Cairo,sans-serif;font-weight:700;font-size:14px">حفظ الرقم</button></div></div>';
    document.body.appendChild(back);
    var inp = back.querySelector('#vfPinIn');
    setTimeout(function () { try { inp.focus(); } catch (e) { } }, 80);
    back.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]') || e.target.classList.contains('bd')) { back.remove(); return; }
      if (e.target.closest('[data-ok]')) {
        var v = (inp.value || '').replace(/\D/g, '');
        if (v.length !== 4) { inp.style.borderColor = '#b3261e'; return; }
        pinHash(v).then(function (h) { setPin(h); back.remove(); paintLockRow(); lockApp(); });
      }
    });
  }
  function changePinFlow() {
    if (getPin()) {
      ask('قفل التطبيق', 'القفل شغال. تقدر تغيّر الرقم.', 'تغيير الرقم', function () { promptPin(); });
      return;
    }
    promptPin();
  }
  function removePin() {
    ask('قفل التطبيق', 'هيتشال القفل، وأي حد يفتح التطبيق هيدخل على طول.', 'شيل القفل', function () {
      var p = prefs();
      delete p[PIN_KEY];
      try { localStorage.setItem(VFK, JSON.stringify(p)); } catch (e) { }
      paintLockRow();
    }, true);
  }
  function paintLockRow() {
    var nm = $('vfLockName');
    if (nm) nm.textContent = getPin() ? 'مقفول برقم سري' : 'مفتوح';
    var row = $('vfLockRow');
    if (row) {
      [].slice.call(row.querySelectorAll('button')).forEach(function (b) {
        var on = (b.getAttribute('data-l') === 'on') === !!getPin();
        b.classList.toggle('on', on);
      });
    }
  }

  /* ---- ٢٤) وضع الخصوصية ---- */
  function applyPrivacy(on) {
    if (on) document.documentElement.setAttribute('data-vf-privacy', 'on');
    else document.documentElement.removeAttribute('data-vf-privacy');
    setPref('privacy', on ? 'on' : 'off');
    paintPrivRow();
  }
  function paintPrivRow() {
    var row = $('vfPrivRow');
    if (!row) return;
    var on = document.documentElement.getAttribute('data-vf-privacy') === 'on';
    [].slice.call(row.querySelectorAll('button')).forEach(function (b) {
      b.classList.toggle('on', (b.getAttribute('data-p') === 'on') === on);
    });
  }
  function buildVeil() {
    if ($('vfVeil')) return;
    var v = document.createElement('div');
    v.className = 'vf-priv-veil';
    v.id = 'vfVeil';
    v.textContent = 'وضع الخصوصية شغال — المحتوى مخفي لحد ما ترجع للتطبيق.';
    document.body.appendChild(v);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) document.body.classList.add('vf-hidden');
      else setTimeout(function () { document.body.classList.remove('vf-hidden'); }, 120);
    });
  }

  /* ---- ٢٥) مسح ---- */
  function clearStats() {
    ask('تصفير الإحصائيات', 'هيتمسح كل سجل القراءة (الصفحات والآيات والأيام). المفضلة وآخر موضع مش هيتأثروا.<br><br>مش هينفع ترجع بعد كده.', 'صفّر', function () {
      var st = appState();
      st.stats = { days: {} };
      if (setAppState(st)) location.reload(); else ask('مش قادر', 'التخزين ممتلئ أو مقفول.', 'تمام', null);
    }, true);
  }
  function clearPos() {
    ask('مسح آخر موضع', 'هيترجع المصحف لأول صفحة، ومش هيفتح على آخر صفحة كنت فيها.<br><br>الإحصائيات والمفضلة مش هيتأثروا.', 'امسح', function () {
      var st = appState();
      if (!st.quran || typeof st.quran !== 'object') st.quran = {};
      st.quran.page = 1; st.quran.ayah = 0;
      if (setAppState(st)) location.reload(); else ask('مش قادر', 'التخزين ممتلئ أو مقفول.', 'تمام', null);
    }, true);
  }

  function buildDataCards() {
    var anchor = $('vfBgRow') ? $('vfBgRow').closest('.card') : $('vfTintCard');
    if (!anchor || $('vfBackupCard')) return;

    var c1 = document.createElement('div');
    c1.className = 'card vf-card';
    c1.id = 'vfBackupCard';
    c1.innerHTML = '<div class="shead"><div class="stitle">نسخة احتياطية</div><div class="smeta">ملف على جهازك</div></div>' +
      '<div class="vf-row"><button type="button" id="vfExp">تصدير نسخة</button><button type="button" id="vfImp">استيراد نسخة</button></div>' +
      '<input type="file" id="vfImpFile" accept="application/json,.json" style="display:none">' +
      '<div class="vf-mini">الملف فيه الإعدادات والإحصائيات والمفضلة وآخر موضع. بينزل على جهازك بس — مفيش أي حاجة بتترفع على نت.</div>';

    var c2 = document.createElement('div');
    c2.className = 'card vf-card';
    c2.innerHTML = '<div class="shead"><div class="stitle">قفل التطبيق</div><div class="smeta" id="vfLockName">—</div></div>' +
      '<div class="vf-row" id="vfLockRow"><button type="button" data-l="on">قفل برقم سري</button><button type="button" data-l="off">مفتوح</button></div>' +
      '<div class="vf-mini">الرقم بيتخزن كـهاش (SHA-256) مش كنص. ده قفل بسيط للتطبيق، مش تشفير للبيانات.</div>';

    var c3 = document.createElement('div');
    c3.className = 'card vf-card';
    c3.innerHTML = '<div class="shead"><div class="stitle">وضع الخصوصية</div><div class="smeta">إخفاء عند الخروج</div></div>' +
      '<div class="vf-row" id="vfPrivRow"><button type="button" data-p="off">مقفول</button><button type="button" data-p="on">مفعّل</button></div>' +
      '<div class="vf-mini">بيخفي المحتوى لما تسيب التطبيق (معاينة التطبيقات). <b>بصراحة:</b> على الويب مفيش طريقة تمنع لقطة الشاشة نفسها — المتصفح مش قادر يمنعها. اللي بنعمله هو الإخفاء عند الخروج.</div>';

    var c4 = document.createElement('div');
    c4.className = 'card vf-card';
    c4.innerHTML = '<div class="shead"><div class="stitle">مسح البيانات</div><div class="smeta">بحذر</div></div>' +
      '<div class="vf-row"><button type="button" id="vfClrStats">تصفير الإحصائيات</button><button type="button" id="vfClrPos">مسح آخر موضع</button></div>' +
      '<div class="vf-mini">كل زرار بيسأل تأكيد الأول، ومش بيمسح حاجة تانية غيره.</div>';

    var wrap = document.createElement('div');
    wrap.appendChild(c1); wrap.appendChild(c2); wrap.appendChild(c3); wrap.appendChild(c4);
    anchor.parentNode.insertBefore(wrap, anchor.nextSibling);

    c1.querySelector('#vfExp').addEventListener('click', doExport);
    c1.querySelector('#vfImp').addEventListener('click', function () { c1.querySelector('#vfImpFile').click(); });
    c1.querySelector('#vfImpFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) doImport(f);
      e.target.value = '';
    });
    c2.querySelector('#vfLockRow').addEventListener('click', function (e) {
      var b = e.target.closest('[data-l]');
      if (!b) return;
      if (b.getAttribute('data-l') === 'on') changePinFlow();
      else if (getPin()) removePin();
    });
    c3.querySelector('#vfPrivRow').addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]');
      if (!b) return;
      applyPrivacy(b.getAttribute('data-p') === 'on');
    });
    c4.querySelector('#vfClrStats').addEventListener('click', clearStats);
    c4.querySelector('#vfClrPos').addEventListener('click', clearPos);

    paintLockRow();
    paintPrivRow();
  }

  function bootPrivacy() {
    buildVeil();
    if (prefs().privacy === 'on') applyPrivacy(true);
    if (getPin()) setTimeout(lockApp, 60);
  }

  setTimeout(function () { buildDataCards(); bootPrivacy(); }, 1400);
  setInterval(function () { if ($('vfBgRow') && !$('vfBackupCard')) buildDataCards(); }, 3000);


  /* ======================================================================
     ٣٧) شريط «مفيش نت» ما يغطيش المشغل ولا التنقل السفلي ولا الترويسة
     الارتفاع بيتقاس من الشريط نفسه (مش رقم ثابت) والمحتوى بيتزق بمقداره.
     ====================================================================== */
  function offMeasure() {
    var b = $('offbar');
    if (!b) return;
    var h = Math.round(b.offsetHeight || 0);
    if (h > 0) document.documentElement.style.setProperty('--vf-offh', h + 'px');
  }
  function offSync() {
    offMeasure();
    setTimeout(function () { offMeasure(); try { fit(); } catch (e) { } }, 280);
  }
  ['online', 'offline'].forEach(function (ev) { window.addEventListener(ev, offSync); });
  window.addEventListener('resize', offMeasure);
  offMeasure();
  setTimeout(offMeasure, 900);
  setTimeout(offMeasure, 2600);

  /* ======================================================================
     ٣٦) البحث الموحّد: تحميل نص المصحف قبل أول بحث + «مفيش نتائج» واضحة
     ====================================================================== */
  var uniPre = false;
  function preloadAyah() {
    if (uniPre) return;
    uniPre = true;
    try { fetch('quran/text/uthmani.json', { cache: 'force-cache' }); } catch (e) { }
  }
  setTimeout(preloadAyah, 3000);
  if (window.requestIdleCallback) { try { requestIdleCallback(preloadAyah, { timeout: 6000 }); } catch (e) { } }
  var uniIn = $('uniSearch');
  if (uniIn) uniIn.addEventListener('focus', preloadAyah, { once: true });
  if ($('homeSearchBtn')) $('homeSearchBtn').addEventListener('click', preloadAyah, { once: true });

  var uniHost = $('uniResults');
  var uniT = null, uniTries = 0;
  function uniState() {
    if (!uniHost || !uniIn) return;
    var q = (uniIn.value || '').trim();
    if (!q || q.length < 3) return;
    if (uniHost.querySelector('.ures')) return;                 /* فيه نتائج — مفيش شغل */
    var busy = uniHost.textContent.indexOf('بيدوّر') > -1;
    if (busy && uniTries < 20) { uniTries++; uniT = setTimeout(uniState, 200); return; }
    if (busy) return;                                           /* لسه بيدوّر — نسيبه */
    if (uniHost.querySelector('.vf-uni-empty')) return;
    var chips = ['الصلاة', 'الجنة', 'الكهف', 'يس'];
    var h = '<div class="vf-uni-empty">' +
      '<b>مفيش نتائج لـ «' + q.replace(/[<>&]/g, '') + '»</b>' +
      '<span>جرّب كلمة أقصر، أو من غير تشكيل، أو ابحث بجذر الكلمة (مثال: «صلا» بدل «الصلاة»).</span>' +
      '<div class="vf-uni-chips">';
    for (var i = 0; i < chips.length; i++) h += '<button data-q="' + chips[i] + '">' + chips[i] + '</button>';
    h += '</div></div>';
    uniHost.innerHTML = h;
  }
  if (uniHost) {
    new MutationObserver(function () {
      clearTimeout(uniT);
      uniTries = 0;
      uniT = setTimeout(uniState, 240);
    }).observe(uniHost, { childList: true, subtree: true });
  }

  /* ======================================================================
     ٣٥) تحديث تلقائي للمحتوى: مواقيت الصلاة والأذكار
     المواقيت بتتجاب من aladhan وبتتخزن لكل يوم — لو التطبيق فاتح بعد نص الليل
     كانت بتفضل قديمة. بنعيد نفس اللي التطبيق بيعمله لما تغيّر المدينة (نفس القيمة)
     فمفيش أي تغيير في الحالة، وبنكتم التوست بتاعه وبنقول رسالتنا.
     ====================================================================== */
  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  var vfDay = dayKey();

  function vfToast(msg) {
    var t = $('vfToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'vfToast';
      t.className = 'vf-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }

  function refreshPrayer(msg) {
    var sel = $('citySel');
    if (!sel) return false;
    document.body.classList.add('vf-quiet');
    try { sel.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { }
    setTimeout(function () { document.body.classList.remove('vf-quiet'); }, 1400);
    setTimeout(function () {
      var pl = $('plist');
      var ok = pl && pl.children.length > 0 && pl.textContent.indexOf('—') === -1;
      paintPrayerStamp(ok);
      if (msg) vfToast(ok ? msg : 'لسه مفيش نت — هنحاول تاني أول ما الشبكة ترجع');
    }, 2200);
    return true;
  }

  function paintPrayerStamp(ok) {
    var stamp = $('vfPrayerStamp');
    if (!stamp) return;
    var d = new Date();
    var hh = d.getHours(), mm = d.getMinutes();
    var ap = hh < 12 ? 'ص' : 'م';
    var h12 = hh % 12 || 12;
    stamp.querySelector('span').textContent = ok === false ? 'محتاج نت للتحديث'
      : 'آخر تحديث ' + h12 + ':' + ('0' + mm).slice(-2) + ' ' + ap;
  }

  function buildPrayerStamp() {
    var pl = $('plist');
    if (!pl || $('vfPrayerStamp')) return;
    var row = document.createElement('div');
    row.id = 'vfPrayerStamp';
    row.className = 'vf-prayer-stamp';
    row.innerHTML = '<span>آخر تحديث —</span><button type="button">تحديث المواقيت</button>';
    row.querySelector('button').addEventListener('click', function () {
      var b = this;
      b.disabled = true;
      b.textContent = 'بيحدّث…';
      refreshPrayer('اتحدّثت المواقيت');
      setTimeout(function () { b.disabled = false; b.textContent = 'تحديث المواقيت'; }, 2600);
    });
    pl.parentNode.insertBefore(row, pl.nextSibling);
    paintPrayerStamp(true);
  }
  setTimeout(buildPrayerStamp, 2200);
  setInterval(function () { if (!$('vfPrayerStamp')) buildPrayerStamp(); }, 4000);

  window.addEventListener('online', function () {
    var cd = $('countdown');
    if (cd && cd.textContent.indexOf('تعذّر') > -1) refreshPrayer('رجعت الشبكة — اتحدّثت المواقيت');
  });

  setInterval(function () {
    var k = dayKey();
    if (k === vfDay) return;
    vfDay = k;
    refreshPrayer('يوم جديد — اتحدّثت مواقيت اليوم');
    var seg = document.querySelector('#view-adhkar .seg button.on');
    if (seg && document.querySelector('#view-adhkar').classList.contains('active')) {
      try { seg.click(); } catch (e) { }
    }
    offMeasure();
  }, 20000);


  /* ======================================================================
     وضع نصي للمصحف — الصفحة بتترسم من النص العثماني بخط الويب
     ====================================================================== */
  var TP = { on: false, ready: false, busy: false, text: null, pages: null, names: null, flat: null, idx: null };

  function tpPage() {
    var sub = $('readerSub');
    if (!sub) return 0;
    var m = String(sub.textContent || '').match(/[\d\u0660-\u0669]+/);
    if (!m) return 0;
    var d = m[0].replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); });
    return Number(d) || 0;
  }
  function tpAr(n) {
    return String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[Number(c)]; });
  }
  function tpLoad(cb) {
    if (TP.ready) { cb(); return; }
    if (TP.busy) { setTimeout(function () { tpLoad(cb); }, 250); return; }
    TP.busy = true;
    var left = 3;
    function done() { if (--left > 0) return; TP.ready = true; TP.busy = false; cb(); }
    fetch('quran/pages.json').then(function (r) { return r.json(); }).then(function (j) { TP.pages = j; done(); }).catch(done);
    fetch('quran/surahs.json').then(function (r) { return r.json(); }).then(function (j) { TP.names = j; done(); }).catch(done);
    fetch('quran/text/uthmani.json').then(function (r) { return r.json(); }).then(function (j) { TP.text = j; done(); }).catch(done);
  }
  function tpFlat() {
    if (TP.flat) return TP.flat;
    var out = [], su = (TP.text && TP.text.surahs) || {};
    for (var s = 1; s <= 114; s++) {
      var vs = (su[s] || su[String(s)] || {}).verses || [];
      for (var i = 0; i < vs.length; i++) out.push({ s: s, a: i + 1, t: vs[i].text_uthmani || '' });
    }
    TP.flat = out;
    TP.idx = {};
    for (var j = 0; j < out.length; j++) TP.idx[out[j].s + ':' + out[j].a] = j;
    return out;
  }
  function tpName(s) {
    var list = TP.names || [];
    for (var i = 0; i < list.length; i++) if (Number(list[i].number) === Number(s)) return list[i].name;
    return 'سورة ' + s;
  }
  function tpAyahs(page) {
    var flat = tpFlat(), st = (TP.pages && TP.pages.starts) || [];
    var from = st[page - 1], to = st[page] || null;
    if (!from) return [];
    var i0 = TP.idx[from[0] + ':' + from[1]];
    var i1 = to ? TP.idx[to[0] + ':' + to[1]] - 1 : flat.length - 1;
    if (i0 == null || i1 == null || i1 < i0) return [];
    return flat.slice(i0, i1 + 1);
  }
  function tpFit(box) {
    var avail = box.clientHeight;
    if (avail < 80) return;
    /* الصندوق مثبت بـ top/bottom، فـ scrollHeight بيقفل عند clientHeight لما المحتوى يبقى جوه.
       بنبدأ من كبير وبننزل نص درجة لحد ما يدخل. */
    var fs = 23;
    box.style.fontSize = fs + 'px';
    for (var k = 0; k < 26 && fs > 10.5; k++) {
      if (box.scrollHeight <= avail + 1) break;
      fs -= 0.5;
      box.style.fontSize = fs + 'px';
    }
    box.style.fontSize = fs + 'px';
    /* لو ارتفع الصندوق بعد كده (شريط علوي أطول مثلًا) نعيد الضبط */
    if (window.ResizeObserver) {
      if (box.__vfro) box.__vfro.disconnect();
      var ro = new ResizeObserver(function () {
        if (!TP.on || !box.isConnected) return;
        var a = box.clientHeight;
        if (a < 80) return;
        if (box.scrollHeight > a + 1) {
          var f = parseFloat(box.style.fontSize) || 17;
          while (box.scrollHeight > a + 1 && f > 10.5) { f -= 0.5; box.style.fontSize = f + 'px'; }
        }
      });
      box.__vfro = ro;
      ro.observe(box);
    }
  }
  function tpRender() {
    var o = pageParts();
    if (!o) return;
    var pg = o.pg;
    var box = pg.querySelector('.vf-tp');
    pg.classList.toggle('vf-tp-on', !!TP.on);
    document.body.classList.toggle('vf-tp-mode', !!TP.on);
    if (!TP.on) { if (box) box.remove(); return; }
    tpLoad(function () {
      var page = tpPage();
      if (!page) return;
      var list = tpAyahs(page);
      if (!list.length) return;
      box = pg.querySelector('.vf-tp');
      if (!box) { box = document.createElement('div'); box.className = 'vf-tp'; pg.appendChild(box); }
      var html = '';
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (it.a === 1) {
          html += '<div class="vf-tp-sura">سُورَةُ ' + tpName(it.s) + '</div>';
          if (it.s !== 1 && it.s !== 9) html += '<div class="vf-tp-bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
        }
        html += '<span class="vf-tp-aya">' + it.t + ' <span class="vf-tp-num">﴿' + tpAr(it.a) + '﴾</span></span> ';
      }
      box.innerHTML = html;
      tpFit(box, pg);
    });
  }
  function paintTpBtn() {
    var b = $('vfTpBtn');
    if (!b) return;
    b.classList.toggle('on', !!TP.on);
    b.textContent = TP.on ? 'مصحف' : 'نصي';
    b.setAttribute('aria-label', TP.on ? 'الرجوع لصفحة المصحف' : 'وضع نصي للصفحة');
  }
  function buildTpBtn() {
    var qb = document.querySelector('#view-quran .qbar.fixedbar');
    if (!qb || $('vfTpBtn')) return;
    var b = document.createElement('button');
    b.id = 'vfTpBtn';
    b.type = 'button';
    b.textContent = 'نصي';
    b.addEventListener('click', function () {
      TP.on = !TP.on;
      setPref('textmode', TP.on ? 'on' : 'off');
      paintTpBtn();
      tpRender();
    });
    var taf = $('qTaf');
    if (taf) qb.insertBefore(b, taf); else qb.appendChild(b);
    paintTpBtn();
  }
  setTimeout(buildTpBtn, 1600);
  setInterval(function () { if (!$('vfTpBtn')) buildTpBtn(); }, 3000);

  if (prefs().textmode === 'on') TP.on = true;
  var tpLast = 0;
  setInterval(function () {
    if (!TP.on) { tpLast = 0; return; }
    var p = tpPage();
    if (p && p !== tpLast) { tpLast = p; tpRender(); }
  }, 700);
  setTimeout(function () { if (TP.on) tpRender(); }, 2600);

  setTimeout(buildPicker, 300);
  setTimeout(function () { addReciters(); }, 1500);

})();
