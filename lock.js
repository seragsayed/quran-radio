/* ============ v213: قفل التطبيق (PIN) ============
   رقم محلي على الجهاز بس — مفيش حساب على السيرفر.
   التخزين: qr_v2.lock = { pin:"1234", on:true }
   واجهة: window.QLOCK.{enable,disable,isOn,open,close}
*/
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function toAr(s) { return String(s).replace(/[0-9]/g, function (d) { return AR.charAt(+d); }); }
  function $(id) { return document.getElementById(id); }

  /* ---------- التخزين: نفس تخزين vf.js (vf_prefs_v1.pinHash) ---------- */
  var VFK = "vf_prefs_v1";
  function prefs() {
    try { return JSON.parse(localStorage.getItem(VFK) || "{}") || {}; } catch (e) { return {}; }
  }
  function setPref(k, v) {
    var p = prefs(); p[k] = v;
    try { localStorage.setItem(VFK, JSON.stringify(p)); } catch (e) { }
  }
  function hashPin(pin) {
    var txt = "vf|" + pin;
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      });
    }
    var h = 5381;
    for (var i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) >>> 0;
    return Promise.resolve("djb2-" + h.toString(16));
  }
  function storedHash() { return prefs().pinHash || ""; }
  function isOn() { return !!storedHash(); }
  function setPin(pin) { return hashPin(pin).then(function (h) { setPref("pinHash", h); return h; }); }
  function disable() { var p = prefs(); delete p.pinHash; try { localStorage.setItem(VFK, JSON.stringify(p)); } catch (e) { } }
  function recHash() { return prefs().recCode || ""; }
  function makeRecCode() {
    var s = "", a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for (var i = 0; i < 8; i++) s += a.charAt(Math.floor(Math.random() * a.length));
    return s.slice(0, 4) + "-" + s.slice(4);
  }
  function setRecCode(code) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode("rc|" + code)).then(function (buf) {
      var h = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      setPref("recCode", h);
    });
  }
  function checkRecCode(code) {
    if (!recHash()) return Promise.resolve(false);
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode("rc|" + code)).then(function (buf) {
      var h = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      return h === recHash();
    });
  }

  /* ---------- الحالة ---------- */
  var back = null, buf = "", tries = 0, coolUntil = 0, coolTimer = null, errTimer = null, onDone = null;
  var mode = "unlock", stage = 0, firstPin = "", setupCb = null;

  function build() {
    if (back) return back;
    back = document.createElement("div");
    back.className = "qlk";
    back.id = "qlk";
    back.setAttribute("role", "dialog");
    back.setAttribute("aria-modal", "true");

    var bg = document.createElement("div"); bg.className = "qlk-bg"; back.appendChild(bg);
    var veil = document.createElement("div"); veil.className = "qlk-veil"; back.appendChild(veil);

    var brand = document.createElement("div"); brand.className = "qlk-brand";
    var dia = document.createElement("i"); brand.appendChild(dia);
    brand.appendChild(document.createTextNode("إذاعة القرآن الكريم"));
    back.appendChild(brand);

    var main = document.createElement("div"); main.className = "qlk-main";

    var orb = document.createElement("div"); orb.className = "qlk-orb";
    orb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"></rect><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path></svg>';
    main.appendChild(orb);

    var t = document.createElement("div"); t.className = "qlk-title"; t.textContent = "قفل التطبيق";
    main.appendChild(t);
    var sub = document.createElement("div"); sub.className = "qlk-sub"; sub.textContent = "اكتب الرقم السري";
    main.appendChild(sub);

    var boxes = document.createElement("div"); boxes.className = "qlk-boxes"; boxes.id = "qlkBoxes";
    for (var i = 0; i < 4; i++) { var b = document.createElement("div"); b.className = "qlk-b"; boxes.appendChild(b); }
    main.appendChild(boxes);

    var err = document.createElement("div"); err.className = "qlk-err"; err.id = "qlkErr";
    err.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 21 20H3z"></path><path d="M12 10v4.2"></path><path d="M12 17.2v.1"></path></svg>';
    var errTxt = document.createElement("span"); err.appendChild(errTxt);
    main.appendChild(err);

    var pad = document.createElement("div"); pad.className = "qlk-pad"; pad.id = "qlkPad";
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];
    keys.forEach(function (k) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "qlk-k" + (k === "" ? " gap" : (k === "del" ? " del" : ""));
      if (k === "del") {
        btn.setAttribute("aria-label", "مسح");
        btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9L3 12z"></path><path d="M12.5 9.5l5 5"></path><path d="M17.5 9.5l-5 5"></path></svg>';
        btn.addEventListener("click", function () { buf = buf.slice(0, -1); paint(); });
      } else if (k === "") {
        btn.disabled = true;
      } else {
        btn.textContent = toAr(k);
        btn.setAttribute("data-k", k);
        btn.addEventListener("click", function () { push(k); });
      }
      pad.appendChild(btn);
    });
    main.appendChild(pad);

    var forgot = document.createElement("button");
    forgot.type = "button"; forgot.className = "qlk-forgot"; forgot.textContent = "نسيت الرقم؟";
    forgot.addEventListener("click", openSheet);
    main.appendChild(forgot);

    back.appendChild(main);

    var foot = document.createElement("div"); foot.className = "qlk-foot";
    foot.textContent = "إذاعة القرآن الكريم · قفل محلي على الجهاز";
    back.appendChild(foot);

    /* شيت الاسترجاع */
    var sh = document.createElement("div"); sh.className = "qlk-sheet"; sh.id = "qlkSheet"; sh.hidden = true;
    var shin = document.createElement("div"); shin.className = "qlk-sheetin";
    shin.innerHTML = '<h3>نسيت الرقم؟</h3><p>الرقم ده بيحمي الجهاز ده بس — مفيش حساب على السيرفر ومفيش حد يقدر يرجّعه لك.</p>' +
      '<p>لو مسحت بيانات التطبيق، هترجع تستخدمه من غير قفل، بس الستريك والإحصائيات والمفضلة هيتمسحوا.</p>';
    var b1 = document.createElement("button"); b1.type = "button"; b1.className = "qlk-sbtn"; b1.textContent = "عندي كود الاسترجاع";
    b1.addEventListener("click", function () {
      if (!recHash()) { b1.textContent = "مفيش كود استرجاع محفوظ"; return; }
      if (shin.querySelector(".qlk-recin")) return;
      var inp = document.createElement("input");
      inp.className = "qlk-recin"; inp.type = "text"; inp.placeholder = "XXXX-XXXX";
      inp.setAttribute("autocomplete", "off");
      inp.style.cssText = "width:100%;margin-top:8px;padding:12px;border-radius:12px;border:1px solid rgba(46,154,144,.34);background:rgba(255,255,255,.06);color:#F2F0E6;font-family:inherit;font-size:15px;text-align:center;letter-spacing:2px";
      shin.insertBefore(inp, b1);
      inp.focus();
      var go = document.createElement("button");
      go.type = "button"; go.className = "qlk-sbtn"; go.textContent = "افتح بالكود";
      go.style.marginTop = "8px";
      go.addEventListener("click", function () {
        var v = (inp.value || "").trim().toUpperCase();
        checkRecCode(v).then(function (ok) {
          if (!ok) { go.textContent = "الكود غلط"; return; }
          disable();
          var p = prefs(); delete p.recCode;
          try { localStorage.setItem(VFK, JSON.stringify(p)); } catch (e) { }
          sh.hidden = true; close(false);
        });
      });
      shin.insertBefore(go, b1);
    });
    var b2 = document.createElement("button"); b2.type = "button"; b2.className = "qlk-sbtn warn"; b2.textContent = "مسح بيانات التطبيق";
    b2.addEventListener("click", function () {
      if (b2.dataset.armed !== "1") { b2.dataset.armed = "1"; b2.textContent = "متأكد؟ المسح نهائي — دوس تاني"; return; }
      try { localStorage.removeItem("qr_v2"); } catch (e) { }
      location.reload();
    });
    var b3 = document.createElement("button"); b3.type = "button"; b3.className = "qlk-sbtn plain"; b3.textContent = "رجوع";
    b3.addEventListener("click", function () { sh.hidden = true; });
    shin.appendChild(b1); shin.appendChild(b2); shin.appendChild(b3);
    sh.appendChild(shin);
    sh.addEventListener("click", function (e) { if (e.target === sh) sh.hidden = true; });
    back.appendChild(sh);

    return back;
  }

  function openSheet() { build(); var sh = $("qlkSheet"); if (sh) sh.hidden = false; }

  /* ---------- الرسم ---------- */
  function paint() {
    var bs = document.querySelectorAll("#qlkBoxes .qlk-b");
    for (var i = 0; i < bs.length; i++) {
      var has = i < buf.length;
      bs[i].className = "qlk-b" + (has ? " full" : "") + (!has && i === buf.length ? " active" : "");
      bs[i].textContent = has ? toAr(buf.charAt(i)) : "";
    }
  }
  function showErr(msg) {
    var e = $("qlkErr"); if (!e) return;
    e.lastChild.textContent = msg;
    e.classList.add("on");
    clearTimeout(errTimer);
    errTimer = setTimeout(function () { e.classList.remove("on"); }, 2200);
  }
  function cool(ms) {
    coolUntil = Date.now() + ms;
    var pad = $("qlkPad"); if (pad) pad.classList.add("cool");
    clearInterval(coolTimer);
    coolTimer = setInterval(function () {
      var left = Math.ceil((coolUntil - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(coolTimer); coolTimer = null; coolUntil = 0;
        if (pad) pad.classList.remove("cool");
        var e = $("qlkErr"); if (e) e.classList.remove("on");
        return;
      }
      showErr("جرّب بعد " + toAr(left) + " ثانية");
    }, 250);
  }

  function push(d) {
    if (Date.now() < coolUntil) return;
    if (buf.length >= 4) return;
    buf += d;
    paint();
    if (buf.length === 4) setTimeout(check, 90);
  }

  function check() {
    /* وضع إنشاء رقم جديد: خطوتين — اكتب، وأكّد */
    if (mode === "setup") {
      if (stage === 1) {
        firstPin = buf; buf = ""; stage = 2;
        var tt = back.querySelector(".qlk-sub"); if (tt) tt.textContent = "أكّد الرقم السري";
        paint(); return;
      }
      if (buf === firstPin) {
        setPin(firstPin);
        mode = "unlock"; stage = 0; firstPin = "";
        buf = ""; close(true);
        return;
      }
      buf = ""; stage = 1; firstPin = "";
      var sb = back.querySelector(".qlk-sub"); if (sb) sb.textContent = "اكتب الرقم السري";
      paint();
      showErr("الرقمين مش زي بعض، ابدأ من جديد");
      return;
    }
    var entered = buf;
    var done = function (ok) {
      if (ok) { tries = 0; buf = ""; close(true); return; }
      tries++;
      var bs = document.querySelectorAll("#qlkBoxes .qlk-b");
      for (var i = 0; i < bs.length; i++) bs[i].classList.add("err");
      showErr("الرقم غلط، جرّب تاني");
      setTimeout(function () {
        for (var i = 0; i < bs.length; i++) bs[i].classList.remove("err");
        buf = ""; paint();
      }, 900);
      if (tries >= 5) {
        var wait = 30000 * Math.pow(2, Math.floor((tries - 5) / 5));
        cool(wait);
      }
    };
    hashPin(entered).then(function (h) { done(h === storedHash()); });
    return;
    tries++;
    var bs = document.querySelectorAll("#qlkBoxes .qlk-b");
    for (var i = 0; i < bs.length; i++) bs[i].classList.add("err");
    showErr("الرقم غلط، جرّب تاني");
    setTimeout(function () {
      for (var i = 0; i < bs.length; i++) bs[i].classList.remove("err");
      buf = ""; paint();
    }, 900);
    if (tries >= 5) {
      var wait = 30000 * Math.pow(2, Math.floor((tries - 5) / 5));
      cool(wait);
    }
  }

  /* ---------- الفتح والقفل ---------- */
  function open(done) {
    if (!isOn() && mode !== "setup") return;
    build();
    if (!back.parentNode) document.body.appendChild(back);
    back.hidden = false;
    document.documentElement.classList.add("qlk-on");
    var vfo = document.getElementById("vfLock");
    if (vfo) vfo.classList.remove("on");
    buf = ""; tries = 0; paint();
    onDone = done || null;
  }
  function close(ok) {
    if (!back) return;
    back.hidden = true;
    document.documentElement.classList.remove("qlk-on");
    var vfl = document.getElementById("vfLock");
    if (vfl) vfl.classList.remove("on");
    if (mode === "setup" && !ok) { mode = "unlock"; stage = 0; firstPin = ""; }
    buf = ""; paint();
    if (ok && onDone) { try { onDone(); } catch (e) { } }
    onDone = null;
  }

  document.addEventListener("keydown", function (e) {
    if (!back || back.hidden) return;
    if (e.key >= "0" && e.key <= "9") { push(e.key); return; }
    if (e.key === "Backspace") { buf = buf.slice(0, -1); paint(); }
  });

  function setup(cb) {
    build();
    mode = "setup"; stage = 1; firstPin = ""; setupCb = cb || null;
    var tt = back.querySelector(".qlk-sub"); if (tt) tt.textContent = "اكتب الرقم السري";
    if (!back.parentNode) document.body.appendChild(back);
    back.hidden = false;
    document.documentElement.classList.add("qlk-on");
    buf = ""; paint();
  }

  window.QLOCK = {
    enable: setPin, disable: disable, isOn: isOn, setup: setup,
    open: open, close: function () { close(false); },
    _state: function () { return { buf: buf, tries: tries, coolUntil: coolUntil }; }
  };

  /* عرض كود الاسترجاع مرة واحدة بعد الإنشاء */
  function showRecCode(code) {
    build();
    var sh = document.getElementById("qlkSheet");
    if (!sh) return;
    sh.hidden = false;
    sh.querySelector(".qlk-sheetin").innerHTML =
      '<h3>كود الاسترجاع</h3><p>اكتب الكود ده واحفظه في مكان آمن. هو الطريقة الوحيدة لفتح التطبيق لو نسيت الرقم.</p>' +
      '<div style="font-size:22px;font-weight:800;letter-spacing:2px;color:#e8cd94;text-align:center;padding:10px 0 14px">' + code + '</div>' +
      '<p>لو مسحت بيانات التطبيق، الستريك والإحصائيات والمفضلة هيتمسحوا.</p>';
    var b = document.createElement("button");
    b.type = "button"; b.className = "qlk-sbtn"; b.textContent = "حفظت الكود";
    b.addEventListener("click", function () { sh.hidden = true; });
    sh.querySelector(".qlk-sheetin").appendChild(b);
  }

  /* صف الإعدادات */
  function paintRow() { }
  function wireRow() { }

  /* إعادة السؤال بعد الرجوع من الخلفية (المدة من prefs.lockDelay، الافتراضي ٣٠ ثانية) */
  var hiddenAt = 0;
  function lockDelay() {
    var d = Number(prefs().lockDelay);
    return isNaN(d) ? 30000 : d;
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (!hiddenAt || !isOn()) return;
    var waited = Date.now() - hiddenAt;
    hiddenAt = 0;
    var lim = lockDelay();
    if (lim < 0) return;                 /* -1 = مش بيسأل تاني في نفس الجلسة */
    if (waited >= lim) open();
  });

  /* أي محاولة من vf.js إنه يعرض قفله القديم → نعرض شاشتنا بدلًا منه */
  function watchOldLock() {
    var vf = document.getElementById("vfLock");
    if (!vf || vf.dataset.qlkWatch === "1") return;
    vf.dataset.qlkWatch = "1";
    new MutationObserver(function () {
      if (vf.classList.contains("on")) { vf.classList.remove("on"); open(); }
    }).observe(vf, { attributes: true, attributeFilter: ["class"] });
  }

  /* قفل بارد: لو مفعّل، بيسأل عند كل تشغيل */
  function boot() {
    wireRow();
    watchOldLock();
    setInterval(watchOldLock, 1500);
    setInterval(wireRow, 1500);
    if (isOn()) setTimeout(function () { open(); }, 400);
  }
  if (document.readyState === "complete") setTimeout(boot, 0);
  else window.addEventListener("load", boot);
})();
