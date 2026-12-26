/* =========================================================================
   المحتوى الصوتي — مسار ٣ (بنود ١١–١٥)
   -------------------------------------------------------------------------
   الملف ده مستقل عن app.js بالكامل: بيضيف نفسه على التطبيق، وبيستخدم جسر
   صغير اسمه window.QRA اللي app.js بيصدّره في آخر سطرين.

   فيه:
     ١١) تلاوات كاملة: ١٦ قارئ × ١١٤ سورة (reciters-data.js، متحقَّق من كل لينك)
     ١٢) «استمع لاحقاً»: قائمة انتظار بتشتغل ورا بعض + زرار ＋ في كل عنصر صوتي
     ١٣) مؤقت ذكي: ٥/١٠/١٥/٣٠/٦٠ دقيقة أو «بعد آخر سورة/حلقة»
     ١٤) سرعة ٠٫٥×–٢× من غير تشويه (preservesPitch)
     ١٥) مقارنة قرّاء: نفس الآية بأكتر من قارئ

   قواعد ثابتة:
     - الصوت بتاع القائمة عنصر <audio> خاص بيها؛ أي تشغيل تاني في التطبيق
       بيوقفها، وأي تشغيل منها بيوقف التطبيق (مفيش صوتين مع بعض).
     - مفيش أي تعديل على حالة التطبيق إلا من خلال الجسر.
   ========================================================================= */
(function(){
"use strict";

var B = window.QRA;
if(!B || !B.audio) return;                 /* من غير الجسر: الملف بيسكت وخلاص */

var $ = function(id){ return document.getElementById(id); };
var $$ = function(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)); };

/* بند ١٣٣: QRLazy جاي من app.js. لو النسخة القديمة لسه في الكاش، بنرسم كله زي الأول. */
var QRLazy = window.QRLazy || { render: function(host, items, build){
  host.innerHTML = "";
  for(var i=0;i<items.length;i++){ var n = build(items[i], i); if(n) host.appendChild(n); }
} };

function pic(src, alt, lazy){ return (window.QR_PIC || function(s, a){ return '<img src="./' + s + '" alt="' + (a || '') + '">'; })(src, alt, lazy); }

var AR = (window.AX_RECITERS || []).slice();
var AY = (window.AX_AYAH || []).slice();
var STORIES = window.STORIES || [];

var K_Q = "qr_axq_v1", K_RATE = "qr_axrate_v1", K_SLEEP = "qr_axsleep_v1", K_CMP = "qr_axcmp_v1";

var IC_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11-6.86a1.05 1.05 0 0 0 0-1.8l-11-6.86A1.05 1.05 0 0 0 8 5.14z"/></svg>';
var IC_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z"/></svg>';
var IC_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5.5v13l-9-6.5zM4.8 5H7v14H4.8z"/></svg>';
var IC_PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5v13l9-6.5zM19.2 5H17v14h2.2z"/></svg>';
var IC_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

/* ---------------- أدوات ---------------- */
function lsGet(k, d){ try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function toast(m){ try{ B.toast(m); }catch(e){} }
function toAr(n){ try{ return B.toAr(n); }catch(e){ return String(n); } }
function pad3(n){ return ("00" + n).slice(-3); }
function clock(sec){
  if(!isFinite(sec) || sec < 0) sec = 0;
  var h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60), s = Math.floor(sec%60);
  if(h > 0) return h + ":" + (m<10?"0":"") + m + ":" + (s<10?"0":"") + s;
  return m + ":" + (s<10?"0":"") + s;
}

/* ---------------- السور ---------------- */
var SURAHS = [];
function surahsReady(cb){
  if(SURAHS.length){ if(cb) cb(); return; }
  fetch("quran/surahs.json").then(function(r){ return r.json(); }).then(function(j){
    if(j && j.length) SURAHS = j;
    if(cb) cb();
  }).catch(function(){ if(cb) cb(); });
}
function surahMeta(n){ for(var i=0;i<SURAHS.length;i++) if(SURAHS[i].number === n) return SURAHS[i]; return null; }
function surahName(n){ var m = surahMeta(n); return m ? m.name : ("سورة " + n); }
function surahTitle(n){ var nm = surahName(n); return nm.indexOf("سورة") === 0 ? nm : "سورة " + nm; }
function ayahTotal(n){ var m = surahMeta(n); return m ? m.numberOfAyahs : 7; }
function globalAyah(s, a){ var m = surahMeta(s); return m ? ((m.start || 1) + a - 1) : 0; }

/* ---------------- بيانات ---------------- */
function recById(id){ for(var i=0;i<AR.length;i++) if(AR[i].id === id) return AR[i]; return null; }
function ayById(id){ for(var i=0;i<AY.length;i++) if(AY[i].id === id) return AY[i]; return null; }
function storyById(id){ for(var i=0;i<STORIES.length;i++) if(STORIES[i].id === id) return STORIES[i]; return null; }
function storyWithAudio(id){
  var s = storyById(id);
  if(s && s.audio) return s;
  for(var k=1;k<12;k++){ var e = storyById(id + "-" + k); if(e && e.audio) return e; }
  return s || null;
}
function stations(){ try{ return B.stations() || []; }catch(e){ return []; } }
function stationById(id){ var L = stations(); for(var i=0;i<L.length;i++) if(L[i].id === id) return L[i]; return null; }
function stationByName(nm){ var L = stations(); for(var i=0;i<L.length;i++) if(L[i].name === nm) return L[i]; return null; }

/* اسم القارئ في التطبيق ← معرّفه في كتالوج التلاوات الكاملة */
var NAME2REC = {
  "عبد الباسط عبد الصمد":"basit", "عبدالباسط عبدالصمد":"basit",
  "محمود خليل الحصري":"husary", "محمود الحصري":"husary",
  "محمد صديق المنشاوي":"minshawi", "المنشاوي":"minshawi",
  "مشاري العفاسي":"afasy", "ماهر المعيقلي":"maher",
  "عبد الرحمن السديس":"sudais"
};
function recByName(nm){ var id = NAME2REC[String(nm||"").trim()]; return id ? recById(id) : null; }

/* ---------------- عنصر صوتي ---------------- */
function itemTitle(it){
  if(!it) return "";
  if(it.k === "surah") return surahTitle(it.s);
  if(it.k === "story"){ var s = storyWithAudio(it.id); return s ? s.name : "قصة"; }
  if(it.k === "live"){ var st = stationById(it.id); return st ? st.name : "بث مباشر"; }
  if(it.k === "ayah") return surahTitle(it.s) + " · آية " + it.a;
  return "";
}
function itemSub(it){
  if(!it) return "";
  if(it.k === "surah"){ var r = recById(it.rid); return r ? r.name : ""; }
  if(it.k === "story") return "قصص الأنبياء";
  if(it.k === "live") return "بث مباشر";
  if(it.k === "ayah"){ var e = ayById(it.ed); return e ? e.name : ""; }
  return "";
}
function itemSrc(it){
  if(!it) return "";
  if(it.k === "surah"){ var r = recById(it.rid); return r ? (r.server + pad3(it.s) + ".mp3") : ""; }
  if(it.k === "story"){ var s = storyWithAudio(it.id); return (s && s.audio) ? s.audio : ""; }
  if(it.k === "live"){
    var st = stationById(it.id);
    if(!st || !st.urls || !st.urls.length) return "";
    var i = Math.min(Number(it.u) || 0, st.urls.length - 1);
    return st.urls[i];
  }
  if(it.k === "ayah"){
    var e = ayById(it.ed), g = globalAyah(it.s, it.a);
    return (e && g) ? ("https://cdn.islamic.network/quran/audio/" + e.bitrate + "/" + e.id + "/" + g + ".mp3") : "";
  }
  return "";
}
function itemKey(it){ return it ? [it.k, it.rid || it.id || it.ed || "", it.s || "", it.a || ""].join("|") : ""; }
function itemImg(it){
  if(!it) return "";
  if(it.k === "surah"){ var r = recById(it.rid); return r && r.img ? r.img : ""; }
  if(it.k === "live") return "img/tile-mushaf.jpg";
  if(it.k === "story") return "";
  return "";
}

/* ---------------- حالة القائمة ---------------- */
var Q0 = lsGet(K_Q, null) || {};
var Q = {
  now: Q0.now && Q0.now.k ? Q0.now : null,
  queue: Array.isArray(Q0.queue) ? Q0.queue.filter(function(x){ return x && x.k; }) : []
};
var hist = [];
function saveQ(){ lsSet(K_Q, {now: Q.now, queue: Q.queue}); }

/* ---------------- الصوت ---------------- */
var ax = document.createElement("audio");
ax.id = "axAudio";
ax.setAttribute("preload", "none");
ax.setAttribute("playsinline", "");
ax.style.display = "none";
document.body.appendChild(ax);

function axPlaying(){ return !ax.paused && !ax.ended && !!ax.getAttribute("src"); }

function stopOthers(){
  try{ if(B.audio && !B.audio.paused) B.stopRadio(); }catch(e){}
  try{ if(B.qAudio && !B.qAudio.paused) B.stopQuran(); }catch(e){}
  try{ var s = B.storyAudio ? B.storyAudio() : null; if(s && !s.paused) B.stopStory(); }catch(e){}
}

/* ميتاداتا وشاشة القفل: بناخدها وقت ما القائمة بتشتغل، وبنسلّمها للتطبيق
   أول ما تقف، عشان أزرار شاشة القفل تفضل مربوطة بالصوت الشغال فعلًا. */
function msOwn(){
  if(!("mediaSession" in navigator) || !navigator.mediaSession.setActionHandler) return;
  var it = Q.now; if(!it) return;
  try{
    if(typeof MediaMetadata !== "undefined"){
      navigator.mediaSession.metadata = new MediaMetadata({
        title: itemTitle(it), artist: itemSub(it), album: "القرآن الكريم"
      });
    }
  }catch(e){}
  var safe = function(n, fn){ try{ navigator.mediaSession.setActionHandler(n, fn); }catch(e){} };
  safe("play", function(){ axPlay(); });
  safe("pause", function(){ axPause(); });
  safe("nexttrack", function(){ axNext(); });
  safe("previoustrack", function(){ axPrev(); });
  safe("stop", function(){ axStop(); });
  safe("seekbackward", function(d){ var s = (d && d.seekOffset) || 10; try{ ax.currentTime = Math.max(0, ax.currentTime - s); }catch(e){} });
  safe("seekforward", function(d){ var s = (d && d.seekOffset) || 10; try{ ax.currentTime = Math.min(isFinite(ax.duration) ? ax.duration : 1e9, ax.currentTime + s); }catch(e){} });
}
function msHandBack(){ try{ if(B.msHandlers) B.msHandlers(); }catch(e){} }

function applyVol(){
  try{ var v = Number(B.state && B.state.vol); if(v >= 0) ax.volume = Math.max(0, Math.min(1, v/100)); }catch(e){}
}

function playNow(it, noHist){
  if(!it) return;
  var src = itemSrc(it);
  if(!src){ toast("المصدر ده مش متاح دلوقتي"); return; }
  if(Q.now && !noHist){ hist.push(Q.now); if(hist.length > 20) hist.shift(); }
  stopOthers();
  Q.now = it; saveQ();
  ax.src = src; ax.load();
  rateApply(ax); applyVol();
  var p = ax.play();
  if(p && p.catch) p.catch(function(){ toast("مش قادر يشغّل الصوت — جرّب تاني"); });
  msOwn();
  renderAll();
}
function axPlay(){
  if(!Q.now){
    if(Q.queue.length){ var n = Q.queue.shift(); saveQ(); playNow(n); return; }
    toast("قائمة الانتظار فاضية — ضيف حاجة الأول");
    return;
  }
  if(!ax.getAttribute("src")){ playNow(Q.now, true); return; }
  stopOthers(); applyVol();
  var p = ax.play(); if(p && p.catch) p.catch(function(){});
  msOwn();
}
function axPause(){ try{ ax.pause(); }catch(e){} }
function axStop(){
  try{ ax.pause(); }catch(e){}
  try{ ax.removeAttribute("src"); ax.load(); }catch(e){}
  Q.now = null; saveQ(); msHandBack(); renderAll();
}
function axNext(auto){
  if(!Q.queue.length){ axStop(); if(auto) toast("خلصت قائمة الانتظار"); return; }
  var n = Q.queue.shift(); saveQ(); playNow(n);
}
function axPrev(){
  try{ if(ax.currentTime > 4){ ax.currentTime = 0; return; } }catch(e){}
  if(hist.length){ var p = hist.pop(); playNow(p, true); return; }
  try{ ax.currentTime = 0; }catch(e){}
}

ax.addEventListener("playing", function(){ paintMini(); renderQueue(); });
ax.addEventListener("pause", function(){ paintMini(); renderQueue(); });
ax.addEventListener("timeupdate", function(){ paintProg(); });
ax.addEventListener("durationchange", function(){ paintProg(); });
ax.addEventListener("loadedmetadata", function(){ paintProg(); });
ax.addEventListener("ended", function(){
  if(SL.mode === "item"){ axStop(); slOff(true); toast("خلصت — المؤقت قفل الصوت"); return; }
  if(Q.queue.length){ axNext(true); return; }
  Q.now = null; saveQ(); msHandBack(); renderAll();
  toast("خلصت قائمة الانتظار");
});
ax.addEventListener("error", function(){
  var it = Q.now; if(!it) return;
  if(it.k === "live"){
    var st = stationById(it.id);
    var next = (Number(it.u) || 0) + 1;
    if(st && st.urls && next < st.urls.length){
      it.u = next; Q.now = it; saveQ();
      ax.src = st.urls[next]; ax.load();
      var p = ax.play(); if(p && p.catch) p.catch(function(){});
      return;
    }
  }
  toast("تعذّر تحميل الصوت — جرّب مصدر تاني");
  axStop();
});

/* أي صوت تاني في التطبيق يشتغل ← القائمة تسكت (من غير ما تتمسح) */
document.addEventListener("play", function(e){
  var t = e.target;
  if(t && t.tagName === "AUDIO" && t !== ax && !ax.paused){
    try{ ax.pause(); }catch(err){}
  }
}, true);

/* ---------------- السرعة ---------------- */
var RT = Number(lsGet(K_RATE, 1)) || 1;
function rateApply(el){
  if(!el) return;
  try{
    el.preservesPitch = true;
    el.webkitPreservesPitch = true;
    el.mozPreservesPitch = true;
    el.playbackRate = RT;
  }catch(e){}
}
function rateSet(r, quiet){
  RT = Number(r) || 1;
  lsSet(K_RATE, RT);
  rateApply(ax);
  try{ rateApply(B.audio); }catch(e){}
  try{ rateApply(B.qAudio); }catch(e){}
  try{ var s = B.storyAudio ? B.storyAudio() : null; if(s) rateApply(s); }catch(e){}
  try{ B.rate(RT); }catch(e){}
  renderRate();
  if(!quiet) toast("السرعة " + (RT === 1 ? "عادية" : String(RT).replace(".", "٫") + "×"));
}
document.addEventListener("play", function(e){
  var t = e.target;
  if(t && t.tagName === "AUDIO") rateApply(t);
}, true);

/* ---------------- المؤقت الذكي ---------------- */
var SL = lsGet(K_SLEEP, {mode:"off", end:0, min:0});
if(!SL || typeof SL !== "object") SL = {mode:"off", end:0, min:0};
if(SL.mode === "min" && !(SL.end > Date.now())) SL = {mode:"off", end:0, min:0};

function slSave(){ lsSet(K_SLEEP, SL); }
function slRemain(){ return SL.mode === "min" ? Math.max(0, SL.end - Date.now()) : 0; }
function slSetMin(m){
  SL = {mode:"min", end: Date.now() + m*60000, min:m};
  slSave();
  try{ B.cancelSleep(); }catch(e){}          /* مؤقت واحد بس في التطبيق */
  renderSleep();
  toast("الصوت هيقف بعد " + toAr(m) + " دقيقة");
}
function slSetItem(){
  SL = {mode:"item", end:0, min:0};
  slSave();
  try{ B.cancelSleep(); }catch(e){}
  renderSleep();
  toast("الصوت هيقف بعد آخر سورة/حلقة");
}
function slOff(silent){
  SL = {mode:"off", end:0, min:0};
  slSave();
  renderSleep();
  if(!silent) toast("اتلغى المؤقت");
}
function slFire(){
  slOff(true);
  try{ axStop(); }catch(e){}
  try{ if(B.audio && !B.audio.paused) B.stopRadio(); }catch(e){}
  try{ if(B.qAudio && !B.qAudio.paused) B.stopQuran(); }catch(e){}
  try{ var s = B.storyAudio ? B.storyAudio() : null; if(s && !s.paused) B.stopStory(); }catch(e){}
  toast("المؤقت خلص — الصوت وقف");
}
setInterval(function(){
  if(SL.mode === "min"){
    if(Date.now() >= SL.end) slFire();
    else renderSleepNote();
  }
}, 1000);
/* «بعد آخر سورة»: التطبيق نفسه لما يخلص سورة بيقلب على اللي بعدها — بنوقفه */
try{
  B.audio.addEventListener("ended", function(){
    if(SL.mode === "item" && !axPlaying()){ slFire(); }
  });
}catch(e){}

/* ---------------- شرائح وصفحات ---------------- */
function esc(s){
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

var VIEWS_HTML =
  '<div class="view" id="view-recitations">' +
    '<div class="vhead"><button class="vback" data-axgo="home" aria-label="رجوع">' + IC_BACK + '</button><b>تلاوات كاملة</b><span class="vsp"></span></div>' +
    '<div class="ax-note">المصحف كامل بصوت ' + toAr(AR.length) + ' قارئ. اختار القارئ، وبعدين السورة. كل التلاوات من مصدر عام مجاني، ومتأكدين من كل سورة فيه واحدة واحدة.</div>' +
    '<div class="ax-quick" id="axQuick"></div>' +
    '<div class="ax-sbox"><input id="axRecSearch" type="search" autocomplete="off" placeholder="دوّر على قارئ…" aria-label="بحث عن قارئ"><button id="axRecClear" aria-label="مسح البحث" hidden>×</button></div>' +
    '<div id="axRecList"></div>' +
  '</div>' +
  '<div class="view" id="view-queue">' +
    '<div class="vhead"><button class="vback" data-axgo="home" aria-label="رجوع">' + IC_BACK + '</button><b>استمع لاحقاً</b><span class="vsp"></span></div>' +
    '<div class="card ax-now" id="axNowCard"></div>' +
    '<div class="card">' +
      '<div class="shead"><div class="stitle">القائمة</div><div class="smeta" id="axQMeta">—</div></div>' +
      '<div id="axQList"></div>' +
      '<div class="ax-qacts" style="margin-top:10px">' +
        '<button class="ax-btn" id="axQPlay">شغّل القائمة</button>' +
        '<button class="ax-btn ghost" id="axQClear">امسح الكل</button>' +
      '</div>' +
    '</div>' +
  '</div>' +
  '<div class="view" id="view-compare">' +
    '<div class="vhead"><button class="vback" data-axgo="home" aria-label="رجوع">' + IC_BACK + '</button><b>قارن القرّاء</b><span class="vsp"></span></div>' +
    '<div class="ax-note">نفس الآية بأكتر من قارئ. اختار السورة والآية، علّم على القرّاء اللي عايز تسمعهم، وبعدين اسمعهم ورا بعض.</div>' +
    '<div class="card">' +
      '<div class="ax-cmp-picks"><select id="axCmpSurah" aria-label="السورة"></select><select id="axCmpAyah" aria-label="الآية"></select></div>' +
      '<div class="ax-quick" id="axCmpQuick"></div>' +
      '<div class="ax-verse" id="axCmpVerse" hidden></div>' +
      '<div class="ax-cmp-list" id="axCmpList"></div>' +
      '<div class="ax-qacts">' +
        '<button class="ax-btn" id="axCmpAll">شغّلهم ورا بعض</button>' +
        '<button class="ax-btn ghost" id="axCmpQueue">أضفهم للقائمة</button>' +
      '</div>' +
    '</div>' +
  '</div>';

var MINI_HTML =
  '<div class="ax-mini" id="axMini">' +
    '<button class="ax-mb play" id="axMiniPlay" aria-label="تشغيل/إيقاف">' + IC_PLAY + '</button>' +
    '<button class="ax-mb" id="axMiniNext" aria-label="اللي بعده">' + IC_NEXT + '</button>' +
    '<div class="ax-mt" id="axMiniOpen"><b id="axMiniTitle">—</b><span id="axMiniSub">—</span></div>' +
    '<div class="ax-prog"><i id="axMiniProg"></i></div>' +
  '</div>';

function injectUI(){
  var wrap = document.querySelector(".wrap");
  if(!wrap) return;
  var nav = wrap.querySelector("nav.nav");
  var host = document.createElement("div");
  host.innerHTML = VIEWS_HTML;
  while(host.firstChild){
    var n = host.firstChild;
    if(nav) wrap.insertBefore(n, nav); else wrap.appendChild(n);
  }
  document.body.insertAdjacentHTML("beforeend", MINI_HTML);

  /* شريط المداخل في صفحة الإذاعات */
  var radio = $("view-radio");
  if(radio){
    var head = radio.querySelector(".viewhead");
    var strip = document.createElement("div");
    strip.className = "ax-nav";
    strip.innerHTML =
      '<button data-axgo="recitations">تلاوات كاملة<span class="n">' + toAr(AR.length) + ' قارئ</span></button>' +
      '<button data-axgo="queue">استمع لاحقاً<span class="badge" id="axNavBadge" hidden>0</span></button>' +
      '<button data-axgo="compare">قارن القرّاء<span class="n">نفس الآية</span></button>';
    if(head && head.nextSibling) radio.insertBefore(strip, head.nextSibling);
    else radio.insertBefore(strip, radio.firstChild);
  }

  /* المؤقت الذكي + السرعة جوه كارت المشغل */
  var player = document.querySelector("#view-radio .card.player");
  if(player){
    /* صفوف التطبيق القديمة بتتبدل بصفوف أوسع في نفس المكان:
       المؤقت بقى ٥/١٠/١٥/٣٠/٦٠ + «آخر سورة»، والسرعة بقت ٠٫٥×–٢× */
    var oldSleep = $("sleepRow");
    if(oldSleep) oldSleep.style.display = "none";
    var oldNote = $("sleepNote");
    if(oldNote) oldNote.style.display = "none";
    var oldSpeed = $("speedRow");
    if(oldSpeed) oldSpeed.style.display = "none";

    var box = document.createElement("div");
    box.id = "axTimerBox";
    box.innerHTML =
      '<div class="ax-sleeplbl">مؤقت الإيقاف <span>(دقايق)</span></div>' +
      '<div class="sleeprow" id="axSleepRow" role="group" aria-label="مؤقت الإيقاف">' +
        '<button class="chip" data-axmin="5">5</button>' +
        '<button class="chip" data-axmin="10">10</button>' +
        '<button class="chip" data-axmin="15">15</button>' +
        '<button class="chip" data-axmin="30">30</button>' +
        '<button class="chip" data-axmin="60">60</button>' +
        '<button class="chip" data-axend="1">آخر سورة</button>' +
        '<button class="chip" data-axmin="0">إلغاء</button>' +
      '</div>' +
      '<div class="ax-sleepnote" id="axSleepNote"></div>' +
      '<div class="speedrow" id="axSpeedRow" role="group" aria-label="سرعة الصوت">' +
        '<span class="speedlbl">السرعة</span>' +
        '<button class="spchip" data-axr="0.5">0.5×</button>' +
        '<button class="spchip" data-axr="0.75">0.75×</button>' +
        '<button class="spchip sel" data-axr="1">1×</button>' +
        '<button class="spchip" data-axr="1.25">1.25×</button>' +
        '<button class="spchip" data-axr="1.5">1.5×</button>' +
        '<button class="spchip" data-axr="1.75">1.75×</button>' +
        '<button class="spchip" data-axr="2">2×</button>' +
      '</div>';
    player.appendChild(box);
  }

  /* مداخل في «المزيد» */
  var more = document.querySelector("#view-more .morelist");
  if(more){
    var add = function(label, view){
      var b = document.createElement("button");
      b.setAttribute("data-axgo", view);
      b.innerHTML = label + '<span class="chev">' + IC_BACK + '</span>';
      more.appendChild(b);
    };
    add("تلاوات كاملة", "recitations");
    add("استمع لاحقاً", "queue");
    add("قارن القرّاء", "compare");
  }

  /* مشغّل القائمة العائم */
  $("axMiniPlay").addEventListener("click", function(e){
    e.stopPropagation();
    if(ax.paused) axPlay(); else axPause();
  });
  $("axMiniNext").addEventListener("click", function(e){ e.stopPropagation(); axNext(); });
  $("axMiniOpen").addEventListener("click", function(){ go("queue"); });

  document.addEventListener("click", function(e){
    var t = e.target && e.target.closest ? e.target.closest("[data-axgo]") : null;
    if(!t) return;
    e.preventDefault();
    go(t.getAttribute("data-axgo"));
  });
}

function go(view){
  try{ B.showView(view); }catch(e){}
  if(view === "queue") renderQueue();
  if(view === "recitations") renderRecList();
  if(view === "compare") renderCompare();
  paintMini();
}

/* ---------------- التلاوات الكاملة (بند ١١) ---------------- */
var openPanel = null;

function quickPresets(){
  var host = $("axQuick");
  if(!host) return;
  var list = [
    {rid:"basit", s:2, label:"البقرة بصوت عبد الباسط"},
    {rid:"husary", s:36, label:"يس بصوت الحصري"},
    {rid:"minshawi", s:55, label:"الرحمن بصوت المنشاوي"},
    {rid:"afasy", s:67, label:"الملك بصوت العفاسي"},
    {rid:"sudais", s:18, label:"الكهف بصوت السديس"},
    {rid:"shuraim", s:1, label:"الفاتحة بصوت الشريم"}
  ];
  host.innerHTML = "";
  list.forEach(function(p){
    var r = recById(p.rid); if(!r) return;
    var b = document.createElement("button");
    b.className = "chip";
    b.textContent = p.label;
    b.addEventListener("click", function(){
      playNow({k:"surah", rid:p.rid, s:p.s});
      toast("بيشغّل " + surahTitle(p.s) + " — " + r.name);
    });
    host.appendChild(b);
  });
}

function surahOptions(sel, picked){
  sel.innerHTML = "";
  SURAHS.forEach(function(s){
    var o = document.createElement("option");
    o.value = String(s.number);
    o.textContent = s.number + " — " + s.name;
    sel.appendChild(o);
  });
  if(picked) sel.value = String(picked);
}

function renderRecList(){
  var host = $("axRecList");
  if(!host) return;
  var q = String(($("axRecSearch") && $("axRecSearch").value) || "").trim();
  /* بند ١٣٣: القايمة بتترسم على دفعات (٢٠ + الباقي مع السكرول).
     البحث فوق بيفلتر على AR كلها قبل الرسم، مش على اللي اترسم بس. */
  var list = AR.filter(function(r){ return !q || r.name.indexOf(q) > -1; });
  if(!list.length){ host.innerHTML = '<div class="ax-empty">مفيش قارئ بالاسم ده.</div>'; return; }
  QRLazy.render(host, list, function(r){
    var card = document.createElement("div");
    card.className = "ax-rec";
    card.setAttribute("data-rid", r.id);
    card.innerHTML =
      '<div class="ax-rp">' + (r.img ? pic(r.img, "") : '<span>۩</span>') + '</div>' +
      '<div class="ax-rm"><b>' + esc(r.name) + '</b><span>' + esc(r.riwaya) + ' · المصحف كامل</span></div>' +
      '<div class="ax-chev">▾</div>';
    var panel = document.createElement("div");
    panel.className = "ax-panel";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="ax-row"><select class="ax-ssel" aria-label="اختر السورة"></select></div>' +
      '<div class="ax-qacts">' +
        '<button class="ax-btn" data-a="play">اسمع</button>' +
        '<button class="ax-btn ghost" data-a="queue">＋ استمع لاحقاً</button>' +
      '</div>';
    var built = false;
    card.addEventListener("click", function(){
      var wasOpen = !panel.hidden;
      if(openPanel && openPanel !== panel){ openPanel.hidden = true; var oc = openPanel.__card; if(oc) oc.classList.remove("on"); }
      if(!built){ surahOptions(panel.querySelector(".ax-ssel"), 1); built = true; }
      panel.hidden = wasOpen;
      card.classList.toggle("on", !wasOpen);
      openPanel = wasOpen ? null : panel;
      panel.__card = card;
    });
    panel.querySelector('[data-a="play"]').addEventListener("click", function(e){
      e.stopPropagation();
      var s = Number(panel.querySelector(".ax-ssel").value) || 1;
      playNow({k:"surah", rid:r.id, s:s});
    });
    panel.querySelector('[data-a="queue"]').addEventListener("click", function(e){
      e.stopPropagation();
      var s = Number(panel.querySelector(".ax-ssel").value) || 1;
      addItem({k:"surah", rid:r.id, s:s});
    });
    var frag = document.createDocumentFragment();
    frag.appendChild(card);
    frag.appendChild(panel);
    return frag;
  }, {key:function(r){ return r.id; }});
}

/* ---------------- قائمة الانتظار (بند ١٢) ---------------- */
function addItem(it){
  if(!it) return;
  var src = itemSrc(it);
  if(!src){ toast("العنصر ده مش متاح"); return; }
  var k = itemKey(it);
  for(var i=0;i<Q.queue.length;i++){
    if(itemKey(Q.queue[i]) === k){ toast("العنصر ده موجود في القائمة"); return; }
  }
  Q.queue.push(it);
  saveQ();
  renderQueue(); paintMini(); renderNavBadges();
  toast("اتضاف للاستماع لاحقاً · " + itemTitle(it));
}
function removeAt(i){
  if(i < 0 || i >= Q.queue.length) return;
  var t = itemTitle(Q.queue[i]);
  Q.queue.splice(i, 1);
  saveQ(); renderQueue(); paintMini(); renderNavBadges();
  toast("اتشال · " + t);
}
function moveAt(i, d){
  var j = i + d;
  if(i < 0 || j < 0 || i >= Q.queue.length || j >= Q.queue.length) return;
  var t = Q.queue[i]; Q.queue[i] = Q.queue[j]; Q.queue[j] = t;
  saveQ(); renderQueue();
}

function renderQueue(){
  var card = $("axNowCard");
  if(card){
    var it = Q.now;
    if(!it || !itemSrc(it)){
      card.innerHTML = '<div class="ax-empty">مفيش حاجة شغالة دلوقتي.<br>ضيف تلاوة أو قصة أو إذاعة من ＋ وابدأ.</div>';
    } else {
      var live = it.k === "live";
      var img = itemImg(it);
      card.innerHTML =
        '<div class="ax-nh">' +
          '<div class="ax-rp">' + (img ? pic(img, "", false) : '<span>۩</span>') + '</div>' +
          '<div class="ax-nt"><b>' + esc(itemTitle(it)) + '</b><span>' + esc(itemSub(it)) + '</span></div>' +
        '</div>' +
        '<div class="ax-bar' + (live ? " live" : "") + '"><i id="axNowProg"></i></div>' +
        '<div class="ax-times"><span id="axNowCur">' + (live ? "" : "0:00") + '</span><span id="axNowDur">' + (live ? "بث مباشر" : "0:00") + '</span></div>' +
        '<div class="ax-nctl">' +
          '<button class="ax-mb" id="axPrevBtn" aria-label="اللي قبله">' + IC_PREV + '</button>' +
          '<button class="ax-mb play" id="axPlayBtn" aria-label="تشغيل/إيقاف">' + (axPlaying() ? IC_PAUSE : IC_PLAY) + '</button>' +
          '<button class="ax-mb" id="axNextBtn" aria-label="اللي بعده">' + IC_NEXT + '</button>' +
        '</div>';
      $("axPlayBtn").addEventListener("click", function(){ if(ax.paused) axPlay(); else axPause(); });
      $("axNextBtn").addEventListener("click", function(){ axNext(); });
      $("axPrevBtn").addEventListener("click", function(){ axPrev(); });
    }
  }
  var host = $("axQList");
  if(host){
    host.innerHTML = "";
    if(!Q.queue.length){
      host.innerHTML = '<div class="ax-empty">القائمة فاضية. اضغط ＋ جنب أي تلاوة أو قصة أو إذاعة عشان تنضاف هنا.</div>';
    } else {
      Q.queue.forEach(function(it, i){
        var row = document.createElement("div");
        row.className = "ax-qrow";
        row.innerHTML =
          '<div class="ax-qi">' + (i+1) + '</div>' +
          '<div class="ax-qt"><b>' + esc(itemTitle(it)) + '</b><span>' + esc(itemSub(it)) + '</span></div>' +
          '<button class="ax-mv" data-mv="-1" aria-label="اطلع فوق">▲</button>' +
          '<button class="ax-mv" data-mv="1" aria-label="انزل تحت">▼</button>' +
          '<button class="ax-x" aria-label="شيل من القائمة">✕</button>';
        row.querySelector(".ax-qt").addEventListener("click", function(){
          var item = Q.queue.splice(i, 1)[0];
          saveQ(); playNow(item);
        });
        row.querySelector(".ax-x").addEventListener("click", function(e){ e.stopPropagation(); removeAt(i); });
        Array.prototype.forEach.call(row.querySelectorAll(".ax-mv"), function(b){
          b.addEventListener("click", function(e){ e.stopPropagation(); moveAt(i, Number(b.getAttribute("data-mv"))); });
        });
        host.appendChild(row);
      });
    }
  }
  var meta = $("axQMeta");
  if(meta) meta.textContent = countLabel(Q.queue.length);
  paintProg();
  renderNavBadges();
}

function countLabel(n){
  if(!n) return "فاضية";
  if(n === 1) return "عنصر واحد";
  if(n === 2) return "عنصرين";
  if(n <= 10) return toAr(n) + " عناصر";
  return toAr(n) + " عنصر";
}
function renderNavBadges(){
  var b = $("axNavBadge");
  if(!b) return;
  if(Q.queue.length){ b.hidden = false; b.textContent = toAr(Q.queue.length); }
  else b.hidden = true;
}

function paintMini(){
  var m = $("axMini");
  if(!m) return;
  var show = axPlaying() && !(document.querySelector("#view-queue") || {}).classList.contains("active");
  if(show && document.querySelector(".view.active") && document.querySelector(".view.active").id === "view-queue") show = false;
  m.classList.toggle("show", !!show);
  var t = $("axMiniTitle"), s = $("axMiniSub"), p = $("axMiniPlay");
  if(t) t.textContent = itemTitle(Q.now);
  if(s) s.textContent = itemSub(Q.now);
  if(p) p.innerHTML = axPlaying() ? IC_PAUSE : IC_PLAY;
  paintProg();
}
function paintProg(){
  var d = ax.duration, c = ax.currentTime || 0;
  var live = Q.now && Q.now.k === "live";
  var pct = (isFinite(d) && d > 0) ? Math.min(100, c/d*100) : 0;
  var mp = $("axMiniProg");
  if(mp) mp.style.width = live ? "100%" : pct + "%";
  var np = $("axNowProg");
  if(np) np.style.width = live ? "100%" : pct + "%";
  var cur = $("axNowCur"), dur = $("axNowDur");
  if(cur) cur.textContent = live ? "" : clock(c);
  if(dur && !live) dur.textContent = isFinite(d) ? clock(d) : "0:00";
}

function renderAll(){
  renderQueue();
  paintMini();
  renderNavBadges();
  renderSleep();
  renderRate();
}

/* ---------------- المؤقت: واجهة ---------------- */
function renderSleep(){
  $$("#axSleepRow .chip").forEach(function(c){
    var m = Number(c.getAttribute("data-axmin"));
    var end = c.getAttribute("data-axend");
    var sel = false;
    if(end) sel = (SL.mode === "item");
    else if(m === 0) sel = false;
    else sel = (SL.mode === "min" && SL.min === m);
    c.classList.toggle("sel", sel);
  });
  renderSleepNote();
}
function renderSleepNote(){
  var n = $("axSleepNote");
  if(!n) return;
  if(SL.mode === "min"){
    var r = slRemain();
    var m = Math.floor(r/60000), s = Math.floor((r%60000)/1000);
    n.textContent = "المؤقت شغال — فاضل " + m + ":" + (s<10?"0":"") + s;
  } else if(SL.mode === "item"){
    n.textContent = "الصوت هيقف بعد آخر سورة أو حلقة";
  } else {
    n.textContent = "";
  }
}
function renderRate(){
  $$("#axSpeedRow .spchip").forEach(function(c){
    c.classList.toggle("sel", Math.abs((Number(c.getAttribute("data-axr")) || 1) - RT) < 0.01);
  });
}

/* ---------------- المقارنة (بند ١٥) ---------------- */
var CMP0 = lsGet(K_CMP, null) || {};
var CMP = {
  s: Number(CMP0.s) || 2,
  a: Number(CMP0.a) || 255,
  eds: Array.isArray(CMP0.eds) && CMP0.eds.length ? CMP0.eds : ["ar.alafasy", "ar.husary", "ar.abdulbasitmurattal"]
};
function cmpSave(){ lsSet(K_CMP, CMP); }

var BUNDLE = null, bundleQ = null;
function loadBundle(cb){
  if(BUNDLE){ cb(); return; }
  if(bundleQ){ bundleQ.push(cb); return; }
  bundleQ = [cb];
  fetch("quran/text/uthmani.json").then(function(r){ return r.json(); }).then(function(j){
    BUNDLE = j || {surahs:{}};
    var L = bundleQ; bundleQ = null;
    L.forEach(function(f){ try{ f(); }catch(e){} });
  }).catch(function(){
    BUNDLE = {surahs:{}};
    var L = bundleQ; bundleQ = null;
    L.forEach(function(f){ try{ f(); }catch(e){} });
  });
}
function verseText(s, a){
  if(!BUNDLE || !BUNDLE.surahs) return "";
  var su = BUNDLE.surahs[String(s)];
  if(!su || !su.verses) return "";
  var v = su.verses[a-1];
  return v ? v.text_uthmani : "";
}

function renderCmpAyahs(){
  var sel = $("axCmpAyah");
  if(!sel) return;
  var n = ayahTotal(CMP.s);
  sel.innerHTML = "";
  for(var i=1;i<=n;i++){
    var o = document.createElement("option");
    o.value = String(i);
    o.textContent = "آية " + i;
    sel.appendChild(o);
  }
  if(CMP.a > n) CMP.a = 1;
  sel.value = String(CMP.a);
}
function renderCmpVerse(){
  var box = $("axCmpVerse");
  if(!box) return;
  var t = verseText(CMP.s, CMP.a);
  if(!t){ box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = t + '<span class="ax-ref">' + esc(surahTitle(CMP.s)) + " · آية " + CMP.a + '</span>';
}
function renderCompare(){
  var ss = $("axCmpSurah");
  if(!ss) return;
  if(!ss.options.length){
    surahOptions(ss, CMP.s);
    ss.addEventListener("change", function(){
      CMP.s = Number(ss.value) || 1; CMP.a = 1; cmpSave();
      renderCmpAyahs(); renderCmpVerse(); paintCmpQuick();
    });
  } else {
    ss.value = String(CMP.s);
  }
  var as = $("axCmpAyah");
  if(as && !as.options.length){
    renderCmpAyahs();
    as.addEventListener("change", function(){
      CMP.a = Number(as.value) || 1; cmpSave();
      renderCmpVerse(); paintCmpQuick();
    });
  } else if(as){
    as.value = String(CMP.a);
  }
  paintCmpQuick();
  renderCmpVerse();
  loadBundle(renderCmpVerse);

  var host = $("axCmpList");
  if(host){
    host.innerHTML = "";
    AY.forEach(function(e){
      var on = CMP.eds.indexOf(e.id) > -1;
      var row = document.createElement("div");
      row.className = "ax-cmp-row" + (on ? " on" : "");
      row.innerHTML =
        '<button class="ax-ck" aria-label="اختار للمقارنة">' + (on ? "✓" : "") + '</button>' +
        '<div class="ax-cn">' + esc(e.name) + '</div>' +
        '<button class="ax-add" aria-label="أضف للاستماع لاحقاً">＋</button>' +
        '<button class="ax-cp" aria-label="اسمع الآية">' + IC_PLAY + '</button>';
      row.querySelector(".ax-ck").addEventListener("click", function(){
        var i = CMP.eds.indexOf(e.id);
        if(i > -1) CMP.eds.splice(i, 1); else CMP.eds.push(e.id);
        cmpSave(); renderCompare();
      });
      row.querySelector(".ax-add").addEventListener("click", function(){
        addItem({k:"ayah", ed:e.id, s:CMP.s, a:CMP.a});
      });
      row.querySelector(".ax-cp").addEventListener("click", function(){
        playNow({k:"ayah", ed:e.id, s:CMP.s, a:CMP.a});
      });
      host.appendChild(row);
    });
  }
}
function paintCmpQuick(){
  var host = $("axCmpQuick");
  if(!host) return;
  var list = [
    {s:1, a:1, label:"الفاتحة 1"},
    {s:2, a:255, label:"آية الكرسي"},
    {s:36, a:1, label:"يس 1"},
    {s:55, a:1, label:"الرحمن 1"},
    {s:67, a:1, label:"الملك 1"},
    {s:112, a:1, label:"الإخلاص 1"}
  ];
  host.innerHTML = "";
  list.forEach(function(p){
    var b = document.createElement("button");
    b.className = "chip" + (CMP.s === p.s && CMP.a === p.a ? " sel" : "");
    b.textContent = p.label;
    b.addEventListener("click", function(){
      CMP.s = p.s; CMP.a = p.a; cmpSave();
      if($("axCmpSurah")) $("axCmpSurah").value = String(p.s);
      renderCmpAyahs(); renderCmpVerse(); paintCmpQuick();
    });
    host.appendChild(b);
  });
}
function cmpPlayAll(){
  var eds = CMP.eds.slice();
  if(!eds.length){ toast("علّم على قارئين على الأقل"); return; }
  var items = eds.map(function(id){ return {k:"ayah", ed:id, s:CMP.s, a:CMP.a}; });
  var first = items.shift();
  Q.queue = items.concat(Q.queue);
  saveQ();
  playNow(first);
  toast("بيشغّل الآية بـ" + toAr(eds.length) + " قرّاء");
}
function cmpQueueAll(){
  var eds = CMP.eds.slice();
  if(!eds.length){ toast("علّم على قارئ الأول"); return; }
  eds.forEach(function(id){ addItem({k:"ayah", ed:id, s:CMP.s, a:CMP.a}); });
}

/* ---------------- زر الإضافة السريع في صفوف التطبيق ---------------- */
function mkAdd(label, fn){
  var b = document.createElement("button");
  b.className = "ax-add";
  b.setAttribute("aria-label", label);
  b.textContent = "＋";
  b.addEventListener("click", function(e){
    e.preventDefault(); e.stopPropagation();
    fn();
    b.classList.add("done");
    setTimeout(function(){ b.classList.remove("done"); }, 900);
  });
  return b;
}
function stationItem(st){
  if(!st) return null;
  if(st.type === "reciter"){
    var r = recById(st.id);
    if(r) return {k:"surah", rid:st.id, s: Number((B.state && B.state.reciterSurah) || 1)};
    return null;
  }
  return {k:"live", id:st.id};
}
function decorate(){
  $$("#stationList .srow").forEach(function(row){
    if(row.querySelector(".ax-add")) return;
    var st = stationByName(row.getAttribute("aria-label") || "");
    if(!st) return;
    var it = stationItem(st);
    if(!it) return;
    row.appendChild(mkAdd("أضف " + st.name + " للاستماع لاحقاً", function(){ addItem(it); }));
  });
  $$("#storyList .trow[data-story]").forEach(function(row){
    if(row.querySelector(".ax-add")) return;
    var s = storyWithAudio(row.getAttribute("data-story"));
    if(!s || !s.audio) return;
    var btn = mkAdd("أضف القصة للاستماع لاحقاً", function(){ addItem({k:"story", id:s.id}); });
    var td = row.querySelector(".td");
    if(td) row.insertBefore(btn, td); else row.appendChild(btn);
  });
  $$("#recRows .trow[data-surah]").forEach(function(row){
    if(row.querySelector(".ax-add")) return;
    var rn = document.querySelector("#view-reciter .rname");
    var r = recByName(rn ? rn.textContent : "");
    if(!r) return;
    var s = Number(row.getAttribute("data-surah")) || 1;
    row.appendChild(mkAdd("أضف " + surahTitle(s) + " بصوت " + r.name, function(){ addItem({k:"surah", rid:r.id, s:s}); }));
  });
}

var decoT = null;
function scheduleDecorate(){
  clearTimeout(decoT);
  decoT = setTimeout(decorate, 60);
}

/* ---------------- الربط ---------------- */
function wire(){
  var qp = $("axQPlay"), qc = $("axQClear");
  /* «شغّل القائمة» = ابدأ من أول عنصر في القائمة (مش تبديل تشغيل/إيقاف).
     لو القائمة فاضية وفيه حاجة شغالة، بنكمّلها بدل ما نعمل حاجة غريبة. */
  if(qp) qp.addEventListener("click", function(){
    if(Q.queue.length){ var n = Q.queue.shift(); saveQ(); playNow(n); return; }
    if(Q.now){ if(ax.paused) axPlay(); return; }
    toast("القائمة فاضية");
  });
  if(qc) qc.addEventListener("click", function(){
    if(!Q.queue.length && !Q.now){ toast("القائمة فاضية"); return; }
    Q.queue = []; Q.now = null; saveQ();
    try{ ax.pause(); }catch(e){}
    try{ ax.removeAttribute("src"); ax.load(); }catch(e){}
    msHandBack();
    renderAll();
    toast("اتمسحت القائمة");
  });

  var sr = $("axSleepRow");
  if(sr) Array.prototype.forEach.call(sr.querySelectorAll(".chip"), function(c){
    c.addEventListener("click", function(){
      if(c.getAttribute("data-axend")){ slSetItem(); return; }
      var m = Number(c.getAttribute("data-axmin")) || 0;
      if(!m){ slOff(false); return; }
      slSetMin(m);
    });
  });
  var sp = $("axSpeedRow");
  if(sp) Array.prototype.forEach.call(sp.querySelectorAll(".spchip"), function(c){
    c.addEventListener("click", function(){ rateSet(Number(c.getAttribute("data-axr")) || 1); });
  });

  /* التطبيق غيّر السرعة من شرايحه ← نظبط شرايحنا */
  var appSpeed = $("speedRow");
  if(appSpeed) appSpeed.addEventListener("click", function(){
    setTimeout(function(){
      var r = Number(B.state && B.state.rate) || 1;
      if(Math.abs(r - RT) > 0.01){ RT = r; lsSet(K_RATE, RT); renderRate(); }
    }, 30);
  });

  var rs = $("axRecSearch"), rc = $("axRecClear");
  if(rs){
    rs.addEventListener("input", function(){
      if(rc) rc.hidden = !rs.value;
      renderRecList();
    });
  }
  if(rc) rc.addEventListener("click", function(){
    rs.value = ""; rc.hidden = true; renderRecList(); rs.focus();
  });

  var all = $("axCmpAll"), cq = $("axCmpQueue");
  if(all) all.addEventListener("click", cmpPlayAll);
  if(cq) cq.addEventListener("click", cmpQueueAll);
}

/* ---------------- التشغيل ---------------- */
function boot(){
  injectUI();
  wire();
  rateSet(RT, true);
  renderSleep();
  renderRate();
  renderNavBadges();
  renderQueue();
  paintMini();

  surahsReady(function(){
    quickPresets();
    renderRecList();
    renderCompare();
  });

  /* أي تغيير في الصفحات اللي فيها عناصر صوتية ← نضيف أزرار ＋ */
  var obs = new MutationObserver(function(){ scheduleDecorate(); });
  ["stationList", "storyList", "reciterDetail", "reciterList", "homeRecent", "homeFavs"].forEach(function(id){
    var el = $(id);
    if(el) obs.observe(el, {childList:true, subtree:true});
  });
  scheduleDecorate();
  setTimeout(decorate, 600);
  setTimeout(decorate, 1800);
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

/* للاختبار والتصحيح من برّه (ما بيأثرش على حاجة) */
window.AX = {
  state: function(){ return {now:Q.now, queue:Q.queue, rate:RT, sleep:SL}; },
  add: addItem, play: playNow, next: axNext, prev: axPrev, stop: axStop,
  go: go, sleepMin: slSetMin, sleepItem: slSetItem, rate: rateSet,
  decorate: decorate, audio: ax
};
})();
