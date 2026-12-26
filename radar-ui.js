/* ============================================================================
   radar-ui.js — واجهة «رادار التلاوة» جوه التطبيق
   الموديل والمطابقة في radar.js (module). هنا: زرار، شاشة موافقة، تسجيل من
   المايك، شريط تنزيل، نتيجة، وفتح الصفحة في المصحف.
   ألوان تيل، أرقام لاتينية.
   ============================================================================ */
(function () {
  "use strict";

  var CONSENT_KEY = "qr_radar_ok_v1";
  var MODEL_MB = "105.7";
  var SECS = 20;
  var radar = null;          /* createRadar() */
  var busy = false;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function toast(msg) {
    try { if (window.QR && QR.toast) { QR.toast(msg); return; } } catch (e) {}
    var t = el("div", "radar-toast", msg);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  function closeAll() {
    var o = document.querySelectorAll(".radar-back,.radar-sheet");
    for (var i = 0; i < o.length; i++) o[i].remove();
  }
  function sheet(title, build) {
    closeAll();
    var back = el("div", "radar-back");
    var box = el("div", "radar-sheet");
    var hd = el("div", "radar-hd");
    hd.appendChild(el("b", null, title));
    var x = el("button", "radar-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", closeAll);
    hd.appendChild(x);
    box.appendChild(hd);
    var body = el("div", "radar-body");
    box.appendChild(body);
    build(body, box);
    back.addEventListener("click", closeAll);
    document.body.appendChild(back);
    document.body.appendChild(box);
    return box;
  }

  /* ------------------------------ المايك ------------------------------ */
  function record(seconds, onLevel, onTick) {
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      .then(function (stream) {
        var AC = window.AudioContext || window.webkitAudioContext;
        var ctx = new AC();
        var src = ctx.createMediaStreamSource(stream);
        var proc = ctx.createScriptProcessor(4096, 1, 1);
        var mute = ctx.createGain();
        mute.gain.value = 0.0001;
        src.connect(proc);
        proc.connect(mute);
        mute.connect(ctx.destination);
        var chunks = [], frames = 0, done = false;
        return new Promise(function (resolve, reject) {
          proc.onaudioprocess = function (ev) {
            if (done) return;
            var ch = ev.inputBuffer.getChannelData(0);
            chunks.push(new Float32Array(ch));
            frames += ch.length;
            if (onLevel) {
              var s = 0;
              for (var i = 0; i < ch.length; i += 16) s += Math.abs(ch[i]);
              onLevel(Math.min(1, (s / (ch.length / 16)) * 6));
            }
            if (onTick) onTick(frames / ctx.sampleRate);
            if (frames >= seconds * ctx.sampleRate) finish();
          };
          function finish() {
            if (done) return;
            done = true;
            proc.onaudioprocess = null;
            try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
            var merged = new Float32Array(frames), off = 0;
            for (var i = 0; i < chunks.length; i++) { merged.set(chunks[i], off); off += chunks[i].length; }
            var sr = ctx.sampleRate;
            try { ctx.close(); } catch (e) {}
            resolve({ audio: resample(merged, sr, 16000), sampleRate: 16000 });
          }
          window.__radarStop = finish;
        });
      });
  }
  function resample(data, from, to) {
    if (from === to) return data;
    var ratio = from / to, len = Math.round(data.length / ratio), out = new Float32Array(len);
    for (var i = 0; i < len; i++) {
      var pos = i * ratio, idx = Math.floor(pos), frac = pos - idx;
      out[i] = (data[idx] || 0) * (1 - frac) + (data[idx + 1] || 0) * frac;
    }
    return out;
  }

  /* ------------------------------ التحميل ------------------------------ */
  function ensureRadar(onProgress) {
    if (radar) return Promise.resolve(radar);
    return import("./radar.js").then(function (mod) {
      return Promise.resolve(mod.createRadar({ corpusUrl: "./quran-uthmani.json" })).then(function (r) {
        radar = r;
        return radar.prepare(onProgress).then(function () { return radar; });
      });
    });
  }

  /* ------------------------------ الشاشات ------------------------------ */
  function consent(done) {
    sheet("رادار التلاوة", function (body) {
      body.appendChild(el("p", "radar-p",
        "هنشغّل المايك " + SECS + " ثانية، نسمع التلاوة، ونقول لك السورة والآية."));
      body.appendChild(el("p", "radar-p radar-note",
        "محتاج ينزّل موديل التعرّف <b>" + MODEL_MB + " ميجا</b> أول مرة بس، وبعد كده بيفضل على جهازك. " +
        "الصوت بيتعالج على جهازك — مفيش حاجة بتترفع لأي سيرفر."));
      var row = el("div", "radar-row");
      var ok = el("button", "radar-btn radar-on", "موافق، ابدأ");
      ok.type = "button";
      ok.addEventListener("click", function () {
        try { localStorage.setItem(CONSENT_KEY, "1"); } catch (e) {}
        closeAll(); done(true);
      });
      var no = el("button", "radar-btn", "مش دلوقتي");
      no.type = "button";
      no.addEventListener("click", function () { closeAll(); done(false); });
      row.appendChild(ok); row.appendChild(no);
      body.appendChild(row);
    });
  }

  function progressScreen() {
    return sheet("بننزّل موديل التعرّف", function (body) {
      body.appendChild(el("p", "radar-p", "أول مرة بس — حوالي <b>" + MODEL_MB + " ميجا</b>. سيب الصفحة مفتوحة."));
      var net = "";
      try {
        var c = navigator.connection || {};
        if (c.type === "cellular" || c.effectiveType === "2g" || c.effectiveType === "3g") net = "أنت على شبكة موبايل — التحميل ده كبير، الأفضل واي فاي.";
        else if (c.type && c.type !== "wifi" && c.type !== "ethernet") net = "مش متأكد إنك على واي فاي — التحميل ده كبير.";
      } catch (e) {}
      if (net) body.appendChild(el("p", "radar-p radar-warn", net));
      var bar = el("div", "radar-barwrap", '<b class="radar-bar" style="width:0%"></b>');
      body.appendChild(bar);
      var lab = el("div", "radar-plab", "0%");
      body.appendChild(lab);
      var row = el("div", "radar-row");
      var cancel = el("button", "radar-btn", "إلغاء");
      body.appendChild(el("p", "radar-note", "الإلغاء بيوقف المحاولة بعد الجزء اللي بيتحمّل دلوقتي."));
      cancel.type = "button";
      cancel.addEventListener("click", function () {
        window.__radarCancelled = true;
        closeAll();
        toast("هيتوقف بعد الجزء الحالي");
      });
      row.appendChild(cancel);
      body.appendChild(row);
      window.__radarProg = function (p, loaded, total) {
        var w = Math.max(0, Math.min(100, Math.round(p)));
        bar.firstChild.style.width = w + "%";
        var extra = "";
        if (loaded && total) extra = " · " + (loaded / 1048576).toFixed(1) + " / " + (total / 1048576).toFixed(1) + " ميجا";
        lab.textContent = w + "%" + extra;
      };
    });
  }

  function listenScreen() {
    return sheet("بسمع…", function (body) {
      body.appendChild(el("p", "radar-p", "اسمع التلاوة " + SECS + " ثانية. الأفضل تقرّب الموبايل من الصوت."));
      var meter = el("div", "radar-meter", '<b style="width:0%"></b>');
      body.appendChild(meter);
      var lab = el("div", "radar-plab", "0 / " + SECS);
      body.appendChild(lab);
      var row = el("div", "radar-row");
      var stop = el("button", "radar-btn radar-on", "خلاص");
      stop.type = "button";
      stop.addEventListener("click", function () { if (window.__radarStop) window.__radarStop(); });
      row.appendChild(stop);
      body.appendChild(row);
      window.__radarLevel = function (v) { meter.firstChild.style.width = Math.round(v * 100) + "%"; };
      window.__radarTick = function (s) { lab.textContent = Math.min(SECS, Math.round(s)) + " / " + SECS; };
    });
  }

  function resultScreen(r, uncertain) {
    var m = r.result || r;
    var n = m.surah || 0, a = m.ayah || 0;
    var name = m.surahName || "";
    if (!name) { try { name = (window.QR && QR.surahName) ? QR.surahName(n) : String(n); } catch (e) { name = String(n); } }
    var pct = Math.round((r.confidence || 0) * 100);
    sheet(uncertain ? "نتيجة غير مؤكدة" : "النتيجة", function (body) {
      if (uncertain) body.appendChild(el("p", "radar-p radar-warn",
        "مش متأكد من الآية. دي أقرب حاجة سمعتها — راجعها بنفسك قبل ما تعتمد عليها."));
      var card = el("div", "radar-res");
      card.appendChild(el("div", "radar-resname", "سورة " + name));
      card.appendChild(el("div", "radar-resmeta", (uncertain ? "غير مؤكدة" : "مؤكدة") + " · آية " + a + (m.page ? " · صفحة " + m.page : "")));
      card.appendChild(el("div", "radar-conf", "درجة التطابق " + pct + "%"));
      if (m.text) card.appendChild(el("div", "radar-restext", m.text));
      body.appendChild(card);
      var row = el("div", "radar-row");
      var open = el("button", "radar-btn radar-on", uncertain ? "افتح الصفحة دي وراجعها" : "افتح في المصحف");
      open.type = "button";
      open.addEventListener("click", function () {
        closeAll();
        try { QR.openSurah(n, a); } catch (e) {}
      });
      var again = el("button", "radar-btn", "اسمع تاني");
      again.type = "button";
      again.addEventListener("click", function () { closeAll(); start(); });
      row.appendChild(open); row.appendChild(again);
      body.appendChild(row);
    });
  }

  function noMatchScreen(r) {
    sheet("مفتعرفتش على التلاوة", function (body) {
      body.appendChild(el("p", "radar-p",
        "مفتعرفتش على التلاوة. جرّب تقرّب الموبايل من الصوت، أو اختار مكان أهدى."));
      if (r && r.text) body.appendChild(el("div", "radar-restext", r.text));
      var row = el("div", "radar-row");
      var again = el("button", "radar-btn radar-on", "جرّب تاني");
      again.type = "button";
      again.addEventListener("click", function () { closeAll(); start(); });
      row.appendChild(again);
      body.appendChild(row);
    });
  }

  /* ------------------------------ التشغيل ------------------------------ */
  function start() {
    if (busy) return;
    busy = true;
    window.__radarCancelled = false;
    ensureRadar(function (p) {
      if (!p) return;
      if (p.phase === "model") { if (window.__radarProg) window.__radarProg(p.percent, p.loaded, p.total); return; }
      if (window.__radarProg) window.__radarProg(p.percent || 0);
    })
      .then(function (rd) {
        closeAll();
        if (window.__radarCancelled) { busy = false; return; }
        listenScreen();
        return record(SECS, function (v) { if (window.__radarLevel) window.__radarLevel(v); },
                          function (s) { if (window.__radarTick) window.__radarTick(s); })
          .then(function (rec) {
            closeAll();
            var wait = sheet("بلاقي الآية…", function (body) {
              body.appendChild(el("p", "radar-p", "ثانية واحدة…"));
            });
            return rd.fromAudio(rec.audio, rec.sampleRate).then(function (res) {
              closeAll();
              var conf = (res && res.confidence) || 0;
              var best = (res && res.result) || (res && res.top && res.top[0]) || null;
              if (best && conf >= 0.72) resultScreen({ result: best, confidence: conf }, false);
              else if (best && conf >= 0.55) resultScreen({ result: best, confidence: conf }, true);
              else noMatchScreen(res);
            });
          });
      })
      .catch(function (err) {
        closeAll();
        var m = String((err && err.message) || err || "");
        if (/Permission|NotAllowed|denied|NotFound|Requested device|no.*device/i.test(m)) toast("مفيش مايك متاح أو الإذن مقفول — اسمح بالمايك من إعدادات المتصفح وجرّب تاني");
        else if (/import|fetch|network|Failed/i.test(m)) toast("مش قادر أحمّل مكتبة التعرّف — اتأكد من الإنترنت وجرّب تاني");
        else toast("حصلت مشكلة: " + m.slice(0, 60));
      })
      .then(function () { busy = false; });
  }

  function begin() {
    if (busy) return;
    var ok = false;
    try { ok = localStorage.getItem(CONSENT_KEY) === "1"; } catch (e) {}
    if (ok) { progressScreen(); start(); return; }
    consent(function (yes) { if (yes) { progressScreen(); start(); } });
  }

  /* ------------------------------ التركيب ------------------------------ */
  function mount() {
    var view = document.getElementById("view-radio");
    if (!view || document.getElementById("radarBtn")) return;
    var b = el("button", "radar-btn-main",
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/></svg><span>رادار التلاوة</span>');
    b.id = "radarBtn";
    b.type = "button";
    b.addEventListener("click", begin);
    var host = view.querySelector(".card");
    if (host && host.parentNode) host.parentNode.insertBefore(b, host);
    else view.insertBefore(b, view.firstChild);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
  window.addEventListener("load", function () { setTimeout(mount, 400); });
  window.RADAR_UI = { open: begin, mount: mount };
})();
