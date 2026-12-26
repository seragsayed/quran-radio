/* ============================================================================
   aqsa-theme.js — ستايل «مصحف المسجد الأقصى» لصفحة المصحف

   بيعمل تلات حاجات بس:
   ١) بيحفظ اختيار الستايل (تنزيل / الأقصى) ويحطه على <html data-mushaf-style>.
   ٢) بيرسم البرواز الزخرفي كطبقة SVG مطلقة جوه صفحة المصحف — مقاسات الصفحة
      والنص والخط ما بيتلمسوش خالص.
   ٣) بيضيف كارت «صفحة المصحف» في الإعدادات.

   مفيش أي حرف أو رقم بيتكتب هنا: اسم السورة وأرقام الآيات ورقم الصفحة كلهم
   من ملفات التطبيق نفسه زي ما هم.
   ============================================================================ */
(function () {
  'use strict';

  var KEY = 'qr_aqsa_style';
  var root = document.documentElement;
  var style = 'tanzil';
  try { if (localStorage.getItem(KEY) === 'aqsa') style = 'aqsa'; } catch (e) { }

  function $(id) { return document.getElementById(id); }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) { } }

  /* ---------- الصفحة ---------- */
  function page() {
    var host = $('qtext');
    if (!host) return null;
    return host.querySelector('.mpage.mlines');
  }

  function metrics(pg) {
    var r = pg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    var W = Math.round(r.width), H = Math.round(r.height);
    var head = pg.querySelector('.mhead');
    var T = 0;
    if (head) T = Math.round(head.getBoundingClientRect().bottom - r.top);
    if (!T || T < 14 || T > H * 0.2) T = Math.round(H * 0.066);
    var cs = getComputedStyle(pg);
    var padX = parseFloat(cs.paddingLeft) || 15;
    var t = Math.round(Math.min(15, Math.max(9, padX - 3)));
    return { W: W, H: H, T: T, t: t };
  }

  /* ---------- البرواز ---------- */
  function patterns() {
    return '' +
      '<pattern id="aqBand" width="9" height="9" patternUnits="userSpaceOnUse">' +
        '<rect width="9" height="9" style="fill:var(--aq-pink)"/>' +
        '<path d="M4.5 1.15c1.05 1.35 1.05 2.55 0 3.9-1.05-1.35-1.05-2.55 0-3.9z" style="fill:var(--aq-pink-l);stroke:var(--aq-green);stroke-width:.42"/>' +
        '<path d="M4.5 7.85c1.05-1.35 1.05-2.55 0-3.9-1.05 1.35-1.05 2.55 0 3.9z" style="fill:var(--aq-pink-l);stroke:var(--aq-green);stroke-width:.42"/>' +
        '<circle cx="4.5" cy="4.5" r=".75" style="fill:var(--aq-red)"/>' +
      '</pattern>' +
      '<pattern id="aqTop" width="13" height="13" patternUnits="userSpaceOnUse">' +
        '<rect width="13" height="13" style="fill:var(--aq-paper-hi)"/>' +
        '<path d="M6.5 2.1c1.7 1.5 1.7 4.2 0 5.7-1.7-1.5-1.7-4.2 0-5.7z" style="fill:var(--aq-pink);stroke:var(--aq-green);stroke-width:.38;opacity:.55"/>' +
        '<path d="M2.4 9.9c.8-.6 1.6-.6 2.4 0" style="fill:none;stroke:var(--aq-green-l);stroke-width:.42;opacity:.5"/>' +
        '<circle cx="10.2" cy="10.3" r=".6" style="fill:var(--aq-red);opacity:.4"/>' +
      '</pattern>';
  }

  function cornerBlock(x, y, c) {
    var m = c / 2, d = c * 0.30, e = c * 0.215;
    return '<g>' +
      '<rect x="' + x + '" y="' + y + '" width="' + c + '" height="' + c + '" rx="1.2" style="fill:var(--aq-paper-hi);stroke:var(--aq-green);stroke-width:1"/>' +
      '<rect x="' + (x + 1.6) + '" y="' + (y + 1.6) + '" width="' + (c - 3.2) + '" height="' + (c - 3.2) + '" rx=".8" style="fill:none;stroke:var(--aq-gold);stroke-width:.55"/>' +
      /* نجمة تمانية: مربع + مربع مايل ٤٥° */
      '<rect x="' + (x + m - d) + '" y="' + (y + m - d) + '" width="' + (2 * d) + '" height="' + (2 * d) + '" style="fill:var(--aq-pink-l);stroke:var(--aq-green);stroke-width:.6"/>' +
      '<rect x="' + (x + m - d) + '" y="' + (y + m - d) + '" width="' + (2 * d) + '" height="' + (2 * d) + '" transform="rotate(45 ' + (x + m) + ' ' + (y + m) + ')" style="fill:none;stroke:var(--aq-green);stroke-width:.6"/>' +
      '<circle cx="' + (x + m) + '" cy="' + (y + m) + '" r="' + e + '" style="fill:var(--aq-red)"/>' +
      '</g>';
  }

  function svgFor(m) {
    var W = m.W, H = m.H, T = m.T, t = m.t;
    var a = 1.6;                       /* بداية البرواز من حد الورقة */
    var b0 = a, b1 = a + t;            /* الحد الخارجي والداخلي للشريط */
    var c = t + 3;                     /* مربع الركن */
    var hb = Math.max(6, Math.round(t * 0.52));   /* سمك شريط الترويسة */
    var p = [];
    p.push('<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" preserveAspectRatio="none" aria-hidden="true">');
    p.push('<defs>' + patterns() + '</defs>');

    /* --- الترويسة: شريط زخرفي فوق وتحت، والوسط كريمي لاسم الجزء --- */
    p.push('<rect x="' + b0 + '" y="' + b0 + '" width="' + (W - 2 * b0) + '" height="' + hb + '" style="fill:url(#aqBand)"/>');
    p.push('<rect x="' + b0 + '" y="' + (T - hb - 1) + '" width="' + (W - 2 * b0) + '" height="' + hb + '" style="fill:url(#aqBand)"/>');

    /* --- الشرائط الجانبية والسفلية --- */
    p.push('<rect x="' + b0 + '" y="' + T + '" width="' + t + '" height="' + (H - b0 - T) + '" style="fill:url(#aqBand)"/>');
    p.push('<rect x="' + (W - b1) + '" y="' + T + '" width="' + t + '" height="' + (H - b0 - T) + '" style="fill:url(#aqBand)"/>');
    p.push('<rect x="' + b0 + '" y="' + (H - b1) + '" width="' + (W - 2 * b0) + '" height="' + t + '" style="fill:url(#aqBand)"/>');

    /* --- الحدود: أخضر خارجي، ثم أخضر داخلي وشعرة ذهبية على التلات جهات --- */
    p.push('<rect x="' + (b0 + 0.45) + '" y="' + (b0 + 0.45) + '" width="' + (W - 2 * b0 - 0.9) + '" height="' + (H - 2 * b0 - 0.9) + '" style="fill:none;stroke:var(--aq-green-d);stroke-width:.9"/>');
    p.push('<path d="M' + (b1 - 0.45) + ' ' + T + ' V' + (H - b1 + 0.45) + ' H' + (W - b1 + 0.45) + ' V' + T + '" style="fill:none;stroke:var(--aq-green);stroke-width:1"/>');
    p.push('<path d="M' + (b1 + 1.3) + ' ' + T + ' V' + (H - b1 - 1.3) + ' H' + (W - b1 - 1.3) + ' V' + T + '" style="fill:none;stroke:var(--aq-gold-l);stroke-width:.55;opacity:.9"/>');

    /* --- خطوط تحت الترويسة --- */
    p.push('<path d="M' + b0 + ' ' + (T - 0.5) + ' H' + (W - b0) + '" style="stroke:var(--aq-green);stroke-width:1"/>');
    p.push('<path d="M' + (b0 + 1.4) + ' ' + (T - 1.9) + ' H' + (W - b0 - 1.4) + '" style="stroke:var(--aq-gold);stroke-width:.55;opacity:.85"/>');
    p.push('<path d="M' + b0 + ' ' + (b0 + hb + 0.4) + ' H' + (W - b0) + '" style="stroke:var(--aq-green);stroke-width:.8;opacity:.9"/>');
    p.push('<path d="M' + b0 + ' ' + (T - hb - 1.6) + ' H' + (W - b0) + '" style="stroke:var(--aq-green);stroke-width:.8;opacity:.9"/>');

    /* --- مربعات الأركان --- */
    p.push(cornerBlock(b0, b0, c));
    p.push(cornerBlock(W - b0 - c, b0, c));
    p.push(cornerBlock(b0, H - b0 - c, c));
    p.push(cornerBlock(W - b0 - c, H - b0 - c, c));

    p.push('</svg>');
    return p.join('');
  }

  function frameEl(pg, make) {
    var f = pg.querySelector('.aqsa-frame');
    if (!f && make) {
      f = document.createElement('div');
      f.className = 'aqsa-frame';
      f.setAttribute('aria-hidden', 'true');
      pg.insertBefore(f, pg.firstChild);
    }
    return f;
  }

  function draw() {
    var pg = page();
    if (!pg) return;
    if (style !== 'aqsa') { var old = pg.querySelector('.aqsa-frame'); if (old) old.remove(); return; }
    if (!pg.getClientRects().length) return;
    var m = metrics(pg);
    if (!m) return;
    var f = frameEl(pg, true);
    if (!f) return;
    var key = m.W + 'x' + m.H + 'x' + m.T + 'x' + m.t;
    if (f.getAttribute('data-k') === key) return;
    f.setAttribute('data-k', key);
    f.innerHTML = svgFor(m);
  }

  var tDraw = 0;
  function drawSoon() { clearTimeout(tDraw); tDraw = setTimeout(draw, 40); }

  /* ---------- تفعيل الستايل ---------- */
  function apply() {
    if (style === 'aqsa') root.setAttribute('data-mushaf-style', 'aqsa');
    else root.removeAttribute('data-mushaf-style');
    var opts = document.querySelectorAll('[data-aqsa]');
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i].getAttribute('data-aqsa') === style;
      opts[i].classList.toggle('on', on);
      opts[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var now = $('aqsaNow');
    if (now) now.textContent = style === 'aqsa' ? 'الأقصى' : 'تنزيل';
    if (style === 'aqsa') drawSoon();
  }

  function setStyle(v) {
    style = v === 'aqsa' ? 'aqsa' : 'tanzil';
    save(style);
    apply();
    if (style === 'aqsa') { setTimeout(draw, 60); setTimeout(draw, 400); }
  }

  /* ---------- كارت الإعدادات ---------- */
  function mountCard() {
    var view = $('view-settings');
    if (!view || $('aqsaCard')) return;
    var cards = view.querySelectorAll('.card');
    var anchor = null;
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].querySelector('#darkRow')) { anchor = cards[i]; break; }
    }
    var card = document.createElement('div');
    card.className = 'card';
    card.id = 'aqsaCard';
    card.innerHTML = '<div class="shead"><div class="stitle">صفحة المصحف</div>' +
                     '<div class="smeta" id="aqsaNow">\u062a\u0646\u0632\u064a\u0644</div></div>' +
                     '<div class="darkrow" id="aqsaRow" role="group" aria-label="\u0633\u062a\u0627\u064a\u0644 \u0635\u0641\u062d\u0629 \u0627\u0644\u0645\u0635\u062d\u0641">' +
                     '<button type="button" data-aqsa="tanzil">\u062a\u0646\u0632\u064a\u0644</button>' +
                     '<button type="button" data-aqsa="aqsa">\u0627\u0644\u0623\u0642\u0635\u0649</button></div>' +
                     '<div class="noterow">\u00ab\u0627\u0644\u0623\u0642\u0635\u0649\u00bb \u0628\u064a\u062d\u0627\u0643\u064a \u0645\u0635\u062d\u0641 \u0627\u0644\u0645\u0633\u062c\u062f \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u0637\u0628\u0648\u0639: \u0648\u0631\u0642 \u0643\u0631\u064a\u0645\u064a\u060c \u0628\u0631\u0648\u0627\u0632 \u0623\u062e\u0636\u0631 \u0648\u0648\u0631\u062f\u064a\u060c \u0648\u0643\u0627\u0631\u062a\u0648\u0646\u0629 \u0627\u0633\u0645 \u0627\u0644\u0633\u0648\u0631\u0629. \u0645\u0642\u0627\u0633 \u0627\u0644\u0635\u0641\u062d\u0629 \u0648\u0627\u0644\u062e\u0637 \u0632\u064a \u0645\u0627 \u0647\u0645\u0627 \u0628\u0627\u0644\u0638\u0628\u0637.</div>';
    var btns = card.querySelectorAll('[data-aqsa]');
    for (var b = 0; b < btns.length; b++) {
      (function (btn) {
        btn.addEventListener('click', function () { setStyle(btn.getAttribute('data-aqsa')); });
      })(btns[b]);
    }
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(card, anchor.nextSibling);
    else view.insertBefore(card, view.firstChild);
  }

  /* ---------- التشغيل ---------- */
  function boot() {
    apply();
    mountCard();
    apply();
    draw();

    var host = $('qtext');
    if (host && window.MutationObserver) {
      new MutationObserver(function () { if (style === 'aqsa') drawSoon(); }).observe(host, { childList: true });
    }
    if (host && window.ResizeObserver) {
      var ro = new ResizeObserver(function () { if (style === 'aqsa') drawSoon(); });
      var pg = page(); if (pg) ro.observe(pg);
      new MutationObserver(function () { var p2 = page(); if (p2) ro.observe(p2); })
        .observe(host, { childList: true });
    }
    window.addEventListener('resize', function () { if (style === 'aqsa') setTimeout(draw, 200); });
    window.addEventListener('orientationchange', function () { if (style === 'aqsa') setTimeout(draw, 400); });
    [200, 600, 1400, 2600].forEach(function (t) { setTimeout(function () { if (style === 'aqsa') draw(); }, t); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
