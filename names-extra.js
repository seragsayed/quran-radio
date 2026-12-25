/* أسماء الله الحسنى — ٩٩ اسمًا مع شرح مختصر لكل اسم.
   الأسماء من رواية حديث الترمذي (sunnah.com/tirmidhi:3507)، والشرح مختصر.
   ملف مستقل: لا يلمس app.js ولا يعتمد عليه — بيبني واجهته بنفسه. */
(function(){
"use strict";

var NAMES = [
  {n:"الله", m:"الاسم الأعظم، عَلَمٌ على ذات الله سبحانه، تفرد به ولم يُسمَّ به غيره"},
  {n:"الرَّحْمَنُ", m:"ذو الرحمة الواسعة التي وسعت كل شيء"},
  {n:"الرَّحِيمُ", m:"المنعم برحمته على عباده، ورحمته لا تنقطع"},
  {n:"الْمَلِكُ", m:"المالك المتصرف في ملكه بلا شريك ولا منازع"},
  {n:"الْقُدُّوسُ", m:"المنزه عن كل نقص وعيب، الطاهر عن صفات المخلوقين"},
  {n:"السَّلاَمُ", m:"السالم من كل عيب، الذي سلم خلقه من ظلمه"},
  {n:"الْمُؤْمِنُ", m:"الذي يؤمّن خلقه من عذابه، ويصدق رسله بالآيات"},
  {n:"الْمُهَيْمِنُ", m:"الرقيب الحافظ على خلقه، المطّلع على خفايا أمورهم"},
  {n:"الْعَزِيزُ", m:"الغالب الذي لا يُقهر، المنفرد بالعزة"},
  {n:"الْجَبَّارُ", m:"الذي تنفذ مشيئته ولا يخرج أحد عن تقديره، يجبر الكسير"},
  {n:"الْمُتَكَبِّرُ", m:"المتعالي عن صفات الخلق، المنفرد بالعظمة والكبرياء"},
  {n:"الْخَالِقُ", m:"المبدع لكل شيء من العدم على تقدير"},
  {n:"الْبَارِئُ", m:"الذي أنشأ الخلق بقدرته لا عن مثال سابق"},
  {n:"الْمُصَوِّرُ", m:"الذي أعطى كل مخلوق صورته وهيئته التي يتميز بها"},
  {n:"الْغَفَّارُ", m:"كثير المغفرة لذنوب عباده، يغفر الذنب مرة بعد مرة"},
  {n:"الْقَهَّارُ", m:"القاهر لكل شيء، خضعت له الرقاب وذلّت له الجبابرة"},
  {n:"الْوَهَّابُ", m:"كثير العطاء، يهب بلا مقابل ولا سؤال"},
  {n:"الرَّزَّاقُ", m:"الذي خلق الأرزاق وأوصلها إلى كل خلقه"},
  {n:"الْفَتَّاحُ", m:"الذي يفتح مغلق الأمور، ويسهّل العسير، بيده المفاتيح"},
  {n:"الْعَلِيمُ", m:"الذي يعلم دقائق الأمور وخفايا الضمائر، لا يعزب عنه شيء"},
  {n:"الْقَابِضُ", m:"الذي يقبض الرزق والقلوب بعدله وحكمته"},
  {n:"الْبَاسِطُ", m:"الذي يبسط الرزق ويوسعه لمن يشاء برحمته"},
  {n:"الْخَافِضُ", m:"الذي يخفض من طغى وتكبر"},
  {n:"الرَّافِعُ", m:"الذي يرفع أهل طاعته وأولياءه، ويرفع السماوات"},
  {n:"الْمُعِزُّ", m:"الذي يهب العز لمن يشاء من خلقه"},
  {n:"الْمُذِلُّ", m:"الذي يذل من يشاء بعدله وحكمته"},
  {n:"السَّمِيعُ", m:"الذي يسمع كل صوت ظاهر وخفي، ويجيب الداعين"},
  {n:"الْبَصِيرُ", m:"الذي يرى كل شيء، لا تخفى عليه خافية"},
  {n:"الْحَكَمُ", m:"الذي يفصل بين خلقه بالحق، لا رادّ لحكمه"},
  {n:"الْعَدْلُ", m:"الذي حرم الظلم على نفسه، يعطي كل ذي حق حقه"},
  {n:"اللَّطِيفُ", m:"الرفيق بعباده، العالم بدقائق الأمور وخفاياها"},
  {n:"الْخَبِيرُ", m:"العليم بما كان وما يكون، لا يغيب عن علمه شيء"},
  {n:"الْحَلِيمُ", m:"الذي يمهل ولا يعاجل بالعقوبة، ويستر الذنوب"},
  {n:"الْعَظِيمُ", m:"العظيم في ذاته وصفاته وأفعاله، لا أحد يساويه"},
  {n:"الْغَفُورُ", m:"الساتر لذنوب عباده، المتجاوز عن خطاياهم"},
  {n:"الشَّكُورُ", m:"الذي يقبل القليل من العمل ويضاعف أجرَه"},
  {n:"الْعَلِيُّ", m:"الرفيع فوق خلقه، المتعالي عن الأنداد والأضداد"},
  {n:"الْكَبِيرُ", m:"ذو الكبرياء في صفاته وأفعاله، لا يحتاج إلى شيء"},
  {n:"الْحَفِيظُ", m:"الذي لا يغيب عن حفظه شيء، حفظه لا يتبدل"},
  {n:"الْمُقِيتُ", m:"الذي يوصل القوت والرزق إلى خلقه، الحفيظ القدير"},
  {n:"الْحَسِيبُ", m:"الكافي لعباده، الذي عليه الاعتماد"},
  {n:"الْجَلِيلُ", m:"العظيم المطلق، المتصف بجميع صفات الكمال"},
  {n:"الْكَرِيمُ", m:"كثير الخير، الجواد المعطي الذي لا ينفد عطاؤه"},
  {n:"الرَّقِيبُ", m:"الذي يراقب أعمال عباده ويحصيها، لا يغيب عنه شيء"},
  {n:"الْمُجِيبُ", m:"الذي يجيب دعاء من دعاه، ويعطي سائلَه"},
  {n:"الْوَاسِعُ", m:"الذي وسعت رحمته ورزقه كل شيء"},
  {n:"الْحَكِيمُ", m:"المحكم لأمره، اللطيف في تدبيره، الخبير بحقائق الأمور"},
  {n:"الْوَدُودُ", m:"المحب لعباده الصالحين، المحبوب في قلوب أوليائه"},
  {n:"الْمَجِيدُ", m:"البالغ في الشرف وكمال الصفات وكثرة الخير"},
  {n:"الْبَاعِثُ", m:"الذي يبعث الخلق يوم القيامة، ويبعث الرسل"},
  {n:"الشَّهِيدُ", m:"الحاضر الذي لا يغيب عنه شيء، المطّلع على كل شيء"},
  {n:"الْحَقُّ", m:"الثابت الذي لا يزول، يحق الحق بكلماته"},
  {n:"الْوَكِيلُ", m:"القائم بأمور خلقه، الكافي من توكل عليه"},
  {n:"الْقَوِيُّ", m:"صاحب القدرة التامة التي لا تُغلب"},
  {n:"الْمَتِينُ", m:"الشديد الذي لا تلحقه مشقة ولا لغوب"},
  {n:"الْوَلِيُّ", m:"المحب الناصر لأوليائه، المتولي أمورهم"},
  {n:"الْحَمِيدُ", m:"المستحق لكل حمد وثناء على ذاته وصفاته ونعمه"},
  {n:"الْمُحْصِي", m:"الذي أحصى كل شيء بعلمه، فلا يفوته دقيق ولا جليل"},
  {n:"الْمُبْدِئُ", m:"الذي أنشأ الأشياء واخترعها ابتداءً بلا مثال سابق"},
  {n:"الْمُعِيدُ", m:"الذي يعيد الخلق بعد الفناء إلى الحياة"},
  {n:"الْمُحْيِي", m:"الذي يمنح الحياة ويحيي الموتى"},
  {n:"الْمُمِيتُ", m:"الذي كتب الموت على كل حي"},
  {n:"الْحَيُّ", m:"الحي حياةً كاملة لا يعتريها فناء ولا نقص"},
  {n:"الْقَيُّومُ", m:"القائم بنفسه، المقيم لغيره، القائم على كل شيء"},
  {n:"الْوَاجِدُ", m:"الغني بذاته، الذي لا يفتقد شيئًا يريده"},
  {n:"الْمَاجِدُ", m:"ذو المجد والكرم، كثير الخير والإحسان"},
  {n:"الْوَاحِدُ", m:"المتفرد بذاته وصفاته وأفعاله، لا شريك له"},
  {n:"الصَّمَدُ", m:"المقصود في الحوائج، الذي لا جوف له ولا كفء له"},
  {n:"الْقَادِرُ", m:"الذي لا يعجزه شيء، تام القدرة"},
  {n:"الْمُقْتَدِرُ", m:"البالغ في القدرة، المتمّم لما يريد"},
  {n:"الْمُقَدِّمُ", m:"الذي يقدم من يشاء من خلقه بفضله"},
  {n:"الْمُؤَخِّرُ", m:"الذي يؤخر من يشاء بعدله وحكمته"},
  {n:"الأَوَّلُ", m:"الذي ليس قبله شيء"},
  {n:"الآخِرُ", m:"الذي ليس بعده شيء"},
  {n:"الظَّاهِرُ", m:"الظاهر بأدلته وآثاره، الذي ليس فوقه شيء"},
  {n:"الْبَاطِنُ", m:"العالم بالخفايا، الذي ليس دونه شيء"},
  {n:"الْوَالِي", m:"المتصرف في الأمور، مالك الأشياء ومدبرها"},
  {n:"الْمُتَعَالِي", m:"المرتفع عن كل ما لا يليق بجلاله، العالي عن الأنداد"},
  {n:"الْبَرُّ", m:"المحسن إلى عباده، كثير الإحسان واللطف"},
  {n:"التَّوَّابُ", m:"الذي يقبل توبة عباده كلما تكررت"},
  {n:"الْمُنْتَقِمُ", m:"الذي ينتقم من أعدائه بعد إمهال وإعذار"},
  {n:"الْعَفُوُّ", m:"كثير العفو، الماحي لذنوب من تاب إليه"},
  {n:"الرَّءُوفُ", m:"شديد الرحمة والرأفة بعباده"},
  {n:"مَالِكُ الْمُلْكِ", m:"المتصرف في ملكه بلا منازع، يؤتي الملك من يشاء"},
  {n:"ذُو الْجَلاَلِ وَالإِكْرَامِ", m:"ذو العظمة والجلال، الكريم المكرم لأوليائه"},
  {n:"الْمُقْسِطُ", m:"الذي يعدل في حكمه وقضائه، وينصف المظلوم"},
  {n:"الْجَامِعُ", m:"الذي يجمع الخلائق ليوم لا ريب فيه، ويجمع المتفرقات"},
  {n:"الْغَنِيُّ", m:"الغني بذاته عن كل ما سواه"},
  {n:"الْمُغْنِي", m:"الذي يغني من يشاء من خلقه بفضله"},
  {n:"الْمَانِعُ", m:"الذي يمنع ما يشاء بحكمته، ويمنع من يشاء"},
  {n:"الضَّارُّ", m:"الذي يقدّر الضر ابتلاءً وحكمة، لا ضارّ غيره"},
  {n:"النَّافِعُ", m:"الذي يقدّر النفع ويوصله لمن يشاء"},
  {n:"النُّورُ", m:"الذي أنار السماوات والأرض، وهدى القلوب بنوره"},
  {n:"الْهَادِي", m:"الذي يهدي عباده إلى الحق والرشاد"},
  {n:"الْبَدِيعُ", m:"الذي أبدع الخلق على غير مثال سابق"},
  {n:"الْبَاقِي", m:"الذي لا يزول ولا يفنى، دائم بلا انتهاء"},
  {n:"الْوَارِثُ", m:"الباقي بعد فناء خلقه، مالك كل شيء بعدهم"},
  {n:"الرَّشِيدُ", m:"الذي أفعاله كلها رشد وحكمة وصواب"},
  {n:"الصَّبُورُ", m:"الذي لا يعاجل العصاة بالعقوبة، يمهل ولا يهمل"}
];

/* ---------- أدوات ---------- */
var AR = "٠١٢٣٤٥٦٧٨٩";
function toAr(v){ return String(v).replace(/[0-9]/g, function(c){ return AR[Number(c)]; }); }
function bare(s){
  return String(s == null ? "" : s)
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
}
function el(tag, cls, html){
  var d = document.createElement(tag);
  if(cls) d.className = cls;
  if(html != null) d.innerHTML = html;
  return d;
}
function $(id){ return document.getElementById(id); }

/* ---------- ستايل ---------- */
function css(){
  if($("pxNamesCss")) return;
  var s = el("style"); s.id = "pxNamesCss";
  s.textContent = [
    "#view-names{padding-bottom:24px}",
    ".px-nsearch{display:flex;align-items:center;gap:8px;background:var(--fieldbg);border:1px solid var(--line);",
    "  border-radius:14px;padding:0 12px;height:46px;margin:0 0 12px}",
    ".px-nsearch svg{width:17px;height:17px;fill:none;stroke:var(--muted);stroke-width:1.7;flex:0 0 auto}",
    ".px-nsearch input{flex:1;background:none;border:0;outline:none;color:var(--text);font:inherit;font-size:13.5px;min-width:0}",
    ".px-nsearch input::placeholder{color:var(--muted2)}",
    ".px-nsearch button{display:none;background:none;border:0;color:var(--gold-soft);font-size:19px;line-height:1;cursor:pointer;padding:0 2px}",
    ".px-nsearch.has button{display:block}",
    ".px-nm{background:linear-gradient(180deg,var(--card2),var(--card));border:1px solid var(--line2);border-radius:16px;",
    "  padding:13px 14px;margin-bottom:9px}",
    ".px-nm-h{display:flex;align-items:center;gap:9px}",
    ".px-nm-i{flex:0 0 auto;width:24px;height:24px;border-radius:8px;background:var(--accentsoft2);border:1px solid var(--line);",
    "  display:grid;place-items:center;font-size:10.5px;color:var(--gold-soft);font-variant-numeric:tabular-nums}",
    ".px-nm-h b{font-family:'Amiri Quran','Amiri',serif;font-size:21px;font-weight:400;color:var(--gold-soft);line-height:1.7}",
    ".px-nm-m{font-size:12.5px;line-height:1.85;color:var(--muted);margin-top:4px;padding-inline-start:33px}",
    ".px-note{font-size:11.5px;line-height:1.9;color:var(--muted2);margin:16px 2px 0}",
    ".px-empty{text-align:center;color:var(--muted);font-size:13px;padding:26px 0}",
    ".v2-t .i6{background:linear-gradient(160deg,#5fb6cf,#2f8ea8)}",
    ".v2-t .px99{font-size:14px;font-weight:700;color:#fff;letter-spacing:.5px;font-variant-numeric:tabular-nums}"
  ].join("\n");
  document.head.appendChild(s);
}

/* ---------- التنقل ---------- */
function activate(id){
  var vs = document.querySelectorAll(".view");
  for(var i = 0; i < vs.length; i++) vs[i].classList.toggle("active", vs[i].id === id);
  document.body.classList.toggle("paper", id === "view-adhkar");
  try{ window.scrollTo(0, 0); }catch(e){}
}

/* ---------- القايمة ---------- */
function render(q){
  var host = $("pxNameList");
  if(!host) return;
  var needle = bare(q || "").trim();
  var out = [], shown = 0;
  for(var i = 0; i < NAMES.length; i++){
    var it = NAMES[i];
    if(needle && bare(it.n).indexOf(needle) < 0 && bare(it.m).indexOf(needle) < 0) continue;
    shown++;
    out.push('<div class="px-nm"><div class="px-nm-h"><span class="px-nm-i">' + toAr(i + 1) +
      '</span><b>' + it.n + '</b></div><div class="px-nm-m">' + it.m + '</div></div>');
  }
  host.innerHTML = shown ? out.join("") : '<div class="px-empty">مفيش اسم بالبحث ده</div>';
}

/* ---------- بناء الواجهة ---------- */
function build(){
  css();
  var anchor = $("view-adhkar") || document.querySelector(".view");
  if(!anchor || $("view-names")) return;

  var view = el("div", "view");
  view.id = "view-names";
  view.innerHTML =
    '<div class="v2-phead">' +
      '<button class="v2-back" id="pxNamesBack" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<b>أسماء الله الحسنى</b>' +
      '<span class="v2-cnt">٩٩</span>' +
    '</div>' +
    '<div class="px-nsearch" id="pxNSearch">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.4 20.4"/></svg>' +
      '<input id="pxNInput" type="search" autocomplete="off" placeholder="ابحث باسم أو بمعنى…" aria-label="بحث في أسماء الله">' +
      '<button id="pxNClear" aria-label="مسح البحث">×</button>' +
    '</div>' +
    '<div id="pxNameList"></div>' +
    '<div class="px-note">الأسماء التسعة والتسعون على الرواية المشهورة لحديث الترمذي. ' +
      'والثابت في الصحيحين: «إن لله تسعة وتسعين اسمًا، مائةً إلا واحدًا، من أحصاها دخل الجنة»، ' +
      'وأسماء الله لا يحصيها عدّ.</div>';
  anchor.parentNode.insertBefore(view, anchor.nextSibling);

  render("");

  $("pxNamesBack").addEventListener("click", function(){ activate("view-home"); });
  var inp = $("pxNInput"), wrap = $("pxNSearch");
  inp.addEventListener("input", function(){
    wrap.classList.toggle("has", !!inp.value);
    render(inp.value);
  });
  $("pxNClear").addEventListener("click", function(){
    inp.value = ""; wrap.classList.remove("has"); render(""); inp.focus();
  });

  /* بلاطة في الرئيسية */
  var tiles = document.querySelector("#view-home .v2-tiles");
  if(tiles && !$("pxNamesTile")){
    var t = el("button", "v2-t");
    t.id = "pxNamesTile";
    t.setAttribute("aria-label", "أسماء الله الحسنى");
    t.innerHTML = '<span class="ic i6"><span class="px99">٩٩</span></span>' +
      '<span class="v2-lb">الأسماء الحسنى</span>';
    t.addEventListener("click", function(){ activate("view-names"); });
    tiles.appendChild(t);
  }

  /* سطر في «المزيد» */
  var more = document.querySelector("#view-more .morelist");
  if(more && !more.querySelector("[data-px-names]")){
    var b = el("button");
    b.setAttribute("data-px-names", "1");
    b.innerHTML = 'أسماء الله الحسنى<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    b.addEventListener("click", function(){ activate("view-names"); });
    var settings = more.querySelector('[data-view="settings"]');
    if(settings) more.insertBefore(b, settings); else more.appendChild(b);
  }
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
else build();
})();
