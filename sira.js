/* سيرة النبي ﷺ — صفحة في «المزيد»: سبع مراحل بالترتيب الزمني.
   ملف مستقل: بيبني واجهته بنفسه، وبيستخدم جسر window.QR بس (showView / openSurah).
   المحتوى من كتب السيرة المعتمدة (سيرة ابن هشام، زاد المعاد، الرحيق المختوم)،
   والتواريخ على المشهور عند أهل السيرة. */
(function(){
"use strict";

/* آيتان مكتوبتان حرفيًا من quran-uthmani.json (٩٦:١ و٧٤:١) — للعرض جوّه الصفحة */
var AY_IQRA = { s: 96, a: 1, name: "العلق", text: "ٱقْرَأْ بِٱسْمِ رَبِّكَ ٱلَّذِى خَلَقَ" };
var AY_MUDDATHIR = { s: 74, a: 1, name: "المدثر", text: "يَٰٓأَيُّهَا ٱلْمُدَّثِّرُ" };

/* ---------- المراحل ---------- */
var PHASES = [
  {
    t: "قبل البعثة",
    d: "ق.هـ ٥٣ – ١٣ · ٥٧٠ – ٦١٠م",
    sum: "وُلد ﷺ بمكة عام الفيل، ونشأ يتيمًا: مات أبوه قبل مولده، وأمه وهو ابن ست سنين، فكفله جده عبد المطلب ثم عمه أبو طالب. وشبّ بين قريش معروفًا بالصدق والأمانة حتى لقبوه «الأمين»، واشتغل بالتجارة، وتزوج خديجة بنت خويلد وهو ابن خمس وعشرين سنة.",
    ev: [
      ["٥٧٠م · عام الفيل", "مولده ﷺ بمكة، بعد وفاة أبيه عبد الله بن عبد المطلب."],
      ["٥٧٦م", "وفاة أمه آمنة بنت وهب بالأبواء وهو ابن ست سنين، فكفله جده عبد المطلب، ثم عمه أبو طالب."],
      ["٥٩٥م", "زواجه بخديجة بنت خويلد رضي الله عنها، وعمره خمس وعشرون سنة."],
      ["٦٠٥م", "مشاركته قريشًا في بناء الكعبة، وحكمه في وضع الحجر الأسود، وعمره خمس وثلاثون سنة."]
    ]
  },
  {
    t: "البعثة",
    d: "ق.هـ ١٣ · ٦١٠م",
    sum: "في الأربعين من عمره نزل عليه الوحي في غار حراء، فرجع يرجف فؤاده إلى خديجة رضي الله عنها، فثبّتته وذهبت به إلى ورقة بن نوفل. ثم نزلت ﴿يَٰٓأَيُّهَا ٱلْمُدَّثِّرُ﴾ فبدأت الدعوة، ودعا سرًّا ثلاث سنين.",
    ev: [
      ["ق.هـ ١٣", ["نزول الوحي في غار حراء وهو ابن أربعين سنة، وأول ما نزل: ", AY_IQRA]],
      ["ق.هـ ١٣", "تصديق خديجة رضي الله عنها، وذهابهما إلى ورقة بن نوفل."],
      ["ق.هـ ١٣", ["نزول ", AY_MUDDATHIR, " وبدء الدعوة."]],
      ["ق.هـ ١٣ – ١٠", "الدعوة سرًّا ثلاث سنين، وأول من أسلم: خديجة، وأبو بكر، وعلي، وزيد بن حارثة."]
    ]
  },
  {
    t: "الدعوة في مكة",
    d: "ق.هـ ١٠ – ١ · ٦١٠ – ٦٢٢م",
    sum: "جهر بالدعوة بعد ثلاث سنين، فاشتد أذى قريش على المسلمين، وصبر ﷺ وأصحابه، وأذن لمن استطاع بالهجرة إلى الحبشة، وحُصر بنو هاشم في شعب أبي طالب، ثم توفيت خديجة وعمه أبو طالب في عام واحد، وأُسري به إلى المسجد الأقصى وعُرج به إلى السماء، ثم بايعته الأنصار في العقبة.",
    ev: [
      ["ق.هـ ١٠", "الجهر بالدعوة، وبدء أذى قريش للمسلمين وتعذيب المستضعفين منهم."],
      ["ق.هـ ٨", "الهجرة الأولى إلى الحبشة إلى النجاشي، ثم هجرة ثانية."],
      ["ق.هـ ٦ – ٣", "حصار بني هاشم في شعب أبي طالب ثلاث سنين."],
      ["ق.هـ ٣", "«عام الحزن»: وفاة أبي طالب وخديجة رضي الله عنها."],
      ["ق.هـ ٢", "الإسراء إلى المسجد الأقصى، والمعراج إلى السماء."],
      ["ق.هـ ٢ و١", "بيعتا العقبة الأولى والثانية مع الأنصار من أهل المدينة."]
    ]
  },
  {
    t: "الهجرة",
    d: "السنة ١هـ · ٦٢٢م",
    sum: "بعد بيعة العقبة الثانية أذن الله للمسلمين بالهجرة إلى المدينة، وتآمرت قريش على قتله، فخرج ﷺ مع أبي بكر واختفيا في غار ثور، ثم وصلا قباء فبنى أول مسجد في الإسلام، ودخل المدينة، وبنى المسجد النبوي، وآخى بين المهاجرين والأنصار، وكتب صحيفة المدينة.",
    ev: [
      ["١هـ", "الإذن بالهجرة، ومبيت علي بن أبي طالب رضي الله عنه في فراشه ﷺ ليلة خروجه."],
      ["١هـ", "الهجرة مع أبي بكر الصديق رضي الله عنه، والاختفاء في غار ثور ثلاث ليالٍ."],
      ["١٢ ربيع الأول ١هـ", "نزوله بقباء وبناء أول مسجد في الإسلام، ثم دخوله المدينة."],
      ["١هـ", "بناء المسجد النبوي، والمؤاخاة بين المهاجرين والأنصار، وكتابة صحيفة المدينة."]
    ]
  },
  {
    t: "المدينة",
    d: "السنة ١ – ٨هـ",
    sum: "قامت في المدينة أول دولة للمسلمين، وفُرض فيها الصيام والزكاة، وحُوّلت القبلة إلى الكعبة، وتوالت الغزوات بين المسلمين وقريش، وانتهت بصلح الحديبية الذي فتح الطريق إلى فتح مكة.",
    ev: [
      ["٢هـ", "تحويل القبلة إلى الكعبة، وفرض صيام رمضان وزكاة الفطر."],
      ["١٧ رمضان ٢هـ", "غزوة بدر الكبرى، وأول معركة فاصلة بين الحق والباطل."],
      ["شوال ٣هـ", "غزوة أُحد."],
      ["ذو القعدة ٥هـ", "غزوة الخندق (الأحزاب) وحصار المدينة."],
      ["ذو القعدة ٦هـ", "صلح الحديبية وبيعة الرضوان."],
      ["٧هـ", "فتح خيبر، وعمرة القضاء."],
      ["٦ – ٧هـ", "مراسلة الملوك والأمراء ودعوتهم إلى الإسلام."],
      ["٨هـ", "غزوة مؤتة."]
    ]
  },
  {
    t: "الفتح",
    d: "السنة ٨ – ٩هـ · ٦٣٠م",
    sum: "دخل ﷺ مكة فاتحًا في رمضان سنة ٨هـ، وعفا عن أهلها، وطهّر المسجد الحرام من الأصنام، ثم كانت حنين وحصار الطائف، وتوالت وفود العرب على المدينة فدخل الناس في دين الله أفواجًا.",
    ev: [
      ["رمضان ٨هـ", "فتح مكة، ودخوله المسجد الحرام، وتحطيم الأصنام، والعفو عن أهل مكة."],
      ["شوال ٨هـ", "غزوة حنين وحصار الطائف."],
      ["٩هـ", "غزوة تبوك، ثم «عام الوفود» ودخول القبائل في الإسلام."],
      ["٩هـ", "حجّ أبي بكر الصديق رضي الله عنه بالناس."]
    ]
  },
  {
    t: "الوداع",
    d: "السنة ١٠ – ١١هـ · ٦٣٢م",
    sum: "حجّ ﷺ حجة الوداع سنة ١٠هـ، وخطب في الناس خطبة عرفة، ثم مرض وتوفي في ربيع الأول سنة ١١هـ وعمره ثلاث وستون سنة، ودُفن في حجرة عائشة رضي الله عنها، وبها انتهت مرحلة النبوة.",
    ev: [
      ["ذو الحجة ١٠هـ", "حجة الوداع، وخطبة عرفة، وتقرير أصول الدين وأحكامه في خطبته."],
      ["ذو الحجة ١٠هـ", ["نزول ", { s: 5, a: 3, name: "المائدة" }, " في حجة الوداع."]],
      ["صفر ١١هـ", "مرضه ﷺ، وأمره أبا بكر رضي الله عنه بالصلاة بالناس."],
      ["١٢ ربيع الأول ١١هـ", "وفاته ﷺ وعمره ثلاث وستون سنة، ودفنه في حجرة عائشة رضي الله عنها."]
    ]
  }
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
/* الأرقام العربية-الهندية في سياق RTL بتتقلب لو بينها شرطة أو فاصلة —
   عشان كده كل مدى أرقام بيتعزل في <bdi dir="ltr"> ويفضل بترتيبه الصح */
var RANGE = /[\u0660-\u0669]+(?:\s*[–-]\s*[\u0660-\u0669]+)+/g;
function dateHTML(s){
  return esc(s).replace(RANGE, function(m){ return '<bdi dir="ltr">' + m + "</bdi>"; });
}

/* ---------- ستايل ---------- */
function css(){
  if($("qrSiraCss")) return;
  var s = el("style"); s.id = "qrSiraCss";
  s.textContent = [
    "#view-sira{padding-bottom:26px}",
    ".v2-ncnt{font-size:11.5px;font-weight:600;color:var(--muted);white-space:nowrap;background:none;border:0;padding:0;margin-inline-start:auto}",
    ".si-note{display:flex;gap:9px;align-items:flex-start;background:var(--accentsoft);border:1px solid var(--line);",
    "  border-radius:14px;padding:11px 12px;margin:0 0 12px}",
    ".si-note svg{width:16px;height:16px;flex:0 0 auto;margin-top:2px;fill:none;stroke:var(--gold-soft);stroke-width:1.7;stroke-linecap:round}",
    ".si-note div{font-size:12px;line-height:1.85;color:var(--muted)}",
    ".si-jump{display:flex;gap:7px;overflow-x:auto;padding:0 0 10px;margin:0 0 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch}",
    ".si-jump::-webkit-scrollbar{display:none}",
    ".si-jump button{flex:0 0 auto;background:var(--fieldbg);border:1px solid var(--line);color:var(--muted);",
    "  font:inherit;font-size:11.5px;padding:5px 11px;border-radius:20px;cursor:pointer;white-space:nowrap}",
    ".si-jump button.on{background:var(--accentsoft2);border-color:var(--gold);color:var(--gold-soft)}",
    ".si-tl{position:relative;padding-inline-start:24px}",
    ".si-tl::before{content:\"\";position:absolute;inset-inline-start:5px;top:8px;bottom:10px;width:2px;",
    "  background:linear-gradient(180deg,var(--gold),rgba(var(--accent-rgb),.12));border-radius:2px}",
    ".si-ph{position:relative;margin:0 0 13px;scroll-margin-top:14px}",
    ".si-ph::before{content:\"\";position:absolute;inset-inline-start:-23px;top:17px;width:11px;height:11px;border-radius:50%;",
    "  background:var(--gold);box-shadow:0 0 0 4px var(--bg)}",
    ".si-card{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line2);border-radius:16px;padding:13px 14px}",
    ".si-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}",
    ".si-h b{font-size:15.5px;font-weight:700;color:var(--text);line-height:1.5}",
    ".si-d{font-size:12px;line-height:1.7;color:var(--gold-soft);background:var(--accentsoft);border:1px solid var(--line);",
    "  border-radius:8px;padding:2px 8px;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".si-sum{font-size:12.5px;line-height:1.95;color:var(--muted);margin:7px 0 0}",
    ".si-evs{list-style:none;margin:11px 0 0;padding:0;display:grid;gap:8px}",
    ".si-evs li{display:flex;gap:8px;align-items:flex-start}",
    ".si-y{flex:0 0 auto;font-size:11px;line-height:1.7;color:var(--gold-soft);background:var(--accentsoft2);",
    "  border:1px solid var(--line);border-radius:7px;padding:1px 6px;white-space:nowrap;font-variant-numeric:tabular-nums;margin-top:2px}",
    ".si-tx{font-size:12.5px;line-height:1.85;color:var(--text);min-width:0}",
    ".si-ay{display:inline-flex;align-items:center;gap:5px;background:var(--fieldbg);border:1px solid var(--line);",
    "  border-radius:8px;padding:1px 7px;margin:2px 1px;font:inherit;font-size:11.5px;color:var(--gold-soft);cursor:pointer;vertical-align:baseline}",
    ".si-ay .qt{font-family:'Amiri Quran','Amiri',serif;font-size:13.5px;line-height:1.9}",
    ".si-ay .rf{font-size:10px;color:var(--muted2)}",
    ".si-ay:active{background:var(--accentsoft2)}",
    ".si-foot{font-size:11px;line-height:1.9;color:var(--muted2);margin:14px 2px 0}"
  ].join("\n");
  document.head.appendChild(s);
}

/* ---------- آية قابلة للفتح في المصحف ---------- */
function ayahChip(s, a, name, quote){
  var b = el("button", "si-ay");
  b.type = "button";
  b.setAttribute("aria-label", "افتح " + name + " الآية " + a + " في المصحف");
  b.innerHTML = (quote ? '<span class="qt">﴿' + esc(quote) + '﴾</span>' : "") +
    '<span class="rf">' + esc(name) + ": " + a + "</span>";
  b.addEventListener("click", function(){
    try{
      if(window.QR && QR.openSurah) QR.openSurah(s, a);
    }catch(e){}
  });
  return b;
}

/* النص بيتبني كأجزاء: النص العادي نص، والآية زر بيفتح المصحف */
function richText(parts){
  var wrap = el("span");
  parts.forEach(function(p){
    if(typeof p === "string") wrap.insertAdjacentHTML("beforeend", dateHTML(p));
    else wrap.appendChild(ayahChip(p.s, p.a, p.name, p.quote));
  });
  return wrap;
}

/* ---------- بناء الصفحة ---------- */
function build(){
  css();
  if($("view-sira")) return;
  var anchor = $("view-adhkar") || document.querySelector(".view");
  if(!anchor) return;

  var view = el("div", "view");
  view.id = "view-sira";

  /* الهيدر */
  var head = el("div", "v2-phead");
  head.innerHTML =
    '<button class="v2-back" id="siBack" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
    '<b>سيرة النبي ﷺ</b><span class="v2-ncnt">٧ مراحل</span>';
  view.appendChild(head);

  /* تنبيه المصدر */
  var note = el("div", "si-note");
  note.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.2v.1M12 11v5"/></svg>' +
    '<div>سيرة النبي ﷺ في سبع مراحل، من مولده إلى وفاته. التواريخ الهجرية على المشهور عند أهل السيرة، واللي قبل الهجرة بيتكتب «ق.هـ». ' +
    'المصادر: سيرة ابن هشام، وزاد المعاد لابن القيم، والرحيق المختوم للمباركفوري.</div>';
  view.appendChild(note);

  /* شرائح الانتقال بين المراحل */
  var jump = el("div", "si-jump");
  PHASES.forEach(function(p, i){
    var b = el("button", null, esc(p.t));
    b.type = "button";
    if(i === 0) b.className = "on";
    b.addEventListener("click", function(){
      var target = $("siPh" + i);
      if(!target) return;
      try{ target.scrollIntoView({ behavior: "smooth", block: "start" }); }catch(e){ target.scrollIntoView(); }
      Array.prototype.forEach.call(jump.children, function(c){ c.classList.remove("on"); });
      b.classList.add("on");
    });
    jump.appendChild(b);
  });
  view.appendChild(jump);

  /* الخط الزمني */
  var tl = el("div", "si-tl");
  PHASES.forEach(function(p, i){
    var ph = el("div", "si-ph");
    ph.id = "siPh" + i;
    var card = el("div", "si-card");
    card.appendChild(el("div", "si-h",
      "<b>" + esc(p.t) + "</b><span class=\"si-d\">" + dateHTML(p.d) + "</span>"));
    card.appendChild(el("div", "si-sum", esc(p.sum)));

    var ul = el("ul", "si-evs");
    p.ev.forEach(function(ev){
      var li = el("li");
      li.appendChild(el("span", "si-y", dateHTML(ev[0])));
      var tx = el("div", "si-tx");
      tx.appendChild(richText(Array.isArray(ev[1]) ? ev[1] : [ev[1]]));
      li.appendChild(tx);
      ul.appendChild(li);
    });
    card.appendChild(ul);
    ph.appendChild(card);
    tl.appendChild(ph);
  });
  view.appendChild(tl);

  view.appendChild(el("div", "si-foot",
    "المراحل مرتَّبة بترتيبها الزمني، وكل حدث جوّاه تاريخه. والآيات اللي في الصفحة بتفتح على صفحتها في المصحف بالضغط عليها."));

  anchor.parentNode.insertBefore(view, anchor.nextSibling);

  /* رجوع */
  $("siBack").addEventListener("click", function(){
    try{ if(window.QR && QR.showView) return QR.showView("more"); }catch(e){}
    var vs = document.querySelectorAll(".view");
    for(var i = 0; i < vs.length; i++) vs[i].classList.toggle("active", vs[i].id === "view-more");
    try{ window.scrollTo(0, 0); }catch(e){}
  });

  /* سطر في «المزيد» */
  var more = document.querySelector("#view-more .morelist");
  if(more && !more.querySelector("[data-qr-sira]")){
    var b = el("button");
    b.setAttribute("data-qr-sira", "1");
    b.setAttribute("data-view", "sira");
    b.innerHTML = 'سيرة النبي ﷺ<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    b.addEventListener("click", function(){
      try{ if(window.QR && QR.showView) return QR.showView("sira"); }catch(e){}
    });
    var stories = more.querySelector('[data-view="stories"]');
    if(stories && stories.parentNode) stories.parentNode.insertBefore(b, stories.nextSibling);
    else more.appendChild(b);
  }
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
else build();
})();
