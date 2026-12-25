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

  var RATIO = 1.62;                 /* ارتفاع صفحة المصحف ÷ عرضها */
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
    var inset = Math.max(3, W * 0.012);
    var gap = Math.max(2.6, W * 0.009);
    var s = Math.max(5, W * 0.019);
    var x0 = inset, y0 = inset, x1 = W - inset, y1 = H - inset;
    var g = '';
    /* الإطار المزدوج */
    g += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" rx="2.5" fill="none" stroke="' + GOLD + '" stroke-width="1.5"/>';
    g += '<rect x="' + (x0 + gap) + '" y="' + (y0 + gap) + '" width="' + (x1 - x0 - gap * 2) + '" height="' + (y1 - y0 - gap * 2) + '" rx="1.5" fill="none" stroke="' + GOLD2 + '" stroke-width="0.8"/>';
    /* خط فاصل تحت الترويسة */
    if (bandY) {
      g += '<path d="M' + (x0 + gap * 2) + ' ' + bandY + ' H' + (x1 - gap * 2) + '" stroke="' + GOLD + '" stroke-width="0.9"/>';
      g += '<path d="M' + (x0 + gap * 2) + ' ' + (bandY + 2) + ' H' + (x1 - gap * 2) + '" stroke="' + GOLD2 + '" stroke-width="0.6"/>';
      g += rosette(W / 2, bandY + 1, s * 0.95);
    }
    /* زخرفة الزوايا: مربع بورد داخلي */
    g += corner(x0 + gap, y0 + gap, 1, 1, s);
    g += corner(x1 - gap, y0 + gap, -1, 1, s);
    g += corner(x0 + gap, y1 - gap, 1, -1, s);
    g += corner(x1 - gap, y1 - gap, -1, -1, s);
    /* معيّنات صغيرة في منتصف كل ضلع */
    g += diamond(W / 2, y0, s * 0.8);
    g += diamond(W / 2, y1, s * 0.8);
    g += diamond(x0, H / 2, s * 0.8);
    g += diamond(x1, H / 2, s * 0.8);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" preserveAspectRatio="none" aria-hidden="true">' + g + '</svg>';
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

  function fit() {
    var o = pageParts();
    if (!o) return;
    var host = o.host, pg = o.pg;
    if (!pg.getClientRects().length) return;          /* مخفية */
    if (pg.getAttribute('data-vf') === '1') return;    /* بنشتغل خلاص */
    pg.setAttribute('data-vf', '1');
    try {
      var bar = document.querySelector('.qbar.fixedbar');
      var rail = window.matchMedia('(orientation:landscape) and (max-height:620px)').matches;
      var limit = rail ? (window.innerHeight - 6) : (bar ? bar.getBoundingClientRect().top : window.innerHeight);
      var hostTop = host.getBoundingClientRect().top;
      var avail = limit - hostTop - (rail ? 26 : 40);   /* ٤٠ = رقم الصفحة + هامشه */
      if (avail < 240) avail = 240;
      var availW = host.clientWidth || 340;
      var W = Math.min(availW, Math.floor(avail / RATIO));
      if (W < 180) W = 180;
      var H = Math.round(W * RATIO);

      var padX = Math.max(8, Math.round(W * 0.048));
      var padT = Math.max(5, Math.round(H * 0.016));
      var bandH = Math.max(20, Math.round(H * 0.052));
      var padB = Math.max(6, Math.round(H * 0.024));

      pg.style.width = W + 'px';
      pg.style.height = H + 'px';
      pg.style.setProperty('--vf-pt', px(padT + bandH));
      pg.style.setProperty('--vf-px', px(padX));
      pg.style.setProperty('--vf-pb', px(padB));
      pg.style.padding = px(padT + bandH) + ' ' + px(padX) + ' ' + px(padB);
      pg.style.marginLeft = 'auto';
      pg.style.marginRight = 'auto';

      var cw = W - padX * 2;
      var ch = H - (padT + bandH) - padB;
      var lines0 = pg.querySelectorAll('.mline').length || 15;
      var rows = Math.min(15, Math.max(1, lines0));
      var pitch = ch / 15;                              /* إيقاع السطر الأساسي */
      if (rows < 15) pitch = Math.min(ch / rows, pitch * 2);   /* صفحة قصيرة: السطور تتوزّع على الصفحة */
      pg.style.gridTemplateRows = 'repeat(' + rows + ',' + px(pitch) + ')';
      pg.style.setProperty('--mpitch', px(pitch));
      pg.style.alignContent = 'start';

      /* حجم الخط: أكبر سطر يملأ عرض الصفحة بالظبط */
      host.style.setProperty('--qsize', '24px');
      var lines = [].slice.call(pg.querySelectorAll('.mline'));
      var maxNat = 0;
      lines.forEach(function (l) {
        if (l.classList.contains('hdr') || l.classList.contains('band')) return;
        var w = natW(l);
        if (w > maxNat) maxNat = w;
      });
      if (maxNat > 0) {
        var fs = 24 * cw / maxNat;
        var byPitch = pitch * 0.96 / 1.35;             /* ارتفاع السطر جوّه خانته */
        if (fs > byPitch) fs = byPitch;
        fs = Math.floor(fs * 4) / 4;
        if (fs < 9) fs = 9;
        host.style.setProperty('--qsize', fs + 'px');
      }

      /* توسيع كل سطر عشان يلمس الحدين (letter-spacing على قد الفرق) */
      lines.forEach(function (l) {
        if (l.classList.contains('hdr') || l.classList.contains('band')) {
          l.style.letterSpacing = '';
          return;
        }
        var w = natW(l), d = cw - w, n = (l.textContent || '').length;
        if (d > 0.4 && d < cw * 0.05 && n > 3) {         /* فرق صغير بس — السطر القصير بيفضل قصير زي المطبوع */
          l.style.letterSpacing = Math.min(0.9, d / n).toFixed(3) + 'px';
        } else {
          l.style.letterSpacing = '';
        }
      });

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
    } finally {
      pg.removeAttribute('data-vf');
    }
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

  function boot() {
    wrap('sizePage');
    wrap('fitPage');
    fit();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { fit(); });
    }
    [60, 250, 600, 1200, 2400].forEach(function (t) { setTimeout(fit, t); });
  }

  window.addEventListener('resize', function () { setTimeout(fit, 120); });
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

  function carRefresh() {
    if (!CAR || !CAR.classList.contains('on')) return;
    var t = $('readerTitle'), sub = $('readerSub');
    CAR.querySelector('.t1').textContent = (t && t.textContent) || 'المصحف';
    CAR.querySelector('.t2').textContent = (sub && sub.textContent) || '';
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
    { id: 'ramadan', name: 'رمضان', base: 'navy', dark: 1, sw: 'linear-gradient(135deg,#221741 55%,#e9c96b 55%)' },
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
  function ar(n) { return String(n).replace(/\d/g, function (x) { return ARD[+x]; }); }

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

    var tot = totals(d), st = streak(d);
    var badges = [
      { t: 'أول صفحة', ok: tot.pages >= 1 },
      { t: '٧ أيام متتابعة', ok: st >= 7 },
      { t: '٣٠ يوم متتابع', ok: st >= 30 },
      { t: '١٠٠ صفحة', ok: tot.pages >= 100 },
      { t: '٣٠٠ صفحة', ok: tot.pages >= 300 },
      { t: 'ختمة كاملة', ok: tot.pages >= 604 },
      { t: '١٠٠٠ آية', ok: tot.ayahs >= 1000 }
    ];
    var bd = $('vfBadges');
    if (bd) bd.innerHTML = badges.map(function (b) {
      return '<span class="vf-badge' + (b.ok ? ' on' : '') + '">' + (b.ok ? '✓ ' : '') + b.t + '</span>';
    }).join('');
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
        '<div class="vf-note">«عثماني» هو خط صفحة المصحف المطبوعة (الحروف مرسومة صفحة صفحة). «أميري» و«نيروز» بيغيّروا خط الترويسة والتفسير والأذكار والنصوص — صفحة المصحف نفسها بتبقى بالخط العثماني لأن حروفها مرسومة مش مكتوبة.</div>';
      box.parentNode.insertBefore(fbox, box.nextSibling);
      var frow = fbox.querySelector('#vfFontRow');
      [['uthmani', 'عثماني'], ['amiri', 'أميري'], ['nirooz', 'نيروز']].forEach(function (f) {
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
        '<div class="vf-chart" id="vfChart"></div><div class="vf-badges" id="vfBadges"></div>';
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
    if (p.font && p.font !== 'uthmani') applyFont(p.font);
    if (p.bg === 'on') applyBg(true);
  }

  setTimeout(function () { buildDesign(); restoreDesign(); }, 1200);
  setTimeout(buildDesign, 2500);
  setInterval(function () {
    if (document.getElementById('themeRow') && !document.getElementById('vfTintCard')) buildDesign();
    if (document.getElementById('vfChart')) paintStats();
  }, 3000);

  setTimeout(buildPicker, 300);
  setTimeout(function () { addReciters(); }, 1500);

})();
