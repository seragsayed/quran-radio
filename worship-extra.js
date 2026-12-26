/* worship-extra.js — المسار ١٦: عبادات يومية
   تتبع الصيام (تقويم هجري) · تتبع قيام الليل · دعاء اليوم · حاسبة زكاة · صفحة الميراث.
   ملف مستقل: بيبني واجهته بنفسه، ومبيلمسش app.js ولا vf.js.
   الأدعية كلها بنصّها من مصدر موثّق: القرآن من نص المصحف المضمَّن في التطبيق،
   والأحاديث من sunnah.com (أرقام الكتب والأحاديث مكتوبة مع كل دعاء).
   الأرقام في الواجهة كلها لاتينية. */
(function(){
"use strict";

var AR = "٠١٢٣٤٥٦٧٨٩";
/* أي رقم يظهر في الواجهة لاتيني — بنحوّل أي أرقام عربية-هندية للاتينية قبل العرض */
function L(v){ return String(v == null ? "" : v).replace(/[٠-٩]/g, function(c){ return String(AR.indexOf(c)); }); }
function $(id){ return document.getElementById(id); }
function el(tag, cls, html){
  var d = document.createElement(tag);
  if(cls) d.className = cls;
  if(html != null) d.innerHTML = html;
  return d;
}
function toast(msg){
  try{ if(window.QR && window.QR.toast){ window.QR.toast(msg); return; } }catch(e){}
  var t = $("toast");
  if(!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(function(){ t.classList.remove("show"); }, 2400);
}
function pad(n){ return (n < 10 ? "0" : "") + n; }
function iso(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function addD(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0); }

/* ---------------- التخزين ---------------- */
var KEY = "qr_x_worship";
function loadAll(){
  var o = null;
  try{ o = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){ o = null; }
  if(!o || typeof o !== "object") o = {};
  if(!o.fast) o.fast = {};
  if(!o.qiyam) o.qiyam = {};
  if(!o.zakat) o.zakat = {};
  return o;
}
function saveAll(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }

/* ---------------- التقويم الهجري (أم القرى من الجهاز) ---------------- */
var HM = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة",
          "رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
var GM = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
var WD = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
var WD_S = ["س","ح","ن","ث","ر","خ","ج"];   /* الأسبوع يبدأ بالسبت زي باقي التطبيق */

var HF = null, HIJ_OK = false;
try{
  HF = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {day:"numeric", month:"numeric", year:"numeric"});
  HIJ_OK = HF.resolvedOptions().calendar === "islamic-umalqura";
}catch(e){ HIJ_OK = false; }

function hparts(d){
  var o = {day:1, month:1, year:1}, p;
  if(!HF) return o;
  try{ p = HF.formatToParts(d); }catch(e){ return o; }
  for(var i = 0; i < p.length; i++){
    if(p[i].type === "day") o.day = Number(p[i].value);
    else if(p[i].type === "month") o.month = Number(p[i].value);
    else if(p[i].type === "year") o.year = Number(p[i].value);
  }
  return o;
}
/* بنمشي على بدايات الشهور الهجرية مرة واحدة ونحفظها، فالانتقال بين الشهور بيبقى دقيق */
var HMONTHS = null;
function monthStarts(){
  if(HMONTHS) return HMONTHS;
  var today = new Date();
  var s = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0, 0);
  var g = 0;
  while(hparts(s).day !== 1 && g++ < 35) s = addD(s, -1);
  var arr = [s], i;
  for(i = 0; i < 26; i++){ s = nextStart(s); arr.push(s); }
  s = arr[0];
  for(i = 0; i < 30; i++){ s = prevStart(s); arr.unshift(s); }
  HMONTHS = arr;
  return arr;
}
function nextStart(s){
  var d = addD(s, 29), g = 0;
  while(hparts(d).day !== 1 && g++ < 6) d = addD(d, 1);
  return d;
}
function prevStart(s){
  var d = addD(s, -1), g = 0;
  while(hparts(d).day !== 1 && g++ < 6) d = addD(d, -1);
  return d;
}
function hlen(start){
  var d = addD(start, 1), g = 1;
  while(hparts(d).day !== 1 && g < 40){ d = addD(d, 1); g++; }
  return g;
}

/* ---------------- أدعية اليوم (نصّها ومصدرها) ---------------- */
/* h = حديث (النص من sunnah.com) · q = آية (النص من مصحف التطبيق نفسه) */
var DUAS = [
  {k:"h", t:"اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى",
   src:"صحيح مسلم، 2721"},
  {k:"h", t:"اللَّهُمَّ أَصْلِحْ لِي دِينِيَ الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ",
   src:"صحيح مسلم، 2720"},
  {k:"q", t:"وَمِنْهُم مَّن يَقُولُ رَبَّنَآ ءَاتِنَا فِى ٱلدُّنْيَا حَسَنَةً وَفِى ٱلْـَٔاخِرَةِ حَسَنَةً وَقِنَا عَذَابَ ٱلنَّارِ", s:2, a:201, src:"البقرة، الآية 201"},
  {k:"h", t:"اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ",
   src:"صحيح مسلم، 2739"},
  {k:"h", t:"اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَالْهَرَمِ، وَعَذَابِ الْقَبْرِ. اللَّهُمَّ آتِ نَفْسِي تَقْوَاهَا، وَزَكِّهَا أَنْتَ خَيْرُ مَنْ زَكَّاهَا، أَنْتَ وَلِيُّهَا وَمَوْلَاهَا. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عِلْمٍ لَا يَنْفَعُ، وَمِنْ قَلْبٍ لَا يَخْشَعُ، وَمِنْ نَفْسٍ لَا تَشْبَعُ، وَمِنْ دَعْوَةٍ لَا يُسْتَجَابُ لَهَا",
   src:"صحيح مسلم، 2722"},
  {k:"q", t:"رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ ٱلْوَهَّابُ", s:3, a:8, src:"آل عمران، الآية 8"},
  {k:"h", t:"اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي",
   src:"صحيح مسلم، 2725"},
  {k:"h", t:"اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ",
   src:"صحيح البخاري، 6369"},
  {k:"q", t:"ٱلَّذِينَ قَالَ لَهُمُ ٱلنَّاسُ إِنَّ ٱلنَّاسَ قَدْ جَمَعُوا۟ لَكُمْ فَٱخْشَوْهُمْ فَزَادَهُمْ إِيمَـٰنًا وَقَالُوا۟ حَسْبُنَا ٱللَّهُ وَنِعْمَ ٱلْوَكِيلُ", s:3, a:173, src:"آل عمران، الآية 173"},
  {k:"h", t:"اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَاهْدِنِي وَارْزُقْنِي",
   src:"صحيح مسلم، 2696"},
  {k:"h", t:"يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ",
   src:"سنن الترمذي، 3522"},
  {k:"q", t:"قَالَ رَبِّ ٱشْرَحْ لِى صَدْرِى وَيَسِّرْ لِىٓ أَمْرِى", s:20, a:25, src:"طه، الآية 25 و26"},
  {k:"h", t:"اللَّهُمَّ إِنِّي أَسْأَلُكَ الثَّبَاتَ فِي الْأَمْرِ، وَأَسْأَلُكَ عَزِيمَةَ الرُّشْدِ، وَأَسْأَلُكَ شُكْرَ نِعْمَتِكَ، وَحُسْنَ عِبَادَتِكَ، وَأَسْأَلُكَ لِسَانًا صَادِقًا، وَقَلْبًا سَلِيمًا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا تَعْلَمُ، وَأَسْأَلُكَ مِنْ خَيْرِ مَا تَعْلَمُ، وَأَسْتَغْفِرُكَ مِمَّا تَعْلَمُ، إِنَّكَ أَنْتَ عَلَّامُ الْغُيُوبِ",
   src:"سنن الترمذي، 3407"},
  {k:"h", t:"اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا",
   src:"سنن ابن ماجه، 925"},
  {k:"q", t:"فَتَعَـٰلَى ٱللَّهُ ٱلْمَلِكُ ٱلْحَقُّ ۗ وَلَا تَعْجَلْ بِٱلْقُرْءَانِ مِن قَبْلِ أَن يُقْضَىٰٓ إِلَيْكَ وَحْيُهُۥ ۖ وَقُل رَّبِّ زِدْنِى عِلْمًا", s:20, a:114, src:"طه، الآية 114"},
  {k:"h", t:"اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ وَأَعُوذُ بِكَ مِنَ النَّارِ",
   src:"سنن أبي داود، 792"},
  {k:"h", t:"اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
   src:"سنن أبي داود، 1522"},
  {k:"q", t:"وَذَا ٱلنُّونِ إِذ ذَّهَبَ مُغَـٰضِبًا فَظَنَّ أَن لَّن نَّقْدِرَ عَلَيْهِ فَنَادَىٰ فِى ٱلظُّلُمَـٰتِ أَن لَّآ إِلَـٰهَ إِلَّآ أَنتَ سُبْحَـٰنَكَ إِنِّى كُنتُ مِنَ ٱلظَّـٰلِمِينَ", s:21, a:87, src:"الأنبياء، الآية 87"},
  {k:"q", t:"وَٱلَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَٰجِنَا وَذُرِّيَّـٰتِنَا قُرَّةَ أَعْيُنٍ وَٱجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا", s:25, a:74, src:"الفرقان، الآية 74"}
];
var SURAH = {2:"البقرة", 3:"آل عمران", 20:"طه", 21:"الأنبياء", 25:"الفرقان"};

var duaOffset = 0;
function duaToday(){
  var d = new Date();
  var dayNo = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  return (dayNo + duaOffset) % DUAS.length;
}

/* ---------------- تقويم الصيام ---------------- */
var fastIdx = null;   /* مكان الشهر المعروض داخل monthStarts() */
function fastKey(y, m, d){ return y + "-" + pad(m) + "-" + pad(d); }

function renderFast(){
  var host = $("pxWCal"), head = $("pxWMonth"), stat = $("pxWStat");
  if(!host) return;
  if(!HIJ_OK){
    host.innerHTML = "";
    head.textContent = "التقويم الهجري";
    if(stat) stat.innerHTML = "جهازك مش بيدعم التقويم الهجري، استخدم السجل السريع من تحت.";
    var q = $("pxWFastQuick");
    if(q) q.style.display = "";
    return;
  }
  var arr = monthStarts();
  if(fastIdx == null){
    var t = new Date(), tp = hparts(t);
    fastIdx = arr.length - 1;
    for(var i = 0; i < arr.length; i++){
      var hp = hparts(arr[i]);
      if(hp.year === tp.year && hp.month === tp.month){ fastIdx = i; break; }
    }
  }
  fastIdx = Math.max(0, Math.min(arr.length - 1, fastIdx));
  var start = arr[fastIdx], hp = hparts(start), len = hlen(start);
  var st = loadAll().fast, todayIso = iso(new Date());
  var out = [], i;
  for(i = 0; i < WD_S.length; i++) out.push('<div class="px-wd">' + WD_S[i] + '</div>');
  var firstWd = start.getDay();           /* 0=الأحد … 6=السبت */
  var lead = (firstWd + 1) % 7;           /* الأسبوع يبدأ بالسبت */
  for(i = 0; i < lead; i++) out.push('<div class="px-wday blank"></div>');
  var count = 0;
  for(i = 0; i < len; i++){
    var d = addD(start, i), k = fastKey(hp.year, hp.month, i + 1);
    var on = !!st[k], isToday = iso(d) === todayIso, future = d > new Date(new Date().setHours(23, 59, 59, 999));
    if(on) count++;
    out.push('<button class="px-wday' + (on ? " on" : "") + (isToday ? " today" : "") + (future ? " future" : "") +
      '" data-k="' + k + '" data-d="' + iso(d) + '"' + (future ? ' aria-disabled="true"' : "") +
      ' aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + L(i + 1) + ' ' + HM[hp.month - 1] + '">' +
      L(i + 1) + '</button>');
  }
  host.innerHTML = out.join("");
  head.textContent = HM[hp.month - 1] + " " + L(hp.year);
  if(stat) stat.innerHTML = '<span>صمت الشهر ده</span><b>' + L(count) + ' من ' + L(len) + '</b>';
  var q2 = $("pxWFastQuick");
  if(q2) q2.style.display = "none";
}
function toggleFast(k, dIso, btn){
  var all = loadAll();
  if(all.fast[k]) delete all.fast[k]; else all.fast[k] = dIso;
  saveAll(all);
  if(btn) btn.classList.toggle("on"), btn.setAttribute("aria-pressed", btn.classList.contains("on") ? "true" : "false");
  renderFast();
}

/* ---------------- تتبع قيام الليل ---------------- */
/* الليلة بتتسمّى بتاريخ المساء بتاعها: الليلة اللي بدأت بمغرب يوم كذا */
function tonightDate(){
  var n = new Date();
  if(n.getHours() >= 12) return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12, 0, 0, 0);
  return addD(n, -1);
}
function nightLabel(d){
  return "ليلة " + WD[d.getDay()] + " · " + L(d.getDate()) + " " + GM[d.getMonth()];
}
function renderQiyam(){
  var list = $("pxWQList"), stat = $("pxWQStat");
  if(!list) return;
  var st = loadAll().qiyam, base = tonightDate(), out = [], i, count = 0;
  for(i = 0; i < 30; i++){
    var d = addD(base, -i), k = iso(d), on = !!st[k];
    if(on) count++;
    out.push('<div class="srow2"><label for="pxWQ' + i + '">' + (i === 0 ? "الليلة" : nightLabel(d)) +
      '<span class="px-wsub">' + (i === 0 ? "من مغرب " + L(d.getDate()) + " " + GM[d.getMonth()] : "") + '</span></label>' +
      '<button class="sw' + (on ? " on" : "") + '" id="pxWQ' + i + '" data-k="' + k + '" aria-pressed="' + (on ? "true" : "false") +
      '" aria-label="' + nightLabel(d) + '"><i></i></button></div>');
  }
  list.innerHTML = out.join("");
  if(stat) stat.innerHTML = '<span>قمت في آخر 30 ليلة</span><b>' + L(count) + ' ليلة</b>';
}
function toggleQiyam(k, btn){
  var all = loadAll();
  if(all.qiyam[k]) delete all.qiyam[k]; else all.qiyam[k] = 1;
  saveAll(all);
  renderQiyam();
}

/* ---------------- دعاء اليوم ---------------- */
function renderDua(){
  var i = duaToday(), d = DUAS[i];
  var txt = $("pxWDuaText"), src = $("pxWDuaSrc"), date = $("pxWDate"), cnt = $("pxWDuaCount"), open = $("pxWOpenAyah");
  if(!txt || !d) return;
  var now = new Date();
  if(date) date.textContent = WD[now.getDay()] + " " + L(now.getDate()) + " " + GM[now.getMonth()];
  txt.className = "px-wtext" + (d.k === "q" ? " q" : "");
  txt.textContent = d.t;
  if(src) src.textContent = "المصدر: " + d.src;
  if(cnt) cnt.textContent = L(i + 1) + " من " + L(DUAS.length);
  if(open){
    if(d.k === "q" && d.s){
      open.style.display = "";
      open.onclick = function(){
        try{ if(window.QR && window.QR.openSurah) window.QR.openSurah(d.s, d.a); }catch(e){}
      };
    } else open.style.display = "none";
  }
}

/* ---------------- حاسبة الزكاة ---------------- */
var ZF = [
  {k:"cash",  l:"كاش وفي البنك"},
  {k:"gold",  l:"ذهب وفضة (قيمتهم بالفلوس)"},
  {k:"trade", l:"بضاعة تجارة وأسهم"},
  {k:"owed",  l:"فلوس ليك عند ناس"},
  {k:"debt",  l:"ديون عليك (تتخصم)"}
];
var NISAB_GOLD = 85, NISAB_SILVER = 595;
function num(v){ var n = Number(String(v == null ? "" : v).replace(/[^\d.]/g, "")); return isFinite(n) ? n : 0; }
function money(n){
  var r = Math.round(n * 100) / 100;
  var s = r.toFixed(2).replace(/\.00$/, "");
  return L(s.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
}
function calcZakat(){
  var z = loadAll().zakat || {}, i, total = 0;
  for(i = 0; i < ZF.length; i++){
    var k = ZF[i].k;
    if(k === "debt") continue;
    total += num(z[k]);
  }
  total -= num(z.debt);
  if(total < 0) total = 0;
  var gp = num(z.gp), sp = num(z.sp);
  var ng = gp > 0 ? NISAB_GOLD * gp : 0, ns = sp > 0 ? NISAB_SILVER * sp : 0;
  var nisab = 0;
  if(ng > 0 && ns > 0) nisab = Math.min(ng, ns);
  else nisab = ng || ns;

  var box = $("pxWZRes");
  if(!box) return;
  var rows = ['<div class="r"><span>المال الزكوي</span><b>' + money(total) + '</b></div>'];
  if(ng > 0) rows.push('<div class="r"><span>نصاب الذهب (' + L(NISAB_GOLD) + ' جم)</span><b>' + money(ng) + '</b></div>');
  if(ns > 0) rows.push('<div class="r"><span>نصاب الفضة (' + L(NISAB_SILVER) + ' جم)</span><b>' + money(ns) + '</b></div>');
  if(!nisab){
    rows.push('<div class="no">اكتب سعر جرام الذهب أو الفضة عشان نحسب النصاب. لو مش عارف السعر، النصاب بالوزن: ' +
      L(NISAB_GOLD) + ' جم ذهب أو ' + L(NISAB_SILVER) + ' جم فضة.</div>');
  } else if(total >= nisab){
    rows.push('<div class="r big"><span>الزكاة <span dir="ltr">2.5%</span></span><b>' + money(total * 0.025) + '</b></div>');
  } else {
    rows.push('<div class="no">المال أقل من النصاب، فمفيش زكاة عليه دلوقتي. الفرق للنصاب: ' + money(nisab - total) + '</div>');
  }
  box.innerHTML = rows.join("");
}

/* ---------------- صفحة الميراث: تجهيز المسألة (من غير حساب أنصبة) ---------------- */
var HEIRS = ["زوج","زوجة","أب","أم","ابن","بنت","ابن ابن","بنت ابن","جد","جدة",
             "أخ شقيق","أخت شقيقة","أخ لأب","أخت لأب","أخ لأم","أخت لأم","عم","ابن أخ"];
function heirsSel(){
  var all = loadAll();
  if(!all.mirath) all.mirath = {list:[]};
  if(!all.mirath.list) all.mirath.list = [];
  return all.mirath.list;
}
function renderHeirs(){
  var host = $("pxWHList");
  if(!host) return;
  var sel = heirsSel(), out = [], i;
  for(i = 0; i < HEIRS.length; i++){
    var on = sel.indexOf(HEIRS[i]) > -1;
    out.push('<button class="px-wh' + (on ? " sel" : "") + '" data-h="' + HEIRS[i] + '" aria-pressed="' +
      (on ? "true" : "false") + '">' + HEIRS[i] + '</button>');
  }
  host.innerHTML = out.join("");
}
function toggleHeir(h){
  var all = loadAll();
  if(!all.mirath) all.mirath = {list:[]};
  var i = all.mirath.list.indexOf(h);
  if(i > -1) all.mirath.list.splice(i, 1); else all.mirath.list.push(h);
  saveAll(all);
  renderHeirs();
}
function heirText(){
  var sel = heirsSel();
  return "مسألة ميراث — الورثة: " + (sel.length ? sel.join("، ") : "(لسه مختارش)") +
    ". محتاجة قسمة شرعية من مختص فرائض.";
}
function copyText(t){
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(function(){ toast("تم النسخ"); }, function(){ fallbackCopy(t); });
      return;
    }
  }catch(e){}
  fallbackCopy(t);
}
function fallbackCopy(t){
  try{
    var ta = el("textarea"); ta.value = t; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); document.execCommand("copy");
    document.body.removeChild(ta); toast("تم النسخ");
  }catch(e){ toast("مقدرتش أنسخ، اكتبها بإيدك"); }
}

/* ---------------- بناء الواجهة ---------------- */
var TABS = [["fast","صيام"],["qiyam","قيام"],["dua","دعاء"],["zakat","زكاة"],["mirath","ميراث"]];
function setTab(t){
  var ok = false, i;
  for(i = 0; i < TABS.length; i++) if(TABS[i][0] === t) ok = true;
  if(!ok) t = "fast";
  var btns = document.querySelectorAll("#pxWTabs button");
  for(i = 0; i < btns.length; i++) btns[i].classList.toggle("on", btns[i].getAttribute("data-t") === t);
  var panes = ["fast","qiyam","dua","zakat","mirath"];
  for(i = 0; i < panes.length; i++){
    var p = $("pxWp" + panes[i].charAt(0).toUpperCase() + panes[i].slice(1));
    if(p) p.classList.toggle("on", panes[i] === t);
  }
  try{ window.scrollTo(0, 0); }catch(e){}
}
function open(t){
  try{ if(window.QR && window.QR.showView) window.QR.showView("worship"); else activate(); }catch(e){ activate(); }
  if(t) setTab(t);
}
function activate(){
  var vs = document.querySelectorAll(".view");
  for(var i = 0; i < vs.length; i++) vs[i].classList.toggle("active", vs[i].id === "view-worship");
  document.body.classList.remove("paper");
  try{ window.scrollTo(0, 0); }catch(e){}
}

function css(){
  /* الستايل في worship-extra.css — لو الملف مش محمّل لأي سبب، بنحمّله هنا */
  if($("pxWCss")) return;
  if(document.querySelector('link[href*="worship-extra.css"]')) return;
  var l = el("link"); l.id = "pxWCss"; l.rel = "stylesheet"; l.href = "./worship-extra.css?v=1";
  document.head.appendChild(l);
}

function zakatFields(){
  var out = [], i;
  for(i = 0; i < ZF.length; i++){
    out.push('<div class="px-wfield"><label for="pxWZ' + ZF[i].k + '">' + ZF[i].l + '</label>' +
      '<input type="number" inputmode="decimal" min="0" step="any" id="pxWZ' + ZF[i].k + '" data-z="' + ZF[i].k + '" placeholder="0"></div>');
  }
  out.push('<div class="px-wfield"><label for="pxWZgp">سعر جرام الذهب</label>' +
    '<input type="number" inputmode="decimal" min="0" step="any" id="pxWZgp" data-z="gp" placeholder="—"></div>');
  out.push('<div class="px-wfield"><label for="pxWZsp">سعر جرام الفضة</label>' +
    '<input type="number" inputmode="decimal" min="0" step="any" id="pxWZsp" data-z="sp" placeholder="—"></div>');
  return out.join("");
}

function build(){
  css();
  var anchor = $("view-adhkar") || document.querySelector(".view");
  if(!anchor || $("view-worship")) return;

  var view = el("div", "view");
  view.id = "view-worship";
  view.innerHTML =
    '<div class="vhead">' +
      '<button class="vback" id="pxWBack" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<b>العبادات</b><span class="vsp"></span>' +
    '</div>' +
    '<div class="seg" id="pxWTabs">' +
      '<button data-t="fast" class="on">صيام</button>' +
      '<button data-t="qiyam">قيام</button>' +
      '<button data-t="dua">دعاء</button>' +
      '<button data-t="zakat">زكاة</button>' +
      '<button data-t="mirath">ميراث</button>' +
    '</div>' +

    /* ---- صيام ---- */
    '<div class="px-wp on" id="pxWpFast">' +
      '<div class="px-wcalhead">' +
        '<button class="px-wnav" id="pxWPrev" aria-label="الشهر اللي فات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
        '<b id="pxWMonth">—</b>' +
        '<button class="px-wnav" id="pxWNext" aria-label="الشهر اللي جاي"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '</div>' +
      '<div class="px-wcal" id="pxWCal"></div>' +
      '<div class="px-wstat" id="pxWStat">—</div>' +
      '<div id="pxWFastQuick" style="display:none"><div class="srow2"><label for="pxWFQ">صمت النهارده؟</label>' +
        '<button class="sw" id="pxWFQ" aria-pressed="false" aria-label="صمت النهارده"><i></i></button></div></div>' +
      '<div class="px-wnote">دوس على أي يوم علّم عليه إنك صمت فيه. التقويم الهجري محسوب من تقويم الجهاز (أم القرى)، ' +
        'وبداية الشهر ممكن تختلف يوم عن الرؤية عندكم.</div>' +
    '</div>' +

    /* ---- قيام ---- */
    '<div class="px-wp" id="pxWpQiyam">' +
      '<div class="px-wstat" id="pxWQStat">—</div>' +
      '<div class="px-wlist" id="pxWQList"></div>' +
      '<div class="px-wnote">الليلة في السجل دي هي اللي بتبدأ بعد مغرب اليوم المكتوب جنبها، ' +
        'فلو قمت بعد الفجر تُحسب لليلة اللي قبلها.</div>' +
    '</div>' +

    /* ---- دعاء اليوم ---- */
    '<div class="px-wp" id="pxWpDua">' +
      '<div class="px-wdua">' +
        '<div class="px-wduahead"><span class="px-wbadge">دعاء اليوم</span><span class="px-wdate" id="pxWDate">—</span></div>' +
        '<div class="px-wtext" id="pxWDuaText">—</div>' +
        '<div class="px-wsrc" id="pxWDuaSrc">—</div>' +
        '<div class="px-wactions">' +
          '<button class="chip" id="pxWOpenAyah">افتح في المصحف</button>' +
          '<button class="chip" id="pxWDuaNext">دعاء تاني</button>' +
        '</div>' +
      '</div>' +
      '<div class="px-wcount" id="pxWDuaCount">—</div>' +
      '<div class="px-wnote">الدعاء بيتغيّر كل يوم لوحده. الأدعية كلها بنصّها من القرآن أو من كتب الحديث المذكورة تحت كل دعاء.</div>' +
    '</div>' +

    /* ---- زكاة ---- */
    '<div class="px-wp" id="pxWpZakat">' +
      '<div class="card">' +
        '<div class="shead"><div class="stitle">حاسبة الزكاة</div><div class="smeta">تقديرية</div></div>' +
        zakatFields() +
        '<div class="px-wres" id="pxWZRes"></div>' +
      '</div>' +
      '<div class="px-wfine">الحساب تقديري ومش بديل عن فتوى. اللي بيدخل في الحساب: الكاش والبنك، وقيمة الذهب والفضة، ' +
        'وعروض التجارة والأسهم، وفلوسك اللي عند الناس، ناقص الديون اللي عليك. الزكاة بتجب بعد مرور حول (سنة قمرية) ' +
        'على بلوغ النصاب. نصاب الفلوس بيتحسب بـ 85 جرام ذهب أو 595 جرام فضة، والحاسبة بتاخد الأقل فيهم ' +
        '(مذهب من يرى نصاب الفضة للورق النقدي). الذهب المستعمل في اللبس والديون طويلة الأجل فيهم خلاف — اسأل أهل العلم.</div>' +
    '</div>' +

    /* ---- ميراث ---- */
    '<div class="px-wp" id="pxWpMirath">' +
      '<div class="card px-wmir">' +
        '<div class="shead"><div class="stitle">حاسبة الميراث</div><div class="smeta">تحت المراجعة الشرعية</div></div>' +
        '<p>القسمة الشرعية للميراث مبنية على قواعد متشابكة، وأي حاسبة «بسيطة» بتطلع أرقام غلط في حالات كتير. ' +
          'عشان كده الحاسبة نفسها لسه متعملتش: محتاجة مراجعة عالم فرائض قبل ما تتنشر.</p>' +
        '<ul>' +
          '<li>الأنصبة المحددة في سورة النساء (الآية 11 والآية 12)، وآية الكلالة (الآية 176).</li>' +
          '<li>العول والرد.</li>' +
          '<li>الحجب بالشخص وبالوصف.</li>' +
          '<li>التعصيب وترتيب العصبة.</li>' +
          '<li>الجد مع الإخوة، والعمريتان، وذوو الأرحام.</li>' +
        '</ul>' +
        '<p>اللي ينفع تعمله دلوقتي: تجهّز بيانات المسألة وتودّيها لعالم أو مختص فرائض.</p>' +
      '</div>' +
      '<div class="card">' +
        '<div class="stitle" style="margin-bottom:10px">جهّز بيانات المسألة</div>' +
        '<div class="px-wheirs" id="pxWHList"></div>' +
        '<div class="px-wrow2">' +
          '<button class="chip" id="pxWHCopy">انسخ المسألة</button>' +
          '<button class="chip" id="pxWHOpen">افتح آية المواريث</button>' +
          '<button class="chip" id="pxWHReset">مسح</button>' +
        '</div>' +
        '<div class="px-wfine">النسخ بينسخ وصف الورثة بس، من غير أي حساب للأنصبة.</div>' +
      '</div>' +
    '</div>';

  anchor.parentNode.insertBefore(view, anchor.nextSibling);
  wire();
  renderFast(); renderQiyam(); renderDua(); calcZakat(); renderHeirs();
  addTile(); addMoreRow();

  /* رابط مباشر: #worship أو #worship/dua */
  var h = (location.hash || "").replace(/^#/, "");
  if(h === "worship") open();
  else if(h.indexOf("worship/") === 0) open(h.split("/")[1]);
}

function wire(){
  $("pxWBack").addEventListener("click", function(){
    try{ if(window.QR && window.QR.showView) window.QR.showView("home"); else activate(); }catch(e){ activate(); }
  });
  var tabs = document.querySelectorAll("#pxWTabs button");
  for(var i = 0; i < tabs.length; i++){
    (function(b){
      b.addEventListener("click", function(){ setTab(b.getAttribute("data-t")); });
    })(tabs[i]);
  }

  /* صيام */
  $("pxWPrev").addEventListener("click", function(){ fastIdx = (fastIdx == null ? 0 : fastIdx) - 1; renderFast(); });
  $("pxWNext").addEventListener("click", function(){ fastIdx = (fastIdx == null ? 0 : fastIdx) + 1; renderFast(); });
  $("pxWCal").addEventListener("click", function(e){
    var b = e.target && e.target.closest ? e.target.closest(".px-wday") : null;
    if(!b || b.classList.contains("blank") || b.classList.contains("future")) return;
    toggleFast(b.getAttribute("data-k"), b.getAttribute("data-d"), b);
  });
  var fq = $("pxWFQ");
  if(fq){
    var all = loadAll(), k = "g:" + iso(new Date());
    fq.classList.toggle("on", !!all.fast[k]);
    fq.addEventListener("click", function(){
      var a = loadAll(), kk = "g:" + iso(new Date());
      if(a.fast[kk]) delete a.fast[kk]; else a.fast[kk] = iso(new Date());
      saveAll(a);
      fq.classList.toggle("on", !!a.fast[kk]);
      fq.setAttribute("aria-pressed", a.fast[kk] ? "true" : "false");
    });
  }

  /* قيام */
  $("pxWQList").addEventListener("click", function(e){
    var b = e.target && e.target.closest ? e.target.closest(".sw") : null;
    if(!b) return;
    toggleQiyam(b.getAttribute("data-k"), b);
  });

  /* دعاء */
  $("pxWDuaNext").addEventListener("click", function(){ duaOffset++; renderDua(); });

  /* زكاة */
  var saved = loadAll().zakat || {};
  var ins = document.querySelectorAll("#pxWpZakat input[data-z]");
  for(var j = 0; j < ins.length; j++){
    (function(inp){
      var k = inp.getAttribute("data-z");
      if(saved[k] != null && saved[k] !== "") inp.value = saved[k];
      inp.addEventListener("input", function(){
        var a = loadAll();
        if(!a.zakat) a.zakat = {};
        a.zakat[k] = inp.value;
        saveAll(a);
        calcZakat();
      });
    })(ins[j]);
  }

  /* ميراث */
  $("pxWHList").addEventListener("click", function(e){
    var b = e.target && e.target.closest ? e.target.closest(".px-wh") : null;
    if(b) toggleHeir(b.getAttribute("data-h"));
  });
  $("pxWHCopy").addEventListener("click", function(){ copyText(heirText()); });
  $("pxWHReset").addEventListener("click", function(){
    var a = loadAll(); a.mirath = {list:[]}; saveAll(a); renderHeirs();
  });
  $("pxWHOpen").addEventListener("click", function(){
    try{ if(window.QR && window.QR.openSurah) window.QR.openSurah(4, 11); }catch(e){}
  });
}

/* بلاطة في الرئيسية */
function addTile(){
  var tiles = document.querySelector("#view-home .v2-tiles");
  if(!tiles || $("pxWorshipTile")) return;
  var t = el("button", "v2-t");
  t.id = "pxWorshipTile";
  t.setAttribute("aria-label", "العبادات");
  t.innerHTML = '<span class="ic px-wi"><span>۩</span></span><span class="v2-lb">العبادات</span>';
  t.addEventListener("click", function(){ open(); });
  tiles.appendChild(t);
}
/* سطر في «المزيد» */
function addMoreRow(){
  var more = document.querySelector("#view-more .morelist");
  if(!more || more.querySelector("[data-px-worship]")) return;
  var b = el("button");
  b.setAttribute("data-px-worship", "1");
  b.innerHTML = 'العبادات<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
  b.addEventListener("click", function(){ open(); });
  var settings = more.querySelector('[data-view="settings"]');
  if(settings) more.insertBefore(b, settings); else more.appendChild(b);
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
else build();
})();
