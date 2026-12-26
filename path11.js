/* ==========================================================================
   path11.js — الحالة الفاضية لصفحة «البحث»
   --------------------------------------------------------------------------
   صفحة البحث كانت بتفضل فاضية تمامًا قبل ما المستخدم يكتب. الملف ده بيحط
   مكانها بلوك مفيد: سطر بيقول له يكتب إيه، وتحته اقتراحات جاهزة بتدوس عليها
   فتبحث على طول.

   مستقل بالكامل: مفيش أي تعديل في app.js. بيستخدم نفس الـinput ونفس نتايج
   البحث (#uniSearch / #uniResults) اللي التطبيق بيستخدمهم.
   ========================================================================== */
(function () {
  "use strict";

  var view = document.getElementById("view-search");
  var inp = document.getElementById("uniSearch");
  var host = document.getElementById("uniResults");
  if (!view || !inp || !host) return;

  /* الاقتراحات: كل واحدة بتحط كلمة البحث بتاعتها وخلاص (من غير ما تغيّر فلتر
     «الكل/سور/آيات…») عشان الفلتر ما يفضلش متعلّق بعد كده.
     • «ياسين» بتدوّر بـ«يس» — ده اسم السورة في التطبيق، والبحث حرفي.
     • «أذكار الصباح» بتدوّر بـ«أصبحنا» — أول كلمة في أذكار الصباح، لأن البحث
       بيدوّر في نص الذكر نفسه مش في عنوان القسم. */
  var SUGG = [
    { label: "الكهف", q: "الكهف" },
    { label: "ياسين", q: "يس" },
    { label: "أذكار الصباح", q: "أصبحنا" },
    { label: "الحصري", q: "الحصري" }
  ];

  var ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.4 20.4"/></svg>';

  var chips = "";
  for (var i = 0; i < SUGG.length; i++) {
    chips += '<button type="button" class="p11-chip" data-q="' + SUGG[i].q + '">' + SUGG[i].label + "</button>";
  }

  var box = document.createElement("div");
  box.className = "p11-empty";
  box.id = "p11Empty";
  box.innerHTML =
    '<div class="p11-e-ic">' + ICON + "</div>" +
    '<div class="p11-e-t">اكتب اسم سورة، آية، قارئ، ذكر أو قصة</div>' +
    '<div class="p11-e-s">أو جرّب واحدة من دول</div>' +
    '<div class="p11-e-chips">' + chips + "</div>";

  /* مكانه بين فلاتر البحث ونتايج البحث */
  if (host.parentNode === view) view.insertBefore(box, host);
  else view.appendChild(box);

  function sync() {
    var empty = !inp.value.trim();
    box.classList.toggle("on", empty);
    box.setAttribute("aria-hidden", empty ? "false" : "true");
    host.classList.toggle("p11-hidden", empty);
  }

  inp.addEventListener("input", sync);

  var clr = document.getElementById("uniClear");
  if (clr) clr.addEventListener("click", function () { setTimeout(sync, 0); });

  box.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".p11-chip") : null;
    if (!b) return;
    inp.value = b.getAttribute("data-q") || "";
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    sync();
  });

  /* ٣٢٠px: نص الـplaceholder الكامل بيتقطع جوه خانة البحث (٢١٣px في ١٩١px)،
     فبنستبدله بنسخة أقصر على الشاشات الضيقة بس، ونرجّعه زي ما كان فوق ٣٦٠. */
  var PH_FULL = inp.getAttribute("placeholder") || "";
  var PH_SHORT = "دوّر على سورة، آية، قارئ…";
  var mqNarrow = window.matchMedia ? window.matchMedia("(max-width:359px)") : null;
  function fitPlaceholder() {
    if (!PH_FULL) return;
    inp.setAttribute("placeholder", mqNarrow && mqNarrow.matches ? PH_SHORT : PH_FULL);
  }
  fitPlaceholder();
  if (mqNarrow) {
    if (mqNarrow.addEventListener) mqNarrow.addEventListener("change", fitPlaceholder);
    else if (mqNarrow.addListener) mqNarrow.addListener(fitPlaceholder);
  }

  /* الشاشة بتتفتح بـshowView اللي بيغيّر كلاس .view — بنعيد التزامن مع كل فتحة */
  if (window.MutationObserver) {
    new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ["class"] });
  }
  sync();
})();
