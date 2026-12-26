/* ============================================================================
   p25-ui.js — أدوات مشتركة لمسار ٢٥ (شيت / نسخ / أرقام / تنبيه)
   ملف مستقل: بيستخدم window.QR للتنبيه بس. مفيش أي تعديل في ملف تاني.
   ========================================================================== */
(function () {
  "use strict";
  if (window.P25UI) return;

  var QR = window.QR || {};
  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  /* الأرقام في الواجهة لاتينية دايمًا */
  function latin(s) {
    return String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
  }
  function toast(m) { try { if (QR.toast) QR.toast(m); } catch (e) { } }
  function times(n) {
    n = Number(n) || 1;
    if (n === 1) return "مرة واحدة";
    if (n === 2) return "مرتين";
    if (n <= 10) return n + " مرات";
    return n + " مرة";
  }

  /* ---------------- نسخ ---------------- */
  function legacyCopy(t) {
    try {
      var a = document.createElement("textarea");
      a.value = t;
      a.setAttribute("readonly", "");
      a.style.position = "fixed";
      a.style.top = "-1000px";
      a.style.opacity = "0";
      document.body.appendChild(a);
      a.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(a);
      return ok;
    } catch (e) { return false; }
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return legacyCopy(t); });
    }
    return Promise.resolve(legacyCopy(t));
  }

  /* ---------------- شيت عام ---------------- */
  var back = null, sheet = null, body = null, titleEl = null, onClose = null, escBound = false;
  function build() {
    if (sheet) return;
    back = mk("div", "p25-back");
    back.id = "p25Back";
    back.addEventListener("click", function () { closeSheet(); });
    sheet = mk("div", "p25-sheet");
    sheet.id = "p25Sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    var hd = mk("div", "p25-sh-hd");
    titleEl = mk("b");
    titleEl.id = "p25ShTitle";
    var x = mk("button", "p25-x", "&#10005;");
    x.type = "button";
    x.setAttribute("aria-label", "إغلاق");
    x.addEventListener("click", function () { closeSheet(); });
    hd.appendChild(titleEl);
    hd.appendChild(x);
    body = mk("div", "p25-sh-body");
    body.id = "p25ShBody";
    sheet.appendChild(hd);
    sheet.appendChild(body);
    document.body.appendChild(back);
    document.body.appendChild(sheet);
  }
  function openSheet(title, fill, afterClose) {
    build();
    titleEl.textContent = title || "";
    body.innerHTML = "";
    body.scrollTop = 0;
    onClose = afterClose || null;
    back.classList.add("on");
    sheet.classList.add("on");
    document.body.classList.add("p25-lock");
    if (!escBound) {
      escBound = true;
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && sheet && sheet.classList.contains("on")) closeSheet();
      });
    }
    try { fill(body); } catch (e) { }
    return body;
  }
  function closeSheet() {
    if (!sheet) return;
    back.classList.remove("on");
    sheet.classList.remove("on");
    document.body.classList.remove("p25-lock");
    var f = onClose; onClose = null;
    if (f) { try { f(); } catch (e) { } }
  }
  function sheetOpen() { return !!(sheet && sheet.classList.contains("on")); }

  window.P25UI = {
    $: $, mk: mk, esc: esc, latin: latin, toast: toast, times: times,
    copy: copyText, sheet: openSheet, closeSheet: closeSheet, sheetOpen: sheetOpen
  };
})();
