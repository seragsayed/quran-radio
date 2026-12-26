/* إذاعة القرآن الكريم — v2 */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var $$ = function(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)); };

/* =========================================================================
   بند ١٣٣ — رسم القوائم الطويلة على دفعات.
   -------------------------------------------------------------------------
   القوائم (١١٤ سورة · ٢٧ قصة · نتائج البحث · ١٦ قارئ) كانت بتترسم كاملة
   مرة واحدة وقت التحميل، فالـDOM كان بيتضخم قبل أول رسم. هنا بنرسم أول
   ٢٠ عنصر بس، والباقي بيتزاد لما المستخدم يقرب من آخر عنصر مرسوم.

   قواعد ثابتة:
     - البحث والفلترة بيفضلوا على القايمة الكاملة قبل الرسم، مش على اللي
       اترسم بس.
     - الترتيب زي ما هو، ومفيش عنصر زيادة في الـDOM (بنراقب آخر عنصر
       مرسوم نفسه، مش سِنتينل).
     - اللي اترسم بيفضل مرسوم: مفيش إعادة رسم إلا لو الفلتر/البحث اتغير،
       فالرجوع لنفس المكان محفوظ.
     - من غير IntersectionObserver (متصفح قديم) بنرسم كله مرة واحدة زي الأول.
   ========================================================================= */
var QRLazy = (function(){
  var PAGE = 20;        /* أول دفعة، وبعدها كل دفعة بنفس الحجم */
  var AHEAD = 800;      /* بنبدأ نرسم قبل ما آخر عنصر يبعد عن الشاشة بـ٨٠٠px */
  var states = [];

  function visible(el){
    return !!(el && el.getClientRects && el.getClientRects().length);
  }
  function state(host, page){
    for(var i=0;i<states.length;i++) if(states[i].host === host) return states[i];
    var st = {host:host, items:[], nodes:[], drawn:0, build:null, key:null,
              page:(page || PAGE), obs:null, onDraw:null};
    states.push(st);
    return st;
  }
  function watcher(st){
    if(st.obs || !window.IntersectionObserver) return st.obs;
    st.obs = new IntersectionObserver(function(entries){
      for(var i=0;i<entries.length;i++) if(entries[i].isIntersecting){ fill(st); return; }
    }, {rootMargin: AHEAD + "px 0px"});
    return st.obs;
  }
  function watchTail(st){
    var o = watcher(st);
    if(!o) return;
    o.disconnect();
    if(st.drawn >= st.items.length) return;
    var tail = st.host.lastElementChild;
    o.observe(tail || st.host);      /* القايمة الفاضية: بنراقب الحاوية نفسها */
  }
  function drawPage(st){
    if(st.drawn >= st.items.length) return false;
    var upto = Math.min(st.drawn + st.page, st.items.length);
    var frag = document.createDocumentFragment(), made = [];
    for(var i=st.drawn;i<upto;i++){
      var n = null;
      try{ n = st.build(st.items[i], i); }catch(e){ n = null; }
      if(n) made.push(n);
    }
    for(var j=0;j<made.length;j++){
      frag.appendChild(made[j]);
      st.nodes[st.drawn + j] = made[j];
    }
    st.host.appendChild(frag);
    st.drawn = upto;
    if(st.onDraw){ try{ st.onDraw(st); }catch(e){} }
    return true;
  }
  /* بيملا لحد ما آخر عنصر مرسوم يبعد عن الشاشة، أو القايمة تخلص */
  function fill(st){
    if(visible(st.host)){
      var guard = 0;
      while(st.drawn < st.items.length && guard++ < 500){
        var tail = st.host.lastElementChild;
        var top = tail ? tail.getBoundingClientRect().top : 0;
        if(tail && top > (window.innerHeight || 0) + AHEAD) break;
        if(!drawPage(st)) break;
      }
    }
    watchTail(st);
  }

  /* رسم من الأول (بحث/فلتر/تبويب جديد) */
  function render(host, items, build, opts){
    if(!host) return null;
    opts = opts || {};
    var st = state(host, opts.page);
    st.items = items || [];
    st.build = build;
    st.key = opts.key || null;
    st.onDraw = opts.onDraw || null;
    st.nodes = [];
    st.drawn = 0;
    if(st.obs) st.obs.disconnect();
    host.innerHTML = "";
    fill(st);
    return st;
  }
  /* زيادة عناصر على قايمة موجودة (نتائج الآيات بتيجي بعد السور/الأذكار) */
  function append(host, items){
    var st = state(host);
    if(!st.build || !items || !items.length) return st;
    for(var i=0;i<items.length;i++) st.items.push(items[i]);
    fill(st);
    return st;
  }
  /* استبدال عنصر واحد بعناصر (زحزحة «بيدوّر في المصحف…» بنتائجها) */
  function replace(host, index, items){
    var st = state(host);
    if(index < 0 || index >= st.items.length) return st;
    var node = st.nodes[index];
    if(node && node.parentNode) node.parentNode.removeChild(node);
    st.items = st.items.slice(0, index).concat(items || []);
    st.nodes.length = index;
    if(st.drawn > index) st.drawn = index;
    fill(st);
    return st;
  }
  /* ارسم لحد ما عنصر معيّن يبقى موجود (للانتقال السريع والرجوع لصف قصة) */
  function ensureBy(host, pred){
    var st = state(host);
    var guard = 0;
    while(guard++ < 500){
      for(var i=0;i<st.drawn;i++) if(pred(st.items[i], i)) return st.nodes[i] || null;
      if(st.drawn >= st.items.length) break;
      drawPage(st);
    }
    watchTail(st);
    return null;
  }
  function ensureKey(host, value){
    var st = state(host);
    if(!st.key) return null;
    return ensureBy(host, function(it){ return String(st.key(it)) === String(value); });
  }
  function ensureAll(host){
    var st = state(host);
    var guard = 0;
    while(st.drawn < st.items.length && guard++ < 500) drawPage(st);
    watchTail(st);
  }
  function count(host){
    var st = state(host);
    return {total:st.items.length, drawn:st.drawn};
  }
  /* الصفحة اتفتحت/اتغيرت: بنكمّل رسم اللي باين على طول (من غير ما نستنى
     IntersectionObserver) عشان ما يبقاش فيه فريم فاضي */
  function refresh(){
    for(var i=0;i<states.length;i++){
      var st = states[i];
      if(st.items.length && st.drawn < st.items.length) fill(st);
    }
  }

  return {PAGE:PAGE, render:render, append:append, replace:replace,
          ensureBy:ensureBy, ensureKey:ensureKey, ensureAll:ensureAll,
          count:count, refresh:refresh};
})();
window.QRLazy = QRLazy;

/* =========================================================================
   بند ١٣٦ — صور WebP والـJPG الاحتياطي.
   الأصل JPG موجود زي ما هو، والـ<picture> بيقدّم WebP للمتصفحات اللي بتقبله
   وبيرجع للـJPG لو المتصفح قديم. اللي مالوش WebP (لأنه مش مستفيد أو بيكبر)
   بيفضل <img> عادي — مفيش أي صورة اتشالت.
   ========================================================================= */
var WEBP_HAVE = {"img/hero-mosque.jpg":1, "img/tile-beads2.jpg":1, "img/tile-mushaf.jpg":1,
                 "img/reciters/husary.jpg":1, "img/reciters/minshawi.jpg":1, "img/reciters/afasy.jpg":1,
                 "img/reciters/maher.jpg":1, "img/reciters/sudais.jpg":1};
function pic(src, alt, lazy){
  var p = String(src || "").replace(/^\.\//, "");
  var attrs = ' alt="' + (alt || "") + '"' + (lazy === false ? "" : ' loading="lazy"');
  if(!WEBP_HAVE[p]) return '<img src="./' + p + '"' + attrs + '>';
  return '<picture><source type="image/webp" srcset="./' + p.replace(/\.jpg$/, ".webp") + '">' +
         '<img src="./' + p + '"' + attrs + '></picture>';
}
window.QR_PIC = pic;


/* iOS Safari ignores audio.volume, so the volume slider is meaningless there. */
var IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if(IS_IOS) document.documentElement.classList.add("ios");

/* ---------------- data ---------------- */
var STATIONS = [
  {id:"cairo",   name:"إذاعة القرآن الكريم من القاهرة", tag:"بث مباشر", type:"live",
   urls:["https://stream.radiojar.com/8s5u5tpdtwzuv","https://n0b.radiojar.com/8s5u5tpdtwzuv"]},
  {id:"sharjah", name:"إذاعة القرآن الكريم — الشارقة", tag:"بث مباشر", type:"live",
   urls:["https://l3.itworkscdn.net/smcquranlive/quranradiolive/icecast.audio"]},
  {id:"lebanon", name:"إذاعة القرآن الكريم — لبنان 93.3", tag:"بث مباشر", type:"live",
   urls:["https://audio.osina.cloud:7987/stream"]},
  {id:"tarateel",name:"تلاوات متواصلة", tag:"بث متواصل", type:"live",
   urls:["https://qurango.net/radio/tarateel"]},
  {id:"afasy",   name:"مشاري العفاسي", tag:"تلاوة", type:"reciter", base:"https://server8.mp3quran.net/afs/"},
  {id:"husary",  name:"محمود خليل الحصري", tag:"تلاوة", type:"reciter", base:"https://server13.mp3quran.net/husr/"},
  {id:"minshawi",name:"محمد صديق المنشاوي", tag:"تلاوة", type:"reciter", base:"https://server10.mp3quran.net/minsh/"},
  {id:"maher",   name:"ماهر المعيقلي", tag:"تلاوة", type:"reciter", base:"https://server12.mp3quran.net/maher/"},
  {id:"basit",   name:"عبد الباسط عبد الصمد", tag:"تلاوة", type:"reciter", base:"https://server7.mp3quran.net/basit/"},
  {id:"sudais",  name:"عبد الرحمن السديس", tag:"تلاوة", type:"reciter", base:"https://server11.mp3quran.net/sds/"}
];

var COMP = {
  s1:{title:"الموسم الأول", items:[{n:1,id:"C116SlA4WqE"},{n:2,id:"qc_ZSQe_Ygg"},{n:3,id:"E-YD9kthA9s"},{n:4,id:"ezIjkIn8viM"},{n:5,id:"sspUbo3yVH0"},{n:6,id:"CzCOug3nNgk"},{n:7,id:"hN1nPzzQtzg"},{n:8,id:"u7CwcEL81ck"},{n:9,id:"n1edjPQv0nU"},{n:10,id:"vifZC_xiCBM"},{n:11,id:"6fzh7W-_FzU"},{n:12,id:"VOBRqbpmilo"},{n:13,id:"sBzI_w7wqEg"},{n:14,id:"IcKpb04PW8g"},{n:15,id:"eStW5GWb3RI"},{n:16,id:"lvGHt5V-znE"},{n:17,id:"kCRcLIImPrA"},{n:18,id:"WrkuRB_M3jU"},{n:19,id:"myXKbpCv9PE"},{n:20,id:"ydaKEAxZVa0"},{n:21,id:"-47OmNyizL4"},{n:22,id:"72Etdy_oNE0"},{n:23,id:"eHhHYA9jAlA"},{n:24,id:"T1hCR20xxqU"},{n:25,id:"itH-MujPeCQ"},{n:26,id:"UdanUvk-ui0"},{n:0,id:"IIATG702oOI",fin:true}]},
  s2:{title:"الموسم الثاني", items:[{n:1,id:"ozMEEQ6NiHM"},{n:2,id:"09TNHvGY6lM"},{n:3,id:"ZV5Z1bpwmHA"},{n:4,id:"mqcBz5Mw6Pw"},{n:5,id:"MZLq1ld9UEE"},{n:6,id:"c8VnKPDnHQA"},{n:7,id:"N_8qpmH_onA"},{n:8,id:"MgnUa14BL-8"},{n:9,id:"TZJJ1xnLPek"},{n:10,id:"fwWr7aJDb44"},{n:11,id:"HWUK290-CkE"}]}
};

/* رواد الإذاعة — bios summarised from Arabic Wikipedia articles of the same names */
var RECITER_INFO = {
  afasy:{img:"img/reciters/afasy.jpg", bio:"مشاري بن راشد العفاسي، إمام المسجد الكبير وخطيب في وزارة الأوقاف الكويتية، وقارئ ومنشد. انطلقت تسجيلاته عام 1996م، وله قناة العفاسي الفضائية وأكاديمية العفاسي للقرآن الكريم في ماليزيا."},
  husary:{img:"img/reciters/husary.jpg", bio:"الشيخ محمود خليل الحصري (1917–1980)، شيخ عموم المقارئ المصرية الأسبق، من قرية شبرا النملة بمحافظة الغربية. أجاد القراءات العشر وترك مصاحف مسجلة بروايات مختلفة."},
  minshawi:{img:"img/reciters/minshawi.jpg", bio:"محمد صديق المنشاوي (1920–1969)، قارئ مصري من أعلام المدرسة المصرية في التلاوة، سجّل المصحف المرتل برواية حفص عن عاصم وكان قارئًا في الإذاعة المصرية."},
  maher:{img:"img/reciters/maher.jpg", bio:"ماهر بن حمد المعيقلي (ولد 1969م)، إمام وخطيب المسجد الحرام، حاصل على الدكتوراه من جامعة أم القرى، وخطيب يوم عرفة لعام 1445هـ."},
  basit:{img:"img/reciters/basit.jpg", bio:"عبد الباسط عبد الصمد (1927–1988)، قارئ مصري لُقّب بـ«صوت مكة». دخل الإذاعة المصرية عام 1951م، وكان أول نقيب لقراء مصر عام 1984م."},
  sudais:{img:"img/reciters/sudais.jpg", bio:"عبد الرحمن السديس (ولد 1962م)، إمام وخطيب المسجد الحرام ورئيس الشؤون الدينية للمسجد الحرام والمسجد النبوي، ومن أشهر قرّاء القرآن في العالم."}
};

var CITIES = [
  {id:"benisuef",name:"بني سويف",lat:29.0661,lon:31.0994},
  {id:"cairo",name:"القاهرة",lat:30.0444,lon:31.2357},
  {id:"giza",name:"الجيزة",lat:30.0131,lon:31.2089},
  {id:"alex",name:"الإسكندرية",lat:31.2001,lon:29.9187},
  {id:"mansoura",name:"المنصورة",lat:31.0409,lon:31.3785},
  {id:"tanta",name:"طنطا",lat:30.7865,lon:31.0004},
  {id:"minya",name:"المنيا",lat:28.1099,lon:30.7503},
  {id:"assiut",name:"أسيوط",lat:27.1809,lon:31.1837},
  {id:"sohag",name:"سوهاج",lat:26.5591,lon:31.6957},
  {id:"luxor",name:"الأقصر",lat:25.6872,lon:32.6396},
  {id:"aswan",name:"أسوان",lat:24.0889,lon:32.8998},
  {id:"kuwait",name:"الكويت",lat:29.3759,lon:47.9774},
  {id:"riyadh",name:"الرياض",lat:24.7136,lon:46.6753},
  {id:"jeddah",name:"جدة",lat:21.4858,lon:39.1925},
  {id:"makkah",name:"مكة المكرمة",lat:21.4225,lon:39.8262},
  {id:"madinah",name:"المدينة المنورة",lat:24.5247,lon:39.5692},
  {id:"dubai",name:"دبي",lat:25.2048,lon:55.2708},
  {id:"doha",name:"الدوحة",lat:25.2854,lon:51.5310}
];

var METHODS = [
  {id:5,name:"الهيئة المصرية العامة للمساحة"},
  {id:4,name:"أم القرى — السعودية"},
  {id:3,name:"رابطة العالم الإسلامي"},
  {id:2,name:"ISNA — أمريكا الشمالية"},
  {id:1,name:"جامعة كراتشي"},
  {id:8,name:"دبي"},
  {id:9,name:"الكويت"}
];

var THEMES = [
  {id:"teal", name:"تيل",  bg:"#F5F0E6", accent:"#14706A", meta:"#F5F0E6"},
  {id:"navy", name:"تيل غامق", bg:"#0B3D3A", accent:"#2E9A90", meta:"#07211F"},
  {id:"green", name:"أخضر وتيل", bg:"#05170f", accent:"#2E9A90", meta:"#05170f"}
];

var PRAYERS = [
  {key:"Fajr",name:"الفجر"},{key:"Dhuhr",name:"الظهر"},{key:"Asr",name:"العصر"},
  {key:"Maghrib",name:"المغرب"},{key:"Isha",name:"العشاء"}
];

var RECITERS = [
  {id:"ar.alafasy",name:"مشاري العفاسي",bitrate:128},
  {id:"ar.husary",name:"محمود الحصري",bitrate:128},
  {id:"ar.minshawi",name:"المنشاوي",bitrate:128},
  {id:"ar.mahermuaiqly",name:"ماهر المعيقلي",bitrate:128},
  {id:"ar.abdulbasitmurattal",name:"عبد الباسط (مرتل)",bitrate:64},
  {id:"ar.abdurrahmaansudais",name:"عبد الرحمن السديس",bitrate:64}
];

/* ---------------- state ---------------- */
var KEY = "qr_v2";
var S = load();
function defaults(){
  return {
    station:"cairo",
    theme: (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "navy" : "teal",
    dark:"auto",
    favs:[],
    vol:80,
    sleepEnd:0,
    sleepMin:0,
    rate:1,
    quran:{surah:1,ayah:0,reciter:"ar.alafasy",fontSize:21},
    flipSound:true,
    reciterSurah:1,
    settings:{city:"benisuef",method:5,minutesBefore:10,notify:{Fajr:true,Dhuhr:true,Asr:false,Maghrib:true,Isha:false}},
    wird:{days:{},target:20},
    adhkar:{},
    notified:{}
  };
}
function load(){
  var s = null;
  try{ s = JSON.parse(localStorage.getItem(KEY) || "null"); }catch(e){}
  var d = defaults();
  if(!s || typeof s !== "object") return d;
  ["station","favs","vol","quran","settings","wird","adhkar","notified","reciterSurah","theme","sleepEnd","sleepMin","rate","last"].forEach(function(k){
    if(s[k] === undefined) s[k] = d[k];
  });
  if(!s.quran) s.quran = d.quran;
  if(!s.settings) s.settings = d.settings;
  if(!s.wird) s.wird = d.wird;
  if(!s.adhkar) s.adhkar = d.adhkar;
  if(!s.notified) s.notified = d.notified;
  if(s.theme !== "teal" && s.theme !== "navy" && s.theme !== "green") s.theme = "teal";
  if(!s.last || typeof s.last !== "object") s.last = {};
  return s;
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

function todayKey(d){
  d = d || new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function apiDate(d){
  d = d || new Date();
  return String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+d.getFullYear();
}
function city(){
  var c = S.settings.city;
  for(var i=0;i<CITIES.length;i++) if(CITIES[i].id===c) return CITIES[i];
  return CITIES[0];
}
var OFFLINE_QURAN_MSG = "المصحف محتاج نت. التلاوات الكاملة اللي نزّلتها شغالة من غير نت.";
/* v183: الرسالة تطلع في شريط «مفيش نت» فوق — مش عايم فوق صفحة المصحف */
function offlineQuranMsg(){
  var b = document.getElementById("offbar");
  if(b){ b.textContent = OFFLINE_QURAN_MSG; b.classList.add("on"); document.body.classList.add("offline"); return; }
  toast(OFFLINE_QURAN_MSG);
}
function cleanTime(t){ return (t||"").split(" ")[0]; }
function minutesOf(hhmm){ var p = (hhmm||"0:0").split(":"); return Number(p[0])*60 + Number(p[1]); }

/* ---------------- toast ---------------- */
var toastT = null;
function toast(msg){
  var el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  if(toastT) clearTimeout(toastT);
  toastT = setTimeout(function(){ el.classList.remove("show"); }, 2400);
}

/* ---------------- nav ---------------- */
function currentView(){
  var v = document.querySelector(".view.active");
  return v ? v.id.replace("view-","") : "home";
}
function showView(name, navKey){
  $$(".view").forEach(function(v){ v.classList.toggle("active", v.id === "view-"+name); });
  document.body.classList.toggle("paper", name === "adhkar");
  var key = navKey || name;
  $$(".nav button").forEach(function(b){ b.classList.toggle("on", (b.getAttribute("data-nav") || b.getAttribute("data-view")) === key); });
  window.scrollTo(0,0);
  var mini = document.getElementById("mini");
  if(mini){
    var on = (radioState.playing || radioState.want) && name !== "home" && name !== "radio";
    mini.classList.toggle("show", on);
  }
  markView(name);
  if(name === "quran") ensureSurahList();
  if(name === "search") setTimeout(function(){ try{ loadAyahIndex(function(){}); }catch(e){} }, 250);
  if(name === "adhkar") ensureAdhkar();
  if(name === "favorites"){ try{ renderFavorites(); }catch(e){} }
  QRLazy.refresh();
}
$$(".nav button").forEach(function(b){
  b.addEventListener("click", function(){ showView(b.getAttribute("data-view"), b.getAttribute("data-nav")); });
});

/* ---------------- radio ---------------- */
var audio = $("audio"), radioState = {playing:false, idx:0, urls:[], want:false};

/* volume slider: real on browsers that honour audio.volume, hidden on iOS by CSS */
(function(){
  var vol = $("vol");
  if(!vol) return;
  var v0 = Math.max(0, Math.min(100, Number(S.vol)));
  vol.value = String(v0);
  try{ audio.volume = v0/100; }catch(e){}
  vol.addEventListener("input", function(){
    var v = Math.max(0, Math.min(100, Number(vol.value)));
    try{ audio.volume = v/100; }catch(e){}
    S.vol = v; save();
  });
})();

/* ---------------- sleep timer ---------------- */
function fmtTimeAr(t){                       /* 05:15 -> 5:15 ص — أرقام لاتينية بنظام ١٢ ساعة */
  var s = String(t||"").replace(/^0(\d):/,"$1:");
  var p = s.split(":"); if(p.length<2) return s;
  var h = Number(p[0]), m = p[1];
  var half = h < 12 ? "ص" : "م";
  var h12 = h % 12; if(h12 === 0) h12 = 12;
  return h12 + ":" + m + " " + half;
}
function toArNum(n){
  var d = "٠١٢٣٤٥٦٧٨٩";
  return String(n).replace(/[0-9]/g, function(c){ return d[Number(c)]; });
}
function toAr(n){ return String(n); }   /* أرقام لاتينية في كل الواجهة */
/* أرقام لاتينية للأوقات والعدادات: ٥ و٠ في خط Cairo نفس الشكل، فالتوقيت كان بيتقرأ غلط */
function toEn(v){
  return String(v == null ? "" : v).replace(/[٠-٩]/g, function(c){ return String("٠١٢٣٤٥٦٧٨٩".indexOf(c)); }).replace(/٫/g, ".");
}
function sleepRemain(){
  if(!S.sleepEnd) return 0;
  var r = S.sleepEnd - Date.now();
  return r > 0 ? r : 0;
}
function renderSleep(){
  var chips = $$("#sleepRow .chip");
  var rem = sleepRemain();
  chips.forEach(function(c){
    var m = Number(c.getAttribute("data-min")) || 0;
    c.classList.toggle("sel", !!(S.sleepEnd && m > 0 && m === S.sleepMin));
  });
  var mb = $("miniSleep");
  if(mb){
    if(rem > 0){
      var m2 = Math.floor(rem/60000), s2 = Math.floor((rem%60000)/1000);
      mb.textContent = toAr(m2) + ":" + (s2<10?"0":"") + toAr(s2);
      mb.style.display = "inline-flex";
    } else { mb.style.display = "none"; }
  }
  var note = $("sleepNote");
  if(!note) return;
  if(rem > 0){
    var mm = Math.floor(rem/60000), ss = Math.floor((rem%60000)/1000);
    note.textContent = "المؤقت شغال — فاضل " + toAr(mm) + ":" + (ss<10?"0":"") + toAr(ss);
  } else {
    note.textContent = "";
  }
}
function sleepCancel(silent){
  S.sleepEnd = 0; S.sleepMin = 0; save(); renderSleep();
  if(!silent) toast("اتلغى المؤقت");
}
function sleepFire(){
  var wasRadio = !audio.paused, wasQuran = !qAudio.paused;
  S.sleepEnd = 0; S.sleepMin = 0; save(); renderSleep();
  if(wasRadio) stopRadio();
  if(wasQuran) stopQuranAudio();
  toast("خلص المؤقت — الصوت وقف");
}
function sleepTick(){
  if(!S.sleepEnd) return;
  if(Date.now() >= S.sleepEnd){ sleepFire(); return; }
  renderSleep();
}
$$("#sleepRow .chip").forEach(function(c){
  c.addEventListener("click", function(){
    var m = Number(c.getAttribute("data-min")) || 0;
    if(!m){ sleepCancel(false); return; }
    S.sleepMin = m;
    S.sleepEnd = Date.now() + m*60000;
    save(); renderSleep();
    toast("هيقف الصوت بعد " + toAr(m) + " دقيقة");
  });
});
setInterval(sleepTick, 1000);
/* a timer saved before a reload keeps running; an expired one is dropped */
if(S.sleepEnd && Date.now() >= S.sleepEnd){ S.sleepEnd = 0; S.sleepMin = 0; }
renderSleep();

function currentStation(){
  for(var i=0;i<STATIONS.length;i++) if(STATIONS[i].id===S.station) return STATIONS[i];
  return STATIONS[0];
}
function isReciter(){ return currentStation().type === "reciter"; }
function surahNo(){ return S.reciterSurah || 1; }
function surahFile(n){ return currentStation().base + ("00"+n).slice(-3) + ".mp3"; }
/* Arabic-Indic digits for every number the user reads in the UI */
function arNum(n){
  /* v101: أرقام لاتينية — نفس قاعدة الأوقات والعدادات (٥ و٠ في خط Cairo بيتشابهوا).
     أرقام المصحف نفسها جاية من خط QCF، مش من هنا. */
  return String(n == null ? "" : n);
}
function surahMeta(n){
  if(surahList) for(var i=0;i<surahList.length;i++) if(surahList[i].number === n) return surahList[i];
  return null;
}
function surahTitle(n){
  var nm = surahName(n);
  if(!nm) return "سورة " + n;
  return nm.indexOf("سورة") === 0 ? nm : "سورة " + nm;
}
function surahName(n){
  var m = surahMeta(n);
  return m ? m.name : "سورة "+n;
}
function fmtTime(sec){
  if(!isFinite(sec) || sec < 0) sec = 0;
  var h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60), s = Math.floor(sec%60);
  var out;
  if(h > 0) out = h + ":" + (m<10?"0":"") + m + ":" + (s<10?"0":"") + s;
  else out = m + ":" + (s<10?"0":"") + s;
  return out;   /* v77.3: أرقام لاتينية — الصفر العربي بيتقري كأنه ناقص في الحجم الصغير */
}

function stationRow(st){
  var row = document.createElement("div");
  row.className = "srow" + (st.id===S.station ? " now":"");
  row.setAttribute("role","button");
  row.setAttribute("aria-label",st.name);
  row.innerHTML = '<div class="ic">'+(st.type==="reciter" ? "۩":"◉")+'</div>'+
    '<div class="meta"><div class="nm">'+st.name+'</div><div class="tag">'+st.tag+'</div></div>';
  var star = document.createElement("button");
  star.className = "star" + (S.favs.indexOf(st.id)>-1 ? " on":"");
  star.setAttribute("aria-label","مفضلة");
  star.textContent = "★";
  star.addEventListener("click", function(e){
    e.stopPropagation();
    var i = S.favs.indexOf(st.id);
    if(i>-1){ S.favs.splice(i,1); toast("اتشالت من المفضلة"); }
    else { S.favs.push(st.id); toast("اتضافت للمفضلة"); }
    save(); renderStations();
  });
  row.addEventListener("click", function(){
    if(S.station === st.id){ toggleRadio(); return; }
    S.station = st.id; save();
    renderStations(); $("stationName").textContent = st.name;
    startRadio();
  });
  row.appendChild(star);
  return row;
}
function renderStations(){
  var host = $("stationList");
  host.innerHTML = "";
  var groups = [
    {title:"الإذاعات", items: STATIONS.filter(function(s){ return s.type === "live" && s.tag === "بث مباشر"; })},
    {title:"التلاوات", items: STATIONS.filter(function(s){ return !(s.type === "live" && s.tag === "بث مباشر"); })}
  ];
  groups.forEach(function(g){
    if(!g.items.length) return;
    var wrap = document.createElement("div");
    wrap.className = "stgroup";
    var head = document.createElement("div");
    head.className = "compseasonshead";
    head.setAttribute("role","button");
    head.setAttribute("aria-expanded","false");
    head.setAttribute("aria-label", g.title + " — " + g.items.length + " مصدر");
    head.innerHTML = '<div class="nm">' + g.title + ' — ' + toAr(g.items.length) + '</div><div class="chev">▾</div>';
    var body = document.createElement("div");
    body.className = "compbody";
    body.style.display = "none";
    g.items.slice().sort(function(a,b){
      var fa = S.favs.indexOf(a.id)>-1 ? 0:1, fb = S.favs.indexOf(b.id)>-1 ? 0:1;
      return fa-fb;
    }).forEach(function(st){ body.appendChild(stationRow(st)); });
    head.addEventListener("click", function(){
      var open = body.style.display !== "none";
      body.style.display = open ? "none" : "block";
      head.classList.toggle("open", !open);
      head.setAttribute("aria-expanded", open ? "false" : "true");
    });
    wrap.appendChild(head);
    wrap.appendChild(body);
    host.appendChild(wrap);
  });
  $("stationName").textContent = currentStation().name;
  renderPlayerMode();
}

function renderPlayerMode(){
  var rec = isReciter();
  if($("stationMode")) $("stationMode").textContent = rec ? "تلاوة" : "بث مباشر";
  $("scrubBlock").style.display = rec ? "block" : "none";
  if(rec){
    $("surahPick").value = String(surahNo());
    if(audio.duration && isFinite(audio.duration)){
      $("scrub").max = Math.floor(audio.duration);
      $("totalTime").textContent = fmtTime(audio.duration);
    } else {
      $("scrub").max = 100; $("scrub").value = 0;
      $("elapsed").textContent = "0:00"; $("totalTime").textContent = "0:00";
    }
  }
}
function renderSurahPicker(){
  var sel = $("surahPick");
  if(!sel || !surahList || sel.options.length) return;
  surahList.forEach(function(s){
    var o = document.createElement("option");
    o.value = String(s.number);
    o.textContent = s.number + " — " + s.name;
    sel.appendChild(o);
  });
  sel.value = String(surahNo());
}

function setRadioState(s, msg){
  radioState.playing = (s==="playing");
  $("playBtn").classList.toggle("loading", s==="loading");
  $("playIcon").style.display = s==="playing" ? "none":"block";
  $("pauseIcon").style.display = s==="playing" ? "block":"none";
  $("livePill").classList.toggle("on", s==="playing");
  $("liveText").textContent = s==="playing" ? (isReciter() ? "شغال" : "على الهواء") : (s==="loading" ? "جارٍ الاتصال" : (s==="error" ? "تعذّر الاتصال" : "متوقف"));
  $("status").classList.toggle("err", s==="error");
  /* the status line only speaks when there is something to say; while it plays,
     the pill above already carries the state and the title carries the name */
  if(msg){ $("status").textContent = msg; $("status").style.display = "block"; }
  else { $("status").textContent = ""; $("status").style.display = "none"; }
  if(s === "playing"){ msSet(); msState("playing"); }
  else if(s === "loading"){ msSet(); msState("paused"); }
  else { msState("paused"); }
  renderHome();
  var mini = $("mini");
  mini.classList.toggle("show", (s==="playing" || s==="loading") && ["home","radio"].indexOf(currentView()) === -1);
  $("miniName").textContent = isReciter() ? (currentStation().name + " — " + surahName(surahNo())) : currentStation().name;
  $("miniState").textContent = s==="playing" ? (isReciter() ? "شغال" : "على الهواء") : "جارٍ الاتصال";
  $("miniIcon").style.display = s==="playing" ? "none":"block";
  $("miniPause").style.display = s==="playing" ? "block":"none";
}
function loadRadio(i){
  radioState.idx = i;
  audio.src = radioState.urls[i] + (radioState.urls[i].indexOf("?")>-1?"&":"?") + "t=" + Date.now();
  audio.load();
}
function startReciter(){
  radioState.want = true;
  $("retryBtn").classList.remove("show");
  setRadioState("loading");
  armConnectTimeout();
  audio.src = surahFile(surahNo());
  audio.load();
  var p = audio.play(); if(p && p.catch) p.catch(function(){});
}
var connectTimer = null;
function armConnectTimeout(){
  clearTimeout(connectTimer);
  setTimeout(function(){ if(radioState.want && !radioState.playing) $("retryBtn").classList.add("show"); }, 6000);
  connectTimer = setTimeout(function(){
    if(!radioState.playing && radioState.want){
      radioState.want = false;
      $("retryBtn").classList.add("show");
      setRadioState("error");
    }
  }, 14000);
}
function startRadio(){
  /* one source at a time */
  plStopOthers("radio");
  markStation();
  radioState.urls = currentStation().urls || [];
  radioState.idx = 0;
  if(isReciter()){ startReciter(); return; }
  radioState.want = true;
  $("retryBtn").classList.remove("show");
  setRadioState("loading");
  armConnectTimeout();
  loadRadio(0);
  var p = audio.play(); if(p && p.catch) p.catch(function(){});
}
function stopRadio(){
  radioState.want = false;
  plPause("radio");
  try{ audio.removeAttribute("src"); audio.load(); }catch(e){}
  setRadioState("idle","اضغط للتشغيل");
}
function toggleRadio(){
  if(radioState.want && !radioState.playing){ stopRadio(); return; }  /* cancel a hung connection */
  if(audio.paused) startRadio(); else stopRadio();
}

$("playBtn").addEventListener("click", toggleRadio);
$("miniBtn").addEventListener("click", toggleRadio);
if($("miniOpen")) $("miniOpen").addEventListener("click", function(){ showView("radio"); });
$("retryBtn").addEventListener("click", startRadio);
audio.addEventListener("playing", function(){ clearTimeout(connectTimer); $("retryBtn").classList.remove("show"); setRadioState("playing"); });
audio.addEventListener("waiting", function(){ if(radioState.want) setRadioState("loading", isReciter() ? "جارٍ تحميل التلاوة…" : "جارٍ التحميل…"); });
audio.addEventListener("pause", function(){ if(radioState.want && !audio.ended) setRadioState("idle","متوقف"); });
audio.addEventListener("loadedmetadata", function(){ if(isReciter()) renderPlayerMode(); });
audio.addEventListener("timeupdate", function(){
  if(!isReciter()) return;
  var d = audio.duration;
  if(isFinite(d) && d > 0){
    $("scrub").max = Math.floor(d);
    $("scrub").value = Math.floor(audio.currentTime);
    setScrubP();
    $("elapsed").textContent = fmtTime(audio.currentTime);
    $("totalTime").textContent = fmtTime(d);
  }
});
audio.addEventListener("ended", function(){
  if(!isReciter()) return;
  var n = surahNo();
  if(n < 114){ S.reciterSurah = n + 1; save(); renderPlayerMode(); startReciter(); }
  else { stopRadio(); }
});
audio.addEventListener("error", function(){
  if(!radioState.want) return;
  if(isReciter()){
    radioState.want = false;
    setRadioState("error","تعذّر تحميل التلاوة. تأكد من الإنترنت وحاول تاني.");
    $("retryBtn").classList.add("show");
    return;
  }
  if(radioState.idx < radioState.urls.length-1){
    setRadioState("loading","البث الأول لم يستجب، جرّبنا بديلاً…");
    loadRadio(radioState.idx+1);
    var p = audio.play(); if(p && p.catch) p.catch(function(){});
  } else {
    radioState.want = false;
    setRadioState("error","تعذّر الاتصال بالبث. تأكد من الإنترنت ثم أعد المحاولة.");
    $("retryBtn").classList.add("show");
  }
});

/* scrub + skip controls */
function setScrubP(){
  var el = $("scrub"); if(!el) return;
  var m = Number(el.max) || 0, v = Number(el.value) || 0;
  var pct = m > 0 ? Math.max(0, Math.min(100, v / m * 100)) : 0;
  el.style.setProperty("--p", pct.toFixed(2) + "%");
}
$("scrub").addEventListener("input", function(e){
  if(!isReciter()) return;
  var v = Number(e.target.value);
  if(isFinite(audio.duration)) audio.currentTime = v;
  setScrubP();
  $("elapsed").textContent = fmtTime(v);
});
/* سرعة التلاوة */
function applyRate(){
  var r = Number(S.rate) || 1;
  try{ audio.playbackRate = r; }catch(e){}
  $$("#speedRow .spchip").forEach(function(c){
    c.classList.toggle("sel", Math.abs((Number(c.getAttribute("data-rate"))||1) - r) < 0.01);
  });
}
$$("#speedRow .spchip").forEach(function(c){
  c.addEventListener("click", function(){
    S.rate = Number(c.getAttribute("data-rate")) || 1; save(); applyRate();
    toast("السرعة " + (S.rate === 1 ? "عادية" : toAr(String(S.rate).replace(".","٫")) + "×"));
  });
});
$("skipBack").addEventListener("click", function(){
  if(!isReciter()) return;
  audio.currentTime = Math.max(0, audio.currentTime - 10);
  $("elapsed").textContent = fmtTime(audio.currentTime);
});
$("skipFwd").addEventListener("click", function(){
  if(!isReciter()) return;
  var d = isFinite(audio.duration) ? audio.duration : audio.currentTime + 10;
  audio.currentTime = Math.min(d, audio.currentTime + 10);
  $("elapsed").textContent = fmtTime(audio.currentTime);
});
$("surahPrev").addEventListener("click", function(){
  if(!isReciter()) return;
  S.reciterSurah = Math.max(1, surahNo() - 1); save(); renderPlayerMode(); startReciter();
});
$("surahNext").addEventListener("click", function(){
  if(!isReciter()) return;
  S.reciterSurah = Math.min(114, surahNo() + 1); save(); renderPlayerMode(); startReciter();
});
$("surahPick").addEventListener("change", function(e){
  S.reciterSurah = Number(e.target.value); save(); renderPlayerMode();
  if(!audio.paused || radioState.want) startReciter();
});

/* ---------------- prayer times ---------------- */
var timings = null, prayerMeta = null;

function prayerCacheKey(){ return "qr_prayer_"+todayKey()+"_"+S.settings.city+"_"+S.settings.method; }

function loadPrayer(){
  var c = city();
  var cached = null;
  try{ cached = JSON.parse(localStorage.getItem(prayerCacheKey()) || "null"); }catch(e){}
  if(cached && cached.timings){ applyPrayer(cached.timings, cached.hijri, c.name); }
  var url = "https://api.aladhan.com/v1/timings/"+apiDate()+"?latitude="+c.lat+"&longitude="+c.lon+"&method="+S.settings.method+"&school=0";
  fetch(url,{cache:"no-store"}).then(function(r){ return r.json(); }).then(function(j){
    if(!j || !j.data || !j.data.timings) throw new Error("bad");
    var hijri = j.data.date && j.data.date.hijri ? j.data.date.hijri : null;
    try{ localStorage.setItem(prayerCacheKey(), JSON.stringify({timings:j.data.timings, hijri:hijri})); }catch(e){}
    applyPrayer(j.data.timings, hijri, c.name);
  }).catch(function(){
    if(!timings) $("countdown").textContent = "تعذّر جلب المواقيت";
  });
}

var HIJRI_MONTHS = {"Muharram":"محرم","Safar":"صفر","Rabi al-awwal":"ربيع الأول","Rabi al-thani":"ربيع الآخر",
 "Jumada al-awwal":"جمادى الأولى","Jumada al-thani":"جمادى الآخرة","Rajab":"رجب","Shaban":"شعبان",
 "Ramadan":"رمضان","Shawwal":"شوال","Dhu al-Qidah":"ذو القعدة","Dhu al-Hijjah":"ذو الحجة"};

function applyPrayer(t, hijri, placeName){
  timings = t; prayerMeta = hijri;
  $("placeLabel").textContent = placeName || city().name;
  if(hijri){
    var mn = HIJRI_MONTHS[hijri.month.en] || hijri.month.ar || hijri.month.en;
    /* أرقام لاتينية دائمًا: بعض ردود الـAPI بترجع الأرقام عربية-هندية */
    var _lat = function (v) { return String(v == null ? "" : v).replace(/[\u0660-\u0669]/g, function (c) { return "٠١٢٣٤٥٦٧٨٩".indexOf(c); }); };
    $("hijri").textContent = _lat(hijri.day)+" "+mn+" "+_lat(hijri.year)+" هـ";
  }
  renderPrayerList();
  tickCountdown();
}

function nextPrayerKey(nowMin){
  if(!timings) return "Fajr";
  for(var i=0;i<PRAYERS.length;i++){
    if(minutesOf(cleanTime(timings[PRAYERS[i].key])) > nowMin) return PRAYERS[i].key;
  }
  return PRAYERS[0].key;
}
function renderPrayerList(){
  if(!timings) return;
  var now = new Date(), nowMin = now.getHours()*60+now.getMinutes();
  var nk = nextPrayerKey(nowMin), html = "";
  for(var i=0;i<PRAYERS.length;i++){
    var p = PRAYERS[i], t = cleanTime(timings[p.key]);
    html += '<div class="pitem'+(p.key===nk?" now":"")+'"><div class="n">'+p.name+'</div><div class="t">'+fmtTimeAr(t)+'</div></div>';
  }
  $("plist").innerHTML = html;
}
function tickCountdown(){
  if(!timings) return;
  var now = new Date(), nowMin = now.getHours()*60+now.getMinutes();
  var key = nextPrayerKey(nowMin);
  var obj = PRAYERS.filter(function(p){ return p.key===key; })[0];
  var tstr = cleanTime(timings[key]);
  var target = new Date(now); target.setHours(0,0,0,0); target.setMinutes(minutesOf(tstr));
  if(target <= now) target.setDate(target.getDate()+1);
  var diff = Math.max(0, target-now);
  var leftMin = Math.floor(diff/60000);
  var _pl = $("prayerPlace");                     /* اسم المدينة في ترويسة المواقيت (كان بيفضل «—») */
  if(_pl) _pl.textContent = city().name;
  $("nextName").textContent = obj.name;
  $("nextTime").textContent = fmtTimeAr(tstr);
  $("countdown").textContent = "باقي " + arDur(leftMin);
}

/* ---------------- prayer reminders ---------------- */
function notifySupported(){ return ("Notification" in window); }
function requestNotify(){
  if(!notifySupported()){ toast("التنبيهات مش مدعومة في المتصفح ده"); return; }
  Notification.requestPermission().then(function(p){
    if(p==="granted") toast("تم تشغيل التنبيهات");
    else toast("التنبيهات مرفوضة من إعدادات المتصفح");
    renderSettings();
  });
}
function checkReminders(){
  if(!timings || !notifySupported() || Notification.permission !== "granted") return;
  var now = new Date(), nowMin = now.getHours()*60+now.getMinutes();
  var today = todayKey();
  if(!S.notified[today]) S.notified[today] = {};
  PRAYERS.forEach(function(p){
    if(!S.settings.notify[p.key]) return;
    var tmin = minutesOf(cleanTime(timings[p.key])) - Number(S.settings.minutesBefore||0);
    if(nowMin >= tmin && nowMin <= tmin+2 && !S.notified[today][p.key]){
      S.notified[today][p.key] = 1; save();
      var body = "باقي " + (S.settings.minutesBefore>0 ? S.settings.minutesBefore+" دقيقة على " : "") + p.name + " — " + cleanTime(timings[p.key]);
      try{ new Notification("مواقيت الصلاة", {body:body, tag:"prayer-"+p.key, dir:"rtl", lang:"ar"}); }catch(e){}
      toast(body);
    }
  });
}

/* ---------------- wird ---------------- */
function wirdRender(){
  var w = S.wird;
  if(!w.days) w.days = {};
  if(!w.target) w.target = 20;
  var today = todayKey(), n = w.days[today] || 0;
  $("wirdCount").textContent = String(n);
  /* v209: الفوتر بقى «الأسبوع X صفحة» و«Y أيام من ٧» بدل الهدف/إجمالي الأيام */
  var pct = Math.min(100, Math.round(n / w.target * 100));
  $("ring").style.setProperty("--p", pct);
  $("ringLabel").textContent = pct+"%";
  var keys = Object.keys(w.days).filter(function(k){ return w.days[k] > 0; });
  /* v213: السلسلة = أي يوم فيه صفحة واحدة على الأقل (الهدف حاجة والسلسلة حاجة).
     لو النهارده لسه صفر، العدّ يبدأ من امبارح لحد ما يقرأ. */
  var streak = 0, d = new Date();
  if(!((w.days[todayKey(d)]||0) > 0)) d.setDate(d.getDate()-1);
  while(true){
    var k = todayKey(d);
    if((w.days[k]||0) > 0){ streak++; d.setDate(d.getDate()-1); }
    else break;
  }
  $("wirdStreak").textContent = streak>0 ? ("متواصل "+arDays(streak)) : "ابدأ وردك";
  wirdWeekRender(streak, keys.length);
}

/* v209: بلوك الستريك — ٧ أيام، الأقدم يمين والنهارده أقصى الشمال */
/* v213: جمع عربي سليم لكلمة «يوم» */
function arDays(n){
  n = Number(n) || 0;
  if(n === 1) return "يوم واحد";
  if(n === 2) return "يومان";
  if(n >= 3 && n <= 10) return toAr(n) + " أيام";
  return toAr(n) + " يومًا";
}
function arDaysB(n){
  n = Number(n) || 0;
  if(n === 1) return "<b>يوم واحد</b>";
  if(n === 2) return "<b>يومان</b>";
  if(n >= 3 && n <= 10) return "<b>" + toAr(n) + "</b> أيام";
  return "<b>" + toAr(n) + "</b> يومًا";
}
function wirdWeekRender(streak, everDays){
  var first = !wirdWeekRender.done;
  wirdWeekRender.done = 1;
  var host = $("wirdWeek");
  if(!host) return;
  var w = S.wird || {}, days = w.days || {}, target = Number(w.target) || 20;
  var arr = [], now = new Date();
  for(var i = 6; i >= 0; i--){
    var dd = new Date(now.getTime()); dd.setDate(dd.getDate() - i);
    var kk = todayKey(dd);
    arr.push({ k: kk, n: Number(days[kk] || 0), today: i === 0, dom: dd.getDate() });
  }
  var weekTotal = arr.reduce(function(a, b){ return a + b.n; }, 0);
  var active = arr.filter(function(a){ return a.n > 0; }).length;
  /* أطول سلسلة على كل الأيام المسجلة */
  var allKeys = Object.keys(days).filter(function(k){ return Number(days[k]) > 0; }).sort();
  var longest = 0, run = 0, prev = null;
  allKeys.forEach(function(k){
    var t = new Date(k + "T00:00:00").getTime();
    if(prev !== null && Math.round((t - prev) / 86400000) === 1) run++;
    else run = 1;
    if(run > longest) longest = run;
    prev = t;
  });
  var html = "";
  arr.forEach(function(a){
    var cls = "wwkc" + (a.n > 0 ? "" : " is-off") + (a.today ? " is-today" : "");
    var h = "";
    if(a.n > 0){
      var pct = Math.round(a.n / target * 100);
      if(pct < 30) pct = 30;
      if(pct > 100) pct = 100;
      h = '<div class="wwkb" style="height:' + pct + '%"></div>';
    }
    html += '<div class="' + cls + '"><div class="wwkt">' + h + '</div><div class="wwkl">' + toAr(a.dom) + '</div></div>';
  });
  host.innerHTML = html;
  if(first){
    [].forEach.call(host.querySelectorAll(".wwkb"), function(b){ b.style.transition = "none"; });
    setTimeout(function(){ [].forEach.call(host.querySelectorAll(".wwkb"), function(b){ b.style.transition = ""; }); }, 60);
  }
  var box = $("wirdStreakBox");
  if(box){
    box.classList.toggle("is-new", !everDays);
    box.classList.toggle("is-broken", !!everDays && streak === 0);
  }
  if($("wirdStreakNum")) $("wirdStreakNum").textContent = toAr(streak);
  if($("wirdBest")) $("wirdBest").innerHTML = "أطول سلسلة " + arDaysB(longest);
  if($("wirdNote")) $("wirdNote").hidden = !(everDays && streak === 0);
  if($("wirdWeekTotal")) $("wirdWeekTotal").textContent = toAr(weekTotal);
  if($("wirdWeekDays")) $("wirdWeekDays").textContent = toAr(active);
  var btns = document.querySelectorAll(".wirdbtns .wbtn");
  [].forEach.call(btns, function(b){
    b.style.opacity = everDays ? "" : "0.45";
    b.style.pointerEvents = everDays ? "" : "none";
  });
}
function wirdAdd(delta){
  var w = S.wird; if(!w.days) w.days = {};
  var today = todayKey(), n = (w.days[today]||0) + delta;
  if(n < 0) n = 0;
  var was = (w.days[today]||0) >= w.target;
  w.days[today] = n; save(); wirdRender();
  var sn = $("wirdStreakNum");
  if(sn && delta > 0){ sn.classList.add("pulse"); setTimeout(function(){ sn.classList.remove("pulse"); }, 160); }
  if(!was && n >= w.target) toast("تم ورد اليوم، تقبّل الله");
}
/* ===== v223: تواريخ آخر تحديث لكل نوع محتوى ===== */
(function contentDates(){
  var btn = $("moreDates");
  if(!btn) return;
  var ROWS = [
    ["نص المصحف (الرسم العثماني)", "٢٥ ديسمبر ٢٠٢٦"],
    ["صفحات المصحف المرسومة", "٢٦ ديسمبر ٢٠٢٦"],
    ["قصص الأنبياء", "٢٦ ديسمبر ٢٠٢٦"],
    ["الأذكار", "٢٦ ديسمبر ٢٠٢٦"],
    ["أدعية القرآن وحصن المسلم", "٢٦ ديسمبر ٢٠٢٦"],
    ["السيرة", "٢٦ ديسمبر ٢٠٢٦"],
    ["أحكام التجويد", "٢٦ ديسمبر ٢٠٢٦"],
    ["قائمة القرّاء", "٢٥ ديسمبر ٢٠٢٦"]
  ];
  function build(){
    var ov = document.createElement("div");
    ov.className = "dcov";
    ov.innerHTML = '<div class="dccard" role="dialog" aria-modal="true" aria-label="تواريخ المحتوى">' +
      '<div class="dchd"><b>تواريخ المحتوى</b><button class="dcx" aria-label="إغلاق">✕</button></div>' +
      '<div class="dcbody" id="dcRows"></div></div>';
    document.body.appendChild(ov);
    var host = ov.querySelector("#dcRows");
    ROWS.forEach(function(r){
      var row = document.createElement("div");
      row.className = "qab-kv";
      row.style.display = "flex";
      row.style.justifyContent = "space-between";
      row.style.gap = "10px";
      row.style.fontSize = "15px";
      row.innerHTML = "<span>" + r[0] + "</span><b>" + r[1] + "</b>";
      host.appendChild(row);
    });
    var note = document.createElement("div");
    note.className = "qmkempty";
    note.textContent = "التواريخ دي بتتغير لما المحتوى نفسه يتغير، مش لما التطبيق يتحدث.";
    host.appendChild(note);
    ov.querySelector(".dcx").addEventListener("click", function(){ ov.remove(); });
    ov.addEventListener("click", function(e){ if(e.target === ov) ov.remove(); });
  }
  btn.addEventListener("click", build);
})();

/* ===== v223: اسمع وأنت مشغول — طابور قصص قصيرة ورا بعض ===== */
(function busyListen(){
  var btn = $("moreBusyListen");
  if(!btn) return;
  var queue = [], qi = 0, on = false, expect = "";
  function build(){
    var arr = (window.STORIES_SERIES || []).filter(function(s){ return s && s.state === "live"; });
    arr.sort(function(a, b){ return (Number(a.duration) || 9999) - (Number(b.duration) || 9999); });
    return arr;
  }
  function playOne(){
    if(qi >= queue.length){ on = false; toast("خلصت الحلقات"); return; }
    var s = queue[qi];
    expect = s.id;
    openStory(s.id, true);
    toast("بتسمع: " + s.name + " · " + toAr(qi + 1) + " من " + toAr(queue.length));
  }
  function start(){
    queue = build(); qi = 0; on = true;
    if(!queue.length){ toast("مفيش حلقات جاهزة"); return; }
    playOne();
  }
  /* العنصر بيتعمل وقت أول تشغيل، فالاستماع على مستوى المستند مش على العنصر */
  if(!window.__busyEndHooked){
    window.__busyEndHooked = 1;
    document.addEventListener("ended", function(e){
      var el = e.target;
      if(!el || el.id !== "storyAudio") return;
      if(!on) return;
      if(expect && String(el.currentSrc || "").indexOf(expect) === -1){ on = false; return; }
      qi++;
      setTimeout(playOne, 400);
    }, true);
  }
  btn.addEventListener("click", start);
})();

/* ===== v220: تحويل التاريخ هجري ↔ ميلادي (أم القرى من الجهاز) ===== */
(function dateConv(){
  var CAL = "islamic-umalqura";
  function hijriParts(d){
    try{
      var f = new Intl.DateTimeFormat("en-u-ca-" + CAL, { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
      var p = {};
      f.formatToParts(d).forEach(function(x){ if(x.type !== "literal") p[x.type] = x.value; });
      return { y: Number(p.year), m: Number(p.month), d: Number(p.day) };
    }catch(e){ return null; }
  }
  function gregToHijri(y, m, d){
    var dt = new Date(Date.UTC(y, m - 1, d));
    if(isNaN(dt.getTime())) return null;
    return hijriParts(dt);
  }
  function hijriToGreg(hy, hm, hd){
    /* بحث ثنائي على المدى الميلادي: أول يوم هجري >= المطلوب */
    var lo = Date.UTC(1900, 0, 1), hi = Date.UTC(2120, 0, 1), best = null;
    for(var i = 0; i < 60; i++){
      var mid = Math.floor((lo + hi) / 2);
      var dt = new Date(mid);
      var p = hijriParts(dt);
      if(!p){ return null; }
      var cmp = (p.y - hy) * 10000 + (p.m - hm) * 100 + (p.d - hd);
      if(cmp === 0){ best = dt; hi = mid - 86400000; lo = mid; }
      else if(cmp < 0){ lo = mid + 86400000; }
      else { hi = mid - 86400000; }
      if(hi < lo) break;
    }
    if(best){
      /* نرجع لأول يوم في الشهر المطابق */
      var d2 = new Date(best.getTime());
      for(var k = 0; k < 40; k++){
        var prev = new Date(d2.getTime() - 86400000);
        var pp = hijriParts(prev);
        if(pp && pp.y === hy && pp.m === hm && pp.d === hd) d2 = prev; else break;
      }
      return d2;
    }
    return null;
  }
  var MONTHS = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
  function iso(d){ return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + d.getUTCDate()).slice(-2); }
  function build(){
    var ov = document.createElement("div");
    ov.className = "dcov";
    ov.innerHTML =
      '<div class="dccard" role="dialog" aria-modal="true" aria-label="تحويل التاريخ">' +
        '<div class="dchd"><b>تحويل التاريخ</b><button class="dcx" aria-label="إغلاق">✕</button></div>' +
        '<div class="dcbody">' +
          '<label class="dclbl">ميلادي ← هجري</label>' +
          '<input id="dcG" class="qgoin" type="date" />' +
          '<div id="dcGout" class="dcout">—</div>' +
          '<label class="dclbl">هجري ← ميلادي</label>' +
          '<div class="dcrow">' +
            '<input id="dcHd" class="qgoin" type="text" inputmode="numeric" placeholder="يوم" />' +
            '<select id="dcHm" class="qgoin"></select>' +
            '<input id="dcHy" class="qgoin" type="text" inputmode="numeric" placeholder="سنة" />' +
          '</div>' +
          '<div id="dcHout" class="dcout">—</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    var g = ov.querySelector("#dcG"), gout = ov.querySelector("#dcGout"),
        hd = ov.querySelector("#dcHd"), hm = ov.querySelector("#dcHm"), hy = ov.querySelector("#dcHy"),
        hout = ov.querySelector("#dcHout");
    MONTHS.forEach(function(m, i){ var o = document.createElement("option"); o.value = String(i + 1); o.textContent = m; hm.appendChild(o); });
    var now = new Date();
    g.value = iso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
    var hp = gregToHijri(now.getFullYear(), now.getMonth() + 1, now.getDate());
    if(hp){ hy.value = String(hp.y); hm.value = String(hp.m); hd.value = String(hp.d); }
    function convG(){
      var v = String(g.value || "");
      var m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if(!m){ gout.textContent = "اختار تاريخ"; return; }
      var p = gregToHijri(Number(m[1]), Number(m[2]), Number(m[3]));
      gout.textContent = p ? (toAr(p.d) + " " + MONTHS[p.m - 1] + " " + toAr(p.y) + " هـ") : "مش قادر أحوّل";
    }
    function convH(){
      var d = digitsNum(hd.value), mo = Number(hm.value), y = digitsNum(hy.value);
      if(!d || !mo || !y){ hout.textContent = "اكمل اليوم والشهر والسنة"; return; }
      var dt = hijriToGreg(y, mo, d);
      if(!dt){ hout.textContent = "مش قادر أحوّل"; return; }
      hout.textContent = toAr(dt.getUTCDate()) + " / " + toAr(dt.getUTCMonth() + 1) + " / " + toAr(dt.getUTCFullYear()) + " م  ·  " + iso(dt);
    }
    g.addEventListener("change", convG);
    hd.addEventListener("input", convH); hy.addEventListener("input", convH); hm.addEventListener("change", convH);
    ov.querySelector(".dcx").addEventListener("click", function(){ ov.remove(); });
    ov.addEventListener("click", function(e){ if(e.target === ov) ov.remove(); });
    convG(); convH();
  }
  var btn = $("moreDateConv");
  if(btn) btn.addEventListener("click", build);
})();

/* ===== v217: علامات الحفظ بأسماء ===== */
(function qMarks(){
  var btn = $("qMarkBtn"), back = $("qMkBack"), panel = $("qMkPanel");
  if(!btn || !panel) return;
  var inp = $("qMkName"), add = $("qMkAdd"), list = $("qMkList"), where = $("qMkWhere");
  function marks(){
    if(!S.marks) S.marks = [];
    return S.marks;
  }
  function render(){
    var m = marks();
    if(where) where.textContent = m.length ? toAr(m.length) + " علامة" : "مفيش علامات لسه";
    if(!list) return;
    if(!m.length){ list.innerHTML = '<div class="qmkempty">لسه مفيش علامات. سمّي علامة واحفظها.</div>'; return; }
    list.innerHTML = m.map(function(x, i){
      return '<div class="qmkrow" data-i="' + i + '">' +
        '<button class="qmkgo" data-i="' + i + '">' + (x.name || "علامة") +
        '<span>' + (x.surahName ? x.surahName + " · " : "") + "صفحة " + toAr(x.page) + '</span></button>' +
        '<button class="qmkdel" data-del="' + i + '" aria-label="امسح العلامة">✕</button>' +
      '</div>';
    }).join("");
  }
  function open(){
    render();
    panel.style.display = "block"; back.style.display = "block";
    if(inp){ inp.value = ""; setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 60); }
  }
  function close(){ panel.style.display = "none"; back.style.display = "none"; }
  function saveMark(){
    var nm = inp ? String(inp.value || "").trim() : "";
    if(!nm){ toast("اكتب اسم للعلامة"); return; }
    marks().push({
      name: nm, page: pageNo,
      surah: curSurah ? curSurah.number : 0,
      surahName: curSurah ? curSurah.name : "",
      at: Date.now()
    });
    save(); render();
    if(inp) inp.value = "";
    toast("اتحفظت: " + nm);
  }
  btn.addEventListener("click", open);
  if(back) back.addEventListener("click", close);
  var cl = $("qMkClose"); if(cl) cl.addEventListener("click", close);
  if(add) add.addEventListener("click", saveMark);
  if(inp) inp.addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); saveMark(); } });
  if(list) list.addEventListener("click", function(e){
    var d = e.target.closest ? e.target.closest("[data-del]") : null;
    if(d){
      var i = Number(d.getAttribute("data-del"));
      var m = marks();
      if(m[i]){ var nm = m[i].name; m.splice(i, 1); save(); render(); toast("اتمسحت: " + nm); }
      return;
    }
    var g = e.target.closest ? e.target.closest("[data-i]") : null;
    if(!g) return;
    var k = marks()[Number(g.getAttribute("data-i"))];
    if(!k) return;
    close();
    if(k.surah) openSurah(k.surah, 0);
    setTimeout(function(){ if(k.page) renderPage(k.page, 0); }, 900);
  });
})();

/* ===== v216: onboarding — ٣ شاشات أول مرة بس ===== */
(function onboarding(){
  var KEY = "qr_onb_v1", tries = 0, i = 0;
  var SLIDES = [
    { t: "المصحف", d: "اقرأ بالرسم العثماني، مع تظليل الآية وتفسير ميسر.", p: "M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5z" },
    { t: "اسمع", d: "إذاعة القرآن الكريم، قرّاء، وقصص الأنبياء بصوت واضح.", p: "M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z" },
    { t: "وردك", d: "حدّد ورقك اليومي، وكمّل سلسلتك يوم بيوم.", p: "M12 3a9 9 0 1 0 9 9h-9V3z" }
  ];
  function seen(){ try{ return localStorage.getItem(KEY) === "1"; }catch(e){ return true; } }
  function wnOpen(){
    var els = document.querySelectorAll('[id^="wn"],[class^="wn"],[class*=" wn"]');
    for(var k=0;k<els.length;k++){
      var el = els[k];
      if(getComputedStyle(el).position !== "fixed") continue;
      var r = el.getBoundingClientRect();
      if(r.height > 200 && r.width > 200) return true;
    }
    return false;
  }
  function build(){
    var ov = document.createElement("div");
    ov.className = "onbov";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "جولة تعريفية");
    ov.innerHTML =
      '<div class="onbcard">' +
        '<button class="onbskip" type="button">تخطي</button>' +
        '<div class="onbico"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="onbPath" d=""/></svg></div>' +
        '<div class="onbt" id="onbT"></div>' +
        '<div class="onbd" id="onbD"></div>' +
        '<div class="onbdots" id="onbDots"></div>' +
        '<button class="onbnext" type="button" id="onbNext">التالي</button>' +
      '</div>';
    document.body.appendChild(ov);
    var path = ov.querySelector("#onbPath"), t = ov.querySelector("#onbT"), d = ov.querySelector("#onbD"),
        dots = ov.querySelector("#onbDots"), next = ov.querySelector("#onbNext"), skip = ov.querySelector(".onbskip");
    function paint(){
      var s = SLIDES[i];
      path.setAttribute("d", s.p);
      t.textContent = s.t;
      d.textContent = s.d;
      next.textContent = (i === SLIDES.length - 1) ? "ابدأ" : "التالي";
      var h = "";
      for(var k=0;k<SLIDES.length;k++) h += '<i class="' + (k === i ? "on" : "") + '"></i>';
      dots.innerHTML = h;
    }
    function done(){
      try{ localStorage.setItem(KEY, "1"); }catch(e){}
      ov.classList.add("out");
      setTimeout(function(){ if(ov.parentNode) ov.parentNode.removeChild(ov); }, 220);
    }
    next.addEventListener("click", function(){
      if(i < SLIDES.length - 1){ i++; paint(); return; }
      done();
    });
    skip.addEventListener("click", done);
    paint();
    return ov;
  }
  function run(){
    if(seen()) return;
    if(wnOpen() && tries < 30){ tries++; setTimeout(run, 1200); return; }
    if(!document.body) return;
    build();
  }
  setTimeout(run, 2000);
})();

/* ===== v215: «ورد اليوم» بيفتح لوحده أول ما تفتح التطبيق (مرة واحدة في اليوم) ===== */
(function wirdNudge(){
  var tries = 0;
  function wnOpen(){
    var els = document.querySelectorAll('[id^="wn"],[class^="wn"],[class*=" wn"]');
    for(var i=0;i<els.length;i++){
      var el = els[i];
      if(getComputedStyle(el).position !== "fixed") continue;
      var r = el.getBoundingClientRect();
      if(r.height > 200 && r.width > 200) return true;
    }
    return false;
  }
  function run(){
    try{
      /* لو شيت «إيه الجديد» فاتح، نستنى لحد ما يتقفل بدل ما التنبيه يروح تحته */
      if(wnOpen() && tries < 30){ tries++; setTimeout(run, 1200); return; }
      var w = S.wird || {}, target = Number(w.target) || 20;
      var today = todayKey(), n = Number((w.days || {})[today] || 0);
      var KEY = "qr_wird_nudge";
      if(localStorage.getItem(KEY) === today) return;   /* اتفتح النهاردة خلاص */
      if(n >= target) return;                            /* ورده خلص */
      var rv = $("view-quran");
      if(rv && rv.classList.contains("reading")) return; /* جوه المصحف — متقاطعوش */
      localStorage.setItem(KEY, today);
      showView("home");
      var box = $("wirdStreakBox");
      if(box){
        box.scrollIntoView({block: "center", behavior: "smooth"});
        box.classList.add("wird-nudge");
        setTimeout(function(){ box.classList.remove("wird-nudge"); }, 2800);
      }
      toast("وردك النهاردة: " + toAr(n) + " من " + toAr(target));
    }catch(e){}
  }
  setTimeout(run, 2400);
})();

$("wirdPlus").addEventListener("click", function(){ wirdAdd(1); });
$("wirdMinus").addEventListener("click", function(){ wirdAdd(-1); });

/* ---------------- quran ---------------- */
var surahList = null, curSurah = null, curAyahs = [], playIdx = -1;
var qAudio = $("qAudio");

function reciter(){ 
  var id = S.quran.reciter;
  for(var i=0;i<RECITERS.length;i++) if(RECITERS[i].id===id) return RECITERS[i];
  return RECITERS[0];
}
function setQuranFont(){
  /* v106: حجم خط المصحف ثابت — الإعداد اتشال بطلب سراج */
}

var surahListAsked = false;
function ensureSurahList(){
  if(surahListAsked) return;
  surahListAsked = true;
  loadSurahList();
}
function loadSurahList(){
  if(!surahList && $("surahList")) $("surahList").innerHTML = skelRows(8);
  /* أسماء السور من quran/surahs.json (بدون تشكيل)
     (King Fahd Complex chapter list) — nothing here is typed by hand */
  var cached = null;
  try{ cached = JSON.parse(localStorage.getItem("qr_surah_list_v2")||"null"); }catch(e){}
  if(cached && cached.length === 114){ surahList = cached; renderSurahList(); renderSurahPicker(); }
  fetch("quran/surahs.json").then(function(r){ return r.json(); }).then(function(j){
    if(!j || j.length !== 114) throw new Error("bad");
    surahList = j;
    try{ localStorage.setItem("qr_surah_list_v2", JSON.stringify(j)); }catch(e){}
    renderSurahList();
    renderSurahPicker();
    renderHomeShelves();
    /* أي مكان كان رسم اسم السورة قبل ما القايمة توصل (كان بيطلع «سورة 1») يتعاد رسمه */
    try{ renderPlayerMode(); }catch(e){}
    try{ renderHome(); }catch(e){}
    try{ if(typeof renderStations === "function") renderStations(); }catch(e){}
    try{
      var _nm = $("homeNowName");
      if(_nm && isReciter()) _nm.textContent = currentStation().name + " — " + surahName(surahNo());
      var _ri = document.querySelector("#recentItem .dt span");
      if(_ri && isReciter()) _ri.textContent = "سورة " + surahName(surahNo());
      var _mn = $("miniName");
      if(_mn && isReciter()) _mn.textContent = currentStation().name + " — " + surahName(surahNo());
    }catch(e){}
  }).catch(function(){
    surahListAsked = false;
    if(!surahList && $("surahList")) $("surahList").innerHTML = '<div class="empty">تعذّر تحميل قائمة السور.<br>تأكد من الإنترنت وحاول تاني.</div>';
  });
}
/* ================= فهرس المصحف: سورة / جزء ================= */
var qSeg = "surah", juzList = null;

function juzLoad(){
  if(juzList) return;
  try{ var c = JSON.parse(localStorage.getItem("qr_juz_v1")||"null"); if(c && c.length === 30) juzList = c; }catch(e){}
  fetch("quran/juz.json").then(function(r){ return r.json(); }).then(function(j){
    if(!j || j.length !== 30) return;
    juzList = j;
    try{ localStorage.setItem("qr_juz_v1", JSON.stringify(j)); }catch(e){}
    if(qSeg === "juz") renderSurahList();
  }).catch(function(){});
}
function qSegSet(v){
  qSeg = (v === "juz") ? "juz" : "surah";
  var bs = document.querySelectorAll("#qSeg button");
  for(var i=0;i<bs.length;i++){
    var on = bs[i].getAttribute("data-qseg") === qSeg;
    bs[i].classList.toggle("on", on);
    bs[i].setAttribute("aria-selected", on ? "true" : "false");
  }
  var si = $("surahSearch");
  if(si) si.setAttribute("placeholder", qSeg === "juz" ? "بحث برقم الجزء أو اسم السورة" : "بحث باسم السورة");
  if(qSeg === "juz") juzLoad();
  renderSurahList();
  var segEl = $("qSeg");
  if(segEl){
    var top = segEl.getBoundingClientRect().top + (window.pageYOffset || 0) - 8;
    window.scrollTo(0, top < 0 ? 0 : top);
  }
}
/* تشغيل التلاوة من الفهرس: يفتح السورة وبعدين يبدأ من الآية المطلوبة */
function qPlayFrom(s, a){
  openSurah(s, a || 0);
  var tries = 0;
  (function wait(){
    tries++;
    if(curSurah && curSurah.number === s && curAyahs.length){
      if(typeof userLetGo === "function") userLetGo();
      playAyah((a && a > 0) ? indexOfAyah(a) : 0);
      return;
    }
    if(tries < 50) setTimeout(wait, 120);
  })();
}
function renderSurahList(){
  var host = $("surahList");
  if(!host || !surahList) return;
  var q = ($("surahSearch") && $("surahSearch").value || "").trim();
  var items = [];
  if(qSeg === "juz"){
    juzLoad();
    (juzList || []).forEach(function(j){
      var m = surahMeta(j.surah);
      var nm = m ? m.name : ("سورة " + j.surah);
      var label = "الجزء " + j.juz;
      var sub = "يبدأ من " + nm + " — آية " + j.ayah;
      if(q && label.indexOf(q) === -1 && String(j.juz).indexOf(q) === -1 && nm.indexOf(q) === -1) return;
      items.push({k:j.juz, label:label, sub:sub, s:j.surah, a:j.ayah});
    });
  } else {
    surahList.forEach(function(s){
      if(q && s.name.indexOf(q) === -1 && String(s.number).indexOf(q) === -1 && String(s.englishName).toLowerCase().indexOf(q.toLowerCase()) === -1) return;
      items.push({k:s.number, label:"سورة " + s.name,
                  sub:(s.placeAr || "") + " · عدد الآيات: " + s.numberOfAyahs,
                  s:s.number, a:0});
    });
  }
  /* بند ١٣٣: قايمة السور ١١٤ كارت — بتترسم على دفعات (٢٠ + الباقي مع السكرول).
     الفلتر فوق بيفلتر على surahList كلها قبل الرسم، فاللي مش مرسوم بيتلاقى بالبحث. */
  QRLazy.render(host, items, function(it){
    var el = document.createElement("div");
    el.className = "qcard";
    el.setAttribute("data-k", it.k);
    el.setAttribute("data-s", it.s);
    el.setAttribute("data-a", it.a);
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", it.label);
    el.innerHTML =
      '<button class="qplay" data-play="1" aria-label="تشغيل ' + it.label + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg>' +
      '</button>' +
      '<div class="qt"><b>' + it.label + '</b><span>' + it.sub + '</span></div>' +
      '<span class="qrosette"><i>' + it.k + '</i></span>';
    return el;
  }, {key:function(it){ return it.k; }});
  if(!items.length) host.innerHTML = '<div class="empty">مفيش نتائج</div>';
  var rail = $("qRail");
  if(rail){
    var marks = (qSeg === "juz") ? [1,5,10,15,20,25,30] : [1,10,20,30,40,50,60,70,80,90,100,114];
    rail.innerHTML = marks.map(function(m){
      return '<button data-jump="' + m + '" aria-label="اذهب إلى ' + m + '">' + m + '</button>';
    }).join("");
  }
}
/* أحداث الفهرس — مرة واحدة، تفويض على العناصر */
(function(){
  var seg = $("qSeg");
  if(seg) seg.addEventListener("click", function(e){
    var b = e.target.closest ? e.target.closest("[data-qseg]") : null;
    if(b) qSegSet(b.getAttribute("data-qseg"));
  });
  var railEl = $("qRail");
  if(railEl) railEl.addEventListener("click", function(e){
    var b = e.target.closest ? e.target.closest("[data-jump]") : null;
    if(!b) return;
    var jump = b.getAttribute("data-jump");
    /* القايمة بترسم على دفعات: نرسم لحد الصفحة المطلوبة الأول، وبعدين ننط */
    var card = document.querySelector('.qcard[data-k="' + jump + '"]');
    if(!card){
      QRLazy.ensureKey($("surahList"), jump);
      card = document.querySelector('.qcard[data-k="' + jump + '"]');
    }
    if(card && card.scrollIntoView) card.scrollIntoView({behavior:"smooth", block:"center"});
  });
  var host = $("surahList");
  if(host) host.addEventListener("click", function(e){
    var card = e.target.closest ? e.target.closest(".qcard") : null;
    if(!card) return;
    var sn = Number(card.getAttribute("data-s")), ay = Number(card.getAttribute("data-a")) || 0;
    if(e.target.closest("[data-play]")){ qPlayFrom(sn, ay); return; }
    openSurah(sn, ay);
  });
  if(host) host.addEventListener("keydown", function(e){
    if(e.key !== "Enter" && e.key !== " ") return;
    var card = e.target.closest ? e.target.closest(".qcard") : null;
    if(!card) return;
    e.preventDefault();
    openSurah(Number(card.getAttribute("data-s")), Number(card.getAttribute("data-a")) || 0);
  });
})();

function indexOfAyah(ayahInSurah){
  for(var i=0;i<curAyahs.length;i++) if(curAyahs[i].numberInSurah===ayahInSurah) return i;
  return 0;
}
/* ---- recitation follows the text ---- */
var followUser = false;      /* true once he scrolls the page himself */
var followLock = 0;

function userTookOver(){
  followUser = true;
  followLock = Date.now();
  $("qtext").classList.remove("following");
}
function userLetGo(){ followUser = false; $("qtext").classList.add("following"); }

var progScroll = false;
window.addEventListener("scroll", function(){ if(!progScroll) userTookOver(); }, {passive:true});
window.addEventListener("touchstart", function(){ followLock = Date.now(); }, {passive:true});
window.addEventListener("wheel", userTookOver, {passive:true});
window.addEventListener("keydown", function(e){
  if(e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "PageDown" || e.key === "PageUp" || e.key === " ") userTookOver();
});

var CUR_MARK = "";                      /* آخر آية اتعلّمت — بتفضل معاها لو قلبت ورجعت */
function markCur(key){
  var host = $("qtext");
  if(!host || !key) return null;
  CUR_MARK = key;
  var olds = host.querySelectorAll(".cur");
  for(var k=0;k<olds.length;k++) olds[k].classList.remove("cur");
  /* الآية الواحدة بتتقسم على أكتر من سطر (كل سطر مقطع لوحده)، فلازم نعلّم كل المقاطع */
  var els = host.querySelectorAll('[data-ayah="' + key + '"]');
  if(!els.length) return null;
  for(var m=0;m<els.length;m++) els[m].classList.add("cur");
  try{ keepInView(els[0]); }catch(e){ }
  return els[0];
}

/* v219: شيل التظليل خالص (دوسة على نفس الآية أو على مساحة فاضية) */
function markClear(){
  CUR_MARK = "";
  var host = $("qtext");
  if(host){
    var olds = host.querySelectorAll(".cur");
    for(var k=0;k<olds.length;k++) olds[k].classList.remove("cur");
  }
}
function highlight(i){
  var host = $("qtext");
  if(host){
    var olds = host.querySelectorAll(".cur");
    for(var k=0;k<olds.length;k++) olds[k].classList.remove("cur");
  }
  var el = null;
  var a = (curAyahs && curAyahs[i]) ? curAyahs[i] : null;
  if(host && a){
    var key = a.surah + ":" + a.numberInSurah;
    var marks = host.querySelectorAll('[data-ayah="' + key + '"]');
    for(var m=0;m<marks.length;m++){ marks[m].classList.add("cur"); if(!el) el = marks[m]; }
  }
  if(!el) el = $("ay-"+i);              /* التخطيط القديم (غير QCF) */
  if(el && !el.classList.contains("cur")) el.classList.add("cur");
  keepInView(el);
}

/* keep the recited ayah on screen, but never fight his own scrolling */
function keepInView(el){
  if(!el || followUser) return;
  var r = el.getBoundingClientRect();
  var top = 120, bottom = window.innerHeight - 150;
  if(r.top >= top && r.bottom <= bottom) return;
  var y = window.scrollY + r.top - (window.innerHeight * 0.42);
  progScroll = true;
  window.scrollTo({top: y < 0 ? 0 : y, behavior: "smooth"});
  setTimeout(function(){ progScroll = false; }, 900);
}
/* v187: النسخة القديمة من playAyah اتشالت — الشغالة هي اللي تحت (كانت معرّفة مرتين،
   واللي كانت بتشتغل هي الأخيرة، فأي تعديل هنا كان بيروح على الفاضي) */
function setQPlay(playing){
  var i1 = $("qPlayIcon"), i2 = $("qPauseIcon"), lb = $("qPlayLbl");
  var selOn = (typeof selKey !== "undefined") && !!selKey;
  if(i1) i1.style.display = playing ? "none" : "block";
  if(i2) i2.style.display = playing ? "block" : "none";
  if(lb) lb.textContent = playing ? "إيقاف" : (selOn ? "اسمع الآية" : "تشغيل");
}
function stopQuranAudio(){
  plPause("quran");
  playIdx = -1;
  setQPlay(false);
}
qAudio.addEventListener("ended", function(){
  /* v177: التكرار (آية/سورة) بياخد القرار الأول — لو رجّع true مفيش تقدّم */
  try{ if(window.QREP && QREP.onEnded()) return; }catch(e){ }
  if(playSingle){ playSingle = false; playIdx = -1; setQPlay(false); msState("paused"); return; }
  if(playIdx > -1) playAyah(playIdx+1);
});
qAudio.addEventListener("pause", function(){ if(playIdx > -1 && qAudio.ended === false) msState("paused"); setQPlay(false); });
qAudio.addEventListener("playing", function(){ setQPlay(true); plNote("quran"); });
qAudio.addEventListener("pause", function(){ plPaused("quran"); });
qAudio.addEventListener("timeupdate", function(){ msPosition(); });
qAudio.addEventListener("error", function(){
  if(playIdx > -1) setQPlay(false);
  /* v183: من غير نت المصحف مايشتغلش — نقول للمستخدم بدل ما يفضل ساكت */
  if(typeof navigator !== "undefined" && navigator.onLine === false) offlineQuranMsg();
});

function scrollToSaved(){
  if(S.quran.surah === (curSurah && curSurah.number) && S.quran.ayah > 0){
    var i = indexOfAyah(S.quran.ayah);
    highlight(i);
    var el = $("ay-"+i); if(el && el.scrollIntoView) el.scrollIntoView({block:"center"});
  }
}

$("surahSearch").addEventListener("input", renderSurahList);
if($("qExit")) $("qExit").addEventListener("click", function(){ closeReader(); });
$("readerBack").addEventListener("click", function(){ closeReader(); });
$("qPlayBtn").addEventListener("click", function(){
  if(stEl && !stEl.paused) stEl.pause();
  if(playIdx > -1 && !qAudio.paused){ stopQuranAudio(); return; }
  userLetGo();
  if(selIdx > -1 && selKey){ playSelAyah(); return; }
  /* v180: الأولوية للآية المعلّمة في الصفحة (اللي المستخدم فتحها) مش لأول آية في الصفحة */
  var i = -1;
  if(CUR_MARK){
    for(var kk = 0; kk < curAyahs.length; kk++){
      if((curAyahs[kk].surah + ":" + curAyahs[kk].numberInSurah) === CUR_MARK){ i = kk; break; }
    }
  }
  if(i < 0 && playIdx > -1) i = playIdx;
  if(i < 0 && S.quran.surah === curSurah.number && S.quran.ayah > 0) i = indexOfAyah(S.quran.ayah);
  if(i < 0) i = 0;
  playAyah(i);
});
/* السابق/التالي في صفحة المصحف: بيحركوا موضع القراءة نفسه، مش التشغيل بس */
/* v187: النسخة القديمة من stepAyah اتشالت — الشغالة هي اللي تحت (اللي بتقلب الصفحة عند الطرف) */
$("qPrev").addEventListener("click", function(){ stepAyah(-1); });
$("qNext").addEventListener("click", function(){ stepAyah(1); });
$("reciterSel").addEventListener("change", function(e){
  S.quran.reciter = e.target.value; save();
  if(playIdx > -1) playAyah(playIdx);
  toast("القارئ: "+reciter().name);
});

function renderResume(){
  var box = $("resumeBox");
  /* v202: بيانات قديمة/غريبة في localStorage ممكن تكون كائن مش رقم — نتحقق من النوع الأول
     (كان بيطلع «سورة [object Object]» على الشاشة الرئيسية). */
  var su = S.quran.surah, ay = S.quran.ayah;
  if(su && typeof su !== "string" && typeof su !== "number") su = su.number || su.n || su.surah || su.id || 0;
  if(ay && typeof ay !== "string" && typeof ay !== "number") ay = ay.number || ay.n || ay.ayah || 0;
  su = Number(su) || 0; ay = Number(ay) || 0;
  S.quran.surah = su; S.quran.ayah = ay;
  if(!su || !ay){ box.style.display = "none"; return; }
  box.style.display = "block";
  $("resumeText").textContent = "آخر وقفة: "+surahTitle(su)+" — آية "+toAr(ay);
}
$("resumeBtn").addEventListener("click", function(){ openSurah(S.quran.surah, S.quran.ayah); });

/* ---------------- adhkar ---------------- */
var ADHKAR = {
  morning:[
    {id:"m1", n:1, t:"أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ."},
    {id:"m2", n:1, t:"اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ."},
    {id:"m3", n:1, t:"اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ."},
    {id:"m4", n:3, t:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ."},
    {id:"m5", n:3, t:"رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا."},
    {id:"m6", n:3, t:"اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ."},
    {id:"m7", n:7, t:"حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ."},
    {id:"m8", n:100, t:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ."},
    {id:"m9", n:100, t:"أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ."},
    {id:"m10", n:10, t:"لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ."}
  ],
  evening:[
    {id:"e1", n:1, t:"أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ."},
    {id:"e2", n:1, t:"اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ."},
    {id:"e3", n:1, t:"اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ."},
    {id:"e4", n:3, t:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ."},
    {id:"e5", n:3, t:"أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ."},
    {id:"e6", n:3, t:"رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا."},
    {id:"e7", n:7, t:"حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ."},
    {id:"e8", n:100, t:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ."},
    {id:"e9", n:100, t:"أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ."},
    {id:"e10", n:10, t:"لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ."}
  ]
};
var adhPeriod = "morning";

function adhkarToday(){
  var today = todayKey();
  if(S.adhkar.date !== today){ S.adhkar = {date:today, morning:{}, evening:{}}; save(); }
  if(!S.adhkar.morning) S.adhkar.morning = {};
  if(!S.adhkar.evening) S.adhkar.evening = {};
  return S.adhkar;
}
var adhCache = [], adhCounts = {}, adhAt = 0, ADH_CHUNK = 8;
function adhProgress(){
  var st = adhkarToday(), list = ADHKAR[adhPeriod], counts = st[adhPeriod] || {};
  var done = 0;
  list.forEach(function(it){ if((counts[it.id]||0) >= it.n) done++; });
  var pEl = $("adhkarProgress"), bEl = $("adhkarBar");
  if(pEl) pEl.textContent = done+" من "+list.length;
  if(bEl) bEl.style.width = Math.round(done/list.length*100)+"%";
}
function adhCard(item, counts){
  var c = counts[item.id] || 0;
  var card = document.createElement("div");
  card.className = "dhikr" + (c >= item.n ? " done":"");
  card.setAttribute("data-dh", item.id);
  card.innerHTML = '<p>'+item.t+'</p><div class="dfoot"><div class="cnt">'+
    (c >= item.n ? "تم ✓" : c+" من "+item.n)+'</div><button class="tap">'+
    (c >= item.n ? "تم" : "اذكر")+'</button></div>';
  card.querySelector(".tap").addEventListener("click", function(){
    var st2 = adhkarToday();
    var cc = (st2[adhPeriod][item.id] || 0) + 1;
    if(cc > item.n) cc = item.n;
    st2[adhPeriod][item.id] = cc; save();
    card.classList.toggle("done", cc >= item.n);
    card.querySelector(".cnt").textContent = cc >= item.n ? "تم ✓" : cc+" من "+item.n;
    card.querySelector(".tap").textContent = cc >= item.n ? "تم" : "اذكر";
    adhProgress();
    if(cc >= item.n) toast("تم ✓");
  });
  return card;
}
function adhMore(){
  var host = $("adhkarList");
  if(!host || adhAt >= adhCache.length) return;
  var end = Math.min(adhAt + ADH_CHUNK, adhCache.length);
  var frag = document.createDocumentFragment();
  for(var i=adhAt;i<end;i++) frag.appendChild(adhCard(adhCache[i], adhCounts));
  host.appendChild(frag);
  adhAt = end;
  if(adhAt < adhCache.length) setTimeout(adhMore, 0);
}
function renderAdhkar(){
  var st = adhkarToday();
  var list = ADHKAR[adhPeriod];
  var host = $("adhkarList");
  if(!host) return;
  adhCache = list; adhCounts = st[adhPeriod] || {}; adhAt = 0;
  host.innerHTML = "";
  adhProgress();
  adhMore();
}
var adhReady = false;
function ensureAdhkar(){ if(adhReady) return; adhReady = true; renderAdhkar(); }
$$(".seg button").forEach(function(b){
  b.addEventListener("click", function(){
    adhPeriod = b.getAttribute("data-period");
    $$(".seg button").forEach(function(x){ x.classList.toggle("on", x===b); });
    renderAdhkar();
  });
});
$("adhkarReset").addEventListener("click", function(){
  adhkarToday()[adhPeriod] = {};
  save(); adhReady = true; renderAdhkar(); toast("تم تصفير عدّاد "+ (adhPeriod==="morning"?"الصباح":"المساء"));
});

/* ---------------- qibla ---------------- */
var KAABA = {lat:21.4225, lon:39.8262};
var qiblaBearing = null;
function bearingTo(lat1, lon1, lat2, lon2){
  var toRad = Math.PI/180, toDeg = 180/Math.PI;
  var dLon = (lon2-lon1)*toRad;
  var y = Math.sin(dLon) * Math.cos(lat2*toRad);
  var x = Math.cos(lat1*toRad)*Math.sin(lat2*toRad) - Math.sin(lat1*toRad)*Math.cos(lat2*toRad)*Math.cos(dLon);
  return (Math.atan2(y,x)*toDeg + 360) % 360;
}
function distanceTo(lat1, lon1, lat2, lon2){
  var R = 6371, toRad = Math.PI/180;
  var dLat = (lat2-lat1)*toRad, dLon = (lon2-lon1)*toRad;
  var a = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(lat1*toRad)*Math.cos(lat2*toRad)*Math.sin(dLon/2)*Math.sin(dLon/2);
  return Math.round(R*2*Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}
function renderQibla(){
  var c = city();
  qiblaBearing = bearingTo(c.lat, c.lon, KAABA.lat, KAABA.lon);
  $("qiblaDeg").textContent = arNum(Math.round(qiblaBearing))+"°";
  $("qiblaFrom").textContent = c.name;
  $("qiblaDist").textContent = arNum(Math.round(distanceTo(c.lat, c.lon, KAABA.lat, KAABA.lon)).toLocaleString("en-US").replace(/,/g,","))+" كم";
  $("needle").style.transform = "rotate("+qiblaBearing+"deg)";
  $("qiblaHint").textContent = "من الشمال، لفّ الموبايل ناحية "+arNum(Math.round(qiblaBearing))+"°";
}
function onOrientation(e){
  var heading = null;
  if(typeof e.webkitCompassHeading === "number" && !isNaN(e.webkitCompassHeading)) heading = e.webkitCompassHeading;
  else if(typeof e.alpha === "number"){
    heading = 360 - e.alpha;
    if(e.absolute === false) heading = 360 - e.alpha;
  }
  if(heading === null || qiblaBearing === null) return;
  var rot = qiblaBearing - heading;
  $("needle").style.transform = "rotate("+rot+"deg)";
  $("qiblaDeg").textContent = arNum(Math.round(qiblaBearing))+"°";
  var off = ((qiblaBearing - heading + 540) % 360) - 180;
  $("qiblaHint").textContent = Math.abs(off) < 5 ? "أنت في اتجاه القبلة ✓" : "لفّ الموبايل " + (off>0 ? "يمين" : "شمال") + " " + arNum(Math.abs(Math.round(off))) + "°";
  $("qiblaHint").style.color = Math.abs(off) < 5 ? "#7fd1a8" : "";
}
function startCompass(){
  if(typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function"){
    DeviceOrientationEvent.requestPermission().then(function(p){
      if(p === "granted"){ window.addEventListener("deviceorientation", onOrientation); toast("البوصلة شغالة"); }
      else toast("محتاج إذن البوصلة من إعدادات سفاري");
    }).catch(function(){ toast("مش قادر أفتح البوصلة"); });
  } else if(window.DeviceOrientationEvent){
    window.addEventListener("deviceorientationabsolute", onOrientation);
    window.addEventListener("deviceorientation", onOrientation);
    toast("البوصلة شغالة");
  } else {
    toast("جهازك مش بيدعم البوصلة");
  }
}
$("compassBtn").addEventListener("click", startCompass);

/* ---------------- theme ---------------- */
function themeInfo(id){
  for(var i=0;i<THEMES.length;i++) if(THEMES[i].id===id) return THEMES[i];
  return THEMES[0];
}
/* الوضع الليلي إعداد مستقل عن الثيم: تلقائي / مفعّل / مقفول */
function sysDark(){ return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); }
function darkPalette(){
  var want = (S.dark === "on") ? true : (S.dark === "off") ? false : sysDark();
  if(!want) return "teal";
  return (S.theme === "green") ? "green" : "navy";
}
function applyDark(){
  var t = themeInfo(darkPalette());
  document.documentElement.setAttribute("data-theme", t.id);
  if(t.id === "teal") document.documentElement.removeAttribute("data-dark");
  else document.documentElement.setAttribute("data-dark", "");
  var m = document.querySelector('meta[name="theme-color"]');
  if(m) m.setAttribute("content", t.meta);
  S.theme = t.id; save();
  var nm = $("themeName");
  if(nm) nm.textContent = t.name;
  var dn = $("darkName");
  if(dn) dn.textContent = (S.dark === "on" ? "مفعّل" : S.dark === "off" ? "مقفول" : "تلقائي");
  renderThemeRow();
  renderDarkRow();
}
function renderDarkRow(){
  var host = $("darkRow");
  if(!host) return;
  var bs = host.querySelectorAll("button");
  for(var i=0;i<bs.length;i++){
    var on = bs[i].getAttribute("data-dark") === (S.dark || "auto");
    bs[i].classList.toggle("on", on);
    bs[i].setAttribute("aria-pressed", on ? "true" : "false");
  }
}
function applyTheme(id){
  S.theme = (id === "green" || id === "navy") ? id : "teal";
  S.dark = (S.theme === "teal") ? "off" : "on";
  applyDark();
}
if(window.matchMedia){
  var _mq = window.matchMedia("(prefers-color-scheme: dark)");
  var _mqH = function(){ if((S.dark||"auto") === "auto") applyDark(); };
  if(_mq.addEventListener) _mq.addEventListener("change", _mqH);
  else if(_mq.addListener) _mq.addListener(_mqH);
}
$("darkRow").addEventListener("click", function(e){
  var b = e.target.closest ? e.target.closest("[data-dark]") : null;
  if(!b) return;
  S.dark = b.getAttribute("data-dark");
  applyDark();
  toast("الوضع الليلي: " + (S.dark === "on" ? "مفعّل" : S.dark === "off" ? "مقفول" : "تلقائي"));
});
function renderThemeRow(){
  var host = $("themeRow");
  if(!host) return;
  host.innerHTML = "";
  THEMES.forEach(function(t){
    var b = document.createElement("button");
    b.className = "themebtn" + (t.id === S.theme ? " on" : "");
    b.setAttribute("role","button");
    b.setAttribute("aria-label", "المظهر " + t.name);
    b.innerHTML = '<span class="sw2" style="background:linear-gradient(135deg,'+t.bg+' 52%,'+t.accent+' 52%)"></span><span>'+t.name+'</span>';
    b.addEventListener("click", function(){ applyTheme(t.id); toast("المظهر: "+t.name); });
    host.appendChild(b);
  });
}

/* ---------------- settings ---------------- */
function fillSelects(){
  var cs = $("citySel"), ms = $("methodSel"), rs = $("reciterSel"), mb = $("minBefore");
  CITIES.forEach(function(c){
    var o = document.createElement("option");
    o.value = c.id; o.textContent = c.name;
    cs.appendChild(o);
  });
  METHODS.forEach(function(m){
    var o = document.createElement("option");
    o.value = m.id; o.textContent = m.name;
    ms.appendChild(o);
  });
  RECITERS.forEach(function(r){
    var o = document.createElement("option");
    o.value = r.id; o.textContent = r.name;
    rs.appendChild(o);
  });
  [0,5,10,15].forEach(function(v){
    var o = document.createElement("option");
    o.value = v; o.textContent = v===0 ? "وقت الأذان بالظبط" : v+" دقيقة قبل";
    mb.appendChild(o);
  });
}
function renderSettings(){
  renderStats();
  $("citySel").value = S.settings.city;
  $("methodSel").value = String(S.settings.method);
  $("reciterSel").value = S.quran.reciter;
  $("minBefore").value = String(S.settings.minutesBefore);

  var host = $("notifyRows");
  host.innerHTML = "";
  PRAYERS.forEach(function(p){
    var row = document.createElement("div");
    row.className = "srow2";
    row.innerHTML = '<label>'+p.name+'</label>';
    var sw = document.createElement("button");
    sw.className = "sw" + (S.settings.notify[p.key] ? " on":"");
    sw.setAttribute("aria-label","تنبيه "+p.name);
    sw.innerHTML = "<i></i>";
    sw.addEventListener("click", function(){
      S.settings.notify[p.key] = !S.settings.notify[p.key]; save(); renderSettings();
    });
    row.appendChild(sw);
    host.appendChild(row);
  });
  var perm = notifySupported() ? Notification.permission : "unsupported";
  $("notifyState").textContent = perm === "granted" ? "التنبيهات مفعّلة" :
    (perm === "denied" ? "التنبيهات مرفوضة — افتحها من إعدادات المتصفح" :
    (perm === "unsupported" ? "المتصفح ده مش بيدعم التنبيهات" : "التنبيهات مش مفعّلة"));
  $("notifyBtn").textContent = perm === "granted" ? "التنبيهات مفعّلة ✓" : "تشغيل التنبيهات";
}
$("citySel").addEventListener("change", function(e){
  S.settings.city = e.target.value; save();
  loadPrayer(); renderQibla(); toast("المدينة: "+city().name);
});
$("methodSel").addEventListener("change", function(e){
  S.settings.method = Number(e.target.value); save(); loadPrayer();
});
$("minBefore").addEventListener("change", function(e){
  S.settings.minutesBefore = Number(e.target.value); save();
});
if($("fontRange")) $("fontRange").addEventListener("input", function(e){
  S.quran.fontSize = Number(e.target.value); save(); setQuranFont();
  if($("fontVal")) $("fontVal").textContent = S.quran.fontSize+"px";
});
$("notifyBtn").addEventListener("click", requestNotify);
$("clearPosBtn").addEventListener("click", function(){
  S.quran.surah = 1; S.quran.ayah = 0; save();
  renderResume(); renderStats(); toast("اتمسح آخر موضع");
});
$("resetStatsBtn").addEventListener("click", function(){
  S.stats = {days:{}}; save(); renderStats(); toast("اتصفرت الإحصائيات");
});
$("resetBtn").addEventListener("click", function(){
  try{ localStorage.removeItem(KEY); }catch(e){}
  toast("تم تصفير الإعدادات والبيانات");
  setTimeout(function(){ location.reload(); }, 800);
});

/* ---------------- init ---------------- */
applyDark();
fillSelects();
renderStations();
setRadioState("idle","اضغط للتشغيل");
loadPrayer();
wirdRender();
renderResume();
renderSettings();
renderQibla();
setQuranFont();
showView("home");
var _sp = document.getElementById("splash");
if(_sp){ setTimeout(function(){ _sp.classList.add("hide"); setTimeout(function(){ if(_sp.parentNode) _sp.parentNode.removeChild(_sp); }, 420); }, 220); }

setInterval(function(){ tickCountdown(); renderHome(); }, 1000);
setInterval(function(){ renderPrayerList(); }, 60000);
setInterval(checkReminders, 30000);
setInterval(function(){ wirdRender(); renderResume(); }, 60000);

if("serviceWorker" in navigator){
  window.addEventListener("load", function(){
    navigator.serviceWorker.register("./sw.js").catch(function(){});
  });
}
/* ---------------- رواد الإذاعة ---------------- */

/* ---------------- home ---------------- */
/* Arabic counted nouns + a human "5 hours and 43 minutes" line */
function arCount(n, one, two, few, many){
  if(n === 1) return one;
  if(n === 2) return two;
  if(n >= 3 && n <= 10) return toAr(n) + " " + few;
  return toAr(n) + " " + many;
}
function arDur(mins){
  mins = Math.floor(mins);
  if(mins < 1) return "أقل من دقيقة";
  var h = Math.floor(mins / 60), m = mins % 60, parts = [];
  if(h > 0) parts.push(arCount(h, "ساعة واحدة", "ساعتين", "ساعات", "ساعة"));
  if(m > 0) parts.push(arCount(m, "دقيقة واحدة", "دقيقتين", "دقائق", "دقيقة"));
  return parts.join(" و");
}
function arTime(hhmm){
  var t = cleanTime(hhmm); if(!t) return "—";
  var parts = t.split(":"); var h = Number(parts[0]), m = parts[1];
  var suffix = h >= 12 ? "م" : "ص";
  var h12 = h % 12; if(h12 === 0) h12 = 12;
  return h12 + ":" + m + " " + suffix;   /* أرقام لاتينية */
}
function homePrayerProgress(nowMin, key){
  var i = 0; for(var k=0;k<PRAYERS.length;k++) if(PRAYERS[k].key===key) i=k;
  var start = minutesOf(cleanTime(timings[PRAYERS[(i+4)%5].key]));
  var end = minutesOf(cleanTime(timings[key]));
  var span = end - start; if(span <= 0) span += 1440;
  var done = nowMin - start; if(done < 0) done += 1440;
  var p = span > 0 ? done/span : 0;
  return Math.max(0, Math.min(1, p));
}
function renderHome(){
  if(!$("homeNextName")) return;
  var _hj = $("homeHijri"), _h0 = $("hijri");
  if(_hj && _h0 && _h0.textContent && _h0.textContent !== "—" && _hj.textContent !== _h0.textContent) _hj.textContent = _h0.textContent;
  if(timings){
    var now = new Date(), nowMin = now.getHours()*60 + now.getMinutes();
    var key = nextPrayerKey(nowMin);
    var name = "—"; for(var i=0;i<PRAYERS.length;i++) if(PRAYERS[i].key===key) name = PRAYERS[i].name;
    $("homeNextName").textContent = name;
    $("homeNextTime").textContent = arTime(timings[key]);
    var tstrHome = cleanTime(timings[key]);
    var tgt = new Date(now); tgt.setHours(0,0,0,0); tgt.setMinutes(minutesOf(tstrHome));
    if(tgt <= now) tgt.setDate(tgt.getDate() + 1);
    var leftMin = Math.floor((tgt - now) / 60000);
    $("homeAfter").textContent = "بعد " + arDur(leftMin);
    var strip = "";
    for(var j=0;j<PRAYERS.length;j++){
      var p = PRAYERS[j];
      strip += '<div class="pchip'+(p.key===key?" now":"")+'"><div class="pn">'+p.name+'</div><div class="pt">'+arTime(timings[p.key])+'</div></div>';
    }
    $("homePrayers").innerHTML = strip;
    var f = $("arcFill");
    if(f){ var C = 2*Math.PI*52; f.style.strokeDasharray = C; f.style.strokeDashoffset = String(C * (1 - homePrayerProgress(nowMin, key))); }
  }
  var nm = $("homeNowName"), st = $("homeNowState"), hs2 = document.querySelector(".hero .hsub");
  if(nm) nm.textContent = isReciter() ? (currentStation().name + " — " + surahName(surahNo())) : currentStation().name;
  if(hs2) hs2.textContent = isReciter() ? "تلاوة كاملة" : (currentStation().tag || "بث مباشر");
  if(st) st.textContent = radioState.playing ? (isReciter() ? "شغال" : "على الهواء") : (radioState.want ? "جارٍ الاتصال" : "متوقف");
  var pi = $("homePlayIcon"), pa = $("homePauseIcon");
  if(pi && pa){ pi.style.display = radioState.playing ? "none" : "block"; pa.style.display = radioState.playing ? "block" : "none"; }
  renderContinue();
  var sub = $("homeResumeSub");
  if(sub){
    var sn = surahName(S.quran.surah || 1);
    sub.textContent = "سورة " + toAr(sn) + (S.quran.ayah ? " — الآية " + toAr(S.quran.ayah) : "");
  }
}
if($("homePlayBtn")) $("homePlayBtn").addEventListener("click", toggleRadio);
$$(".bento .tile").forEach(function(t){
  t.addEventListener("click", function(){ showView(t.getAttribute("data-go")); });
});
if($("homeResume")) $("homeResume").addEventListener("click", function(){
  showView("quran");
  if(typeof openSurah === "function" && S.quran.surah) { try{ openSurah(S.quran.surah); }catch(e){} }
});

/* ---------------- self-update ----------------
   An installed copy must never stay on an old build. We compare the version the
   server serves with the one running, and reload once - never mid-playback. */
var APPVER = "224";
/* ===== جسر features.js — نقطة الربط الوحيدة ===== */
/* ================= أرقام الواجهة عربي-هندي ================= */
/* قرار المستخدم (v174): كل رقم في واجهة التطبيق عربي-هندي — التاريخ، الشارات،
   العدادات، الشرائح. الاستثناء الوحيد رقم النسخة (v173) اللي بيفضل لاتيني. */
var ARD = ["\u0660","\u0661","\u0662","\u0663","\u0664","\u0665","\u0666","\u0667","\u0668","\u0669"];
function uiAr(s){ return String(s).replace(/[0-9]/g, function(d){ return ARD[+d]; }); }
function locSkip(el){
  if(!el || el.nodeType !== 1) return false;
  if(el.closest && el.closest("[data-latin],.wn-ver,.wn-ver *")) return true;
  var t = el.tagName;
  return t === "SCRIPT" || t === "STYLE" || t === "NOSCRIPT" || t === "TEXTAREA";
}
function locText(node){
  var v = node.nodeValue;
  if(!v || !/[0-9]/.test(v)) return;
  var p = node.parentNode;
  if(!p || locSkip(p)) return;
  if(/^\s*v[0-9]/.test(v)) return;          /* v173 — رقم النسخة */
  node.nodeValue = uiAr(v);
}
function locTree(root){
  if(!root) return;
  if(root.nodeType === 3){ locText(root); return; }
  if(root.nodeType !== 1 || locSkip(root)) return;
  if(root.children && root.children.length){
    for(var i=0;i<root.children.length;i++) locTree(root.children[i]);
  } else if(root.firstChild){
    locTree(root.firstChild);
  }
}
function locStart(){
  try{ locTree(document.body); }catch(e){ }
  if(!window.MutationObserver) return;
  new MutationObserver(function(muts){
    for(var i=0;i<muts.length;i++){
      var m = muts[i];
      if(m.type === "characterData"){ try{ locText(m.target); }catch(e){} continue; }
      for(var j=0;j<m.addedNodes.length;j++){ try{ locTree(m.addedNodes[j]); }catch(e){} }
    }
  }).observe(document.body, {childList:true, subtree:true, characterData:true});
}

window.QR = {
  openSurah: function(n, a){ return openSurah(n, a); },
  surahMeta: function(n){ return surahMeta(n); },
  surahName: function(n){ return surahName(n); },
  showView: function(v){ return showView(v); },
  toast: function(m){ return toast(m); },
  save: function(){ return save(); },
  state: function(){ return { S: S, surah: curSurah, ayahs: curAyahs, page: pageNo }; },
  playAyah: function(i){ return playAyah(i); }
};   /* لازم يساوي رقم ?v= في index.html — نفس الرقم بالظبط */
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", locStart);
else locStart();

var reloadedOnce = false;                              /* حارس في الذاكرة: reload واحد بس في كل تشغيل */
function reloadForNewBuild(v){
  if(reloadedOnce) return false;
  try{
    if(sessionStorage.getItem("qr_reloaded") === v) return false;
    sessionStorage.setItem("qr_reloaded", v);
  }catch(e){ /* لو التخزين ممنوع، الحارس اللي فوق بيمنع التكرار */ }
  if(!audio.paused || !qAudio.paused) return false;   /* audio playing: next launch */
  reloadedOnce = true;
  setTimeout(function(){ location.reload(); }, 40);
  return true;
}
function checkBuild(){
  fetch("./index.html?t=" + Date.now(), {cache:"no-store"}).then(function(r){ return r.text(); }).then(function(html){
    var m = html.match(/app\.js\?v=(\d+)/);
    if(!m || m[1] === APPVER) return;
    reloadForNewBuild(m[1]);
  }).catch(function(){});
}
if("serviceWorker" in navigator && navigator.serviceWorker.getRegistration){
  navigator.serviceWorker.getRegistration().then(function(reg){
    if(!reg) return;
    reg.update().catch(function(){});
    reg.addEventListener("updatefound", function(){
      var w = reg.installing;
      if(!w) return;
      w.addEventListener("statechange", function(){
        if(w.state === "installed") checkBuild();
      });
    });
  }).catch(function(){});
  navigator.serviceWorker.addEventListener("controllerchange", function(){ checkBuild(); });
}
setTimeout(checkBuild, 1500);
window.addEventListener("focus", function(){ if(document.visibilityState === "visible") checkBuild(); });
document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible") checkBuild(); });

/* no double-tap or pinch zoom: keeps it feeling like an app */
document.addEventListener("gesturestart", function(e){ e.preventDefault(); }, {passive:false});
document.addEventListener("gesturechange", function(e){ e.preventDefault(); }, {passive:false});
document.addEventListener("touchmove", function(e){
  if(e.touches && e.touches.length > 1) e.preventDefault();
}, {passive:false});

/* ---------------- مسابقة دولة التلاوة ---------------- */
function compRow(season, ep){
  var row = document.createElement("div");
  row.className = "comprow";
  row.setAttribute("role","button");
  var label = ep.fin ? "الحلقة الأخيرة — الختام" : ("الحلقة " + ep.n);
  row.setAttribute("aria-label", label + " — " + season.title);
  row.innerHTML = '<div class="ic">▶</div><div class="meta"><div class="nm">' + label + '</div>' +
    (ep.fin ? '<div class="tag">ختام الموسم</div>' : '') + '</div>';
  row.addEventListener("click", function(){ openComp(ep, season); });
  return row;
}
function compSeason(season){
  var wrap = document.createElement("div");
  wrap.className = "compseason";
  var eps = season.items.filter(function(e){ return !e.fin; }).length;
  var head = document.createElement("div");
  head.className = "compseasonshead";
  head.setAttribute("role","button");
  head.setAttribute("aria-expanded","false");
  head.setAttribute("aria-label", season.title + " — " + eps + " حلقة");
  head.innerHTML = '<div class="nm">' + season.title + ' — ' + toAr(eps) + ' حلقة</div><div class="chev">▾</div>';
  var body = document.createElement("div");
  body.className = "compbody";
  body.style.display = "none";
  season.items.forEach(function(ep){ body.appendChild(compRow(season, ep)); });
  head.addEventListener("click", function(){
    var open = body.style.display !== "none";
    body.style.display = open ? "none" : "block";
    head.classList.toggle("open", !open);
    head.setAttribute("aria-expanded", open ? "false" : "true");
  });
  wrap.appendChild(head);
  wrap.appendChild(body);
  return wrap;
}
function renderComp(){
  var host = $("compList");
  if(!host) return;
  host.innerHTML = "";
  [COMP.s1, COMP.s2].forEach(function(season){ host.appendChild(compSeason(season)); });
  if($("compMeta")) $("compMeta").textContent = "الموسم الأول 26 حلقة · الثاني 11";
}
function openComp(ep, season){
  plStopOthers("quran");
  if(!qAudio.paused) stopQuranAudio();
  var label = ep.fin ? "الحلقة الأخيرة — الختام" : ("الحلقة " + ep.n);
  $("compTitle").textContent = label + " — " + season.title;
  $("compFrame").innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + ep.id +
    '?autoplay=1&playsinline=1&rel=0" title="' + label + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen frameborder="0"></iframe>';
  var yt = "https://www.youtube.com/watch?v=" + ep.id;
  var links = $("compLinks");
  if(links){
    links.innerHTML =
      '<a href="' + yt + '" target="_blank" rel="noopener">افتح في يوتيوب</a>' +
      '<a href="https://www.watchit.com/watch/ar/shows/-%D8%AF%D9%88%D9%84%D8%A9-%D8%A7%D9%84%D8%AA%D9%84%D8%A7%D9%88%D8%A9/shows-252" target="_blank" rel="noopener">افتح في ووتش ات</a>' +
      '<div class="cnote">الحلقات فيديو مش صوت. على يوتيوب ببريميوم الحلقة بتكمل والموبايل مقفول، وعلى ووتش ات بصفحة البرنامج.</div>';
  }
  $("compModal").classList.add("show");
}
function closeComp(){
  $("compFrame").innerHTML = "";
  $("compModal").classList.remove("show");
}
if($("compClose")) $("compClose").addEventListener("click", closeComp);
if($("compModal")) $("compModal").addEventListener("click", function(e){ if(e.target === $("compModal")) closeComp(); });
renderComp();
renderReciters();


/* ---------------- push readiness (no provider wired yet) ---------------- */
function isStandalone(){
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
         window.navigator.standalone === true;
}
function isIOS(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
         (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function pushSupported(){
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
function renderPushState(){
  var st = $("pushState"), badge = $("pushBadge"), why = $("pushWhy");
  if(!st) return;
  var standalone = isStandalone(), ios = isIOS(), sup = pushSupported();
  var perm = ("Notification" in window) ? Notification.permission : "unsupported";
  if(!sup){
    st.textContent = "المتصفح ده مش بيدعم الإشعارات من برّه التطبيق.";
    badge.textContent = "غير متاح";
    if(why){ why.style.display = "block"; why.textContent = "لو ضفت التطبيق للشاشة الرئيسية وفتحته من الأيقونة على آيفون حديث، الإشعارات تبقى متاحة."; }
    return;
  }
  if(ios && !standalone){
    st.textContent = "على الآيفون الإشعارات بتوصل للتطبيق المضاف للشاشة الرئيسية بس.";
    badge.textContent = "محتاج تضيفه";
    if(why){ why.style.display = "block"; why.textContent = "ضيف الصفحة للشاشة الرئيسية (زر المشاركة ← إضافة إلى الشاشة الرئيسية)، وافتحها من الأيقونة، وبعدها الإشعارات تشتغل."; }
    return;
  }
  if(!standalone && ios){
    st.textContent = "افتح التطبيق من الأيقونة على الشاشة الرئيسية عشان الإشعارات تشتغل.";
    badge.textContent = "من الأيقونة";
    return;
  }
  if(perm === "granted"){
    st.textContent = "الإشعارات مسموحة على الجهاز — التفعيل بيتم من داخل التطبيق.";
    badge.textContent = "مسموح";
  } else if(perm === "denied"){
    st.textContent = "الإشعارات مرفوضة من إعدادات المتصفح.";
    badge.textContent = "مرفوض";
    if(why){ why.style.display = "block"; why.textContent = "تفتح إعدادات الموقع في المتصفح وتسمح بالإشعارات، وبعدها ترجع هنا."; }
  } else {
    st.textContent = "جاهز للإشعارات — التفعيل هيطلب منك السماح بضغطة واحدة.";
    badge.textContent = "جاهز";
  }
}
renderPushState();
document.addEventListener("visibilitychange", function(){ if(!document.hidden) renderPushState(); });
/* ---------------- lock screen / Control Center ---------------- */
var MS_ART = [
  {src: new URL("icon-512.png", location.href).href, sizes: "512x512", type: "image/png"},
  {src: new URL("icon-192.png", location.href).href, sizes: "192x192", type: "image/png"}
];
function surahStep(d){
  var n = surahNo() + d;
  if(n < 1 || n > 114) return;
  S.reciterSurah = n; save(); renderPlayerMode(); startReciter();
}
function msSupported(){ return "mediaSession" in navigator && typeof MediaMetadata !== "undefined"; }
function msSet(kind){
  if(!msSupported()) return;
  var md;
  if(kind === "story"){
    var st = storyById(typeof stCur !== "undefined" ? stCur : "");
    var eps = storyEpisodes(String(stCur || "").replace(/-\d+$/, ""));
    var nm = st ? st.name : "قصص الأنبياء";
    var sub = "قصص الأنبياء";
    if(eps.length > 1){
      var ix = eps.indexOf(stCur); if(ix < 0) ix = 0;
      sub = "الحلقة " + (ix+1) + " من " + eps.length;
    }
    md = {title: nm, artist: sub, album: "قصص الأنبياء", artwork: MS_ART};
  } else if(kind === "ayah" && curSurah){
    md = {title: surahTitle(curSurah.number || curSurah.name), artist: reciter().name, album: "القرآن الكريم", artwork: MS_ART};
  } else if(isReciter()){
    md = {title: surahTitle(surahNo()), artist: currentStation().name, album: "القرآن الكريم", artwork: MS_ART};
  } else {
    md = {title: currentStation().name, artist: "بث مباشر", album: "القرآن الكريم", artwork: MS_ART};
  }
  try{ navigator.mediaSession.metadata = new MediaMetadata(md); }catch(e){}
  if(!surahList && (kind === "ayah" || isReciter())){
    /* أسماء السور لسه بتتحمّل — نعيد المحاولة بعد التحميل عشان ما نكتبش «سورة 4» */
    ensureSurahList();
    setTimeout(function(){ try{ msSet(kind); }catch(e){} }, 900);
  }
}
function msState(s){
  if(!("mediaSession" in navigator)) return;
  try{ navigator.mediaSession.playbackState = s; }catch(e){}
}
function msActive(){
  try{
    if(typeof stEl !== "undefined" && stEl && stEl.getAttribute("src") && !stEl.paused) return "story";
    if(playIdx > -1 && qAudio && !qAudio.paused) return "quran";
    if(audio && !audio.paused) return "radio";
    if(typeof stEl !== "undefined" && stEl && stEl.getAttribute("src")) return "story";
    if(playIdx > -1 && qAudio && qAudio.getAttribute("src")) return "quran";
    if(audio && audio.getAttribute("src")) return "radio";
  }catch(e){}
  return null;
}
function msAudio(){
  var k = msActive();
  if(k === "story") return stEl;
  if(k === "quran") return qAudio;
  if(k === "radio") return audio;
  return null;
}
function msHandlers(){
  if(!("mediaSession" in navigator) || !navigator.mediaSession.setActionHandler) return;
  var safe = function(name, fn){
    try{ navigator.mediaSession.setActionHandler(name, fn); }catch(e){}
  };
  safe("play", function(){
    var k = msActive();
    if(k === "story"){
      /* لو فيه ملف محمّل ومتقدّم في التشغيل: كمّل من نفس المكان — ممنوع load() أو src جديد */
      if(stEl && stEl.getAttribute("src") && stEl.currentTime > 0.2){
        var pr0 = stEl.play(); if(pr0 && pr0.catch) pr0.catch(function(){});
        msState("playing"); msPosition();
        return;
      }
      stLoadAudio(true); return;
    }
    if(k === "quran"){ if(qAudio.paused) qAudio.play().catch(function(){}); return; }
    if(!audio.paused) return;
    startRadio();
  });
  safe("pause", function(){
    var k = msActive();
    if(k === "story"){ if(stEl && !stEl.paused) plPause("story"); msState("paused"); return; }
    if(k === "quran"){ stopQuranAudio(); return; }
    plStopOthers("quran");
  });
  safe("stop", function(){
    if(stEl && !stEl.paused) plPause("story");
    stopQuranAudio(); stopRadio(); msState("paused");
  });
  safe("seekbackward", function(d){ var a = msAudio(); if(!a) return; var step = (d && d.seekOffset) || 10;
    try{ a.currentTime = Math.max(0, a.currentTime - step); }catch(e){} msPosition(); });
  safe("seekforward", function(d){ var a = msAudio(); if(!a) return; var step = (d && d.seekOffset) || 10;
    try{ a.currentTime = Math.min(isFinite(a.duration) ? a.duration : 1e9, a.currentTime + step); }catch(e){} msPosition(); });
  safe("seekto", function(d){
    var a = msAudio(); if(!a || !d || typeof d.seekTime !== "number") return;
    try{ a.currentTime = Math.max(0, Math.min(isFinite(a.duration) ? a.duration : 1e9, d.seekTime)); }catch(e){}
    msPosition();
  });
  safe("nexttrack", function(){
    var k = msActive();
    if(k === "story"){
      var eps = storyEpisodes(String(stCur || "").replace(/-\d+$/, ""));
      var ix = eps.indexOf(stCur);
      if(ix > -1 && ix < eps.length - 1){ openStory(eps[ix+1], true); return; }
      /* مفيش حلقة بعدها (زي آدم): الزرار يبقى تقديم ١٥ ثانية — أحسن من زرار ميت */
      var sa = storyAudio(); if(sa && isFinite(sa.duration)){ try{ sa.currentTime = Math.min(sa.duration, sa.currentTime + 15); }catch(e){} msPosition(); }
      return;
    }
    if(k === "quran"){ if(playIdx > -1 && playIdx < curAyahs.length - 1) playAyah(playIdx + 1); else surahStep(1); return; }
    if(isReciter()) surahStep(1);
  });
  safe("previoustrack", function(){
    var k = msActive();
    if(k === "story"){
      var eps = storyEpisodes(String(stCur || "").replace(/-\d+$/, ""));
      var ix = eps.indexOf(stCur);
      if(ix > 0){ openStory(eps[ix-1], true); return; }
      var a0 = storyAudio();
      if(a0){ try{ a0.currentTime = Math.max(0, a0.currentTime - 15); }catch(e){} msPosition(); }
      return;
    }
    if(k === "quran"){ if(playIdx > 0) playAyah(playIdx - 1); else surahStep(-1); return; }
    if(isReciter()) surahStep(-1);
  });
}
var msPosOK = 0, msPosFail = 0, msLastPos = null;
function msPosition(){
  if(!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
  var a = msAudio();
  if(!a) return;
  var d = a.duration;
  /* المدة لسه مش معروفة (Infinity/NaN قبل الميتاداتا): منبعتش قيم غلط — بس نعيد المحاولة
     على loadedmetadata / durationchange / canplay، وإلا الشريط بيفضل فاضي */
  if(!isFinite(d) || d <= 0) return;
  var p = Math.min(Math.max(0, a.currentTime || 0), d);
  try{
    navigator.mediaSession.setPositionState({duration: d, position: p, playbackRate: (a.playbackRate || 1)});
    msPosOK++; msLastPos = {duration: d, position: p, rate: a.playbackRate || 1};
  }catch(e){ msPosFail++; }
}
/* كل حدث ممكن يغيّر المدة أو الموضع — مربوط على المشغلات التلاتة */
function msBind(a){
  if(!a || a.__msBound) return;
  a.__msBound = true;
  ["loadedmetadata","durationchange","canplay","canplaythrough","seeked","seeking","play","playing","pause","timeupdate","ratechange","ended"].forEach(function(ev){
    a.addEventListener(ev, function(){ msPosition(); }, {passive:true});
  });
}

/* ================= v40 — الرئيسية الجديدة + صفحة القارئ + قصص الأنبياء ================= */
/* بيانات القصص بتيجي من stories.js (آيات من نص المصحف العثماني + التفسير الميسر) */
/* ترتيب السلسلة المعتمد من سراج: ٢٤ قصة / ٤٣ حلقة.
   شيث بن آدم سطر جوّه مقدمة إدريس — مش حلقة لوحده.
   ملفات الصوت: audio/stories/<id>.mp3 وللحلقات المتعددة audio/stories/<id>-1.mp3 ... */
var IC_CHEV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', IC_CHEV_D = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>', IC_CCW = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5.5a6.5 6.5 0 1 1-6.1 4.2"/></svg>', IC_CW = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5.5a6.5 6.5 0 1 0 6.1 4.2"/></svg>';
var STORY_ORDER = [
  {id:"adam",       name:"آدم عليه السلام",         epithet:"أبو البشر",             eps:1},
  {id:"shith",      name:"شيث عليه السلام",         epithet:"ابن آدم",               eps:1},
  {id:"idris",      name:"إدريس عليه السلام",       epithet:"الصدّيق النبي",          eps:1},
  {id:"nuh",        name:"نوح عليه السلام",         epithet:"شيخ المرسلين",           eps:3},
  {id:"hud",        name:"هود عليه السلام",         epithet:"نبي عاد",                eps:1},
  {id:"salih",      name:"صالح عليه السلام",        epithet:"نبي ثمود",               eps:1},
  {id:"ibrahim",    name:"إبراهيم عليه السلام",     epithet:"خليل الرحمن",            eps:1},
  {id:"lut",        name:"لوط عليه السلام",         epithet:"نبي قوم لوط",            eps:1},
  {id:"shuaib",     name:"شعيب عليه السلام",        epithet:"خطيب الأنبياء",          eps:1},
  {id:"ismail",     name:"إسماعيل عليه السلام",     epithet:"الذبيح",                 eps:1},
  {id:"ishaq",      name:"إسحاق عليه السلام",       epithet:"البشرى",                 eps:1},
  {id:"yaqub",      name:"يعقوب عليه السلام",       epithet:"إسرائيل",                eps:1},
  {id:"yusuf",      name:"يوسف عليه السلام",        epithet:"الصدّيق",                eps:1},
  {id:"ayyub",      name:"أيوب عليه السلام",        epithet:"الصابر",                 eps:1},
  {id:"dhulkifl",   name:"ذو الكفل عليه السلام",    epithet:"من الصابرين",            eps:1},
  {id:"yunus",      name:"يونس عليه السلام",        epithet:"ذو النون",               eps:1},
  {id:"musa",       name:"موسى عليه السلام",        epithet:"كليم الله",              eps:1},
  {id:"harun",      name:"هارون عليه السلام",       epithet:"أخو موسى",               eps:1},
  {id:"yusha",      name:"يوشع بن نون",             epithet:"فتى موسى",               eps:1},
  {id:"dawud",      name:"داود عليه السلام",        epithet:"خليفة الله في الأرض",    eps:1},
  {id:"sulayman",   name:"سليمان عليه السلام",      epithet:"نبيّ الجنّ والطير",      eps:1},
  {id:"ilyas",      name:"إلياس عليه السلام",       epithet:"نبي بني إسرائيل",        eps:1},
  {id:"alyasa",     name:"اليسع عليه السلام",       epithet:"من المصطفَين",           eps:1},
  {id:"zakariya",   name:"زكريا عليه السلام",       epithet:"داعيًا في المحراب",      eps:1},
  {id:"yahya",      name:"يحيى عليه السلام",        epithet:"سيدًا وحصورًا",          eps:1},
  {id:"isa",        name:"عيسى عليه السلام",        epithet:"روح الله وكلمته",        eps:1},
  {id:"muhammad",   name:"محمد ﷺ",                  epithet:"خاتم النبيين",           eps:1}
];
/* أول حلقة: لو فيه مدخل بالاسم ده نفسه نستخدمه، وإلا الحلقة الأولى "الاسم-1".
   من غيره أي قصة متعددة الحلقات كانت بتطلع «صوت · undefined». */
function storyFirstId(p){
  if(storyById(p.id)) return p.id;
  if(storyById(p.id + "-1")) return p.id + "-1";
  return p.id;
}
/* الحلقات بتتحسب من ملفات الصوت الموجودة فعلاً. «نوح» و«نوح-1» نفس الملف،
   فمايتحسبوش حلقتين. ده مصدر الحقيقة الوحيد لعدد الحلقات ولمين شغّال. */
function storyEpisodes(base){
  var seen = {}, list = [];
  for(var i=0;i<STORIES.length;i++){
    var s = STORIES[i];
    if(!s || !s.audio) continue;
    if(s.id !== base && s.id.indexOf(base + "-") !== 0) continue;
    if(seen[s.audio]) continue;
    seen[s.audio] = 1;
    list.push(s.id);
  }
  list.sort(function(a,b){
    var ma = a.match(/-(\d+)$/), mb = b.match(/-(\d+)$/);
    return (ma ? Number(ma[1]) : 0) - (mb ? Number(mb[1]) : 0);
  });
  return list;
}
function storyEps(p){
  var eps = storyEpisodes(p.id);
  return eps.length || (p.eps || 1);
}
/* القصة المفتوحة دلوقتي. المشغل بيمشي على دي، مش على آدم ثابت. */
var stCur = "adam";
var STORY_LIST = STORY_ORDER.map(function(p){
  var eps = storyEpisodes(p.id);
  var first = eps[0] || storyFirstId(p);
  var data = storyById(first);
  return {id:p.id, first:first, name:p.name, epithet:p.epithet, eps:(eps.length || p.eps || 1),
          live: !!(data && data.audio), duration: (data && data.duration) || ""};
});
var stEl = null;
/* ===== مشغّل واحد بس: أي تشغيل جديد يوقف اللي قبله، ولما المستخدم يقفله يرجع اللي قبله ===== */
var PL = { active: null, stack: [], busy: false, userPause: null };
function plEl(kind){
  if(kind === "story") return (typeof stEl !== "undefined" ? stEl : null);
  if(kind === "quran") return qAudio;
  return audio;
}
function plName(kind){ return kind === "story" ? "القصة" : kind === "quran" ? "التلاوة" : "الإذاعة"; }
function plRemember(kind){
  var o = plEl(kind); if(!o || o.paused) return;
  PL.stack = PL.stack.filter(function(x){ return x.kind !== kind; });
  PL.stack.unshift({kind:kind, t: o.currentTime || 0});
}
function plStopOthers(kind){
  var was = PL.busy; PL.busy = true;
  try{
    ["story","quran","radio"].forEach(function(k){
      if(k === kind) return;
      var o = plEl(k); if(!o || o.paused) return;
      plRemember(k);
      try{ o.pause(); }catch(e){}
    });
  } finally { PL.busy = was; }
}
function plNote(kind){
  if(PL.busy) return;
  PL.busy = true;
  try{
    plStopOthers(kind);
    PL.stack = PL.stack.filter(function(x){ return x.kind !== kind; });
    PL.stack.unshift({kind:kind, t:0});
    PL.stack = PL.stack.slice(0, 4);
    PL.active = kind;
  } finally { PL.busy = false; }
}
function plResumePrev(kind){
  var prev = PL.stack.filter(function(x){ return x.kind !== kind; })[0];
  PL.stack = PL.stack.filter(function(x){ return x.kind !== kind; });
  PL.active = null;
  if(!prev) return;
  var el = plEl(prev.kind); if(!el) return;
  PL.busy = true;
  try{
    if(prev.t > 0 && prev.kind !== "radio"){ try{ el.currentTime = prev.t; }catch(e){} }
    var pr = el.play(); if(pr && pr.catch) pr.catch(function(){});
    PL.active = prev.kind;
  } finally { PL.busy = false; }
}
/* ===== استمرارية الموضع: iOS بيفرّغ الصوت لما التطبيق يروح للخلفية ===== */
var PLS_KEY = "qr_resume_v1";
function plSrcId(kind){
  try{
    if(kind === "story") return String(stCur || "");
    if(kind === "quran"){ var a = curAyahs[playIdx]; return a ? (a.surah + ":" + a.numberInSurah) : ""; }
    return String(S.station || "");
  }catch(e){ return ""; }
}
function plSavePos(){
  try{
    var k = plPlayingKind();
    if(!k) return;
    var el = plEl(k); if(!el) return;
    var t = el.currentTime || 0;
    if(!(t > 1)) return;
    localStorage.setItem(PLS_KEY, JSON.stringify({kind:k, src:plSrcId(k), t:t, at:Date.now()}));
  }catch(e){}
}
setInterval(function(){ if(plPlayingKind()) plSavePos(); }, 3000);
["pause","pagehide"].forEach(function(ev){
  document.addEventListener(ev, plSavePos, {passive:true});
});
document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "hidden") plSavePos(); });
function plRestore(){
  try{
    var d = JSON.parse(localStorage.getItem(PLS_KEY) || "null");
    if(!d || !d.src || !(d.t > 1)) return;
    if(Date.now() - d.at > 12 * 3600 * 1000) return;
    if(d.kind === "story"){
      var a = storyAudio(); if(!a) return;
      if(!a.getAttribute("src")){ stCur = d.src; var s = stPlayable(); if(!s) return; a.preload = "metadata"; a.src = s.audio; a.load(); }
      var setT = function(){ try{ if(isFinite(a.duration) && d.t < a.duration) a.currentTime = d.t; }catch(e){} msSet("story"); msPosition(); };
      a.addEventListener("loadedmetadata", setT, {once:true});
      a.addEventListener("canplay", setT, {once:true});
      a.addEventListener("canplaythrough", setT, {once:true});
      if(a.readyState >= 1) setT();
      setTimeout(setT, 700); setTimeout(setT, 1800);
    } else if(d.kind === "radio"){
      var r = plEl("radio"); if(!r) return;
      if(d.src && d.src === String(S.station || "") && isReciter()){
        if(!r.getAttribute("src")){ try{ r.preload = "metadata"; r.src = surahFile(surahNo()); r.load(); }catch(e){} }
        var setR = function(){ try{ if(isFinite(r.duration) && d.t < r.duration) r.currentTime = d.t; }catch(e){} msSet(); msPosition(); };
        if(r.readyState >= 1) setR(); else r.addEventListener("loadedmetadata", setR, {once:true});
      }
    }
  }catch(e){}
}

function plPause(kind){
  var el = plEl(kind); if(!el) return;
  PL.userPause = kind;
  try{ el.pause(); }catch(e){ PL.userPause = null; }
}
/* ===== الرجوع للتطبيق (النوتش/شاشة القفل): لو فيه صوت شغال، افتح شاشة مشغّله ===== */
function plPlayingKind(){
  try{
    if(typeof stEl !== "undefined" && stEl && stEl.getAttribute("src") && !stEl.paused) return "story";
    if(playIdx > -1 && qAudio && !qAudio.paused) return "quran";
    if(audio && !audio.paused) return "radio";
  }catch(e){}
  return null;
}
var plNavLock = 0;
function plShowPlaying(){
  var k = plPlayingKind();
  if(!k) return false;
  var now = Date.now();
  if(now - plNavLock < 900) return false;
  plNavLock = now;
  try{
    if(k === "story"){
      var act = document.querySelector(".view.active");
      if(!act || act.id !== "view-stories") showView("stories");
      return true;
    }
    if(k === "quran"){
      var a2 = document.querySelector(".view.active");
      if(!a2 || a2.id !== "view-quran") showView("quran");
      if($("readerView") && playIdx > -1) $("readerView").style.display = "block";
      return true;
    }
    if(k === "radio"){
      var a3 = document.querySelector(".view.active");
      if(!a3 || a3.id !== "view-radio") showView("radio");
      return true;
    }
  }catch(e){}
  return false;
}
document.addEventListener("visibilitychange", function(){
  if(document.visibilityState === "visible") setTimeout(plShowPlaying, 80);
});
window.addEventListener("pageshow", function(){ setTimeout(plShowPlaying, 150); });
window.addEventListener("focus", function(){ setTimeout(plShowPlaying, 150); });

function plPaused(kind){
  if(PL.busy) return;
  if(PL.active !== kind) return;
  if(PL.userPause === kind){
    PL.userPause = null;
    setTimeout(function(){ plResumePrev(kind); }, 80);
    return;
  }
  PL.active = null;
}


function storyById(id){
  for(var i=0;i<STORIES.length;i++) if(STORIES[i].id === id) return STORIES[i];
  return null;
}
function stClock(sec){
  if(!isFinite(sec) || sec < 0) sec = 0;
  var m = Math.floor(sec/60), s = Math.floor(sec%60);
  return m + ":" + (s < 10 ? "0" : "") + s;
}
function storyAudio(){
  if(stEl) return stEl;
  stEl = $("storyAudio");
  if(!stEl){
    stEl = document.createElement("audio");
    stEl.id = "storyAudio";
    stEl.setAttribute("preload", "none");
    stEl.setAttribute("playsinline", "");
    document.body.appendChild(stEl);
    msBind(stEl);
    stEl.addEventListener("playing", function(){ plNote("story"); });
    stEl.addEventListener("pause", function(){ plPaused("story"); });
    stEl.addEventListener("play", function(){ stPaint(true); msSet("story"); msState("playing"); msPosition(); stRafStart(); });
    stEl.addEventListener("loadedmetadata", function(){ msPosition(); });
    stEl.addEventListener("pause", function(){ stPaint(false); if(!stEl.ended) msState("paused"); stRafStop(); });
    stEl.addEventListener("timeupdate", function(){
      msPosition();
      var d = stEl.duration, c = stEl.currentTime;
      if($("storyFill") && isFinite(d) && d > 0) $("storyFill").style.width = (c/d*100) + "%";
      if($("storyCur")) $("storyCur").textContent = stClock(c);
      stSync(c);
      if($("storyDur") && isFinite(d) && d > 0) $("storyDur").textContent = stClock(d);
    });
    stEl.addEventListener("ended", function(){
      stRafStop();
      stPaint(false);
      if($("storyState")) $("storyState").textContent = "خلصت القصة · أعِد السماع";
    });
  }
  return stEl;
}
function stPaint(playing){
  if($("storyPlayIcon")) $("storyPlayIcon").style.display = playing ? "none" : "block";
  if($("storyPauseIcon")) $("storyPauseIcon").style.display = playing ? "block" : "none";
  if($("storyState")) $("storyState").textContent = playing ? "بيتشغّل دلوقتي" : "اضغط تسمع القصة";
  var base = String(stCur).replace(/-\d+$/, "");
  var rows = document.querySelectorAll('#storyList .trow');
  for(var i=0;i<rows.length;i++) rows[i].classList.toggle("cur", rows[i].getAttribute("data-story") === base);
}
function stPlayable(){
  var s = storyById(stCur);
  if(s && s.audio) return s;
  var eps = storyEpisodes(String(stCur).replace(/-\d+$/, ""));
  for(var i=0;i<eps.length;i++){
    var e = storyById(eps[i]);
    if(e && e.audio) return e;
  }
  return null;
}
/* ===== شريط تقدم القصة: ضغطة أو سحب بالإصبع ===== */
function stSeekAt(clientX, barEl){
  var a = storyAudio();
  var d = a ? a.duration : NaN;
  if(!barEl || !isFinite(d) || d <= 0) return;
  var r = barEl.getBoundingClientRect();
  if(!r.width) return;
  var ratio = (r.right - clientX) / r.width;      /* الواجهة RTL: بداية الشريط على اليمين */
  ratio = Math.max(0, Math.min(1, ratio));
  try{ a.currentTime = ratio * d; }catch(e){ return; }
  if($("storyFill")) $("storyFill").style.width = (ratio*100) + "%";
  if($("storyCur")) $("storyCur").textContent = stClock(ratio*d);
  msPosition();
}
(function storySeekWire(){
  document.addEventListener("pointerdown", function(e){
    var bar = e.target && e.target.closest ? e.target.closest(".stbar") : null;
    if(!bar) return;
    e.preventDefault();
    stSeekAt(e.clientX, bar);
    var move = function(ev){ stSeekAt(ev.clientX, bar); };
    var up = function(){
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
  }, {passive:false});
})();

function stLoadAudio(play){
  var s = stPlayable();
  if(!s) return null;
  stCur = s.id;
  var a = storyAudio();
  var want = new URL(s.audio, location.href).href;
  if(a.src !== want){ a.src = s.audio; a.load(); }
  if(play){
    plStopOthers("story");
    var pr = a.play();
    if(pr && pr.catch) pr.catch(function(){ toast("الصوت مش جاهز — جرّب تاني"); });
  }
  return a;
}
function stToggle(){
  var a = storyAudio();
  if(!a.paused){ plPause("story"); return; }
  stLoadAudio(true);
}
function openStory(id, play){
  var s = storyById(id);
  if(!s){
    var eps0 = storyEpisodes(String(id || "").replace(/-\d+$/, ""));
    if(eps0.length) s = storyById(eps0[0]);
  }
  if(!s) return;
  stCur = s.id;
  var host = $("storyText");
  if(!host){
    host = document.createElement("div");
    host.id = "storyText";
    host.className = "card stcard";
    var feat = $("storyFeat");
    if(feat && feat.parentNode) feat.parentNode.insertBefore(host, feat.nextSibling);
    else return;
  }
  var body = document.createElement("div");
  body.id = "storyBody";
  (s.blocks || []).forEach(function(b, bi){
    var el;
    if(b.t === "v"){
      el = document.createElement("div"); el.className = "stv stb"; el.textContent = "﴿" + b.x + "﴾";
      el.setAttribute("data-i", bi); body.appendChild(el);
      var r = document.createElement("div"); r.className = "stvr stb"; r.textContent = b.r;
      r.setAttribute("data-i", bi); body.appendChild(r);
      return;
    }
    if(b.t === "h"){ el = document.createElement("div"); el.className = "sth stb"; }
    else if(b.t === "n"){ el = document.createElement("div"); el.className = "stn stb"; }
    else { el = document.createElement("p"); el.className = "stp stb"; }
    el.textContent = b.x;
    el.setAttribute("data-i", bi);
    body.appendChild(el);
  });
  var src = document.createElement("div");
  src.className = "stsrc";
  (s.sources || []).forEach(function(line){
    var d = document.createElement("div"); d.textContent = line; src.appendChild(d);
  });
  host.innerHTML = '<div class="shead"><div class="stitle">' + s.name + '</div>' +
    '<div class="smeta">' + s.epithet + (s.duration ? ' · ' + toEn(s.duration) : '') + '</div></div>';
  host.appendChild(body);
  host.appendChild(src);
  host.setAttribute("data-story", s.id);
  host.classList.add("closed");
  host.style.display = "none";
  ST_TIMES[s.id] = ST_TIMES[s.id] || null;
  if(!ST_TIMES[s.id]){
    /* توقيتات الكابشن موجودة لقصتين بس (adam, idris). الفهرس ده بيمنع 404
       لكل قصة تانية؛ ولو الفهرس نفسه مش موجود بنرجع للطلب المباشر زي الأول. */
    stTimesIndex(function(idx){
      /* v208: الفهرس كان بيمنع طلب التوقيت لأي قصة مش فيه، فقصص جديدة بتوقيت
         مقاس (زي yunus-1) ما كانتش بتتقرأ. بنجرّب مرة واحدة لكل قصة، والفشل بيتخزن. */
      if(ST_TIMES_TRIED[s.id]) return;
      ST_TIMES_TRIED[s.id] = 1;
      fetch("audio/stories/" + s.id + ".times.json").then(function(r){ return r.ok ? r.json() : null; })
        .then(function(j){
          if(j && j.times){ ST_TIMES[s.id] = j.times; }
          if(j && j.words && j.words.length){ ST_WORDS[s.id] = j.words; stWordWrap(s.id); }
          stSync(storyAudio().currentTime || 0);
        })
        .catch(function(){});
    });
  }
  stHeroRender();
  stLoadAudio(!!play);
  stSync(storyAudio().currentTime || 0);
}
var ST_TIMES = {}, ST_TIMES_IDX = null, ST_WORDS = {}, ST_WRAF = 0, ST_TIMES_TRIED = {};
function stTimesIndex(cb){
  if(ST_TIMES_IDX) return cb(ST_TIMES_IDX);
  fetch("audio/stories/times-index.json")
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(j){ ST_TIMES_IDX = (j && typeof j === "object") ? j : {fallback:1}; cb(ST_TIMES_IDX); })
    .catch(function(){ ST_TIMES_IDX = {fallback:1}; cb(ST_TIMES_IDX); });
}
function stTextOpen(){
  var h = $("storyText");
  return !!(h && !h.classList.contains("closed") && h.style.display !== "none");
}
function stToggleText(){
  var h = $("storyText");
  if(!h) return;
  var open = stTextOpen();
  if(open){
    h.classList.add("closed"); h.style.display = "none";
    if($("storyTxt")) $("storyTxt").textContent = "النص";
    return;
  }
  h.classList.remove("closed"); h.style.display = "block";
  if($("storyTxt")) $("storyTxt").textContent = "إخفاء النص";
  stSync(storyAudio().currentTime || 0);
  var b = h.querySelector(".stb.on") || h;
  if(b && b.scrollIntoView) b.scrollIntoView({behavior:"smooth", block:"center"});
}
/* ---- v208: تظليل كلمة بكلمة من words[] (توقيت مقاس من الصوت) ---- */
function stNorm(x){
  return String(x || "")
    .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[^\u0621-\u064A\u0660-\u0669\s]/g, " ")
    .replace(/\s+/g, " ").trim();
}
function stEsc(x){ return String(x).replace(/[&<>]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c]; }); }

/* بيلفّ كلمات كل كتلة في <span class="stw" data-w="فهرس الكلمة">.
   لو عدد الكلمات مش مطابق لنص الكتلة، الكتلة بتفضل زي ما هي (سكرول آمن). */
function stWordWrap(id){
  var h = $("storyText");
  if(!h) return;
  var ws = ST_WORDS[id];
  if(!ws || !ws.length) return;
  var byBlock = {};
  ws.forEach(function(w, i){ (byBlock[w.b] = byBlock[w.b] || []).push(i); });
  var rows = h.querySelectorAll(".stb[data-i]");
  [].forEach.call(rows, function(r){
    if(r.querySelector(".stw")) return;
    var bi = Number(r.getAttribute("data-i"));
    var idxs = byBlock[bi];
    if(!idxs || !idxs.length) return;
    var joined = idxs.map(function(i){ return ws[i].w; }).join(" ");
    var a = stNorm(joined), b = stNorm(r.textContent);
    if(!a || !b) return;
    /* لازم نص الكتلة ونص الكلمات يبدأوا بنفس الحاجة، وإلا منلمسش */
    var n = Math.min(24, a.length, b.length);
    if(a.slice(0, n) !== b.slice(0, n)) return;
    var toks = String(r.textContent).split(/(\s+)/);
    var out = "", k = 0;
    toks.forEach(function(tk){
      if(!tk) return;
      if(/^\s+$/.test(tk)){ out += tk; return; }
      var wi = idxs[k]; k++;
      if(wi === undefined){ out += stEsc(tk); return; }
      out += '<span class="stw" data-w="' + wi + '">' + stEsc(tk) + "</span>";
    });
    r.innerHTML = out;
  });
}

/* الكلمة الحالية بس هي المتظللة؛ اللي قبلها باهت. بحث ثنائي على وقت البداية. */
function stWordSync(t, h, id){
  var ws = ST_WORDS[id];
  if(!ws || !ws.length) return false;
  var spans = h.querySelectorAll(".stw");
  if(!spans.length) return false;
  var lo = 0, hi = ws.length - 1, cur = -1;
  while(lo <= hi){
    var mid = (lo + hi) >> 1;
    if(ws[mid].t <= t + 0.02){ cur = mid; lo = mid + 1; } else { hi = mid - 1; }
  }
  var prev = h.__stWord === undefined ? -1 : h.__stWord;
  h.__stWord = cur;
  if(prev === cur && h.__stWordInit) return true;
  h.__stWordInit = 1;
  [].forEach.call(spans, function(sp){
    var i = Number(sp.getAttribute("data-w"));
    if(i === cur){ sp.classList.add("on"); sp.classList.remove("seen"); }
    else if(i < cur){ sp.classList.add("seen"); sp.classList.remove("on"); }
    else { sp.classList.remove("on"); sp.classList.remove("seen"); }
  });
  return true;
}

/* rAF بدل interval: بيتوقف لوحده أول ما الصوت يقف */
function stRafStart(){
  if(ST_WRAF) return;
  var step = function(){
    var a = storyAudio();
    if(!a || a.paused || a.ended){ ST_WRAF = 0; return; }
    stSync(a.currentTime || 0);
    ST_WRAF = requestAnimationFrame(step);
  };
  ST_WRAF = requestAnimationFrame(step);
}
function stRafStop(){ if(ST_WRAF){ cancelAnimationFrame(ST_WRAF); ST_WRAF = 0; } }

function stSync(t){
  var h = $("storyText");
  if(!h || h.classList.contains("closed")) return;
  var id = h.getAttribute("data-story");
  var times = id ? ST_TIMES[id] : null;
  /* v208: لو فيه كلمات مقاسة، التظليل كلمة بكلمة. غير كده السلوك القديم (كتلة). */
  var wordMode = !!(id && ST_WORDS[id] && ST_WORDS[id].length && h.querySelector(".stw"));
  if(wordMode){ stWordSync(t, h, id); }
  var rows = h.querySelectorAll(".stb");
  if(!rows.length) return;
  var dur = storyAudio().duration;
  var cur = null;
  for(var i=0;i<rows.length;i++){
    var r = rows[i];
    var bi = Number(r.getAttribute("data-i"));
    var tt = times && (times[bi] !== undefined) ? Number(times[bi]) : (dur ? dur * (i/rows.length) : 0);
    if(tt <= t + 0.15){ r.classList.add("seen"); cur = r; }
    else { r.classList.remove("seen"); }
    r.classList.remove("on");
  }
  /* v208: في وضع الكلمات، الكتلة بتظهر بس من غير تظليل كامل — التظليل على الكلمة */
  if(cur && !wordMode) cur.classList.add("on");
  var anchor = cur;
  if(wordMode){
    var w = h.querySelector(".stw.on");
    if(w) anchor = w;
  }
  if(anchor && !window.__stUserScroll){
    var rr = anchor.getBoundingClientRect();
    var top = 150, bottom = window.innerHeight - 120;
    if(rr.bottom > bottom || rr.top < top){
      var y = window.scrollY + rr.top - (window.innerHeight * 0.45);
      window.scrollTo({top: y < 0 ? 0 : y, behavior: "smooth"});
    }
  }
}
function stHeroRender(){
  var feat = $("storyFeat");
  if(!feat) return;
  var s = storyById(stCur);
  if(!s || !s.audio){
    var epsA = storyEpisodes(String(stCur).replace(/-\d+$/, ""));
    if(epsA.length){ stCur = epsA[0]; s = storyById(stCur); }
  }
  if(!s) return;
  var base = String(stCur).replace(/-\d+$/, "");
  var eps = storyEpisodes(base);
  var idx = eps.indexOf(stCur); if(idx < 0) idx = 0;
  var epLine = eps.length > 1 ? ('الحلقة ' + (idx+1) + ' من ' + eps.length) : 'الحلقة 1';
  var chips = "";
  if(eps.length > 1){
    chips = '<div class="steps">' + eps.map(function(eid, i){
      var e = storyById(eid) || {};
      return '<button class="stepchip' + (eid === stCur ? ' on' : '') + '" data-ep="' + eid + '" aria-label="الحلقة ' + (i+1) + '">' +
        'الحلقة ' + (i+1) + '<i>' + toEn(e.duration || '—') + '</i></button>';
    }).join('') + '</div>';
  }
  feat.innerHTML = '<section class="feat"><div class="gl"></div><div class="in">' +
    '<div class="pb" id="storyPlay" role="button" aria-label="تشغيل القصة">' +
      '<svg id="storyPlayIcon" viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg>' +
      '<svg id="storyPauseIcon" viewBox="0 0 24 24" style="display:none"><path d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z"/></svg>' +
    '</div>' +
    '<div class="t"><div class="k"><b>جديد</b><span>' + epLine + '</span></div><h2>' + (s.name || '') + '</h2>' +
    '<i id="storyState">اضغط تسمع القصة</i></div></div>' + chips +
    '<div class="stbar"><div class="stfill" id="storyFill"></div></div>' +
    '<div class="strow2"><span id="storyCur">0:00</span>' +
      '<button class="stbtn" id="storyBack">'+IC_CCW+' 10 ث</button>' +
      '<button class="stbtn" id="storyTxt">النص</button>' +
      '<button class="stbtn" id="storyFwd">10 ث '+IC_CW+'</button>' +
      '<span id="storyDur">' + toEn(s.duration || "—") + '</span></div>' +
    '</section>';
  var sp = $("storyPlay");
  if(sp) sp.addEventListener("click", stToggle);
  var sb = $("storyBack"); if(sb) sb.addEventListener("click", function(){ var a = storyAudio(); a.currentTime = Math.max(0, a.currentTime - 10); });
  var sf = $("storyFwd"); if(sf) sf.addEventListener("click", function(){ var a = storyAudio(); a.currentTime = Math.min(a.duration || 0, a.currentTime + 10); });
  var stx = $("storyTxt"); if(stx) stx.addEventListener("click", function(){
    if(!$("storyText")) openStory(stCur);
    stToggleText();
  });
  Array.prototype.forEach.call(feat.querySelectorAll("[data-ep]"), function(el){
    el.addEventListener("click", function(){ openStory(el.getAttribute("data-ep"), true); });
  });
  stPaint(!storyAudio().paused);
  var a = storyAudio();
  if($("storyCur") && isFinite(a.currentTime) && a.currentTime > 0) $("storyCur").textContent = stClock(a.currentTime);
  if($("storyFill") && isFinite(a.duration) && a.duration > 0) $("storyFill").style.width = (a.currentTime/a.duration*100) + "%";
}
function renderStories(){
  var feat = $("storyFeat"), list = $("storyList");
  if(!feat || !list) return;
  stHeroRender();
  /* بند ١٣٣: القصص بتترسم على دفعات (٢٠ + الباقي مع السكرول) */
  QRLazy.render(list, STORY_LIST, function(p, i){
    var curBase = String(stCur).replace(/-\d+$/, "");   /* وقت الرسم، مش وقت الإنشاء */
    var dur = toEn(p.duration || (storyById(p.first) || {}).duration || "");
    var sub = p.live
      ? ('صوت · ' + (dur || "—") + (p.eps > 1 ? ' · ' + p.eps + ' حلقات' : ''))
      : (p.eps > 1 ? (toAr(p.eps) + ' حلقات · قريبًا') : 'قريبًا');
    var el = document.createElement("div");
    el.className = "trow" + (p.live ? " on" : " soon") + (p.id === curBase ? " cur" : "");
    el.setAttribute("data-story", p.id);
    el.innerHTML =
      '<div class="pb"><svg viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg></div>' +
      '<div class="tt"><b>' + p.name + '</b><span>' + sub + '</span></div>' +
      '<div class="td">' + (i+1) + '</div>';
    el.addEventListener("click", function(){
      var id = el.getAttribute("data-story");
      var q = null;
      for(var k=0;k<STORY_LIST.length;k++) if(STORY_LIST[k].id === id) q = STORY_LIST[k];
      if(q && q.live){ openStory(q.first, true); return; }
      toast("القصة دي لسه — السلسلة بتكمل واحدة واحدة");
    });
    return el;
  }, {key:function(p){ return p.id; }});
}

function stationArt(id){
  var map = {cairo:"img/stations/cairo.webp", sharjah:"img/stations/sharjah.webp",
             lebanon:"img/stations/lebanon.webp", tarateel:"img/stations/tarateel.webp",
             husary:"img/reciters/husary.jpg", basit:"img/reciters/basit.jpg", minshawi:"img/reciters/minshawi.jpg",
             maher:"img/reciters/maher.jpg", afasy:"img/reciters/afasy.jpg", sudais:"img/reciters/sudais.jpg"};
  return map[id] || "img/tile-mushaf.jpg";
}
function renderHomeShelves(){
  var hj = $("homeHijri"), h0 = $("hijri");
  if(hj && h0 && h0.textContent && h0.textContent !== "—") hj.textContent = h0.textContent;
  var rec = $("homeRecent");
  if(rec){
    var st = currentStation();
    var sub = isReciter() ? surahTitle(surahNo()) : (st.tag || "بث مباشر");
    rec.innerHTML = '<div class="ditem" id="recentItem">' + pic(stationArt(st.id), "", false) + '<div class="dt"><b>' + st.name + '</b><span>' + sub + '</span></div></div>';
    var ri = $("recentItem");
    if(ri) ri.addEventListener("click", function(){ showView("radio"); });
  }
  var fv = $("homeFavs");
  if(fv){
    var ids = (S.favs || []).slice(0, 2);
    if(!ids.length){
      fv.innerHTML = '<div class="dempty">اضغط النجمة جنب أي إذاعة وهيظهر هنا.</div>';
    } else {
      var html = "";
      ids.forEach(function(id){
        var st2 = null;
        for(var i=0;i<STATIONS.length;i++) if(STATIONS[i].id===id) st2 = STATIONS[i];
        if(!st2) return;
        html += '<div class="ditem" data-fav="' + st2.id + '">' + pic(stationArt(st2.id), "", false) + '<div class="dt"><b>' + st2.name + '</b><span>' + (st2.tag||"") + '</span></div></div>';
      });
      fv.innerHTML = html || '<div class="dempty">اضغط النجمة جنب أي إذاعة وهيظهر هنا.</div>';
      Array.prototype.forEach.call(fv.querySelectorAll("[data-fav]"), function(el){
        el.addEventListener("click", function(){
          S.station = el.getAttribute("data-fav"); save(); renderStations(); startRadio(); toast("بيشغّل " + currentStation().name);
        });
      });
    }
  }
  var hs = $("homeStories");
  if(hs && !hs.childNodes.length){
    var shelf = STORY_LIST.filter(function(p){ return p.live; });
    if(shelf.length < 3) shelf = STORY_LIST.slice(0, 3);
    shelf.slice(0, 3).forEach(function(p){
      var el = document.createElement("article");
      el.className = "story";
      el.innerHTML = '<div class="gl"></div>' + (p.live ? '<div class="new">جديد</div>' : '') +
        '<div class="pb"><svg viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg></div>' +
        '<div class="tx"><b>' + p.name + '</b><span>' + (p.live ? 'صوت · ' + toEn(p.duration || '—') : 'قريبًا') + '</span></div>';
      el.addEventListener("click", function(){
        showView("stories");
        if(p.live) setTimeout(function(){ openStory(p.id, true); }, 80);
      });
      hs.appendChild(el);
    });
  }
}


/* روابط مباشرة: #stories أو #stories/adam */
(function(){
  var h = (location.hash || "").replace(/^#/, "");
  if(!h) return;
  var parts = h.split("/");
  if(document.getElementById("view-" + parts[0])) showView(parts[0]);
  if(parts[0] === "stories" && parts[1]){
    setTimeout(function(){ openStory(parts[1]); }, 80);
  }
})();
function renderFavorites(){
  var host = $("favList");
  if(!host) return;
  var ids = S.favs || [];
  if(!ids.length){
    host.innerHTML = '<div class="dempty">مفيش مفضلة لسه. افتح الإذاعات واضغط النجمة جنب أي إذاعة أو قارئ.</div>';
    return;
  }
  var html = "";
  ids.forEach(function(id){
    var st = null;
    for(var i=0;i<STATIONS.length;i++) if(STATIONS[i].id===id) st = STATIONS[i];
    if(!st) return;
    html += '<div class="trow" data-play="' + st.id + '"><div class="pb"><svg viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg></div>' +
      '<div class="tt"><b>' + st.name + '</b><span>' + (st.tag||"") + '</span></div></div>';
  });
  host.innerHTML = html || '<div class="dempty">مفيش مفضلة لسه.</div>';
  Array.prototype.forEach.call(host.querySelectorAll("[data-play]"), function(el){
    el.addEventListener("click", function(){
      S.station = el.getAttribute("data-play"); save(); renderStations(); startRadio(); toast("بيشغّل " + currentStation().name);
    });
  });
}

function ayahCount(n){
  if(n === 1) return "آية واحدة";
  if(n === 2) return "آيتان";
  if(n >= 3 && n <= 10) return n + " آيات";
  return n + " آية";
}
function openReciter(id){
  var st = null;
  for(var i=0;i<STATIONS.length;i++) if(STATIONS[i].id===id) st = STATIONS[i];
  if(!st) return;
  var info = RECITER_INFO[id] || {img:"", bio:""};
  var host = $("reciterDetail");
  if(!host) return;
  host.innerHTML =
    '<div class="rframe">' +
      (info.img ? pic(info.img, "", false) : '') + '</div>' +
    '<div class="rname">' + st.name + '</div>' +
    '<div class="rlife">قارئ من رواد الإذاعة</div>' +
    '<div class="rbio2">' + (info.bio || "") + '</div>' +
    '<div class="rstats"><div><b>114</b><span>سورة</span></div><div><b>كامل</b><span>المصحف</span></div></div>' +
    '<div class="racts"><button class="p1" id="recPlayAll"><svg viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg>شغّل التلاوات</button>' +
      '<button class="p2" id="recFav" aria-label="مفضلة"><svg viewBox="0 0 24 24"><path d="M12 20.5S4 15 4 9.6A4.4 4.4 0 0 1 12 6.9a4.4 4.4 0 0 1 8 2.7c0 5.4-8 10.9-8 10.9z"/></svg></button></div>' +
    '<div class="secttl">التلاوات</div><div id="recRows">' + skelRows(6) + '</div>';
  var pa = $("recPlayAll");
  if(pa) pa.addEventListener("click", function(){
    S.station = st.id; save(); renderStations(); startRadio(); toast("بيشغّل " + st.name);
  });
  var rf = $("recFav");
  if(rf) rf.addEventListener("click", function(){
    var k = S.favs.indexOf(st.id);
    if(k > -1){ S.favs.splice(k,1); toast("اتشالت من المفضلة"); } else { S.favs.push(st.id); toast("اتضافت للمفضلة"); }
    save(); renderFavorites(); renderHomeShelves();
  });
  showView("reciter");
  var fill = function(){
    var rows = $("recRows");
    if(!rows) return;
    if(!surahList || !surahList.length){ rows.innerHTML = '<div class="dempty">مش قادر يجيب السور دلوقتي.</div>'; return; }
    var html = "";
    surahList.slice().forEach(function(su){
      html += '<div class="trow' + (S.station===st.id && Number(S.reciterSurah)===su.number ? ' on' : '') + '" data-surah="' + su.number + '">' +
        '<div class="pb"><svg viewBox="0 0 24 24"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg></div>' +
        '<div class="tt"><b>سورة ' + su.name + '</b><span>' + ayahCount(su.numberOfAyahs) + '</span></div></div>';
    });
    rows.innerHTML = html;
    Array.prototype.forEach.call(rows.querySelectorAll("[data-surah]"), function(el){
      el.addEventListener("click", function(){
        S.station = st.id; S.reciterSurah = Number(el.getAttribute("data-surah")); save();
        renderStations(); startRadio(); toast("بيشغّل سورة " + surahName(S.reciterSurah));
      });
    });
  };
  if(surahList && surahList.length){ fill(); }
  else{
    /* قائمة السور بتتحمّل مرة واحدة؛ صفحة القارئ كانت بتفشل لو المستخدم
       ما فتحش المصحف قبلها (surahList فاضية → «مش قادر يجيب السور»). */
    var tries = 0;
    var wait = function(){
      tries++;
      if(surahList && surahList.length){ fill(); return; }
      if(tries === 1) ensureSurahList();
      if(tries > 40) { fill(); return; }
      setTimeout(wait, 250);
    };
    wait();
  }
}

/* رواد الإذاعة: قائمة تفتح صفحة القارئ */
function renderReciters(){
  var host = $("reciterList");
  if(!host) return;
  host.innerHTML = "";
  STATIONS.filter(function(st){ return st.type === "reciter"; }).forEach(function(st){
    var info = RECITER_INFO[st.id] || {img:"", bio:""};
    var card = document.createElement("div");
    card.className = "rcard";
    card.setAttribute("role","button");
    card.setAttribute("aria-label", st.name);
    card.innerHTML = '<div class="rphoto">' + (info.img ? pic(info.img, "") : '<span>۩</span>') + '</div>' +
      '<div class="rmeta"><b>' + st.name + '</b><span>' + (info.bio || "").slice(0, 62) + '…</span></div>' +
      '<div class="rchev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></div>';
    card.addEventListener("click", function(){ openReciter(st.id); });
    host.appendChild(card);
  });
}

/* أزرار التنقل الجديدة (الكل، رجوع، المزيد) */
$$("[data-view]").forEach(function(b){
  if(b.closest && b.closest(".nav")) return;
  b.addEventListener("click", function(){ showView(b.getAttribute("data-view")); });
});
var _ns = $("navSearch");
if(_ns) _ns.addEventListener("click", function(){
  showView("quran");
  setTimeout(function(){ var q = $("surahSearch"); if(q) q.focus(); }, 60);
});
$$(".hgrid .tile, .stlist .strow").forEach(function(t){
  t.addEventListener("click", function(){
    var id = t.getAttribute("data-station");
    if(!id) return;
    S.station = id; save(); renderStations(); startRadio();
  });
});
var _sh = $("homeShare");
if(_sh) _sh.addEventListener("click", function(){
  var data = {title:"إذاعة القرآن الكريم", text:"تطبيق إذاعة القرآن الكريم", url:location.href.split("?")[0]};
  if(navigator.share){ navigator.share(data).catch(function(){}); }
  else if(navigator.clipboard){ navigator.clipboard.writeText(data.url).then(function(){ toast("اتنسخ لينك التطبيق"); }).catch(function(){ toast("مش قادر يشارك دلوقتي"); }); }
});
var _hb = $("homeBell");
if(_hb) _hb.addEventListener("click", function(){ showView("settings"); toast("فعّل تنبيه الأذان من الإعدادات"); });
var _rb = $("reciterBack");
if(_rb) _rb.addEventListener("click", function(){ showView("reciters"); });

renderStories();
renderFavorites();
renderHomeShelves();
setInterval(function(){ renderHomeShelves(); renderFavorites(); }, 30000);

/* ============================================================================
   وضع صفحات المصحف (مصحف المدينة — ٦٠٤ صفحة)
   حدود الصفحات من quran/pages.json (api.alquran.cloud/v1/meta — data.pages.references)
   النص من نسخة التطبيق quran/text/uthmani.json (مشروع تنزيل) — مفيش حرف اتغير.
   ============================================================================ */
var PAGE_STARTS = null, pageNo = 1, surahAyahCache = {};

function loadPageData(cb){
  if(PAGE_STARTS) return cb();
  try{
    var c = JSON.parse(localStorage.getItem("qr_pages_v2")||"null");
    if(c && c.length === 604) PAGE_STARTS = c;
  }catch(e){}
  if(PAGE_STARTS) return cb();
  fetch("quran/pages.json").then(function(r){ return r.json(); }).then(function(j){
    if(!j || !j.starts || j.starts.length !== 604) throw new Error("bad");
    PAGE_STARTS = j.starts;
    try{ localStorage.setItem("qr_pages_v2", JSON.stringify(PAGE_STARTS)); }catch(e){}
    cb();
  }).catch(function(){ toast("تعذّر تحميل بيانات صفحات المصحف"); });
}
function gIdx(surah, ayah){
  var m = surahMeta(surah) || {start:1};
  return (m.start || 1) + ayah - 1;
}
/* ===== نص المصحف من نسخة التطبيق (مشروع تنزيل) — مش من أي API ===== */
var TEXTB = null, textbP = null;
function loadTextBundle(){
  if(TEXTB) return Promise.resolve(TEXTB);
  if(textbP) return textbP;
  textbP = fetch("quran/text/uthmani.json").then(function(r){
    if(!r.ok) throw new Error("no bundle");
    return r.json();
  }).then(function(j){
    if(!j || !j.surahs) throw new Error("bad bundle");
    TEXTB = j; return j;
  }).catch(function(e){ textbP = null; throw e; });
  return textbP;
}
function surahBundle(n){
  return (TEXTB && TEXTB.surahs) ? TEXTB.surahs[String(n)] : null;
}
/* البسملة من البندل نفسه لكل سورة: سورة ١ بسملتها هي الآية الأولى، وسورة ٩ ملهاش بسملة.
   سور ٩٥ و٩٧ فيها شدّة على الباء في البندل — عشان كده ممنوع نص ثابت. */
function basmalaOf(n){
  var s = surahBundle(n);
  return (s && s.basmala) ? String(s.basmala) : "";
}
function loadSurahAyahs(n){
  if(surahAyahCache[n]) return Promise.resolve(surahAyahCache[n]);
  return loadTextBundle().then(function(){
    var s = surahBundle(n);
    if(!s || !s.verses || !s.verses.length) throw new Error("bad");
    var meta = surahMeta(n) || {start:1};
    var arr = s.verses.map(function(v){
      var num = Number(String(v.verse_key).split(":")[1]);
      return {surah:n, numberInSurah:num, number:(meta.start||1)+num-1,
              text:String(v.text_uthmani).replace(/^\uFEFF/,'')};
    });
    surahAyahCache[n] = arr;
    return arr;
  });
}
function pageOfAyah(surah, ayah){
  if(!PAGE_STARTS) return 1;
  var g = gIdx(surah, ayah), lo = 0, hi = 603;
  while(lo < hi){
    var mid = Math.ceil((lo+hi)/2);
    if(gIdx(PAGE_STARTS[mid][0], PAGE_STARTS[mid][1]) <= g) lo = mid; else hi = mid-1;
  }
  return lo + 1;
}

/* ===== v214: روح لآية برقم (سورة + رقم الآية) ===== */
(function qGoWire(){
  var btn = $("qGoBtn"), back = $("qGoBack"), panel = $("qGoPanel");
  if(!btn || !panel) return;
  var sel = $("qGoSurah"), inp = $("qGoAyah"), ok = $("qGoOk"), where = $("qGoWhere");
  function fill(){
    if(!sel || sel.options.length || !surahList) return;
    surahList.forEach(function(s){
      var o = document.createElement("option");
      o.value = String(s.number);
      o.textContent = toArNum(s.number) + " — " + s.name;
      sel.appendChild(o);
    });
  }
  function open(){
    if(!surahList) loadSurahList();
    fill();
    if(sel && !sel.options.length){ setTimeout(fill, 400); setTimeout(fill, 1200); }
    if(sel && curSurah) sel.value = String(curSurah.number);
    if(where && curSurah) where.textContent = "انت في " + curSurah.name + " · صفحة " + toArNum(pageNo);
    panel.style.display = "block"; back.style.display = "block";
    if(inp){ inp.value = ""; setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 60); }
  }
  function close(){ panel.style.display = "none"; back.style.display = "none"; }
  function go(){
    var s = Number(sel && sel.value) || 1;
    var raw = inp ? String(inp.value || "").trim() : "";
    var ay = digitsNum(raw);
    var meta = surahMeta(s);
    var max = meta ? Number(meta.numberOfAyahs) : 0;
    if(!ay || ay < 1){ toast("اكتب رقم الآية"); return; }
    if(max && ay > max){ toast("سورة " + (meta.name || "") + " فيها " + toArNum(max) + " آية"); return; }
    close();
    openSurah(s, ay);
  }
  btn.addEventListener("click", open);
  if(back) back.addEventListener("click", close);
  var cl = $("qGoClose"); if(cl) cl.addEventListener("click", close);
  if(ok) ok.addEventListener("click", go);
  if(inp) inp.addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); go(); } });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && panel.style.display === "block") close(); });
})();

document.addEventListener("keydown", function(e){
  if(e.key !== "Escape") return;
  var qv = document.getElementById("view-quran");
  if(qv && qv.classList.contains("reading")) closeReader();
});
function closeReader(){
  try{ stopQuranAudio(); }catch(e){}
  document.getElementById("view-quran").classList.remove("reading");
  /* v222: أي قفل سكرول اتحط وانت داخل القراءة لازم يتشال — وإلا الشاشة بتتجمد */
  document.documentElement.classList.remove("vf-noscroll");
  if(document.body) document.body.classList.remove("vf-noscroll");
  var rv = $("readerView"); if(rv) rv.style.display = "none";
  var lv = $("surahListView"); if(lv) lv.style.display = "block";
  /* الوجهة الصح: فهرس السور من أوله، مش نفس مكان القراءة */
  try{ window.scrollTo(0, 0); }catch(e){}
  try{ renderResume(); }catch(e){}
}
function openSurah(n, startAyah){
  loadPageData(function(){
    var page = pageOfAyah(n, (startAyah && startAyah > 0) ? startAyah : 1);
    renderPage(page, (startAyah && startAyah > 0) ? startAyah : 0, n);
  });
}
function renderPage(n, markAyah, markSurah){
  if(!PAGE_STARTS){ loadPageData(function(){ renderPage(n, markAyah, markSurah); }); return; }
  /* v180: لو الفتح على سورة من القايمة من غير آية، نعتبر أول آية فيها — عشان التشغيل يبدأ منها مش من أول الصفحة */
  var userMark = markAyah;              /* v213: مفيش تظليل تلقائي لأول آية — بس لو جاي من قصد (بحث/فتح آية) */
  if(!markAyah && markSurah) markAyah = 1;
  showView("quran");
  $("surahListView").style.display = "none";
  $("readerView").style.display = "block";
  n = Math.max(1, Math.min(604, Math.round(n)||1));
  pageNo = n; S.quran.page = n; save(); markPage(n); statsPage(n);
  if(typeof selClear === "function"){ selClear(); playSingle = false; }
  var st = PAGE_STARTS[n-1], nx = PAGE_STARTS[n] || null;
  var fromG = gIdx(st[0], st[1]);
  var toG = nx ? gIdx(nx[0], nx[1]) - 1 : 6236;
  var fromS = st[0], toS = nx ? (nx[1] === 1 ? nx[0]-1 : nx[0]) : 114;
  var need = [];
  for(var s = fromS; s <= toS; s++) need.push(s);
  var host = $("qtext");
  host.innerHTML = skelPage();
  Promise.all(need.map(loadSurahAyahs)).then(function(groups){
    if(pageNo !== n) return;                      /* اتقلب قبل ما توصل */
    var out = [];
    groups.forEach(function(arr){
      arr.forEach(function(a){
        var g = gIdx(a.surah, a.numberInSurah);
        if(g >= fromG && g <= toG) out.push(a);
      });
    });
    curAyahs = out;
    var meta = surahMeta(fromS) || {name:"سورة "+fromS, numberOfAyahs:0, revelationType:"Meccan"};
    curSurah = {number:fromS, name:meta.name, numberOfAyahs:meta.numberOfAyahs, revelationType:meta.revelationType};
    $("readerTitle").textContent = meta.name;
    /* سطر البطاقة بيتكتب في paintQcf من بيانات الصفحة المرسومة — مش هنا */
    loadQcf(n, function(qd){
      if(pageNo !== n) return;
      if(qd && qd.lines && qd.lines.length){
        paintQcf(qd, n);
        /* الرسم بيبني الصفحة من جديد، فالعلامة لازم تتحط بعده مش قبله */
        if(userMark) markCur((markSurah || fromS) + ":" + userMark);
        /* v224: تأكيد رقم الصفحة بعد الرسم (وبعد أي كتابة متأخرة) */
        setTimeout(function(){ if(window.__mfxFixPageno) window.__mfxFixPageno(); }, 250);
        setTimeout(function(){ if(window.__mfxFixPageno) window.__mfxFixPageno(); }, 1500);
        return;
      }
      /* مفيش بيانات للصفحة: نقولها بوضوح — ممنوع نرجع للتخطيط القديم المؤطّر */
      document.getElementById("view-quran").classList.add("reading");
      $("readerSub").textContent = "صفحة " + toAr(n);
      host.innerHTML = '<div class="empty">صفحة ' + n + ' مش موجودة في نسخة المصحف المحمّلة.<br>'
        + 'اتأكد إن فيه نت وافتح الصفحة تاني.</div>';
    });
    if(markAyah){
      var ms = markSurah || fromS;
      var i = -1;
      for(var k=0;k<out.length;k++) if(out[k].surah === ms && out[k].numberInSurah === markAyah){ i = k; break; }
      if(i > -1 && userMark){ highlight(i); }   /* v213: مفيش تظليل تلقائي */
      if(userMark) markCur(ms + ":" + userMark);   /* v213: بس بتظليل مقصود */
    }
  }).catch(function(){
    host.innerHTML = '<div class="empty">تعذّر تحميل نص المصحف من نسخة التطبيق.<br>حدّث الصفحة وحاول تاني.</div>';
  });
}
/* ===== إطار المصحف (SVG) + ميدالية رقم الآية ===== */
var GOLD = "#c2ad78";
function rosettePath(lobes, rOut, rIn, cx, cy){
  var d = "";
  for(var i=0;i<lobes;i++){
    var a0=(i/lobes)*2*Math.PI, a1=((i+1)/lobes)*2*Math.PI, am=(a0+a1)/2;
    var x0=cx+rIn*Math.cos(a0), y0=cy+rIn*Math.sin(a0);
    var x1=cx+rIn*Math.cos(a1), y1=cy+rIn*Math.sin(a1);
    var cxx=cx+rOut*Math.cos(am), cyy=cy+rOut*Math.sin(am);
    d += (i?"L":"M") + x0.toFixed(2)+" "+y0.toFixed(2) + "Q" + cxx.toFixed(2)+" "+cyy.toFixed(2)+" "+x1.toFixed(2)+" "+y1.toFixed(2);
  }
  return d + "Z";
}
function starPath(points, rOut, rIn, cx, cy, rot){
  var d="";
  for(var i=0;i<points*2;i++){
    var r = i%2 ? rIn : rOut;
    var a = (i/(points*2))*2*Math.PI + (rot||0);
    d += (i?"L":"M") + (cx+r*Math.cos(a)).toFixed(2)+" "+(cy+r*Math.sin(a)).toFixed(2);
  }
  return d+"Z";
}
function medallionSVG(variant, size){
  var s = size || 40;
  var shape = variant === "b"
    ? '<path d="'+starPath(8,18,11,20,20,-Math.PI/8)+'" fill="#f6f2e8" stroke="'+GOLD+'" stroke-width="1.5" stroke-linejoin="round"/>'
      + '<path d="'+starPath(8,12.5,12.5,20,20,0)+'" fill="none" stroke="'+GOLD+'" stroke-width="0.9"/>'
    : '<path d="'+rosettePath(12,18.5,12.5,20,20)+'" fill="#f6f2e8" stroke="'+GOLD+'" stroke-width="1.4"/>'
      + '<circle cx="20" cy="20" r="9.4" fill="none" stroke="'+GOLD+'" stroke-width="0.8"/>';
  return '<svg class="rosette" viewBox="0 0 40 40" width="'+s+'" height="'+s+'" aria-hidden="true">'+shape+'</svg>';
}
/* ===== زخرفة شريط السورة: أرضية وردات + بانل طرف + كارتوش الاسم ===== */
function headerRosetteSVG(){
  return '<svg viewBox="0 0 18 18" width="13" height="13" aria-hidden="true">'
    + '<rect x="1" y="1" width="16" height="16" rx="4" fill="none" stroke="#c2ad78" stroke-width="1.1"/>'
    + '<circle cx="9" cy="9" r="3.1" fill="#c2ad78" opacity="0.85"/>'
    + '<circle cx="9" cy="9" r="1.1" fill="#f8f1df"/>'
    + '</svg>';
}
function floralMedallionSVG(){
  var petals = "", i;
  for(i=0;i<8;i++){
    var ang = i * Math.PI / 4;
    petals += '<ellipse cx="' + (13 + 6.2*Math.cos(ang)).toFixed(2) + '" cy="' + (13 + 6.2*Math.sin(ang)).toFixed(2)
            + '" rx="3.1" ry="2.1" transform="rotate(' + Math.round(i*45) + ' ' + (13 + 6.2*Math.cos(ang)).toFixed(2) + ' ' + (13 + 6.2*Math.sin(ang)).toFixed(2) + ')" fill="#f7ead0" stroke="#c2ad78" stroke-width="0.7"/>';
  }
  return '<svg viewBox="0 0 26 26" width="22" height="22" aria-hidden="true">'
    + '<circle cx="13" cy="13" r="12.2" fill="rgba(255,255,255,.10)" stroke="#e9dcb6" stroke-width="1"/>'
    + petals
    + '<circle cx="13" cy="13" r="3.4" fill="#f7ead0" stroke="#c2ad78" stroke-width="0.7"/>'
    + '<circle cx="13" cy="13" r="1.3" fill="#c2ad78"/>'
    + '</svg>';
}
function floralTile(){
  var s = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">'
    + '<g fill="none" stroke="#f6ecd8" stroke-width="1.05">'
    + '<circle cx="14" cy="6.6" r="2.2"/><circle cx="20.4" cy="11.3" r="2.2"/>'
    + '<circle cx="18" cy="18.9" r="2.2"/><circle cx="10" cy="18.9" r="2.2"/>'
    + '<circle cx="7.6" cy="11.3" r="2.2"/></g>'
    + '<circle cx="14" cy="13.6" r="1.75" fill="#f7c9d6"/>'
    + '<path d="M2.2 24.6c1.9-1.1 3.9-1.1 5.8 0" fill="none" stroke="#f7c9d6" stroke-width="0.9" opacity="0.8"/>'
    + '<circle cx="24.4" cy="24.8" r="0.9" fill="#fdf7f9" opacity="0.85"/>'
    + '</svg>';
  return "url('data:image/svg+xml," + encodeURIComponent(s).replace(/'/g, "%27") + "')";
}
function endPanelSVG(){
  return '<svg viewBox="0 0 18 26" width="16" height="26" aria-hidden="true">'
    + '<path d="M9 1.6 16 13 9 24.4 2 13Z" fill="none" stroke="#e9dcb6" stroke-width="1.15" stroke-linejoin="round"/>'
    + '<path d="M9 5.2 13.1 13 9 20.8 4.9 13Z" fill="none" stroke="#e9dcb6" stroke-width="0.75" opacity="0.85"/>'
    + '<circle cx="9" cy="13" r="2.1" fill="none" stroke="#e9dcb6" stroke-width="0.9"/>'
    + '</svg>';
}
function bandPattern(variant){
  if(variant === "c"){
    /* شريط رفيع: ورقة مزدوجة باهتة بين خطين */
    return '<pattern id="mband" width="16" height="16" patternUnits="userSpaceOnUse">'
      + '<path d="M0 8 C4.6 2.4 11.4 2.4 16 8" fill="none" stroke="'+GOLD+'" stroke-width="0.85" opacity="0.48"/>'
      + '<path d="M0 8 C4.6 13.6 11.4 13.6 16 8" fill="none" stroke="'+GOLD+'" stroke-width="0.85" opacity="0.48"/>'
      + '<circle cx="8" cy="8" r="0.95" fill="'+GOLD+'" opacity="0.55"/>'
      + '</pattern>';
  }
  if(variant === "b"){
    return '<pattern id="mband" width="22" height="22" patternUnits="userSpaceOnUse">'
      + '<path d="M11 1 L21 11 L11 21 L1 11 Z" fill="none" stroke="'+GOLD+'" stroke-width="0.85"/>'
      + '<path d="M4 4 L18 18 M18 4 L4 18" stroke="'+GOLD+'" stroke-width="0.7" opacity="0.75"/>'
      + '<circle cx="11" cy="11" r="1.5" fill="'+GOLD+'" opacity="0.9"/>'
      + '</pattern>';
  }
  return '<pattern id="mband" width="30" height="30" patternUnits="userSpaceOnUse">'
    + '<path d="M0 15 C7 4 23 4 30 15 C23 26 7 26 0 15" fill="none" stroke="'+GOLD+'" stroke-width="0.9"/>'
    + '<path d="M15 6 C10 11 10 19 15 24 C20 19 20 11 15 6" fill="none" stroke="'+GOLD+'" stroke-width="0.7" opacity="0.85"/>'
    + '<circle cx="15" cy="15" r="1.2" fill="'+GOLD+'"/>'
    + '<circle cx="0" cy="15" r="1.1" fill="'+GOLD+'" opacity="0.8"/>'
    + '</pattern>';
}
function arabesqueCorner(x, y, sx, sy, s){
  /* ركن أرابيسك: وردة صغيرة + ساقان تنحنيان على الخطين */
  var g = '<g transform="translate('+x+' '+y+') scale('+sx+' '+sy+')">';
  g += '<path d="'+rosettePath(8, s*0.92, s*0.55, 0, 0)+'" fill="#fdfaf3" stroke="'+GOLD+'" stroke-width="1.05"/>';
  g += '<circle cx="0" cy="0" r="'+(s*0.22).toFixed(2)+'" fill="'+GOLD+'" opacity="0.55"/>';
  g += '<path d="M'+(-s*0.92)+' '+(s*0.30)+' C'+(-s*1.5)+' '+(s*0.02)+' '+(-s*1.5)+' '+(-s*0.34)+' '+(-s*0.86)+' '+(-s*0.72)+'" fill="none" stroke="'+GOLD+'" stroke-width="0.95"/>';
  g += '<path d="M'+(s*0.30)+' '+(-s*0.92)+' C'+(s*0.02)+' '+(-s*1.5)+' '+(-s*0.34)+' '+(-s*1.5)+' '+(-s*0.72)+' '+(-s*0.86)+'" fill="none" stroke="'+GOLD+'" stroke-width="0.95"/>';
  g += '</g>';
  return g;
}
function frameSVG(w, h, variant){
  if(variant === "c"){
    var s = 12;
    var cs = "";
    cs += arabesqueCorner(19, 19, 1, 1, s);
    cs += arabesqueCorner(w-19, 19, -1, 1, s);
    cs += arabesqueCorner(19, h-19, 1, -1, s);
    cs += arabesqueCorner(w-19, h-19, -1, -1, s);
    return '<svg class="mframe" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" aria-hidden="true">'
      + '<defs>'+bandPattern("c")+'</defs>'
      + '<rect x="2" y="2" width="'+(w-4)+'" height="'+(h-4)+'" rx="6" fill="none" stroke="'+GOLD+'" stroke-width="1.5"/>'
      + '<rect x="8" y="8" width="'+(w-16)+'" height="'+(h-16)+'" rx="4" fill="url(#mband)"/>'
      + '<rect x="8" y="8" width="'+(w-16)+'" height="'+(h-16)+'" rx="4" fill="none" stroke="'+GOLD+'" stroke-width="0.7" opacity="0.85"/>'
      + '<rect x="24" y="24" width="'+(w-48)+'" height="'+(h-48)+'" rx="3" fill="#fdfaf3" stroke="'+GOLD+'" stroke-width="1.35"/>'
      + '<rect x="27.5" y="27.5" width="'+(w-55)+'" height="'+(h-55)+'" rx="2" fill="none" stroke="'+GOLD+'" stroke-width="0.55" opacity="0.7"/>'
      + cs
      + '</svg>';
  }
  var b = 21;
  var corner = variant === "b" ? 26 : 30;
  var corners = "";
  var pos = [[b/2+2,b/2+2],[w-b/2-2,b/2+2],[b/2+2,h-b/2-2],[w-b/2-2,h-b/2-2]];
  pos.forEach(function(p){
    if(variant === "b"){
      corners += '<path d="'+starPath(8,corner*0.52,corner*0.3,p[0],p[1],-Math.PI/8)+'" fill="#fdfaf3" stroke="'+GOLD+'" stroke-width="1.3" stroke-linejoin="round"/>';
    } else {
      corners += '<path d="'+rosettePath(8,corner*0.5,corner*0.32,p[0],p[1])+'" fill="#fdfaf3" stroke="'+GOLD+'" stroke-width="1.2"/>'
              + '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(corner*0.15)+'" fill="none" stroke="'+GOLD+'" stroke-width="0.8"/>';
    }
  });
  return '<svg class="mframe" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" aria-hidden="true">'
    + '<defs>'+bandPattern(variant)+'</defs>'
    + '<rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="10" fill="none" stroke="'+GOLD+'" stroke-width="1.6"/>'
    + '<rect x="5" y="5" width="'+(w-10)+'" height="'+(h-10)+'" rx="8" fill="none" stroke="'+GOLD+'" stroke-width="1"/>'
    + '<rect x="7" y="7" width="'+(w-14)+'" height="'+(h-14)+'" rx="7" fill="url(#mband)" opacity="0.9"/>'
    + '<rect x="'+(b+2)+'" y="'+(b+2)+'" width="'+(w-2*b-4)+'" height="'+(h-2*b-4)+'" rx="6" fill="#fdfaf3" stroke="'+GOLD+'" stroke-width="1.2"/>'
    + '<rect x="'+(b+6)+'" y="'+(b+6)+'" width="'+(w-2*b-12)+'" height="'+(h-2*b-12)+'" rx="5" fill="none" stroke="'+GOLD+'" stroke-width="0.6" opacity="0.85"/>'
    + corners
    + '</svg>';
}
function medalVariant(){
  var m = (location.search.match(/[?&]medal=([a-z]+)/) || [])[1];
  return m || "rosette";
}
function frameVariant(){
  var m = (location.search.match(/[?&]frame=([abc])/) || [])[1];
  return m || S.frame || "a";
}
function applyFrame(pg){
  if(!pg) return;
  if(pg.getAttribute("data-noframe") === "1"){
    var of = pg.querySelector(".mframe"); if(of) of.remove();
    pg.classList.remove("framed");
    return;
  }
  var v = frameVariant();
  pg.setAttribute("data-frame", v);
  var old = pg.querySelector(".mframe"); if(old) old.remove();
  var w = Math.round(pg.clientWidth), h = Math.round(pg.clientHeight);
  if(w < 40 || h < 40) return;
  pg.insertAdjacentHTML("afterbegin", frameSVG(w, h, v));
  pg.classList.add("framed");
}


/* شريط السورة: يتقاس على ارتفاع صفه، وبعده مسافة ثابتة قبل البسملة */
function evenBands(host){
  var pg = host && host.querySelector(".mpage.mlines");
  if(!pg) return;
  var rows = [].slice.call(pg.querySelectorAll(".mline.hdr"));
  if(!rows.length) return;
  var cs = getComputedStyle(document.documentElement);
  var gapEm = parseFloat(cs.getPropertyValue("--mband-gap")) || 0.40;
  var fitPct = parseFloat(cs.getPropertyValue("--mband-fit")) || 0.62;
  var band = rows[0];
  var run = band.querySelector(".qrun");
  if(run){
    var rh = band.clientHeight;
    var gh = run.getBoundingClientRect().height;
    if(rh > 0 && gh > rh * fitPct){
      var cur = parseFloat(getComputedStyle(band).fontSize) || 16;
      band.style.fontSize = (cur * (rh * fitPct / gh)).toFixed(2) + "px";
    }
  }
  /* v70: المسافة بين الشريط والبسملة بقت من صفوف الشبكة نفسها، مفيش translateY */
  rows.forEach(function(r){ r.style.transform = ""; });
}
function sizePage(host){
  if(window.__mfxOn) return;   /* v210: التخطيط الثابت (mfx.js) هو المسؤول عن مقاس صفحة المصحف */
  var pg = host && host.querySelector(".mpage.mlines");
  if(!pg) return;
  var pgTop = pg.getBoundingClientRect().top;
  var qb = document.querySelector(".qbar");
  var limit = qb ? qb.getBoundingClientRect().top : (window.innerHeight - 140);
  if(!limit || limit < pgTop + 200) limit = window.innerHeight - 140;
  var avail = limit - pgTop - 46;
  var w = Math.round(pg.clientWidth) || 344;
  var cs = getComputedStyle(document.documentElement);
  var ratio = parseFloat(cs.getPropertyValue("--mratio")) || 1.55;   /* نسبة صفحة المصحف */
  /* نسبة الصفحة المطبوعة ثابتة — التمديد للمسافات ممنوع (الأسطر كانت بتتفكك) */
  var target = Math.min(avail > 320 ? avail : 0, Math.round(w * ratio));
  if(target > 320){
    pg.style.height = target + "px";
    pg.style.marginLeft = "auto";
    pg.style.marginRight = "auto";
  }
  applyFrame(pg);
  var pcs = getComputedStyle(pg);
  var padT = parseFloat(pcs.paddingTop)||0, padB = parseFloat(pcs.paddingBottom)||0;
  var innerH = (pg.clientHeight - padT - padB);
  /* v72: إيقاع رأسي — كل الصفوف بنفس المقاس، وتتوزّع على ارتفاع الصفحة كله */
  var nRows = parseInt(pg.getAttribute("data-rows"), 10) || 15;
  var natural = Math.max(12, innerH / 15);
  /* مفيش تمديد للمسافات: الصفحة القصيرة تاخد نفس إيقاع الـ15 سطر (زي تنزيل) */
  var pitch = natural;
  pg.style.gridTemplateRows = "repeat(" + nRows + ", " + (Math.round(pitch * 100) / 100) + "px)";
  pg.style.setProperty("--mpitch", (Math.round(pitch * 100) / 100) + "px");            /* شبكة 15 سطر مطبوعة */
  pg.style.setProperty("--mpitch", (Math.round(pitch*100)/100) + "px");
  fitLines();
  /* الخانة لازم تبقى قد أطول سطر فعليًا، وإلا السطور تركب على بعضها */
  var tallest = 0;
  pg.querySelectorAll(".mline").forEach(function(e){
    var h = e.getBoundingClientRect().height;
    if(h > tallest) tallest = h;
  });
  if(tallest > pitch + 0.5){
    pitch = Math.ceil(tallest + 1);
    if(pitch * nRows > innerH){                       /* لو زادت، صغّر الخط بدل ما تخرجه بره الصفحة */
      var scale = innerH / (pitch * nRows);
      var cur = parseFloat(getComputedStyle(host).getPropertyValue("--qsize")) || 21;
      host.style.setProperty("--qsize", Math.max(10, Math.floor(cur * scale * 2) / 2) + "px");
      tallest = 0;
      pg.querySelectorAll(".mline").forEach(function(e){
        var h2 = e.getBoundingClientRect().height; if(h2 > tallest) tallest = h2;
      });
      pitch = Math.max(12, Math.min(tallest + 1, innerH / nRows));
    }
    pg.style.gridTemplateRows = "repeat(" + nRows + ", " + pitch + "px)";
    pg.style.setProperty("--mpitch", pitch + "px");
  }
  evenBands(host);
}


/* ===== وضع QCF4: خط الصفحة المطبوع نفسه ===== */
var QCF_FONTS = {};
function qcfFontFace(name){
  if(QCF_FONTS[name]) return;
  QCF_FONTS[name] = true;
  var file = name === "QCF4_QBSML" ? "QCF4_QBSML.woff2" : name + "_W.woff2";
  var st = document.createElement("style");
  st.textContent = '@font-face{font-family:"' + name + '";src:url("fonts/qcf/' + file + '") format("woff2");font-display:block;}';
  document.head.appendChild(st);
}
var JUZ_WORDS = ["", "الأَوَّلُ","الثَّانِي","الثَّالِثُ","الرَّابِعُ","الخَامِسُ","السَّادِسُ","السَّابِعُ","الثَّامِنُ","التَّاسِعُ","العَاشِرُ",
  "الحَادِي عَشَرَ","الثَّانِي عَشَرَ","الثَّالِثَ عَشَرَ","الرَّابِعَ عَشَرَ","الخَامِسَ عَشَرَ","السَّادِسَ عَشَرَ","السَّابِعَ عَشَرَ","الثَّامِنَ عَشَرَ","التَّاسِعَ عَشَرَ","العِشْرُونَ",
  "الحَادِي وَالعِشْرُونَ","الثَّانِي وَالعِشْرُونَ","الثَّالِثُ وَالعِشْرُونَ","الرَّابِعُ وَالعِشْرُونَ","الخَامِسُ وَالعِشْرُونَ","السَّادِسُ وَالعِشْرُونَ","السَّابِعُ وَالعِشْرُونَ","الثَّامِنُ وَالعِشْرُونَ","التَّاسِعُ وَالعِشْرُونَ","الثَّلَاثُونَ"];
function juzLabel(j){ return "اَلْجُزْءُ " + (JUZ_WORDS[j] || arNum(j)); }
var PAGEJUZ = null;                                  /* رقم الجزء لكل صفحة، محسوب مقدمًا من quran/pages.json + juz.json */
function loadPageJuz(n, cb){
  var key = String(n);
  if(PAGEJUZ) return cb(PAGEJUZ[key] || 1);
  fetch("quran/pagejuz.json").then(function(r){ return r.json(); }).then(function(m){
    PAGEJUZ = m; cb(m[key] || 1);
  }).catch(function(){ cb(1); });
}
var JUZ_STARTS = null;
function loadJuz(cb){
  if(JUZ_STARTS) return cb(JUZ_STARTS);
  fetch("quran/juz.json").then(function(r){ return r.json(); }).then(function(j){
    JUZ_STARTS = j; cb(j);
  }).catch(function(){ cb(null); });
}
function juzOf(surah, ayah){
  if(!JUZ_STARTS) return 1;
  var best = 1;
  for(var i=0;i<JUZ_STARTS.length;i++){
    var j = JUZ_STARTS[i];
    if(j.surah < surah || (j.surah === surah && j.ayah <= ayah)) best = j.juz;
  }
  return best;
}
function paintQcf(d, n){
  var host = $("qtext");
  var pno = Number(d.page) || Number(n) || 1;      /* رقم الصفحة من بيانات الصفحة نفسها، مش من متغير قديم */
  var lines = d.lines || [];
  var used = {};
  lines.forEach(function(ln){ ln.words.forEach(function(w){ used[w.font] = 1; }); });
  var usedNames = Object.keys(used);
  usedNames.forEach(qcfFontFace);

  /* أول آية في الصفحة: منها نعرف الجزء واسم السورة */
  var firstKey = null;
  for(var li=0; li<lines.length && !firstKey; li++){
    for(var wi=0; wi<lines[li].words.length; wi++){
      if(lines[li].words[wi].verse_key){ firstKey = lines[li].words[wi].verse_key; break; }
    }
  }
  var sNo = firstKey ? parseInt(firstKey.split(":")[0],10) : ((d.surahs && d.surahs[0] && d.surahs[0].id) || 1);
  var sAyah = firstKey ? parseInt(firstKey.split(":")[1],10) : 1;
  /* اسم السورة في الترويسة = آخر سورة بتبدأ في الصفحة دي (مش أول سورة فيها) */
  for(var lj=lines.length-1; lj>=0; lj--){
    var ws0 = lines[lj].words;
    for(var wj=0; wj<ws0.length; wj++){
      if(ws0[wj].type === "surah_header" && ws0[wj].sura){ sNo = ws0[wj].sura; sAyah = 1; lj = -1; break; }
    }
  }
  var jz = juzOf(sNo, sAyah);
  var sm = surahMeta(sNo) || {name: ""};

  var jzKnown = PAGEJUZ ? (PAGEJUZ[String(pno)] || 1) : 0;
  var html = '<div class="mhead"><span class="mjuz">' + (jzKnown ? juzLabel(jzKnown) : "") + '</span>'
           + '<span class="msep"></span>'
           + '<span class="msname"><i class="hic">' + headerRosetteSVG() + '</i>' + escHtml(sm.name || "") + '</span></div>';
  var sparse = lines.length < 15;                    /* صفحة أقل من 15 سطر مطبوع = سطورها متوسطة زي المطبوع */
  var gridRows = sparse ? lines.length : 15;          /* الصفحة الناقصة: كتلة السطور بتتوسّط رأسيًا */
  var rowTpl = [];
  for(var ri = 0; ri < gridRows; ri++){ rowTpl.push("var(--mpitch,34px)"); }
  html += '<div class="mpage mlines qcf' + (sparse ? " sparse" : "") + '" data-noframe="1" data-nlines="' + lines.length + '" data-rows="' + gridRows + '" style="grid-template-rows:' + rowTpl.join(",") + '">';
  lines.forEach(function(ln){
    var isLast = ln.line === lines.length;
    var isBand = ln.words.length === 1 && ln.words[0].type === "surah_header";
    var hdr = ln.words.length === 1 && (ln.words[0].type === "surah_header" || ln.words[0].type === "bismillah");
    html += '<div class="mline' + (isLast ? " end" : "") + (hdr ? " hdr" : "") + (isBand ? " band" : "") + '" data-ln="' + ln.line + '">';
    if(isBand){
      var bNo = ln.words[0].sura || sNo;
      var bm = surahMeta(bNo) || sm;
      var bw = ln.words[0];
      html += '<span class="mband2">'
            + '<i class="bmed" style="background-image:' + floralTile() + '">' + floralMedallionSVG() + '</i>'
            + '<b class="bnm"><span class="bw" style="font-family:\'' + (bw.font || "QCF4_QBSML") + '\'">' + escHtml(bw.char || "") + '</span></b>'
            + '<i class="bmed" style="background-image:' + floralTile() + '">' + floralMedallionSVG() + '</i></span></div>';
      return;
    }
    var runFont = null, buf = "", bufKey = "";
    /* كل مقطع كلمات بياخد data-ayah بتاع الآية اللي هو منها، والمقاطع بتتقسم عند حدود الآيات
       كمان عند تغيّر الخط — الترتيب والجليفات زي ما هي بالحرف، الزيادة غلاف بس */
    var flush = function(){
      if(!buf) return;
      html += '<span class="qrun" data-ayah="' + bufKey + '" style="font-family:\'' + runFont + '\'">' + buf + "</span>";
      buf = "";
    };
    /* v71: نطلع الكلمات بالعكس — أول كلمة في النص تبقى أقصى اليمين، وكل جليف بيتسلسل من الشمال لليمين */
    ln.words.slice().reverse().forEach(function(w){
      var wkey = w.verse_key || bufKey || "";
      if(w.type === "end"){
        flush();
        html += '<span class="num qcfnum" data-ayah="' + wkey + '" style="font-family:\'' + w.font + '\'">' + w.char + "</span>";
      } else {
        if(buf && (w.font !== runFont || wkey !== bufKey)) flush();
        if(!buf) bufKey = wkey;
        runFont = w.font; buf += w.char;
      }
    });
    flush();
    html += "</div>";
  });
  html += '</div><div class="mpageno">' + toArNum(pno) + "</div>";
  host.innerHTML = html;
  host.classList.add("mpagehost", "linehost", "qcfhost");
  document.getElementById("view-quran").classList.add("reading");
  var cnt = 0;
  (d.surahs || []).forEach(function(s){ cnt += Math.max(0, (s.verse_end - s.verse_start + 1)); });
  /* الآيات بتتحسب لما الصفحة تتفتح أول مرة في اليوم — قبل كده العدّاد كان بيفضل صفر
     إلا لو المستخدم شغّل آية بالصوت، فكان بيبان إنه بايظ */
  if(PAGE_IS_NEW){ PAGE_IS_NEW = false; statsAyahAdd(cnt); }
  var subEl = $("readerSub");
  if(subEl) subEl.textContent = "صفحة " + pno + (cnt ? " · " + cnt + " آية" : "");
  /* العلامة بتفضل على الآية لو المستخدم قلب ورجع في نفس الجلسة */
  if(CUR_MARK && host.querySelector('[data-ayah="' + CUR_MARK + '"]')) markCur(CUR_MARK);
  /* اسم البطاقة من بيانات الصفحة نفسها — مش من قائمة السور اللي بتوصل متأخر */
  var hdrName = "";
  (d.surahs || []).forEach(function(s){ if(Number(s.id) === Number(sNo)) hdrName = s.name_arabic || s.name || ""; });
  if(!hdrName){ var hm = surahMeta(sNo); hdrName = hm ? hm.name : ""; }
  var tEl = $("readerTitle");
  if(tEl && hdrName) tEl.textContent = hdrName;
  pageNo = pno; S.quran.page = pno; save();          /* الحالة تتكتب من الصفحة المرسومة */
  loadPageJuz(pno, function(j){ var el = host.querySelector(".mjuz"); if(el) el.textContent = juzLabel(j); });
  sizePage(host);
  var waits = usedNames.map(function(fn){
    try { return document.fonts.load('16px "' + fn + '"', '\u0627'); } catch(e){ return Promise.resolve(); }
  });
  Promise.all(waits).then(function(){ if(document.fonts) return document.fonts.ready; })
    .then(function(){ sizePage(host); });
  setTimeout(function(){ sizePage(host); }, 400);
  $$("#qtext .mline").forEach(function(el){
    el.addEventListener("click", function(ev){
      ev.stopPropagation(); userLetGo();
      /* ضغطة على آية = تحديد (إطار)، والتشغيل من زرار «اسمع الآية» */
      var hit = ev.target && ev.target.closest ? ev.target.closest("[data-ayah]") : null;
      if(hit){
        var hk = hit.getAttribute("data-ayah");
        if(hk === selKey){ selClear(); markClear(); }   /* v219: نفس الآية تاني = إلغاء */
        else selSetByKey(hk);
        return;
      }
      selClear(); markClear();          /* v219: دوسة على سطر من غير كلمة = إلغاء التحديد */
    });
  });
}
function loadQcf(n, cb){
  var key = ("000" + n).slice(-3);
  fetch("quran/qcf/" + key + ".json").then(function(r){
    if(!r.ok) throw new Error("no qcf");
    return r.json();
  }).then(function(d){ cb(d); }).catch(function(){ cb(null); });
}

function paintLines(lines, n){
  var host = $("qtext");
  var firstSurah = curAyahs.length ? curAyahs[0].surah : 1;
  var meta = surahMeta(firstSurah) || {name:"سورة "+firstSurah};
  var startsSurah = curAyahs.length && curAyahs[0].numberInSurah === 1;
  var lastUsed = 0, hasHdr = false;
  for(var k in lines) if(lines[k] && lines[k].length){
    lastUsed = Math.max(lastUsed, Number(k));
    if(lines[k][0] && lines[k][0].h) hasHdr = true;
  }

  /* إزاحة لترتيب الصفوف: أول سطر مطبوع = الصف الأول داخل الإطار */
  var minUsed = 99;
  for(var kk in lines) if(lines[kk] && lines[kk].length) minUsed = Math.min(minUsed, Number(kk));
  if(minUsed === 99) minUsed = 1;
  var rowOf = {};
  for(var kk2 in lines) if(lines[kk2] && lines[kk2].length) rowOf[Number(kk2) - minUsed + 1] = lines[kk2];
  var html = '<div class="mpage mlines">';
  for(var ln = 1; ln <= 15; ln++){
    var isLast = (ln === (lastUsed - minUsed + 1));
    var hdrKind = (rowOf[ln] && rowOf[ln][0] && rowOf[ln][0].h) ? rowOf[ln][0].h : null;
    if(!hdrKind && !hasHdr && ln === 1 && startsSurah) hdrKind = 'surah';
    html += '<div class="mline' + (isLast ? ' end' : '') + (hdrKind ? ' hdr' : '') + '" data-ln="' + ln + '">';
    if(hdrKind){
      var hS = (rowOf[ln][0] && rowOf[ln][0].s) || firstSurah;
      var hM = surahMeta(hS) || {name:"سورة " + hS};
      html += '<span class="' + (hdrKind === 'surah' ? 'msurah' : 'mbasm') + '">' + (hdrKind === 'surah' ? hM.name : 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ') + '</span>';
    }
    else if(rowOf[ln] && rowOf[ln].length){
      var buf = "";
      rowOf[ln].forEach(function(w){
        if(w.h) return;
        var t = escHtml(w.t);
        if(w.e) buf += '<span class="num">' + medallionSVG(medalVariant() === 'star' ? 'b' : 'a', 40) + '<b>' + t + '</b></span>';
        else buf += (buf ? " " : "") + t;
      });
      html += buf;
    }
    html += '</div>';
  }
  html += '</div><div class="mpageno">صفحة ' + toArNum(n) + '</div>';
  host.innerHTML = html;
  host.classList.add("mpagehost", "linehost");
  sizePage(host);
  setTimeout(function(){ sizePage(host); }, 200);
  if(!window.__lineResize){
    window.__lineResize = true;
    window.addEventListener("resize", function(){
      var h = $("qtext"); if(h && h.querySelector(".mpage.mlines")) sizePage(h);
    });
  }
  $$("#qtext .mline").forEach(function(el){
    el.addEventListener("click", function(ev){
      var r = host.getBoundingClientRect(), x = ev.clientX - r.left;
      if(x < r.width * 0.12){ ev.stopPropagation(); flipPage(-1); return; }
      if(x > r.width * 0.88){ ev.stopPropagation(); flipPage(1); return; }
      ev.stopPropagation(); userLetGo();
      var hit = ev.target && ev.target.closest ? ev.target.closest("[data-ayah]") : null;
      if(hit){ selSetByKey(hit.getAttribute("data-ayah")); return; }
      var nums = el.querySelectorAll(".num i");
      if(!nums.length) return;
      var idx = -1, numTxt = nums[nums.length-1].textContent.trim();
      var numVal = arToNum(numTxt);
      for(var i=0;i<curAyahs.length;i++){
        if(curAyahs[i].numberInSurah === numVal && curAyahs[i].surah === firstSurah) { idx = i; break; }
      }
      if(idx < 0 && curAyahs.length) idx = 0;
      if(idx > -1) selSetByKey(curAyahs[idx].surah + ":" + curAyahs[idx].numberInSurah);
    });
  });
  document.getElementById("view-quran").classList.add("reading");
  setTimeout(fitLines, 30);
}

/* مقاس خط لكل صفحة: أكبر مقاس يخلي أعرض سطر جوه العرض، من غير شد ولا قطع */
function natWidth(el){
  var rg = document.createRange();
  rg.selectNodeContents(el);
  var rects = rg.getClientRects(), maxR = 0, minL = 1e9;
  for(var i=0;i<rects.length;i++){
    var x = rects[i];
    if(x.width <= 0 || x.height <= 0) continue;
    if(x.right > maxR) maxR = x.right;
    if(x.left < minL) minL = x.left;
  }
  return maxR >= minL ? (maxR - minL) : 0;
}
function fitsAt(rows, size){
  for(var k=0;k<rows.length;k++){
    var el = rows[k];
    if(el.classList.contains("hdr") || !el.textContent.trim()) continue;
    if(natWidth(el) > el.clientWidth + 1) return false;
  }
  return true;
}
function fitLines(){
  var host = $("qtext"); if(!host) return 21;
  var rows = [].slice.call(host.querySelectorAll(".mline")); if(!rows.length) return 21;
  var cap = 26;
  var base = 12, lo = base, hi = cap, best = base;
  host.classList.add("measuring");
  host.style.setProperty("--qsize", base + "px");
  if(fitsAt(rows, base)){
    best = base;
    for(var it=0; it<14; it++){
      var mid = (lo + hi) / 2;
      host.style.setProperty("--qsize", mid + "px");
      if(fitsAt(rows, mid)){ best = mid; lo = mid; } else { hi = mid; }
    }
  }
  var pg = host.querySelector(".mpage.mlines");
  var pitch = pg ? parseFloat(pg.style.getPropertyValue("--mpitch")) : 0;
  if(pitch > 0){
    var maxByPitch = Math.floor((pitch * 0.94 / 1.38) * 2) / 2;   /* ارتفاع السطر لازم يفضل جوّه الخانة */
    if(best > maxByPitch) best = maxByPitch;
  }
  best = Math.max(10, Math.floor(best * 2) / 2);
  host.style.setProperty("--qsize", best + "px");
  host.classList.remove("measuring");
  host.setAttribute("data-qsize", best);
  return best;
}

function escHtml(s){
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

/* v220: بيقرا الأرقام العربي-هندي واللاتيني */
function digitsNum(s){
  var map = {"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9"};
  var out = String(s || "").replace(/[٠-٩]/g, function(c){ return map[c]; }).replace(/[^0-9]/g, "");
  return out === "" ? NaN : Number(out);
}
function arToNum(s){
  var map = {"٠":0,"١":1,"٢":2,"٣":3,"٤":4,"٥":5,"٦":6,"٧":7,"٨":8,"٩":9}, out = "";
  for(var i=0;i<s.length;i++){ if(map[s[i]] !== undefined) out += map[s[i]]; }
  return out === "" ? NaN : Number(out);
}

/* صوت تقليب الورق — Web Audio، مفيش أي ملف من النت */
var AC = null, silentEl = null;
function audioCtx(){
  if(AC) return AC;
  try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ AC = null; }
  return AC;
}
/* iOS بيصمّت Web Audio مع سويتش الصامت؛ تشغيل عنصر <audio> بيفتح جلسة التشغيل */
function unlockAudio(){
  try{
    var ac = audioCtx();
    if(ac && ac.state === "suspended") ac.resume();
    if(!silentEl){
      silentEl = document.createElement("audio");
      silentEl.setAttribute("playsinline", "");
      silentEl.loop = true;
      silentEl.volume = 0.001;
      silentEl.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQAAAAA=";
    }
    var p = silentEl.play();
    if(p && p.catch) p.catch(function(){});
  }catch(e){}
}
/* صوت التقليب — متشال من مسار التقليب بقرار ٢٦ ديسمبر (التقليب بقى بدون أي تأثير).
   إرجاعه بسطر واحد: نده playFlipSound() جوه flipPage. الكود سايبه زي ما هو. */
function playFlipSound(){
  if(S.flipSound === false) return;
  var ac = audioCtx(); if(!ac) return;
  if(ac.state === "suspended"){ try{ ac.resume(); }catch(e){} }
  var sr = ac.sampleRate;
  var dur = 0.08 + Math.random() * 0.06;                 /* ٨٠–١٤٠ مللي */
  var len = Math.max(1, Math.floor(sr * dur));
  var buf = ac.createBuffer(1, len, sr), ch = buf.getChannelData(0);
  var hp0 = 2000 + Math.random() * 600;                  /* بداية احتكاك */
  var hp1 = 5200 + Math.random() * 900;                  /* نهاية الورقة */
  var prev = 0;
  for(var i=0;i<len;i++){
    var t = i / len;
    /* صعود سريع جدًا وهبوط طويل + ترشيح تدريجي = إحساس احتكاك الورق */
    var env = Math.pow(t, 0.35) * Math.pow(1 - t, 2.2);
    var n = (Math.random() * 2 - 1);
    prev = prev * 0.72 + n * 0.28;                       /* نويز أقل خشونة */
    ch[i] = (n * 0.75 + prev * 0.25) * env * 0.9;
  }
  var src = ac.createBufferSource(); src.buffer = buf;
  var hp = ac.createBiquadFilter(); hp.type = "highpass";
  hp.frequency.setValueAtTime(hp0, ac.currentTime);
  hp.frequency.linearRampToValueAtTime(hp1, ac.currentTime + dur);
  var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
  var g = ac.createGain(); g.gain.value = 0.7;
  src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(ac.destination);
  try{ src.start(); }catch(e){}
  /* نقرة خفيفة في آخر الورقة */
  try{
    var o = ac.createOscillator(), og = ac.createGain();
    o.type = "triangle"; o.frequency.value = 150 + Math.random() * 40;
    og.gain.setValueAtTime(0.0001, ac.currentTime + dur * 0.85);
    og.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + dur * 0.92);
    og.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur + 0.05);
    o.connect(og); og.connect(ac.destination);
    o.start(ac.currentTime + dur * 0.85); o.stop(ac.currentTime + dur + 0.06);
  }catch(e){}
}
document.addEventListener("touchend", unlockAudio, {passive:true});
document.addEventListener("mousedown", unlockAudio, {passive:true});

var flipAt = 0;
/* v188: تقليب فوري — مفيش أنيميشن ولا صوت ولا قفل بين تقليبتين.
   طلب سراج: «التنقل أو السحب من صفحة لصفحة بدون أي تأثيرات، سحب جانبي عادي». */
function flipPage(d, playAfter){
  var t = pageNo + d;
  if(t < 1){ toast("دي أول صفحة"); return; }
  if(t > 604){ toast("دي آخر صفحة"); return; }
  var host = $("qtext");
  if(host) host.classList.remove("flip-out-next","flip-out-prev","flip-in-next","flip-in-prev");
  renderPage(t, 0);
  edgeAfter(t, d, !!playAfter);
}

/* التشغيل: نفس منطق التطبيق لكن بيسجّل السورة الصح لو الصفحة فيها أكتر من سورة */
function playAyah(i, quiet, single){
  playSingle = !!single;
  if(!curAyahs.length) return;
  if(i < 0) i = 0;
  if(i >= curAyahs.length){ qAudio.pause(); playIdx = -1; toast("خلصت الصفحة"); return; }
  playIdx = i;
  plStopOthers("quran");
  highlight(i);
  msSet("ayah"); msState("playing");
  var r = reciter();
  var src = "https://cdn.islamic.network/quran/audio/"+r.bitrate+"/"+r.id+"/"+curAyahs[i].number+".mp3";
  qAudio.src = src;
  /* الحالة على الزرار بتتبع الصوت نفسه (playing/pause/ended) — مش وعد التشغيل */
  var pr = qAudio.play();
  if(pr && pr.then) pr.then(function(){ highlight(i); }).catch(function(){
    setQPlay(false);
    if(!quiet){ if(typeof navigator !== "undefined" && navigator.onLine === false) offlineQuranMsg(); else toast("تعذّر تشغيل التلاوة"); }
  });
  S.quran.surah = curAyahs[i].surah;
  S.quran.ayah = curAyahs[i].numberInSurah;
  S.quran.page = pageNo;
  save();
  statsAyah();
}

/* السابق/التالي: جوّه الصفحة، ولو وصل لطرفها يقلب الصفحة */
function stepAyah(delta){
  if(!curAyahs.length) return;
  var from = readerIndex();
  if(from < 0) from = delta > 0 ? -1 : 0;
  var t = from + delta;
  if(t < 0){ flipPage(-1, !qAudio.paused); return; }
  if(t > curAyahs.length - 1){ flipPage(1, !qAudio.paused); return; }
  userLetGo();
  if(playIdx > -1){ playAyah(t); return; }
  highlight(t);
  S.quran.surah = curAyahs[t].surah;
  S.quran.ayah = curAyahs[t].numberInSurah;
  S.quran.page = pageNo;
  save();
}

/* v187: بعد تقليب الصفحة — نعلّم طرفها، ولو كان بيشغّل نكمّل تلاوة من طرفها الجديد */
function edgeAfter(page, d, play){
  var ps = PAGE_STARTS && PAGE_STARTS[page-1];
  if(!ps) return;
  var wantG = gIdx(ps[0], ps[1]), tries = 0;
  var iv = setInterval(function(){
    tries++;
    var first = curAyahs[0];
    if(pageNo === page && first && gIdx(first.surah, first.numberInSurah) === wantG){
      clearInterval(iv);
      var idx = d > 0 ? 0 : curAyahs.length - 1;
      var a = curAyahs[idx];
      if(!a) return;
      if(play){ playAyah(idx); return; }
      highlight(idx);
      markCur(a.surah + ":" + a.numberInSurah);
      S.quran.surah = a.surah; S.quran.ayah = a.numberInSurah; S.quran.page = pageNo; save();
    }
    if(tries > 60) clearInterval(iv);
  }, 120);
}

/* ===== اختيار آية: ضغطة على الآية بتحددها (إطار)، وزرار «اسمع الآية» بيقراها لوحدها ===== */
var selKey = null, selIdx = -1, playSingle = false;
function selPaint(){
  var host = $("qtext"); if(!host) return;
  var old = host.querySelectorAll(".sel");
  for(var k=0;k<old.length;k++) old[k].classList.remove("sel");
  if(!selKey) return;
  var marks = host.querySelectorAll('[data-ayah="' + selKey + '"]');
  for(var m=0;m<marks.length;m++) marks[m].classList.add("sel");
}
function selClear(){
  selKey = null; selIdx = -1;
  selPaint();
  var clr = $("qSelClear"); if(clr) clr.style.display = "none";
  var lb = $("qPlayLbl"); if(lb) lb.textContent = (playIdx > -1 && qAudio && !qAudio.paused) ? "إيقاف" : "تشغيل";
}
function selSetByKey(key){
  if(!key){ selClear(); return; }
  selKey = key; selIdx = -1;
  for(var i=0;i<curAyahs.length;i++){
    if((curAyahs[i].surah + ":" + curAyahs[i].numberInSurah) === key){ selIdx = i; break; }
  }
  selPaint();
  var clr = $("qSelClear"), lbl = $("qSelLbl");
  if(selIdx > -1){
    try{ markCur(key); }catch(e){}          /* v213: الدوسة على آية هي اللي بتظللها */
    var a = curAyahs[selIdx];
    if(lbl) lbl.textContent = "الآية " + a.numberInSurah;
    if(clr) clr.style.display = "";
    setQPlay(playIdx > -1 && qAudio && !qAudio.paused);
  } else if(clr){
    clr.style.display = "none";
  }
}
function playSelAyah(){
  if(selIdx < 0 || !curAyahs[selIdx]) return;
  userLetGo();
  playAyah(selIdx, false, true);
}
(function selWire(){
  var host = $("qtext");
  if(host){
    host.addEventListener("click", function(e){
      var el = e.target && e.target.closest ? e.target.closest("[data-ayah]") : null;
      if(!el) return;
      var key = el.getAttribute("data-ayah");
      if(key === selKey){ selClear(); markClear(); return; }   /* v219: نفس الآية تاني = إلغاء */
      selSetByKey(key);
    });
  }
  /* v219: دوسة على مساحة فاضية (هوامش الصفحة) تلغي التحديد */
  if(host) host.addEventListener("click", function(ev){
    var t = ev.target;
    if(t && t.closest && (t.closest("[data-ayah]") || t.closest("button"))) return;
    selClear(); markClear();
  });
  var cb2 = $("qSelClear");
  if(cb2) cb2.addEventListener("click", function(e){ e.stopPropagation(); selClear(); });
})();

/* اللمس: النص نفسه مش زرار — الضغط على يمين الصفحة قدّام، والشمال ورا، والسحب كمان */
(function pageGestures(){
  var host = $("qtext");
  if(!host) return;
  var sx = 0, sy = 0, moved = false;
  host.addEventListener("click", function(e){
    if(e.target && e.target.closest && e.target.closest("[data-ayah],.ayah")) return;
    var r = host.getBoundingClientRect();
    var x = e.clientX - r.left;
    if(x > r.width * 0.88) flipPage(1);
    else if(x < r.width * 0.12) flipPage(-1);
  });
  /* سحب بالإصبع على الشاشة كلها (مش على النص بس) */
  document.addEventListener("touchstart", function(e){
    if(e.touches.length !== 1) return;
    var t = e.target;
    if(!t || !t.closest || !t.closest("#readerView")) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, {passive:true});
  document.addEventListener("touchend", function(e){
    if(!$("readerView") || $("readerView").style.display === "none") return;
    var t = e.changedTouches[0]; if(!t) return;
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if(Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) flipPage(dx < 0 ? 1 : -1);
  }, {passive:true});
  host.addEventListener("touchstart", function(e){
    if(e.touches.length !== 1) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; moved = false;
  }, {passive:true});
  host.addEventListener("touchend", function(e){
    var t = e.changedTouches[0]; if(!t) return;
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if(Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3){ flipPage(dx < 0 ? 1 : -1); return; }
    /* ضغطة بإصبع (مش سحب): حدّد الآية تحت الإصبع فورًا — iOS مبينفّذش click على النص هنا */
    if(Math.abs(dx) < 14 && Math.abs(dy) < 14){
      var el = document.elementFromPoint(t.clientX, t.clientY);
      var hit = el && el.closest ? el.closest("[data-ayah]") : null;
      if(hit){
        var r2 = host.getBoundingClientRect();
        var x2 = t.clientX - r2.left;
        if(x2 > r2.width * 0.88){ flipPage(1); return; }
        if(x2 < r2.width * 0.12){ flipPage(-1); return; }
        userLetGo();
        selSetByKey(hit.getAttribute("data-ayah"));
      }
    }
  }, {passive:true});
})();

/* الصفحة تفضل جوّه الشاشة: نصغّر الخط (لحد ١٥px) لو الصفحة طويلة، والسلايدر هو الحد الأقصى */
function fitPage(){
  var host = $("qtext"); if(!host) return;
  var mp = host.querySelector(".mpage"); if(!mp) return;
  if($("readerView").style.display === "none") return;
  var max = 22;   /* v106: مقاس ثابت للمصحف */
  var bar = document.querySelector(".qbar.fixedbar");
  var barTop = bar ? bar.getBoundingClientRect().top : window.innerHeight;
  /* المساحة الحقيقية: من أول حرف الصفحة لحد ما فوق الشريط */
  var hostTop = host.getBoundingClientRect().top;
  var cardH = barTop - hostTop - 14;
  if(cardH < 200) cardH = 200;
  host.style.setProperty("--page-h", cardH + "px");
  var avail = cardH - 34;                        /* سطر رقم الصفحة تحت */
  var size = max;
  host.style.setProperty("--qsize", size + "px");
  while(size > 15 && mp.getBoundingClientRect().height > avail){
    size -= 0.5; host.style.setProperty("--qsize", size + "px");
  }
  mp.style.opacity = 1;
}
window.addEventListener("resize", function(){ setTimeout(fitPage, 120); });

/* موضع القراءة: لازم يطابق السورة والآية مع بعض (الصفحة ممكن تكون فيها أكتر من سورة) */
function readerIndex(){
  if(playIdx > -1) return playIdx;
  if(CUR_MARK){
    for(var kk2 = 0; kk2 < curAyahs.length; kk2++){
      if((curAyahs[kk2].surah + ":" + curAyahs[kk2].numberInSurah) === CUR_MARK) return kk2;
    }
  }
  if(S.quran.ayah > 0){
    for(var i=0;i<curAyahs.length;i++){
      if(curAyahs[i].surah === S.quran.surah && curAyahs[i].numberInSurah === S.quran.ayah) return i;
    }
  }
  return -1;
}
if($("fontRange")) $("fontRange").addEventListener("input", function(){ setTimeout(fitPage, 40); });
if(!S.quran.page) S.quran.page = 1;

/* لينكات مباشرة: ?page=50 أو ?ayah=2:255 */
function openFromUrl(){
  var q = location.search || "";
  /* ?ayah= محتاج أسماء السور (start) وبيانات الصفحات — نستنى لحد ما يوصلوا
     بدل ما نحسب صفحة غلط ونفتح آخر صفحة في المصحف */
  if(/[?&]ayah=/.test(q) && (!surahList || !PAGE_STARTS)){
    if(!surahList) loadSurahList();
    window.__ayahTry = (window.__ayahTry || 0) + 1;
    if(window.__ayahTry < 60){ setTimeout(openFromUrl, 100); return true; }
  }
  var m = q.match(/[?&]ayah=(\d{1,3}):(\d{1,3})/);
  if(m){
    var s = Number(m[1]), ay = Number(m[2]);
    loadPageData(function(){ renderPage(pageOfAyah(s, ay), ay); showView("quran"); });
    return true;
  }
  var p = q.match(/[?&]page=(\d{1,3})/);
  if(p){ loadPageData(function(){ renderPage(Number(p[1]), 0); showView("quran"); }); return true; }
  return false;
}
setTimeout(openFromUrl, 60);

/* قسم القرآن بيفتح على الفهرس (سورة/جزء). الرجوع لآخر صفحة بقى من كارت «أكمل من حيث وقفت» */
function quranLanding(){
  if($("readerView")) $("readerView").style.display = "none";
  if($("surahListView")) $("surahListView").style.display = "block";
  document.getElementById("view-quran").classList.remove("reading");
  renderResume();
}
/* أي ضغطة على «القرآن» تفتح الفهرس، مش آخر صفحة */
document.addEventListener("click", function(e){
  var el = e.target && e.target.closest ? e.target.closest('[data-view="quran"]') : null;
  if(!el) return;
  setTimeout(quranLanding, 0);
});


/* ======================================================================
   دفعة 3 — «كمّل من حيث ما وقفت» + زر أعلى الصفحة + البحث الموحّد
   ====================================================================== */
function L(){ if(!S.last || typeof S.last !== "object") S.last = {}; return S.last; }
function markStation(){
  var l = L();
  l.station = S.station; l.stationTs = Date.now();
  if(isReciter()){ l.surah = surahNo(); l.surahTs = Date.now(); l.reciter = S.station; }
  save(); renderContinue();
}
function markPage(n){
  var l = L(); l.page = n; l.pageTs = Date.now(); save(); renderContinue();
}
function markView(v){
  var l = L(); l.view = v; l.viewTs = Date.now(); save();
  updateToTop();
}

/* ---------- كمّل من حيث ما وقفت ---------- */
function stationById(id){
  for(var i=0;i<STATIONS.length;i++) if(STATIONS[i].id === id) return STATIONS[i];
  return null;
}
function relTime(ts){
  if(!ts) return "";
  var m = Math.floor((Date.now() - ts) / 60000);
  if(m < 1) return " · دلوقتي";
  if(m < 60) return " · من " + toAr(m) + " دقيقة";
  var h = Math.floor(m/60);
  if(h < 24) return " · من " + toAr(h) + " ساعة";
  var d = Math.floor(h/24);
  if(d === 1) return " · امبارح";
  if(d < 30) return " · من " + toAr(d) + " يوم";
  return "";
}
var IC_BOOK = '<svg viewBox="0 0 24 24"><path d="M4 5.6c3-1 6-1 8 .8 2-1.8 5-1.8 8-.8V19c-3-1-6-1-8 .8-2-1.8-5-1.8-8-.8z"/><path d="M12 6.4v13.4"/></svg>';
var IC_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.6v12.8L19 12z"/></svg>';
var IC_RADIO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>';

function renderContinue(){
  var box = $("contCard"), host = $("contRows");
  if(!box || !host) return;
  var l = L(), rows = [];
  var page = Number(l.page) || 0;
  if(page){
    var pn = (PAGE_STARTS && PAGE_STARTS[page-1]) ? surahName(PAGE_STARTS[page-1][0]) : "";
    rows.push({k:"page", ic:IC_BOOK, t:"صفحة " + toAr(page), s:"المصحف" + (pn ? " · سورة " + pn : "") + relTime(l.pageTs)});
  }
  if(l.surah){
    var rc = stationById(l.reciter || S.station);
    rows.push({k:"surah", ic:IC_PLAY, t:"سورة " + surahName(l.surah), s:(rc ? rc.name : "تلاوة") + relTime(l.surahTs)});
  }
  if(l.station){
    var st = stationById(l.station);
    if(st) rows.push({k:"station", ic:IC_RADIO, t:st.name, s:(st.type === "reciter" ? "تلاوة كاملة" : "إذاعة مباشرة") + relTime(l.stationTs)});
  }
  if(!rows.length){ box.style.display = "none"; host.innerHTML = ""; return; }
  var html = "";
  for(var i=0;i<rows.length && i<3;i++){
    var r = rows[i];
    html += '<button class="crow" data-cont="' + r.k + '"><span class="cic">' + r.ic + '</span>' +
      '<span class="ctxt"><b>' + r.t + '</b><span>' + r.s + '</span></span><span class="cgo">‹</span></button>';
  }
  host.innerHTML = html;
  box.style.display = "block";
}
(function bindContinue(){
  var host = $("contRows");
  if(!host) return;
  host.addEventListener("click", function(e){
    var b = e.target && e.target.closest ? e.target.closest("[data-cont]") : null;
    if(!b) return;
    var k = b.getAttribute("data-cont"), l = L();
    if(k === "page"){ renderPage(Number(l.page) || 1, 0); return; }
    if(k === "surah"){
      if(l.reciter) S.station = l.reciter;
      S.reciterSurah = Number(l.surah) || 1; save(); renderStations();
      showView("radio"); startRadio(); toast("بيشغّل سورة " + surahName(S.reciterSurah));
      return;
    }
    if(k === "station"){
      if(l.station){ S.station = l.station; save(); renderStations(); }
      showView("radio"); startRadio(); toast("بيشغّل " + currentStation().name);
    }
  });
})();

/* ---------- زر أعلى الصفحة ---------- */
function updateToTop(){
  var btn = $("toTop");
  if(!btn) return;
  var y = window.pageYOffset || document.documentElement.scrollTop || 0;
  /* شريط المصحف السفلي ثابت في نفس المكان — الزرار يتوارى عشان ميجيش فوق «سابق» */
  var bar = document.querySelector(".view.active .qbar.fixedbar");
  var blocked = !!(bar && bar.getBoundingClientRect().height > 0);
  btn.classList.toggle("on", !blocked && y > 300);
}
(function backToTop(){
  var btn = $("toTop");
  if(!btn) return;
  var ticking = false;
  function upd(){ updateToTop(); ticking = false; }
  window.addEventListener("scroll", function(){
    if(ticking) return;
    ticking = true;
    if(window.requestAnimationFrame) requestAnimationFrame(upd); else setTimeout(upd, 60);
  }, {passive:true});
  btn.addEventListener("click", function(){
    try{ window.scrollTo({top:0, behavior:"smooth"}); }catch(e){ window.scrollTo(0,0); }
  });
  upd();
  var mini = $("mini");
  if(mini && window.MutationObserver){
    new MutationObserver(function(){
      document.body.classList.toggle("minion", mini.classList.contains("show"));
    }).observe(mini, {attributes:true, attributeFilter:["class"]});
    document.body.classList.toggle("minion", mini.classList.contains("show"));
  }
})();

/* ---------- البحث الموحّد ---------- */
var uniQ = "", uniF = "all", AYAH_INDEX = null, AYAH_WAIT = null, uniTok = 0;

function arDigits(s){
  return String(s||"").replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x0660); })
                      .replace(/[\u06F0-\u06F9]/g, function(c){ return String(c.charCodeAt(0) - 0x06F0); });
}
function normAr(s){
  return arDigits(s)
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED\u08F0-\u08FF\u0610-\u061A]/g, "")
    .replace(/[\u0623\u0625\u0622\u0671\u0672\u0673]/g, "\u0627")
    .replace(/\u0649/g, "\u064A").replace(/\u0626/g, "\u064A").replace(/\u0624/g, "\u0648")
    .replace(/\u0629/g, "\u0647")
    .replace(/\s+/g, " ")
    .trim().toLowerCase();
}
function skelAr(n){ return String(n||"").replace(/[\u0627\u0648\u064A\u0649\u0647]/g, ""); }
function markWords(raw, qWords, qSkel){
  var parts = String(raw||"").split(" ");
  for(var i=0;i<parts.length;i++){
    var np = normAr(parts[i]);
    if(!np) continue;
    var hit = false;
    for(var j=0;j<qWords.length;j++){
      if(qWords[j].length >= 2 && np.indexOf(qWords[j]) > -1){ hit = true; break; }
    }
    if(!hit && qSkel && qSkel.length >= 3 && skelAr(np).indexOf(qSkel) > -1) hit = true;
    if(hit) parts[i] = "<mark>" + parts[i] + "</mark>";
  }
  return parts.join(" ");
}
function loadAyahIndex(cb){
  if(AYAH_INDEX){ cb(AYAH_INDEX); return; }
  if(AYAH_WAIT){ AYAH_WAIT.push(cb); return; }
  AYAH_WAIT = [cb];
  fetch("quran/text/uthmani.json").then(function(r){ return r.json(); }).then(function(j){
    var out = [];
    var su = j && j.surahs ? j.surahs : {};
    for(var k in su){
      var vs = su[k].verses || [];
      for(var i=0;i<vs.length;i++){
        var t = vs[i].text_uthmani || "";
        var key = String(vs[i].verse_key || "");
        var a = Number(key.split(":")[1]) || (i+1);
        var nn = normAr(t);
        out.push({s:Number(k), a:a, raw:t, n:nn, sk:skelAr(nn)});
      }
    }
    AYAH_INDEX = out;
    var w = AYAH_WAIT || []; AYAH_WAIT = null;
    for(var x=0;x<w.length;x++) w[x](out);
  }).catch(function(){
    var w = AYAH_WAIT || []; AYAH_WAIT = null;
    for(var x=0;x<w.length;x++) w[x](null);
  });
}
function uniRes(kind, label, title, sub, extra, data, body){
  return '<button class="ures" data-r="' + kind + '" ' + (data||"") + '>' +
    '<span class="uic">' + label + '</span>' +
    '<span class="utx"><b>' + title + '</b>' + (sub ? '<span class="usub">' + sub + '</span>' : '') +
    (body ? '<span class="uayah">' + body + '</span>' : '') + '</span>' +
    '<span class="ugo">'+IC_CHEV_L+'</span></button>';
}
function uniEmpty(msg){ return '<div class="uniempty">' + msg + '</div>'; }

function uniHint(){
  var chips = ["الكهف","الجنة","يس","مشاري العفاسي","أصبحنا"];
  var h = '<div class="unihint">اكتب 3 حروف على الأقل للبحث في آيات المصحف. جرّب:</div><div class="ufilters" style="padding-bottom:14px">';
  for(var i=0;i<chips.length;i++) h += '<button data-q="' + chips[i] + '">' + chips[i] + '</button>';
  return h + '</div>';
}

function uniNode(it){
  var el = document.createElement("div");
  if(it.t === "grp"){ el.className = "ugrp"; el.textContent = it.label; return el; }
  if(it.t === "wait"){ el.className = "uniempty"; el.textContent = "بيدوّر في المصحف…"; return el; }
  if(it.t === "empty"){ el.className = "uniempty"; el.innerHTML = it.html; return el; }
  el.innerHTML = it.html;
  return el.firstElementChild || el;
}

function runSearch(){
  var host = $("uniResults");
  if(!host) return;
  var tok = ++uniTok;
  var raw = uniQ.trim();
  if(!raw){ host.innerHTML = uniHint(); return; }
  var nq = normAr(raw);
  if(!nq){ host.innerHTML = uniHint(); return; }
  var qWords = nq.split(" ").filter(function(w){ return w.length >= 2; });
  var want = function(k){ return uniF === "all" || uniF === k; };
  /* بند ١٣٣: النتائج بتترسم على دفعات (٢٠ + الباقي مع السكرول)،
     والبحث نفسه بيدوّر في كل المحتوى مش في اللي اترسم بس. */
  var items = [];
  function grp(label){ items.push({t:"grp", label:label}); }
  function res(html){ items.push({t:"res", html:html}); }

  /* سور */
  if(want("surah") && surahList){
    var sh = [], n = 0;
    for(var i=0;i<surahList.length && n<6;i++){
      var su = surahList[i];
      var nm = normAr(su.name);
      var hit = nm.indexOf(nq) > -1 || String(su.number) === nq ||
                (su.englishName || "").toLowerCase().indexOf(nq) > -1;
      if(!hit) continue;
      n++;
      sh.push(uniRes("surah", "سورة", su.name,
        "رقم " + arNum(su.number) + " · " + arNum(su.numberOfAyahs) + " آية · " + (su.placeAr || ""),
        "", 'data-s="' + su.number + '"'));
    }
    if(n){ grp("سور"); sh.forEach(res); }
  }

  /* أذكار */
  if(want("adhkar")) {
    var ah = [], an = 0;
    var periods = ["morning","evening"];
    for(var p=0;p<periods.length && an<6;p++){
      var list = ADHKAR[periods[p]] || [];
      for(var d=0; d<list.length && an<6; d++){
        if(normAr(list[d].t).indexOf(nq) === -1) continue;
        an++;
        var short = list[d].t.length > 96 ? list[d].t.slice(0, 96) + "…" : list[d].t;
        ah.push(uniRes("adhkar", "ذكر", (periods[p] === "morning" ? "أذكار الصباح" : "أذكار المساء"),
          "تكرار " + toAr(list[d].n), "", 'data-p="' + periods[p] + '" data-i="' + d + '"', short));
      }
    }
    if(an){ grp("أذكار"); ah.forEach(res); }
  }

  /* قرّاء + إذاعات */
  if(want("reciter") || want("station")){
    var rh = [], rn = 0, lh = [], ln = 0;
    for(var s2=0; s2<STATIONS.length; s2++){
      var st = STATIONS[s2];
      if(normAr(st.name).indexOf(nq) === -1 && normAr(st.tag || "").indexOf(nq) === -1) continue;
      if(st.type === "reciter"){
        if(!want("reciter") || rn >= 5) continue;
        rn++;
        rh.push(uniRes("reciter", "قارئ", st.name, "تلاوة كاملة للمصحف", "", 'data-id="' + st.id + '"'));
      } else {
        if(!want("station") || ln >= 5) continue;
        ln++;
        lh.push(uniRes("station", "إذاعة", st.name, st.tag || "بث مباشر", "", 'data-id="' + st.id + '"'));
      }
    }
    if(rn){ grp("قرّاء"); rh.forEach(res); }
    if(ln){ grp("إذاعات"); lh.forEach(res); }
  }

  /* قصص */
  if(want("story")){
    var th = [], tn = 0;
    for(var q2=0; q2<STORY_LIST.length && tn<5; q2++){
      var sp = STORY_LIST[q2];
      if(normAr(sp.name).indexOf(nq) === -1 && normAr(sp.epithet || "").indexOf(nq) === -1) continue;
      tn++;
      th.push(uniRes("story", "قصة", sp.name, (sp.epithet || "") + (sp.live ? " · صوت" : " · قريبًا"), "", 'data-id="' + sp.id + '"'));
    }
    if(tn){ grp("قصص الأنبياء"); th.forEach(res); }
  }

  var wantAyah = want("ayah") && nq.length >= 3;
  var waitIdx = -1;
  if(wantAyah){
    grp("آيات");
    waitIdx = items.length;
    items.push({t:"wait"});
  }
  if(!items.length){ host.innerHTML = uniEmpty("مفيش نتائج لـ «" + raw + "».<br>جرّب كلمة أقصر أو من غير تشكيل."); return; }
  QRLazy.render(host, items, uniNode);
  if(!wantAyah) return;

  loadAyahIndex(function(idx){
    if(tok !== uniTok) return;              /* المستخدم كتب حاجة تانية — النتيجة دي بقت قديمة */
    var out = [];
    if(!idx){
      out.push({t:"empty", html:"تعذّر تحميل نص المصحف للبحث."});
    } else {
      var n = 0, seen = {};
      var skQ = skelAr(nq);
      var addAyah = function(it){
        seen[it.s + ":" + it.a] = 1; n++;
        out.push({t:"res", html:uniRes("ayah", "آية", surahName(it.s) + " — الآية " + arNum(it.a),
          "افتح الموضع في المصحف", "", 'data-s="' + it.s + '" data-a="' + it.a + '"',
          markWords(it.raw, qWords, skQ))});
      };
      for(var i2=0;i2<idx.length && n<20;i2++){
        if(idx[i2].n.indexOf(nq) > -1) addAyah(idx[i2]);
      }
      /* مطابقة تقريبية: الرسم العثماني بيكتب «الصلاة» بالواو، فبعد المطابقة الحرفية بنقارن هيكل الحروف */
      if(n < 20 && skQ.length >= 3){
        for(var i3=0;i3<idx.length && n<20;i3++){
          if(seen[idx[i3].s + ":" + idx[i3].a]) continue;
          if(idx[i3].sk.indexOf(skQ) > -1) addAyah(idx[i3]);
        }
      }
      if(!n) out.push({t:"empty", html:"مفيش آية فيها «" + raw + "»."});
    }
    if(waitIdx >= 0) QRLazy.replace(host, waitIdx, out);
  });
}

(function bindSearch(){
  var inp = $("uniSearch"), host = $("uniResults"), clr = $("uniClear"), chips = $("uniFilters");
  if(!inp || !host) return;
  var tmr = null;
  function kick(){
    clearTimeout(tmr);
    tmr = setTimeout(runSearch, 180);
  }
  inp.addEventListener("input", function(){
    uniQ = inp.value || "";
    if(clr) clr.classList.toggle("on", !!uniQ.length);
    kick();
  });
  inp.addEventListener("keydown", function(e){ if(e.key === "Enter"){ clearTimeout(tmr); runSearch(); } });
  if(clr) clr.addEventListener("click", function(){
    inp.value = ""; uniQ = ""; clr.classList.remove("on"); inp.focus(); runSearch();
  });
  if(chips) chips.addEventListener("click", function(e){
    var b = e.target && e.target.closest ? e.target.closest("button[data-f]") : null;
    if(!b) return;
    uniF = b.getAttribute("data-f");
    Array.prototype.forEach.call(chips.querySelectorAll("button"), function(x){ x.classList.toggle("on", x === b); });
    runSearch();
  });
  host.addEventListener("click", function(e){
    var q = e.target && e.target.closest ? e.target.closest("[data-q]") : null;
    if(q){ inp.value = q.getAttribute("data-q"); uniQ = inp.value; if(clr) clr.classList.add("on"); runSearch(); return; }
    var b = e.target && e.target.closest ? e.target.closest("[data-r]") : null;
    if(!b) return;
    var k = b.getAttribute("data-r");
    if(k === "surah"){ openSurah(Number(b.getAttribute("data-s")), 0); return; }
    if(k === "ayah"){ openSurah(Number(b.getAttribute("data-s")), Number(b.getAttribute("data-a"))); return; }
    if(k === "reciter"){ openReciter(b.getAttribute("data-id")); return; }
    if(k === "station"){ S.station = b.getAttribute("data-id"); save(); renderStations(); showView("radio"); return; }
    if(k === "story"){ showView("stories"); var id = b.getAttribute("data-id"); setTimeout(function(){ openStory(id); }, 90); return; }
    if(k === "adhkar"){ openAdhkarMatch(b.getAttribute("data-p"), Number(b.getAttribute("data-i"))); }
  });
  var hs = $("homeSearchBtn");
  if(hs) hs.addEventListener("click", function(){
    showView("search");
    setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 120);
    if(!uniQ) runSearch();
  });
})();

function openAdhkarMatch(period, idx){
  adhPeriod = (period === "evening") ? "evening" : "morning";
  Array.prototype.forEach.call(document.querySelectorAll(".seg button"), function(x){
    x.classList.toggle("on", x.getAttribute("data-period") === adhPeriod);
  });
  renderAdhkar();
  showView("adhkar");
  setTimeout(function(){
    var cards = document.querySelectorAll("#adhkarList .dhikr");
    var c = cards[idx];
    if(!c) return;
    try{ c.scrollIntoView({behavior:"smooth", block:"center"}); }catch(e){ c.scrollIntoView(); }
    c.classList.add("flash");
    setTimeout(function(){ c.classList.remove("flash"); }, 2400);
  }, 80);
}

/* ======================================================================
   دفعة 4 — مشاركة الآية · إحصائيات القراءة · الوضع الليلي التلقائي ·
   شريط «مفيش نت» · هياكل تحميل (skeletons)
   ====================================================================== */

/* ---------- إحصائيات القراءة ---------- */
function statsStore(){
  if(!S.stats || typeof S.stats !== "object") S.stats = {};
  if(!S.stats.days || typeof S.stats.days !== "object") S.stats.days = {};
  return S.stats.days;
}
function statsDay(){
  var d = statsStore(), k = todayKey();
  if(!d[k] || typeof d[k] !== "object") d[k] = {pages:[], ayahs:0};
  if(!d[k].pages) d[k].pages = [];
  if(!d[k].ayahs) d[k].ayahs = 0;
  return d[k];
}
var PAGE_IS_NEW = false;                 /* الصفحة دي أول مرة تتفتح النهاردة؟ */
function statsPage(n){
  var d = statsDay();
  if(d.pages.indexOf(n) === -1){ d.pages.push(n); save(); renderStats(); PAGE_IS_NEW = true; return; }
  PAGE_IS_NEW = false;
}
function statsAyahAdd(k){
  k = Math.max(0, Math.round(+k || 0));
  if(!k) return;
  var d = statsDay(); d.ayahs = (d.ayahs || 0) + k; save(); renderStats();
}
function statsAyah(){
  var d = statsDay(); d.ayahs = (d.ayahs || 0) + 1; save(); renderStats();
}
function statsTotals(){
  var d = statsStore(), pages = 0, ayahs = 0, days = 0;
  for(var k in d){
    var v = d[k] || {}, p = (v.pages || []).length, a = v.ayahs || 0;
    pages += p; ayahs += a;
    if(p || a) days++;
  }
  return {pages:pages, ayahs:ayahs, days:days};
}
function statsStreak(){
  var d = statsStore(), t = new Date(), n = 0;
  function used(dt){ var v = d[todayKey(dt)]; return !!(v && (((v.pages||[]).length) || (v.ayahs||0))); }
  if(!used(t)) t.setDate(t.getDate() - 1);
  for(var i=0;i<400;i++){
    if(!used(t)) break;
    n++;
    t.setDate(t.getDate() - 1);
  }
  return n;
}
function renderStats(){
  var d = statsDay(), tot = statsTotals(), st = statsStreak();
  var a = $("statPagesToday"), b = $("statPagesTotal"), c = $("statAyahs"), e = $("statStreak");
  if(a) a.textContent = String(d.pages.length);
  if(b) b.textContent = String(tot.pages);
  if(c) c.textContent = String(tot.ayahs);
  if(e) e.textContent = String(st);
  var m = $("statsMeta");
  if(m) m.textContent = tot.days ? (tot.days === 1 ? "يوم واحد فيه قراءة" : tot.days + " أيام فيها قراءة") : "لسه ما بدأتش";
  var f = $("statFoot");
  if(f) f.textContent = st >= 2 ? ("متتابع " + st + " يوم — استمر كده.")
    : (tot.pages ? "افتح صفحة كل يوم والعدّاد هيزيد." : "أول ما تفتح صفحة من المصحف، الحساب يبدأ من هنا.");
}

/* ---------- مشاركة الآية ---------- */
function ayahShareText(a){
  var sn = surahName(a.surah);
  var link = location.origin + location.pathname + "?ayah=" + a.surah + ":" + a.numberInSurah;
  return a.text + "\n\nسورة " + sn + " — الآية " + a.numberInSurah + "\n" + link;
}
function fallbackCopy(txt){
  var ta = document.createElement("textarea");
  ta.value = txt;
  ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try{ document.execCommand("copy"); toast("اتنسخت — الصقها في أي مكان"); }
  catch(e){ toast("مش قادر أنسخ على المتصفح ده"); }
  document.body.removeChild(ta);
}
function copyText(txt){
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(function(){ toast("اتنسخت — الصقها في أي مكان"); })
      .catch(function(){ fallbackCopy(txt); });
    return;
  }
  fallbackCopy(txt);
}
(function bindShare(){
  var btn = $("shareAyah");
  if(!btn) return;
  btn.addEventListener("click", function(){
    if(!curAyahs || !curAyahs.length){ toast("افتح صفحة من المصحف الأول"); return; }
    var i = readerIndex();
    if(i < 0 || i >= curAyahs.length) i = 0;
    var a = curAyahs[i];
    var txt = ayahShareText(a);
    var title = "آية من سورة " + surahName(a.surah);
    if(navigator.share){
      try{ navigator.share({title:title, text:txt}).catch(function(){}); return; }catch(e){}
    }
    copyText(txt);
  });
})();

/* ---------- شريط «مفيش نت» ---------- */
function netUI(){
  var o = $("offbar");
  if(!o) return;
  var off = (navigator.onLine === false);
  if(!off) o.textContent = "مفيش نت — التطبيق شغال من النسخة المحفوظة على جهازك";
  o.classList.toggle("on", off);
  document.body.classList.toggle("offline", off);
}
window.addEventListener("online", netUI);
window.addEventListener("offline", netUI);
netUI();

/* ---------- هياكل التحميل ---------- */
function skelRows(n){
  var h = "";
  for(var i=0;i<n;i++) h += '<div class="skrow"><span class="skn"></span><span class="skb"><i></i><i></i></span><span class="skc"></span></div>';
  return '<div class="skwrap">' + h + '</div>';
}
function skelPage(){
  var h = "";
  for(var i=0;i<9;i++) h += '<div class="skline" style="width:' + (56 + ((i*37) % 40)) + '%"></div>';
  return '<div class="skpage">' + h + '</div>';
}

renderStats();
renderContinue();
msHandlers();
(function msBindAll(){ try{ msBind(qAudio); msBind(audio); }catch(e){} })();
setTimeout(function(){ try{ plRestore(); }catch(e){} }, 1200);
(function plWireRadio(){
  try{
    audio.addEventListener("playing", function(){ plNote("radio"); });
    audio.addEventListener("pause", function(){ plPaused("radio"); });
  }catch(e){}

/* v189: IIFE زرار «صوت التقليب» اتشال مع الزرار نفسه (مفتاح ميت) */

/* أسماء السور لازم تكون محمّلة من أول ما التطبيق يفتح — مش لما حد يفتح فهرس المصحف بس.
   قبل كده الرئيسية كانت بتكتب «سورة 1» بدل «سورة الفاتحة». */
setTimeout(function(){ try{ if(!surahList) loadSurahList(); }catch(e){} }, 0);

/* ===== v188: سحب جانبي عادي لتقليب الصفحة — بدون أي حركة أو 3D أو صوت =====
   الصفحة مابتتبعش الصباع (مفيش transform خالص)؛ لما السحب يعدي مسافة معقولة
   أو يكون خاطف، الصفحة بتتغير فورًا. ===== */
(function swipeFlip(){
  var host = $("qtext");
  if(!host) return;
  var active = false, decided = false, sx = 0, sy = 0, dx = 0, lastX = 0, lastT = 0, vel = 0;
  function live(){ var v = document.getElementById("view-quran"); return !!(v && v.classList.contains("reading")); }
  document.addEventListener("touchstart", function(e){
    if(!live() || e.touches.length !== 1) return;
    var t = e.touches[0];
    if(!e.target.closest || !e.target.closest("#readerView")) return;
    active = true; decided = false; sx = t.clientX; sy = t.clientY; dx = 0;
    lastT = Date.now(); lastX = t.clientX; vel = 0;
  }, {passive:true, capture:true});
  document.addEventListener("touchmove", function(e){
    if(!active) return;
    var t = e.touches[0]; if(!t) return;
    dx = t.clientX - sx;
    var dy = t.clientY - sy;
    if(!decided){
      if(Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      decided = true;
      if(Math.abs(dx) <= Math.abs(dy)){ active = false; return; }
    }
    if(e.cancelable) e.preventDefault();          /* مفيش تمرير رأسي وسط السحب الأفقي */
    var now = Date.now();
    if(now - lastT > 16){ vel = (t.clientX - lastX) / Math.max(1, now - lastT); lastX = t.clientX; lastT = now; }
  }, {passive:false, capture:true});
  function finish(commit){
    if(!commit || !decided){ active = false; return; }
    var w = host.getBoundingClientRect().width || 344;
    var far = Math.abs(dx) >= w * 0.25;
    var fast = Math.abs(vel) > 0.8 && Math.abs(dx) >= w * 0.12;
    if(!far && !fast){ active = false; return; }
    var dir = dx < 0 ? 1 : -1;
    active = false;
    flipPage(dir);                                 /* فوري: مفيش setTimeout ولا حركة */
  }
  document.addEventListener("touchend", function(e){
    if(!active) return;
    finish(true);
    if(decided) e.stopPropagation();
  }, {passive:true, capture:true});
  document.addEventListener("touchcancel", function(){ active = false; }, {passive:true, capture:true});
})();

/* بعض أقسام الرئيسية بتترسم قبل ما تعريفاتها تتنفّذ (كان بيطلع «0 من 0» و«undefined») */
setTimeout(function(){
  try{ if(typeof renderReciters === "function") renderReciters(); }catch(e){}
  try{ if(typeof renderAdhkar === "function") renderAdhkar(); }catch(e){}
  try{ if(typeof adhProgress === "function") adhProgress(); }catch(e){}
}, 60);

/* ===== التفسير الميسر (المصدر: Quran.com — معرّف 16) ===== */
(function tafsir(){
  var TAF = null, tafWait = [], tafLoading = false, tafIdx = -1;
  var panel = $("tafPanel"), back = $("tafBack");
  if(!panel) return;
  function tafLoad(cb){
    if(TAF){ cb(TAF); return; }
    tafWait.push(cb);
    if(tafLoading) return;
    tafLoading = true;
    function tafPlain(){
      return fetch("./tafsir.json").then(function(r){ if(!r.ok) throw new Error("http"); return r.json(); });
    }
    function tafGz(){
      if(typeof DecompressionStream === "undefined") return Promise.reject(new Error("no-ds"));
      return fetch("./tafsir.json.gz").then(function(r){
        if(!r.ok) throw new Error("http");
        return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json();
      });
    }
    tafGz().catch(tafPlain)
      .then(function(j){
        TAF = j || {}; tafLoading = false;
        var w = tafWait.slice(); tafWait = [];
        for(var i=0;i<w.length;i++) w[i](TAF);
      }).catch(function(){
        tafLoading = false; tafWait = [];
        $("tafBody").textContent = "التفسير بيتحمّل أول مرة وانت متصل بالنت. جرّب تفتحه تاني وفيه نت.";
      });
  }
  function tafPaint(){
    if(!TAF || tafIdx < 0 || !curAyahs[tafIdx]) return;
    var a = curAyahs[tafIdx];
    var key = a.surah + ":" + a.numberInSurah;
    $("tafAyah").textContent = a.text || "";
    var txt = TAF[key];
    $("tafBody").textContent = txt ? txt : "مفيش تفسير مسجّل للآية دي.";
    $("tafWhere").textContent = surahName(a.surah) + " · آية " + a.numberInSurah;
    var p = $("tafPrev"), n = $("tafNext");
    if(p) p.disabled = (tafIdx <= 0);
    if(n) n.disabled = (tafIdx >= curAyahs.length - 1);
  }
  var lastTap = null;
  document.addEventListener("pointerdown", function(e){
    var el = e.target && e.target.closest ? e.target.closest("[data-ayah]") : null;
    if(!el) return;
    var kk = el.getAttribute("data-ayah");
    if(kk) lastTap = kk;
  }, true);
  function idxOfKey(key){
    for(var k=0;k<curAyahs.length;k++){
      if((curAyahs[k].surah + ":" + curAyahs[k].numberInSurah) === key) return k;
    }
    return -1;
  }
  function tafOpen(){
    var i = -1;
    if(selKey){
      for(var k=0;k<curAyahs.length;k++){
        if((curAyahs[k].surah + ":" + curAyahs[k].numberInSurah) === selKey){ i = k; break; }
      }
    }
    if(i < 0 && lastTap) i = idxOfKey(lastTap);
    if(i < 0) i = readerIndex();
    if(i < 0 && playIdx > -1) i = playIdx;
    if(i < 0) i = 0;
    if(!curAyahs.length) return;
    tafIdx = i;
    $("tafBody").textContent = "جارٍ تحميل التفسير…";
    $("tafAyah").textContent = "";
    $("tafWhere").textContent = "—";
    panel.style.display = "flex";
    if(back) back.style.display = "block";
    tafLoad(function(){ tafPaint(); });
  }
  function tafClose(){
    panel.style.display = "none";
    if(back) back.style.display = "none";
  }
  function tafStep(d){
    var t = tafIdx + d;
    if(t < 0) t = 0;
    if(t > curAyahs.length - 1) t = curAyahs.length - 1;
    if(t === tafIdx) return;
    tafIdx = t;
    if(TAF) tafPaint(); else tafLoad(function(){ tafPaint(); });
  }
  var b1 = $("qTaf"); if(b1) b1.addEventListener("click", function(e){ e.preventDefault(); e.stopPropagation(); tafOpen(); });
  var b2 = $("tafClose"); if(b2) b2.addEventListener("click", tafClose);
  if(back) back.addEventListener("click", tafClose);
  var b3 = $("tafPrev"); if(b3) b3.addEventListener("click", function(){ tafStep(-1); });
  var b4 = $("tafNext"); if(b4) b4.addEventListener("click", function(){ tafStep(1); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && panel.style.display !== "none") tafClose(); });
})();

/* =========================================================================
   جسر المحتوى الصوتي (audio-extra.js) — أقل سطور ربط ممكنة.
   الملف الخارجي بيقرا من هنا بس، ومفيش أي تغيير في سلوك التطبيق نفسه.
   ========================================================================= */
window.QRA = {
  audio: audio, qAudio: qAudio, state: S, save: save,
  toast: toast, toAr: toAr, arNum: arNum, fmtTime: fmtTime,
  showView: showView, stations: function(){ return STATIONS; },
  surahNo: surahNo, surahFile: surahFile, surahName: surahName,
  stopRadio: stopRadio,
  stopQuran: function(){ try{ stopQuranAudio(); }catch(e){} },
  stopStory: function(){ try{ if(stEl && !stEl.paused) plPause("story"); }catch(e){} },
  storyAudio: storyAudio, msHandlers: msHandlers,
  cancelSleep: function(){ try{ sleepCancel(true); }catch(e){} },
  rate: function(r){ S.rate = r; save(); try{ applyRate(); }catch(e){} }
};
})();
})();
