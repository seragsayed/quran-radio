/* درس تجويد — صفحة في «المزيد»: أحكام التجويد الأساسية بشرح وأمثلة من القرآن.
   ملف مستقل: بيبني واجهته بنفسه، وبيستخدم جسر window.QR (showView / openSurah).
   النص القرآني كله من tajweed-data.js المتولّد من quran-uthmani.json — مفيش آية مكتوبة بإيد هنا. */
(function(){
"use strict";

var D = window.QRTJ || {};
var AYAT = window.QRTJ_AYAT || {};

/* ---------- الدروس ---------- */
var LESSONS = [
  {
    t: "المدود",
    sub: "إطالة الصوت بحرف المد: الألف والواو والياء",
    intro: "المد هو إطالة الصوت بحرف من حروف المد الثلاثة: الألف (بعد فتح)، والواو (بعد ضم)، والياء (بعد كسر). وبيختلف مقداره بحسب الحرف اللي بعده.",
    rules: [
      { ex: "mad-tab", n: "المد الطبيعي", m: "حركتان",
        d: "حرف المد من غير همز بعده ولا سكون، فبيمتد حركتين بس. والحركة مقدار قبض الإصبع." },
      { ex: "mad-mottasil", n: "المد المتصل", m: "٤–٥ حركات",
        d: "حرف المد والهمزة في كلمة واحدة، وحكمه الوجوب — يعني لازم يتُمد." },
      { ex: "mad-monfasil", n: "المد المنفصل", m: "٤–٥ حركات",
        d: "حرف المد في آخر الكلمة، والهمزة في أول الكلمة اللي بعدها." },
      { ex: "mad-lazim", n: "المد اللازم", m: "٦ حركات",
        d: "حرف المد بعده حرف ساكن سكونًا أصليًا في نفس الكلمة، أو حرف مشدد، فبيتُمد أطول مد." },
      { ex: "mad-ared", n: "المد العارض للسكون", m: "٢ أو ٤ أو ٦",
        d: "حرف المد قبل آخر الكلمة، وبنسكن آخرها عند الوقف، فبيجوز فيه الثلاثة أوجه." }
    ]
  },
  {
    t: "الغنة",
    sub: "صوت من الخيشوم في النون والميم",
    intro: "الغنة صوت بيخرج من الخيشوم، وهي صفة ملازمة للنون والميم. وأكمل ما تكون في النون والميم المشددتين، ومقدارها حركتان.",
    rules: [
      { ex: "ghunna-noon", n: "غنة النون المشددة", m: "حركتان",
        d: "النون المشددة بتتُنطق بغنة ظاهرة مقدار حركتين، وبتظهر في القرآن كله." },
      { ex: "ghunna-meem", n: "غنة الميم المشددة", m: "حركتان",
        d: "زيها زي النون: الميم المشددة بتتُمد غنتها حركتين، والشفتان مقفولتان." }
    ]
  },
  {
    t: "أحكام النون الساكنة والتنوين",
    sub: "إظهار · إدغام · إقلاب · إخفاء",
    intro: "النون الساكنة (اللي عليها سكون أو في آخر الكلمة) والتنوين (الضمّتين والفتحتين والكسرتين) ليهم أربعة أحكام، على حسب الحرف اللي بعدهم.",
    rules: [
      { ex: "izhar", n: "الإظهار الحلقي", m: "٦ حروف: ء هـ ع ح غ خ",
        d: "لو جاء بعد النون الساكنة أو التنوين حرف من حروف الحلق الستة، بننطق النون واضحة من غير غنة." },
      { ex: "idgham-bighunna", n: "الإدغام بغنة", m: "٤ حروف: ي ن م و",
        d: "بنُدخل النون أو التنوين في الحرف اللي بعدها، فبيبقى حرف واحد مشدد بغنة. وحروفه مجموعة في «ينمو»." },
      { ex: "idgham-bilaghunna", n: "الإدغام بغير غنة", m: "حرفان: ل ر",
        d: "زي اللي قبله، بس من غير غنة، وحرفه اللام والراء. ولو النون والحرف في كلمة واحدة (زي «الدنيا» و«بنيان») بنُظهر النون." },
      { ex: "iqlab", n: "الإقلاب", m: "حرف واحد: ب",
        d: "لو جاء بعد النون الساكنة أو التنوين باء، بنقلب النون ميمًا مخفاة بغنة حركتين — وفي المصحف مكتوبة ميم صغيرة فوق النون." },
      { ex: "ikhfa", n: "الإخفاء الحقيقي", m: "١٥ حرفًا",
        d: "بين الإظهار والإدغام: بنخفى النون أو التنوين مع بقاء الغنة حركتين. وحروفه: ص ذ ث ك ج ش ق س د ط ز ف ت ض ظ." }
    ]
  },
  {
    t: "أحكام الميم الساكنة",
    sub: "شفوي · متماثلين · إظهار",
    intro: "الميم الساكنة ليها ثلاثة أحكام، وكلها في الشفتين عشان كده بتتسمى شفوية.",
    rules: [
      { ex: "ikhfa-shafawi", n: "الإخفاء الشفوي", m: "حرف واحد: ب",
        d: "لو جاء بعد الميم الساكنة باء، بنخفى الميم بغنة حركتين من غير ما نقفل الشفتين قفل كامل." },
      { n: "الإدغام المتماثلين", m: "حرف واحد: م",
        d: "لو جاء بعد الميم الساكنة ميم، بندغمها فيها فتبقى ميم واحدة مشددة بغنة حركتين." },
      { n: "الإظهار الشفوي", m: "باقي الحروف",
        d: "لو جاء بعد الميم الساكنة أي حرف غير الباء والميم، بننطق الميم واضحة من غير غنة، ومثاله ﴿لَمْ يَلِدْ﴾ في التطبيق تحت." }
    ]
  },
  {
    t: "القلقلة",
    sub: "اضطراب الصوت في: ق ط ب ج د",
    intro: "القلقلة هي اضطراب الصوت عند النطق بالحرف الساكن من حروف «قطب جد». وبتكون صغرى لو الحرف في وسط الكلمة، وكبرى لو في آخرها وقفًا.",
    rules: [
      { ex: "qalqala-sughra", n: "القلقلة الصغرى", m: "وسط الكلمة",
        d: "الحرف الساكن في وسط الكلمة بيُقلقل قلقلة خفيفة من غير مبالغة، وبعدها الحرف اللي بعده." },
      { ex: "qalqala-kubra", n: "القلقلة الكبرى", m: "عند الوقف",
        d: "الحرف في آخر الكلمة، وبنقف عليها بالسكون، فالقلقلة بتكون أقوى وأوضح." }
    ]
  }
];

/* تطبيق عملي: سورة الإخلاص — كل آية وأحكامها */
var APPLY = [
  { k: "112:1", rules: ["﴿أَحَدٌ﴾ وقفًا: قلقلة كبرى (الدال ساكنة).", "﴿ٱللَّهُ﴾: لام الجلالة مفخمة بعد ضم."] },
  { k: "112:2", rules: ["﴿ٱلصَّمَدُ﴾ وقفًا: قلقلة كبرى (الدال ساكنة).", "﴿ٱلصَّمَدُ﴾: لام التعريف مدغمة في الصاد (حرف شمسي)."] },
  { k: "112:3", rules: ["﴿لَمْ يَلِدْ﴾: ميم ساكنة قبل الياء — إظهار شفوي.", "﴿يَلِدْ﴾ في وسط الكلام: قلقلة صغرى، وعند الوقف: كبرى.", "﴿وَلَمْ يُولَدْ﴾: إظهار شفوي، ثم قلقلة كبرى وقفًا."] },
  { k: "112:4", rules: ["﴿يَكُن لَّهُ﴾: نون ساكنة قبل اللام — إدغام بغير غنة.", "﴿كُفُوًا أَحَدٌ﴾: تنوين قبل الهمزة — إظهار حلقي.", "﴿أَحَدٌ﴾ وقفًا: قلقلة كبرى."] }
];

/* ---------- أدوات ---------- */
function el(tag, cls, html){
  var d = document.createElement(tag);
  if(cls) d.className = cls;
  if(html != null) d.innerHTML = html;
  return d;
}
function $(id){ return document.getElementById(id); }
function esc(s){
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
/* مدى الأرقام بيتعزل عشان مايتقلبش في سياق RTL */
var RANGE = /[\u0660-\u0669]+(?:\s*[–-]\s*[\u0660-\u0669]+)+/g;
function numHTML(s){
  return esc(s).replace(RANGE, function(m){ return '<bdi dir="ltr">' + m + "</bdi>"; });
}
function openAyah(s, a){
  try{ if(window.QR && QR.openSurah) QR.openSurah(s, a); }catch(e){}
}

/* ---------- ستايل ---------- */
function css(){
  if($("qrTjCss")) return;
  var s = el("style"); s.id = "qrTjCss";
  s.textContent = [
    "#view-tajweed{padding-bottom:26px}",
    ".v2-ncnt{font-size:11.5px;font-weight:600;color:var(--muted);white-space:nowrap;background:none;border:0;padding:0;margin-inline-start:auto}",
    ".tj-note{display:flex;gap:9px;align-items:flex-start;background:var(--accentsoft);border:1px solid var(--line);",
    "  border-radius:14px;padding:11px 12px;margin:0 0 14px}",
    ".tj-note svg{width:16px;height:16px;flex:0 0 auto;margin-top:2px;fill:none;stroke:var(--gold-soft);stroke-width:1.7;stroke-linecap:round}",
    ".tj-note div{font-size:12px;line-height:1.85;color:var(--muted)}",
    ".tj-sec{margin:0 0 18px}",
    ".tj-sh{display:flex;align-items:center;gap:9px;margin:0 0 4px}",
    ".tj-num{flex:0 0 auto;width:24px;height:24px;border-radius:8px;background:var(--accentsoft2);border:1px solid var(--line);",
    "  display:grid;place-items:center;font-size:11px;font-weight:700;color:var(--gold-soft);font-variant-numeric:tabular-nums}",
    ".tj-sh b{font-size:15.5px;font-weight:700;color:var(--text);line-height:1.5}",
    ".tj-ssub{font-size:11.5px;color:var(--muted2);margin:0 0 8px;padding-inline-start:33px}",
    ".tj-intro{font-size:12.5px;line-height:1.9;color:var(--muted);margin:0 0 10px;padding-inline-start:33px}",
    ".tj-rule{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line2);",
    "  border-radius:16px;padding:12px 13px;margin:0 0 10px}",
    ".tj-rh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}",
    ".tj-rh b{font-size:13.5px;font-weight:700;color:var(--gold-soft);line-height:1.5}",
    ".tj-m{flex:0 0 auto;font-size:10.5px;color:var(--muted);background:var(--fieldbg);border:1px solid var(--line);",
    "  border-radius:8px;padding:1px 7px;white-space:nowrap}",
    ".tj-rd{font-size:12.5px;line-height:1.9;color:var(--muted);margin:5px 0 0}",
    ".tj-ex{margin:10px 0 0;padding:10px 11px 9px;background:var(--fieldbg);border:1px solid var(--line);border-radius:12px}",
    ".tj-ah{font-family:'Amiri Quran','Amiri',serif;font-size:19px;line-height:2.15;color:var(--text);text-align:center;direction:rtl}",
    ".tj-hl{background:rgba(var(--accent-rgb),.26);border-bottom:2px solid var(--gold);border-radius:4px;padding:0 2px}",
    ".tj-ef{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:7px;",
    "  padding-top:7px;border-top:1px solid var(--line2)}",
    ".tj-lbl{font-family:'Amiri Quran','Amiri',serif;font-size:15px;color:var(--gold-soft);line-height:1.7}",
    ".tj-open{display:inline-flex;align-items:center;gap:5px;background:var(--accentsoft);border:1px solid var(--line);",
    "  border-radius:9px;padding:4px 9px;font:inherit;font-size:11px;color:var(--gold-soft);cursor:pointer;white-space:nowrap}",
    ".tj-open svg{width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
    ".tj-open:active{background:var(--accentsoft2)}",
    ".tj-ap{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line2);border-radius:16px;",
    "  padding:12px 13px;margin:0 0 10px}",
    ".tj-apt{font-family:'Amiri Quran','Amiri',serif;font-size:19px;line-height:2.15;color:var(--text);text-align:center;direction:rtl}",
    ".tj-apr{list-style:none;margin:9px 0 0;padding:0;display:grid;gap:5px}",
    ".tj-apr li{position:relative;font-size:12px;line-height:1.85;color:var(--muted);padding-inline-start:14px}",
    ".tj-apr li::before{content:\"\";position:absolute;inset-inline-start:2px;top:9px;width:5px;height:5px;border-radius:50%;background:var(--gold)}",
    ".tj-foot{font-size:11px;line-height:1.9;color:var(--muted2);margin:14px 2px 0}"
  ].join("\n");
  document.head.appendChild(s);
}

/* ---------- مثال: آية كاملة مع تلوين الكلمة اللي عليها الحكم ---------- */
function exampleBlock(exId){
  var x = D[exId];
  if(!x) return null;
  var box = el("div", "tj-ex");
  var ay = el("div", "tj-ah");
  ay.innerHTML = "﴿" + esc(x.text.slice(0, x.start)) +
    '<span class="tj-hl">' + esc(x.text.slice(x.start, x.end)) + "</span>" +
    esc(x.text.slice(x.end)) + "﴾";
  box.appendChild(ay);

  var foot = el("div", "tj-ef");
  foot.appendChild(el("span", "tj-lbl", esc(x.text.slice(x.start, x.end))));
  var b = el("button", "tj-open",
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h13M12 6l6 6-6 6"/></svg>' +
    "افتح في المصحف · " + esc(x.name) + " " + x.a);
  b.type = "button";
  b.addEventListener("click", function(){ openAyah(x.s, x.a); });
  foot.appendChild(b);
  box.appendChild(foot);
  return box;
}

/* ---------- بناء الصفحة ---------- */
function build(){
  css();
  if($("view-tajweed")) return;
  var anchor = $("view-adhkar") || document.querySelector(".view");
  if(!anchor) return;

  var view = el("div", "view");
  view.id = "view-tajweed";

  var head = el("div", "v2-phead");
  head.innerHTML =
    '<button class="v2-back" id="tjBack" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
    '<b>درس تجويد</b><span class="v2-ncnt">٦ أقسام</span>';
  view.appendChild(head);

  var note = el("div", "tj-note");
  note.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.2v.1M12 11v5"/></svg>' +
    '<div>التجويد هو إخراج كل حرف من مخرجه مع صفاته. تعلّمه فرض كفاية، والعمل به واجب على اللي بيقرأ. ' +
    'كل مثال هنا آية كاملة من المصحف، والكلمة اللي عليها الحكم ملوّنة — والضغط على «افتح في المصحف» بيوديك للآية نفسها.</div>';
  view.appendChild(note);

  LESSONS.forEach(function(sec, si){
    var s = el("section", "tj-sec");
    var h = el("div", "tj-sh",
      '<span class="tj-num">' + (si + 1) + "</span><b>" + esc(sec.t) + "</b>");
    s.appendChild(h);
    s.appendChild(el("div", "tj-ssub", esc(sec.sub)));
    s.appendChild(el("div", "tj-intro", esc(sec.intro)));
    sec.rules.forEach(function(r){
      var card = el("article", "tj-rule");
      card.appendChild(el("div", "tj-rh",
        "<b>" + esc(r.n) + '</b><span class="tj-m">' + numHTML(r.m) + "</span>"));
      card.appendChild(el("p", "tj-rd", esc(r.d)));
      if(r.ex){
        var ex = exampleBlock(r.ex);
        if(ex) card.appendChild(ex);
      }
      s.appendChild(card);
    });
    view.appendChild(s);
  });

  /* تطبيق عملي */
  var apSec = el("section", "tj-sec");
  apSec.appendChild(el("div", "tj-sh",
    '<span class="tj-num">' + (LESSONS.length + 1) + "</span><b>تطبيق: سورة الإخلاص</b>"));
  apSec.appendChild(el("div", "tj-ssub", "الأحكام اللي درسناها جوّه سورة قصيرة"));
  apSec.appendChild(el("div", "tj-intro", "اقرأ الآيات بالترتيب، وطبّق كل حكم مع الكلمة اللي جنبه. والضغط على الآية بيفتحها في المصحف."));
  APPLY.forEach(function(item){
    var a = AYAT[item.k];
    if(!a) return;
    var card = el("div", "tj-ap");
    var t = el("div", "tj-apt");
    t.innerHTML = "﴿" + esc(a.text) + "﴾";
    t.style.cursor = "pointer";
    t.addEventListener("click", function(){ openAyah(a.s, a.a); });
    card.appendChild(t);
    var ul = el("ul", "tj-apr");
    item.rules.forEach(function(r){ ul.appendChild(el("li", null, esc(r))); });
    card.appendChild(ul);
    var foot = el("div", "tj-ef");
    foot.appendChild(el("span", "tj-lbl", esc(a.name) + " · " + a.a));
    var b = el("button", "tj-open",
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h13M12 6l6 6-6 6"/></svg>افتح في المصحف');
    b.type = "button";
    b.addEventListener("click", function(){ openAyah(a.s, a.a); });
    foot.appendChild(b);
    card.appendChild(foot);
    apSec.appendChild(card);
  });
  view.appendChild(apSec);

  view.appendChild(el("div", "tj-foot",
    "الأمثلة كلها من نص المصحف اللي جوّه التطبيق (رواية حفص عن عاصم)، ومفيش نص قرآني مكتوب هنا بإيد."));

  anchor.parentNode.insertBefore(view, anchor.nextSibling);

  $("tjBack").addEventListener("click", function(){
    try{ if(window.QR && QR.showView) return QR.showView("more"); }catch(e){}
    var vs = document.querySelectorAll(".view");
    for(var i = 0; i < vs.length; i++) vs[i].classList.toggle("active", vs[i].id === "view-more");
    try{ window.scrollTo(0, 0); }catch(e){}
  });

  /* سطر في «المزيد» */
  var more = document.querySelector("#view-more .morelist");
  if(more && !more.querySelector("[data-qr-tajweed]")){
    var btn = el("button");
    btn.setAttribute("data-qr-tajweed", "1");
    btn.setAttribute("data-view", "tajweed");
    btn.innerHTML = 'درس تجويد<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    btn.addEventListener("click", function(){
      try{ if(window.QR && QR.showView) return QR.showView("tajweed"); }catch(e){}
    });
    var sira = more.querySelector("[data-qr-sira]");
    var stories = more.querySelector('[data-view="stories"]');
    if(sira && sira.parentNode) sira.parentNode.insertBefore(btn, sira.nextSibling);
    else if(stories && stories.parentNode) stories.parentNode.insertBefore(btn, stories.nextSibling);
    else more.appendChild(btn);
  }
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
else build();
})();
