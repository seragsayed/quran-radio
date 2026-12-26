/* ============================================================================
   p28-qibla-ar.js — مسار ٢٨: اتجاه القبلة من الكاميرا (AR)
   ----------------------------------------------------------------------------
   ملف جديد بالكامل. مفيش أي تعديل على أي ملف موجود.

   اللي بيعمله:
   • زرار «القبلة بالكاميرا» جوّه كارت القبلة.
   • لما المستخدم يدوسه: بيطلب إذن البوصلة وإذن الكاميرا الخلفية في نفس الضغطة
     (شرط سفاري على iOS: DeviceOrientationEvent.requestPermission لازم تتنادى
     من ضغطة مستخدم — مش لوحدها).
   • الكاميرا شغالة كخلفية، وفوقها سهم بيدور مع حركة الموبايل ويشاور على القبلة.
   • مفيش دعم / إذن مرفوض / كاميرا مشغولة: الشاشة بتبقى بوصلة عادية (بدون كاميرا)
     وفيها رسالة بتقول السبب ومسار بديل شغال. مفيش شاشة فاضية ومفيش تعليق.
   • القبلة بتتحسب بحساب الدايرة العظمى (great-circle initial bearing) من إحداثيات
     المستخدم لمكة (21.4225, 39.8262) — مش تقريب مستوي.
   • مفيش تسجيل ولا حفظ لأي صورة: الستريم بيتقفل بالكامل عند الإغلاق.
   ============================================================================ */
(function () {
  "use strict";

  var KAABA = { lat: 21.4225, lon: 39.8262 };
  var EARTH_KM = 6371.0088;

  /* نفس إحداثيات قائمة المدن في app.js (CITIES) — نسخة محلية عشان الملف
     يشتغل من غير ما نلمس app.js. لو التطبيق ضاف مدينة جديدة، بتتقرا من
     النص اللي على الشاشة، ولو مش معروفة بنستخدم بني سويف ونقول إنها تقديرية. */
  var CITIES = {
    benisuef: { name: "بني سويف", lat: 29.0661, lon: 31.0994 },
    cairo:    { name: "القاهرة", lat: 30.0444, lon: 31.2357 },
    giza:     { name: "الجيزة", lat: 30.0131, lon: 31.2089 },
    alex:     { name: "الإسكندرية", lat: 31.2001, lon: 29.9187 },
    mansoura: { name: "المنصورة", lat: 31.0409, lon: 31.3785 },
    tanta:    { name: "طنطا", lat: 30.7865, lon: 31.0004 },
    minya:    { name: "المنيا", lat: 28.1099, lon: 30.7503 },
    assiut:   { name: "أسيوط", lat: 27.1809, lon: 31.1837 },
    sohag:    { name: "سوهاج", lat: 26.5591, lon: 31.6957 },
    luxor:    { name: "الأقصر", lat: 25.6872, lon: 32.6396 },
    aswan:    { name: "أسوان", lat: 24.0889, lon: 32.8998 },
    kuwait:   { name: "الكويت", lat: 29.3759, lon: 47.9774 },
    riyadh:   { name: "الرياض", lat: 24.7136, lon: 46.6753 },
    jeddah:   { name: "جدة", lat: 21.4858, lon: 39.1925 },
    makkah:   { name: "مكة المكرمة", lat: 21.4225, lon: 39.8262 },
    madinah:  { name: "المدينة المنورة", lat: 24.5247, lon: 39.5692 },
    dubai:    { name: "دبي", lat: 25.2048, lon: 55.2708 },
    doha:     { name: "الدوحة", lat: 25.2854, lon: 51.5310 }
  };

  /* ---------------- أدوات ---------------- */
  function $(id) { return document.getElementById(id); }
  function norm(d) { d = Number(d) % 360; return d < 0 ? d + 360 : d; }
  function short(a, b) { return ((b - a + 540) % 360) - 180; }
  function fmtDeg(v) { return (Math.round(norm(v)) % 360) + "°"; }  /* أرقام لاتينية */
  function isNum(v) { return typeof v === "number" && isFinite(v); }

  /* القبلة: الانحراف الابتدائي على سطح الكرة */
  function qiblaBearing(lat, lon) {
    var toRad = Math.PI / 180, toDeg = 180 / Math.PI;
    var p1 = lat * toRad, p2 = KAABA.lat * toRad;
    var dl = (KAABA.lon - lon) * toRad;
    var y = Math.sin(dl) * Math.cos(p2);
    var x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return norm(Math.atan2(y, x) * toDeg);
  }
  /* المسافة على الكرة (هافرساين) */
  function distanceKm(lat, lon) {
    var toRad = Math.PI / 180;
    var dp = (KAABA.lat - lat) * toRad, dl = (KAABA.lon - lon) * toRad;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) +
            Math.cos(lat * toRad) * Math.cos(KAABA.lat * toRad) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * EARTH_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /* ---------------- حالة ---------------- */
  var st = {
    built: false,
    open: false,
    mode: "plain",        /* camera | plain */
    reason: "idle",       /* idle | denied | unsupported | nocamera | busy | noheading */
    camReady: false,
    oriReady: false,
    heading: null,
    place: null,
    approx: true,
    qibla: null,
    dist: null,
    stream: null,
    listening: false,
    gotHeading: false,
    aligned: false,
    watchdog: null,
    watchdog2: null
  };

  /* ---------------- قراءة موقع المستخدم من التطبيق ----------------
     app.js بيفتح جسر window.QR؛ بنقرا منه المدينة المختارة. مفيش أي طلب
     موقع هنا — الطلب بيحصل بس لو المستخدم داس «استخدم موقعي». */
  function appCity() {
    var id = null, shownName = "";
    try {
      if (window.QR && typeof window.QR.state === "function") {
        var s = window.QR.state();
        if (s && s.S && s.S.settings) id = s.S.settings.city;
      }
    } catch (e) { /* الجسر مش موجود؟ مفيش مشكلة */ }
    var el = $("qiblaFrom");
    if (el && el.textContent) shownName = el.textContent.replace(/[—\s]+/g, " ").trim();

    var c = id && CITIES[id] ? CITIES[id] : null;
    if (!c && shownName) {
      for (var k in CITIES) {
        if (Object.prototype.hasOwnProperty.call(CITIES, k) && CITIES[k].name === shownName) { c = CITIES[k]; break; }
      }
    }
    if (!c) {
      c = CITIES.benisuef;
      return { name: c.name, lat: c.lat, lon: c.lon, approx: true, guessed: true };
    }
    return { name: c.name, lat: c.lat, lon: c.lon, approx: true, guessed: false };
  }

  function setPlace(p) {
    st.place = p.name;
    st.approx = !!p.approx;
    st.qibla = qiblaBearing(p.lat, p.lon);
    st.dist = distanceKm(p.lat, p.lon);
  }

  /* ---------------- بناء الواجهة (مرة واحدة) ---------------- */
  function build() {
    if (st.built) return;
    var card = null;
    var anchor = $("compassBtn");
    if (anchor && anchor.parentNode) card = anchor.parentNode;
    if (!card || !$("view-qibla")) return;

    /* زرار الدخول جوّه كارت القبلة */
    var entry = document.createElement("div");
    entry.className = "p28-entry";
    entry.innerHTML =
      '<button type="button" class="p28-open" id="p28Open">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.4h3.1L9 6h6l1.9 2.4H20a1.6 1.6 0 0 1 1.6 1.6v8A1.6 1.6 0 0 1 20 19.6H4A1.6 1.6 0 0 1 2.4 18v-8A1.6 1.6 0 0 1 4 8.4Z"/><circle cx="12" cy="13.6" r="3.3"/></svg>' +
        '<span>القبلة بالكاميرا</span>' +
      '</button>' +
      '<div class="p28-note">الكاميرا الخلفية وفوقها سهم بيشاور على القبلة. لو الكاميرا أو البوصلة مش متاحة، بتفتح بوصلة عادية.</div>';
    card.appendChild(entry);

    /* الشاشة الكاملة */
    var wrap = document.createElement("div");
    wrap.className = "p28-wrap";
    wrap.id = "p28Wrap";
    wrap.setAttribute("dir", "rtl");
    wrap.innerHTML =
      '<div class="p28-stage">' +
        '<video class="p28-video" id="p28Video" playsinline muted autoplay></video>' +
        '<div class="p28-plainbg" id="p28PlainBg"></div>' +

        '<div class="p28-top">' +
          '<div class="p28-title" id="p28Title">القبلة بالكاميرا</div>' +
          '<button type="button" class="p28-x" id="p28Close" aria-label="إغلاق">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
          '</button>' +
        '</div>' +

        '<div class="p28-reticle" id="p28Reticle">' +
          '<div class="p28-arrow" id="p28Arrow">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6 19.2 20 12 15.4 4.8 20Z"/></svg>' +
          '</div>' +
          '<div class="p28-dial" id="p28Dial">' +
            '<div class="p28-rose" id="p28Rose">' +
              '<span class="p28-rose-n">N</span><span class="p28-rose-e">E</span>' +
              '<span class="p28-rose-s">S</span><span class="p28-rose-w">W</span>' +
            '</div>' +
            '<div class="p28-needle" id="p28Needle">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6 19.2 20 12 15.4 4.8 20Z"/></svg>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="p28-panel" id="p28Panel">' +
          '<div class="p28-grid">' +
            '<div class="p28-cell"><span class="p28-k">اتجاه القبلة</span><b class="p28-v" id="p28Qibla">—</b></div>' +
            '<div class="p28-cell"><span class="p28-k">اتجاه الموبايل</span><b class="p28-v" id="p28Head">—</b></div>' +
          '</div>' +
          '<div class="p28-where" id="p28Where">—</div>' +
          '<div class="p28-status" id="p28Status" role="status" aria-live="polite">—</div>' +
          '<div class="p28-actions">' +
            '<button type="button" class="p28-btn" id="p28Cam">تشغيل الكاميرا</button>' +
            '<button type="button" class="p28-btn ghost" id="p28Loc">استخدم موقعي</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);

    st.built = true;

    $("p28Open").addEventListener("click", openAll);
    $("p28Close").addEventListener("click", closeAll);
    $("p28Cam").addEventListener("click", function () { retryCamera(); });
    $("p28Loc").addEventListener("click", useMyLocation);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && st.open) closeAll();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden" && st.open) stopCamera("hidden");
    });
  }

  /* ---------------- الإذونات ---------------- */
  function hasOrientationAPI() {
    return typeof window.DeviceOrientationEvent !== "undefined" && window.DeviceOrientationEvent !== null;
  }

  /* لازم تتنادى جوّه ضغطة المستخدم على iOS */
  function askOrientation() {
    if (!hasOrientationAPI()) return Promise.resolve("unsupported");
    var DOE = window.DeviceOrientationEvent;
    if (typeof DOE.requestPermission === "function") {
      try {
        return Promise.resolve(DOE.requestPermission()).then(function (r) {
          return r === "granted" ? "granted" : "denied";
        }).catch(function () { return "denied"; });
      } catch (e) { return Promise.resolve("denied"); }
    }
    return Promise.resolve("granted");
  }

  function screenAngle() {
    var a = 0;
    try {
      if (window.screen && window.screen.orientation && isNum(window.screen.orientation.angle)) a = window.screen.orientation.angle;
      else if (isNum(window.orientation)) a = window.orientation;
    } catch (e) { a = 0; }
    return norm(a) % 360;
  }

  function readHeading(e) {
    if (!e) return null;
    /* iOS: زاوية بوصلة حقيقية جاهزة (بتعوّض وضع الشاشة) */
    if (isNum(e.webkitCompassHeading)) return norm(e.webkitCompassHeading);
    /* أندرويد: لازم الحدث المطلق */
    if (e.absolute === true && isNum(e.alpha)) return norm(360 - e.alpha + screenAngle());
    return null;
  }

  function onOrientation(e) {
    var h = readHeading(e);
    if (h === null) return;
    st.gotHeading = true;
    st.oriReady = true;
    if (st.heading === null) st.heading = h;
    else {
      var d = short(st.heading, h);
      st.heading = norm(st.heading + d * 0.28);   /* تنعيم دايرة كاملة */
    }
    render();
  }

  function startListening() {
    if (st.listening) return;
    st.listening = true;
    window.addEventListener("deviceorientationabsolute", onOrientation, true);
    window.addEventListener("deviceorientation", onOrientation, true);
  }

  function stopListening() {
    if (!st.listening) return;
    st.listening = false;
    window.removeEventListener("deviceorientationabsolute", onOrientation, true);
    window.removeEventListener("deviceorientation", onOrientation, true);
  }

  /* ---------------- الكاميرا ---------------- */
  function camReason(err) {
    var n = (err && err.name) || "";
    if (n === "NotAllowedError" || n === "SecurityError" || n === "PermissionDeniedError") return "denied";
    if (n === "NotFoundError" || n === "DevicesNotFoundError" || n === "OverconstrainedError") return "nocamera";
    if (n === "NotReadableError" || n === "TrackStartError" || n === "AbortError") return "busy";
    return "error";
  }

  function attachStream(stream) {
    var v = $("p28Video");
    if (!v) { stopTracks(stream); return; }
    stopTracks(st.stream);
    st.stream = stream;
    try {
      v.muted = true;
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.setAttribute("autoplay", "");
      v.srcObject = stream;
      var p = v.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) { /* مشكلة في التشغيل؟ الشاشة البديلة شغالة */ }
    st.camReady = true;
  }

  function stopTracks(stream) {
    if (!stream) return;
    try {
      var tracks = stream.getTracks ? stream.getTracks() : [];
      for (var i = 0; i < tracks.length; i++) { try { tracks[i].stop(); } catch (e) {} }
    } catch (e) {}
  }

  function startCamera() {
    var md = navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== "function") return Promise.resolve({ ok: false, reason: "unsupported" });
    var want = { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } } };
    return Promise.resolve(md.getUserMedia(want)).then(function (stream) {
      attachStream(stream);
      return { ok: true };
    }).catch(function (err) {
      var r = camReason(err);
      if (r === "nocamera" || r === "error") {
        return Promise.resolve(md.getUserMedia({ audio: false, video: true })).then(function (stream) {
          attachStream(stream);
          return { ok: true };
        }).catch(function (e2) { return { ok: false, reason: camReason(e2) }; });
      }
      return { ok: false, reason: r };
    });
  }

  function stopCamera(why) {
    stopTracks(st.stream);
    st.stream = null;
    st.camReady = false;
    var v = $("p28Video");
    if (v) { try { v.pause(); v.srcObject = null; } catch (e) {} }
    if (why === "hidden") {
      st.mode = "plain";
      st.reason = "hidden";
      render();
    }
  }

  /* ---------------- الدورة الكاملة ---------------- */
  function openAll() {
    build();
    if (!st.built) return;
    var wrap = $("p28Wrap");
    if (!wrap) return;

    setPlace(appCity());
    st.open = true;
    st.heading = null;
    st.gotHeading = false;
    st.oriReady = false;
    st.camReady = false;
    st.mode = "plain";
    st.reason = "idle";
    wrap.classList.add("show");
    document.documentElement.classList.add("p28-lock");
    $("p28Open").setAttribute("aria-expanded", "true");
    render();

    /* الطلبين بيتنادوا هنا جوّه الضغطة نفسها (شرط iOS) */
    var pOri = askOrientation();
    var pCam = startCamera();

    /* الكاميرا لو اتأخرت أكتر من 7 ثواني: بنكمل ببوصلة عادية بدل ما نعلّق */
    var camSettled = false;
    var camTimer = setTimeout(function () {
      if (!st.open || camSettled) return;
      camSettled = true;
      st.mode = "plain";
      st.reason = "camslow";
      stopCamera();
      render();
    }, 7000);

    pOri.then(function (oriRes) {
      var oriOk = oriRes === "granted";
      if (!st.open) { stopCamera(); return; }
      if (oriOk) {
        /* البوصلة جاهزة: بنعرضها فورًا، والكاميرا بتلحق */
        startListening();
        armWatchdog();
        st.mode = "plain";
        st.reason = "camwait";
      } else {
        st.mode = "plain";
        st.reason = oriRes === "denied" ? "ori-denied" : "ori-unsupported";
      }
      render();

      return pCam.then(function (camRes) {
        camSettled = true;
        clearTimeout(camTimer);
        if (!st.open) { stopTracks(st.stream); st.stream = null; return; }
        var camOk = !!(camRes && camRes.ok);
        if (oriOk && camOk) {
          st.mode = "camera";
          st.reason = "ok";
        } else {
          st.mode = "plain";
          st.reason = oriOk ? ((camRes && camRes.reason) || "error")
                            : (oriRes === "denied" ? "ori-denied" : "ori-unsupported");
          stopCamera();
        }
        render();
      });
    }).catch(function () {
      camSettled = true;
      clearTimeout(camTimer);
      st.mode = "plain";
      st.reason = "error";
      render();
    });
  }

  function retryCamera() {
    if (!st.open) return;
    $("p28Status").textContent = "بفتح الكاميرا…";
    var p = startCamera();
    p.then(function (r) {
      if (!st.open) return;
      if (r.ok && st.gotHeading) { st.mode = "camera"; st.reason = "ok"; }
      else if (r.ok) { st.mode = "plain"; st.reason = "noheading"; stopCamera(); }
      else { st.mode = "plain"; st.reason = r.reason || "error"; }
      render();
    });
  }

  function useMyLocation() {
    if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== "function") {
      setStatus("المتصفح مش بيدعم تحديد الموقع — القبلة محسوبة من المدينة المختارة.");
      return;
    }
    setStatus("بجيب موقعك…");
    navigator.geolocation.getCurrentPosition(function (pos) {
      if (!st.open) return;
      var c = pos && pos.coords;
      if (!c || !isNum(c.latitude) || !isNum(c.longitude)) { render(); return; }
      st.place = "موقعك الحالي";
      st.approx = false;
      st.qibla = qiblaBearing(c.latitude, c.longitude);
      st.dist = distanceKm(c.latitude, c.longitude);
      render();
    }, function () {
      if (!st.open) return;
      st.approx = true;
      render("مرفوض إذن الموقع — القبلة من المدينة المختارة، تقديرية.");
    }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
  }

  function armWatchdog() {
    clearTimeout(st.watchdog); clearTimeout(st.watchdog2);
    st.watchdog = setTimeout(function () {
      if (!st.open || st.gotHeading) return;
      setStatus("بستنى إشارة البوصلة… لو ما وصلتش، هنزل للبوصلة العادية.");
    }, 1800);
    st.watchdog2 = setTimeout(function () {
      if (!st.open || st.gotHeading) return;
      st.reason = "noheading";
      st.mode = "plain";
      stopCamera();
      render();
    }, 4500);
  }

  function closeAll() {
    st.open = false;
    clearTimeout(st.watchdog); clearTimeout(st.watchdog2);
    stopListening();
    stopCamera();
    var wrap = $("p28Wrap");
    if (wrap) wrap.classList.remove("show");
    document.documentElement.classList.remove("p28-lock");
    var ob = $("p28Open");
    if (ob) ob.setAttribute("aria-expanded", "false");
  }

  /* ---------------- الرسم ---------------- */
  function setStatus(msg) {
    var el = $("p28Status");
    if (el) el.textContent = msg;
  }

  function render(override) {
    var wrap = $("p28Wrap");
    if (!wrap) return;
    var isCam = st.mode === "camera" && st.camReady;

    wrap.classList.toggle("p28-cam", isCam);
    wrap.classList.toggle("p28-plain", !isCam);

    var off = st.heading === null || st.qibla === null ? null : short(st.heading, st.qibla);
    var aligned = off !== null && Math.abs(off) <= 3;
    st.aligned = aligned;
    wrap.classList.toggle("p28-aligned", aligned);

    /* السهم: بيتحرك مع الموبايل. البوصلة العادية: وردة بتلف عكس الاتجاه + إبرة ثابتة على القبلة */
    var arrow = $("p28Arrow");
    if (arrow) {
      var rot = st.qibla === null ? 0 : (st.heading === null ? 0 : norm(st.qibla - st.heading));
      arrow.style.transform = "rotate(" + rot.toFixed(1) + "deg)";
    }
    /* البوصلة العادية: الوردة ثابتة (الشمال لفوق) والإبرة بتشاور على القبلة من الشمال،
       عشان الحروف تفضل مقروءة. التعليمات فوق بتقول للمستخدم يلف الموبايل قد إيه. */
    var needle = $("p28Needle");
    if (needle) needle.style.transform = "rotate(" + (st.qibla === null ? 0 : st.qibla).toFixed(1) + "deg)";

    var qEl = $("p28Qibla");
    if (qEl) qEl.textContent = st.qibla === null ? "—" : fmtDeg(st.qibla);
    var hEl = $("p28Head");
    if (hEl) hEl.textContent = st.heading === null ? "—" : fmtDeg(st.heading);

    var wEl = $("p28Where");
    if (wEl) {
      var txt = (st.place || "—");
      if (st.approx) txt += " · تقديري";
      if (isNum(st.dist)) txt += " · " + Math.round(st.dist).toLocaleString("en-US") + " كم لمكة";
      wEl.textContent = txt;
    }

    var tEl = $("p28Title");
    if (tEl) tEl.textContent = isCam ? "القبلة بالكاميرا" : "القبلة — بوصلة";

    /* الزرارين */
    var camBtn = $("p28Cam");
    if (camBtn) {
      var showCamBtn = !isCam && (st.reason === "denied" || st.reason === "busy" || st.reason === "error" ||
                                  st.reason === "hidden" || st.reason === "nocamera" || st.reason === "noheading" ||
                                  st.reason === "camslow");
      camBtn.style.display = showCamBtn ? "" : "none";
      camBtn.textContent = st.reason === "hidden" ? "رجّع الكاميرا" : "تشغيل الكاميرا";
    }

    /* الرسالة */
    var msg;
    if (override) msg = override;
    else if (isCam) {
      msg = aligned ? "أنت في اتجاه القبلة ✓" :
        (st.heading === null ? "بستنى إشارة البوصلة…" : "لفّ الموبايل لحد ما السهم يبقى لفوق");
    } else {
      var head = st.heading === null
        ? "القبلة على " + (st.qibla === null ? "—" : fmtDeg(st.qibla)) + " من الشمال — استخدم بوصلة عادية بالرقم ده."
        : (aligned ? "أنت في اتجاه القبلة ✓" : "لفّ الموبايل " + (short(st.heading, st.qibla) > 0 ? "يمين" : "شمال") +
           " " + fmtDeg(Math.abs(short(st.heading, st.qibla))));
      switch (st.reason) {
        case "ori-denied":
          msg = "إذن البوصلة مرفوض، فالكاميرا مقفولة. القبلة على " + fmtDeg(st.qibla || 0) +
                " من الشمال — تقدر تسمح بالبوصلة من إعدادات سفاري وتجرّب تاني."; break;
        case "ori-unsupported":
          msg = "المتصفح ده مش فيه بوصلة. القبلة على " + fmtDeg(st.qibla || 0) + " من الشمال — استخدم بوصلة عادية."; break;
        case "noheading":
          msg = "الجهاز مش بيبعت اتجاه بوصلة حقيقي، فالكاميرا مقفولة. القبلة على " + fmtDeg(st.qibla || 0) + " من الشمال."; break;
        case "denied":
          msg = "إذن الكاميرا مرفوض — دي بوصلة عادية. " + head; break;
        case "unsupported":
          msg = "المتصفح مش بيدعم الكاميرا هنا — دي بوصلة عادية. " + head; break;
        case "nocamera":
          msg = "مفيش كاميرا متاحة على الجهاز — دي بوصلة عادية. " + head; break;
        case "busy":
          msg = "الكاميرا مشغولة بتطبيق تاني — دي بوصلة عادية. " + head; break;
        case "camwait":
          msg = "البوصلة شغالة — بفتح الكاميرا…"; break;
        case "camslow":
          msg = "الكاميرا اتأخرت — دي بوصلة عادية. دوس «تشغيل الكاميرا» تاني. " + head; break;
        case "hidden":
          msg = "الكاميرا اتقفلت لما التطبيق راح للخلفية. دوس «رجّع الكاميرا»."; break;
        case "idle":
          msg = "بجهز…"; break;
        default:
          msg = head;
      }
    }
    setStatus(msg);
  }

  /* ---------------- التشغيل ---------------- */
  function boot() { build(); render(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  /* بعض الصفحات بتفتح القبلة بعد التحميل — بنبني تاني لو الكارت لسه مش موجود */
  window.addEventListener("load", function () { build(); });

  /* واجهة صغيرة للاختبار والتشخيص */
  window.P28 = {
    open: function () { openAll(); },
    close: function () { closeAll(); },
    state: function () {
      return { open: st.open, mode: st.mode, reason: st.reason, heading: st.heading,
               qibla: st.qibla, place: st.place, approx: st.approx, camReady: st.camReady,
               aligned: st.aligned, listening: st.listening, stream: !!st.stream };
    },
    bearing: qiblaBearing,
    distance: distanceKm
  };
})();
