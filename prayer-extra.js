/* prayer-extra.js — عدّاد تنازلي حي للصلاة الجاية + التقويم الهجري والمناسبات.
   ملف مستقل: بيقرا مواقيت الصلاة اللي التطبيق جابها (من الكاش أو من قايمة المواقيت في الصفحة)
   ومبيعملش أي حساب مواقيت من عنده. */
(function(){
"use strict";

var PRAYERS = [
  {key:"Fajr",    name:"الفجر"},
  {key:"Dhuhr",   name:"الظهر"},
  {key:"Asr",     name:"العصر"},
  {key:"Maghrib", name:"المغرب"},
  {key:"Isha",    name:"العشاء"}
];

var AR = "٠١٢٣٤٥٦٧٨٩";   /* مش مستخدم: أرقام الواجهة كلها لاتينية */
function toAr(v){ return String(v).replace(/[0-9]/g, function(c){ return AR[Number(c)]; }); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function $(id){ return document.getElementById(id); }
function el(tag, cls, html){
  var d = document.createElement(tag);
  if(cls) d.className = cls;
  if(html != null) d.innerHTML = html;
  return d;
}
function toast(msg){
  var t = $("toast");
  if(!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(function(){ t.classList.remove("show"); }, 2600);
}
function notify(title, body){
  try{
    if(window.Notification && Notification.permission === "granted"){
      new Notification(title, {body:body, dir:"rtl", lang:"ar", tag:"qr-prayer-extra"});
    }
  }catch(e){}
}

/* ---------------- مواقيت الصلاة (قراءة فقط) ---------------- */
function clean(t){ return String(t || "").trim().split(" ")[0]; }
function mins(hhmm){
  var p = clean(hhmm).split(":");
  if(p.length < 2) return -1;
  var h = Number(p[0]), m = Number(p[1]);
  if(isNaN(h) || isNaN(m)) return -1;
  return h * 60 + m;
}
function dayKey(d){
  d = d || new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

/* من قايمة المواقيت المعروضة في الرئيسية (لو الكاش مش موجود) */
function timingsFromDom(){
  var rows = document.querySelectorAll("#plist .pitem");
  if(!rows || rows.length < 5) return null;
  var t = {}, i;
  for(i = 0; i < PRAYERS.length && i < rows.length; i++){
    var tt = rows[i].querySelector(".t");
    if(!tt) return null;
    var m = /(\d{1,2}):(\d{2})\s*(ص|م)/.exec(tt.textContent || "");
    if(!m) return null;
    var h = Number(m[1]) % 12;
    if(m[3] === "م") h += 12;
    t[PRAYERS[i].key] = pad(h) + ":" + m[2];
  }
  return t.Fajr ? t : null;
}

/* الكاش اللي التطبيق نفسه بيحفظ فيه المواقيت: qr_prayer_<date>_<city>_<method> */
function timingsFromCache(){
  var today = dayKey(), best = null;
  try{
    for(var i = 0; i < localStorage.length; i++){
      var k = localStorage.key(i);
      if(!k || k.indexOf("qr_prayer_") !== 0) continue;
      var v = null;
      try{ v = JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ continue; }
      if(!v || !v.timings) continue;
      if(k.indexOf("qr_prayer_" + today) === 0){ best = v.timings; break; }
    }
  }catch(e){}
  return best;
}

function readTimings(){
  var t = timingsFromCache();
  if(!t) t = timingsFromDom();
  if(!t){
    try{
      var mine = JSON.parse(localStorage.getItem("qr_x_timings") || "null");
      if(mine && mine.day === dayKey() && mine.t) t = mine.t;
    }catch(e){}
  }
  if(t){
    try{ localStorage.setItem("qr_x_timings", JSON.stringify({day:dayKey(), t:t})); }catch(e){}
  }
  return t;
}

/* الصلاة الجاية مع وقتها بالثانية */
function nextTarget(t, now){
  var i, m, d;
  for(i = 0; i < PRAYERS.length; i++){
    m = mins(t[PRAYERS[i].key]);
    if(m < 0) continue;
    d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(m / 60), m % 60, 0, 0);
    if(d.getTime() > now.getTime()) return {key:PRAYERS[i].key, name:PRAYERS[i].name, at:d, time:clean(t[PRAYERS[i].key])};
  }
  /* كل مواقيت النهاردة عدّت: الفجر بكرة */
  m = mins(t.Fajr);
  d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, Math.floor(m / 60), m % 60, 0, 0);
  return {key:"Fajr", name:PRAYERS[0].name, at:d, time:clean(t.Fajr)};
}

/* ---------------- العدّاد ---------------- */
var cdEl = null, cdName = null, cdTime = null, cdAfter = null;

function buildCountdown(){
  var strip = document.querySelector("#view-home .v2-strip");
  if(!strip || $("pxCd")) return;
  var box = el("div", "px-cd");
  box.id = "pxCd";
  box.innerHTML =
    '<div class="px-cd-l"><span class="px-cd-lb">باقي على</span>' +
      '<b class="px-cd-name" id="pxCdName">—</b></div>' +
    '<div class="px-cd-t" id="pxCdTime" dir="ltr">--:--:--</div>';
  strip.appendChild(box);
  cdEl = box; cdName = $("pxCdName"); cdTime = $("pxCdTime");
}

function renderCountdown(){
  if(!cdEl) return;
  var t = readTimings();
  if(!t){
    cdName.textContent = "—";
    cdTime.textContent = "--:--:--";
    return;
  }
  var now = new Date();
  var nx = nextTarget(t, now);
  var left = Math.max(0, Math.floor((nx.at.getTime() - now.getTime()) / 1000));
  var h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  cdTime.textContent = pad(h) + ":" + pad(m) + ":" + pad(s);
  cdName.textContent = nx.name;
  cdEl.classList.toggle("px-soon", left > 0 && left <= 600);

  /* تنبيه لما الصلاة تدخل: مرة واحدة لكل صلاة في اليوم */
  for(var i = 0; i < PRAYERS.length; i++){
    var p = PRAYERS[i], mm = mins(t[p.key]);
    if(mm < 0) continue;
    var at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(mm / 60), mm % 60, 0, 0);
    var delta = now.getTime() - at.getTime();
    if(delta < 0 || delta > 60000) continue;
    var tag = dayKey() + "_" + p.key;
    var done = null;
    try{ done = localStorage.getItem("qr_x_prayer_ann"); }catch(e){}
    if(done === tag) continue;
    try{ localStorage.setItem("qr_x_prayer_ann", tag); }catch(e){}
    toast("حان وقت صلاة " + p.name + " — " + arClock(t[p.key]));
    notify("حان وقت صلاة " + p.name, arClock(clean(t[p.key])));
    document.dispatchEvent(new CustomEvent("qr:prayer-time", {detail:{key:p.key, name:p.name}}));
  }
}

function arClock(hhmm){
  var p = clean(hhmm).split(":");
  if(p.length < 2) return "—";
  var h = Number(p[0]), m = p[1];
  var half = h < 12 ? "ص" : "م";
  var h12 = h % 12; if(h12 === 0) h12 = 12;
  return h12 + ":" + m + " " + half;
}

/* ---------------- التقويم الهجري ---------------- */
var HM = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة",
          "رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
var WD = ["السبت","الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة"];
var WD_S = ["س","ح","ن","ث","ر","خ","ج"];

var HF = null, HIJ_OK = false;
try{
  HF = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {day:"numeric", month:"numeric", year:"numeric"});
  HIJ_OK = HF.resolvedOptions().calendar === "islamic-umalqura";
}catch(e){ HIJ_OK = false; }
if(!HIJ_OK){
  try{
    HF = new Intl.DateTimeFormat("en-u-ca-islamic", {day:"numeric", month:"numeric", year:"numeric"});
    HIJ_OK = HF.resolvedOptions().calendar === "islamic";
  }catch(e){ HIJ_OK = false; }
}

function addD(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0); }
function hparts(d){
  var o = {day:1, month:1, year:1}, p;
  try{ p = HF.formatToParts(d); }catch(e){ return o; }
  for(var i = 0; i < p.length; i++){
    if(p[i].type === "day") o.day = Number(p[i].value);
    else if(p[i].type === "month") o.month = Number(p[i].value);
    else if(p[i].type === "year") o.year = Number(p[i].value);
  }
  return o;
}
function monthStart(d){
  var h = hparts(d);
  d = addD(d, 1 - h.day);
  var guard = 0;
  while(hparts(d).day !== 1 && guard++ < 5) d = addD(d, -1);
  return d;
}
function nextMonthStart(s){ return monthStart(addD(s, 30)); }
function prevMonthStart(s){ return monthStart(addD(s, -1)); }
function monthLen(s){ return Math.round((nextMonthStart(s) - s) / 86400000); }

var monthIndex = null;
function buildIndex(){
  if(monthIndex) return monthIndex;
  var today = monthStart(new Date());
  var arr = [], s = today, i;
  for(i = 0; i < 18; i++){ arr.push(s); s = nextMonthStart(s); }
  s = prevMonthStart(today);
  for(i = 0; i < 4; i++){ arr.unshift(s); s = prevMonthStart(s); }
  monthIndex = arr;
  return arr;
}
function startFor(year, month){
  var arr = buildIndex();
  for(var i = 0; i < arr.length; i++){
    var h = hparts(arr[i]);
    if(h.year === year && h.month === month) return arr[i];
  }
  return null;
}

var EVENTS = [
  {m:1,  d:1,  name:"رأس السنة الهجرية"},
  {m:1,  d:10, name:"عاشوراء"},
  {m:3,  d:12, name:"المولد النبوي"},
  {m:9,  d:1,  name:"شهر رمضان"},
  {m:10, d:1,  name:"عيد الفطر"},
  {m:12, d:9,  name:"يوم عرفة"},
  {m:12, d:10, name:"عيد الأضحى"}
];

function eventsAhead(){
  var today = new Date();
  var t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
  var h = hparts(today), out = [];
  for(var y = h.year; y <= h.year + 2; y++){
    for(var i = 0; i < EVENTS.length; i++){
      var ev = EVENTS[i], s = startFor(y, ev.m);
      if(!s) continue;
      var at = addD(s, ev.d - 1);
      var days = Math.round((new Date(at.getFullYear(), at.getMonth(), at.getDate()) - t0) / 86400000);
      if(days < 0) continue;
      out.push({name:ev.name, at:at, days:days, hd:ev.d, hm:ev.m, hy:y});
    }
  }
  out.sort(function(a, b){ return a.at - b.at; });
  return out;
}

var calOff = 0;
function renderCal(){
  if(!HIJ_OK) return;
  var arr = buildIndex();
  var baseIdx = 4; /* أول 4 شهور في الفهرس هي اللي فاتت */
  var idx = Math.max(0, Math.min(arr.length - 1, baseIdx + calOff));
  var start = arr[idx], h = hparts(start), len = monthLen(start);

  var title = HM[h.month - 1] + " " + h.year + " هـ";
  var tEl = $("pxCalTitle"); if(tEl) tEl.textContent = title;
  var to = $("pxHijriToday");
  var nowH = hparts(new Date());
  if(to) to.textContent = nowH.day + " " + HM[nowH.month - 1] + " " + nowH.year + " هـ";

  var grid = $("pxCalGrid");
  if(!grid) return;
  var html = "";
  for(var w = 0; w < 7; w++) html += '<div class="px-cal-w">' + WD_S[w] + "</div>";
  var jsDay = start.getDay();            /* 0=الأحد */
  var col = (jsDay + 1) % 7;             /* الأسبوع يبدأ بالسبت */
  for(var b = 0; b < col; b++) html += '<div class="px-cal-c px-empty-c"></div>';

  var todayK = dayKey();
  var evDays = {};
  var ahead = eventsAhead();
  for(var e = 0; e < ahead.length; e++){
    if(ahead[e].hy === h.year && ahead[e].hm === h.month) evDays[ahead[e].hd] = ahead[e].name;
  }
  for(var d = 1; d <= len; d++){
    var g = addD(start, d - 1);
    var isToday = dayKey(g) === todayK;
    html += '<div class="px-cal-c' + (isToday ? " today" : "") + (evDays[d] ? " ev" : "") + '">' +
      '<span>' + d + "</span>" + (evDays[d] ? '<i></i>' : "") + "</div>";
  }
  grid.innerHTML = html;

  var prevB = $("pxCalPrev"), nextB = $("pxCalNext");
  if(prevB) prevB.disabled = (idx <= 0);
  if(nextB) nextB.disabled = (idx >= arr.length - 1);

  renderEvents(ahead);
}

var GM = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function gDate(d){ return d.getDate() + " " + GM[d.getMonth()] + " " + d.getFullYear(); }

function renderEvents(ahead){
  var host = $("pxEvList");
  if(!host) return;
  ahead = ahead || eventsAhead();
  if(!ahead.length){ host.innerHTML = '<div class="px-ev-empty">—</div>'; return; }
  var html = "";
  for(var i = 0; i < Math.min(5, ahead.length); i++){
    var ev = ahead[i];
    var when = ev.days === 0 ? "النهاردة" : (ev.days === 1 ? "بكرة" : "باقي " + ev.days + " يوم");
    var date = ev.hd + " " + HM[ev.hm - 1] + " " + ev.hy + " هـ";
    html += '<div class="px-ev' + (ev.days <= 3 ? " near" : "") + '">' +
      '<div class="px-ev-n">' + ev.name + '</div>' +
      '<div class="px-ev-m"><span>' + date + "</span><b>" + when + "</b></div>" +
      '<div class="px-ev-g">' + gDate(ev.at) + "</div></div>";
  }
  host.innerHTML = html;

  /* تنبيه قبل المناسبة (٣ أيام أو أقل) — مرة واحدة في اليوم */
  var near = ahead[0];
  if(near && near.days <= 3){
    var tag = dayKey() + "_" + near.name;
    var seen = null;
    try{ seen = localStorage.getItem("qr_x_ev_ann"); }catch(e){}
    if(seen !== tag){
      try{ localStorage.setItem("qr_x_ev_ann", tag); }catch(e){}
      var body = near.days === 0 ? ("النهاردة " + near.name) :
        ("باقي " + near.days + " يوم على " + near.name + " — " + near.hd + " " + HM[near.hm - 1]);
      toast(body);
      notify("مناسبة قريبة", body);
    }
  }
}

function buildCalendar(){
  var plist = $("plist");
  if(!plist || $("pxHijri")) return;
  var card = plist.closest ? plist.closest(".card") : null;
  if(!card) return;
  var box = el("div", "card px-hijri");
  box.id = "pxHijri";
  box.innerHTML =
    '<div class="shead"><div class="stitle">التقويم الهجري</div><div class="smeta" id="pxHijriToday">—</div></div>' +
    '<div class="px-cal-nav">' +
      '<button id="pxCalPrev" aria-label="الشهر السابق">›</button>' +
      '<b id="pxCalTitle">—</b>' +
      '<button id="pxCalNext" aria-label="الشهر التالي">‹</button>' +
    '</div>' +
    '<div class="px-cal-grid" id="pxCalGrid"></div>' +
    '<div class="px-ev-h">المناسبات الإسلامية</div>' +
    '<div id="pxEvList"></div>' +
    '<div class="px-ev-src">التواريخ محسوبة على تقويم أم القرى.</div>';
  card.parentNode.insertBefore(box, card.nextSibling);

  var more = document.querySelector("#view-more .morelist");
  if(more && !more.querySelector("[data-px-cal]")){
    var b = el("button");
    b.setAttribute("data-px-cal", "1");
    b.innerHTML = 'التقويم الهجري<span class="chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span>';
    b.addEventListener("click", function(){
      var nav = document.querySelector('.nav button[data-view="radio"]');
      if(nav) nav.click();
      setTimeout(function(){
        var c = $("pxHijri");
        if(c) window.scrollTo(0, c.getBoundingClientRect().top + window.pageYOffset - 60);
      }, 260);
    });
    var settings = more.querySelector('[data-view="settings"]');
    if(settings) more.insertBefore(b, settings); else more.appendChild(b);
  }

  if(!HIJ_OK){
    $("pxCalGrid").innerHTML = '<div class="px-ev-empty">التقويم الهجري مش مدعوم في المتصفح ده</div>';
    return;
  }
  $("pxCalPrev").addEventListener("click", function(){ calOff = Math.max(-4, calOff - 1); renderCal(); });
  $("pxCalNext").addEventListener("click", function(){ calOff = Math.min(17, calOff + 1); renderCal(); });
  renderCal();
}

/* ---------------- ستايل ---------------- */
function css(){
  if($("pxPrayerCss")) return;
  var s = el("style"); s.id = "pxPrayerCss";
  s.textContent = [
    "/* العدّاد الحي */",
    ".px-cd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 2px 2px;",
    "  padding:9px 11px;border-radius:14px;border:1px solid var(--line);",
    "  background:linear-gradient(180deg,rgba(var(--accent-rgb),.10),rgba(0,0,0,0))}",
    ".px-cd-l{display:flex;align-items:baseline;gap:6px;font-size:10.5px;color:var(--muted);min-width:0}",
    ".px-cd-lb{white-space:nowrap}",
    ".px-cd-name{font-size:13.5px;color:var(--gold-soft);font-weight:700;white-space:nowrap}",
    ".px-cd-at{font-size:10.5px;color:var(--muted2);white-space:nowrap}",
    ".px-cd-t{font-size:21px;font-weight:700;letter-spacing:.5px;color:var(--gold-soft);",
    "  font-variant-numeric:tabular-nums;font-feature-settings:'tnum' 1}",
    ".px-cd.px-soon .px-cd-t{color:#f0c26a}",
    "/* التقويم الهجري */",
    ".px-cal-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 0 8px}",
    ".px-cal-nav b{font-size:13px;color:var(--gold-soft);font-weight:600}",
    ".px-cal-nav button{width:32px;height:32px;border-radius:50%;border:1px solid var(--line);",
    "  background:var(--fieldbg);color:var(--gold-soft);font-size:16px;line-height:1;cursor:pointer}",
    ".px-cal-nav button:disabled{opacity:.35}",
    ".px-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}",
    ".px-cal-w{text-align:center;font-size:10px;color:var(--muted2);padding-bottom:2px}",
    ".px-cal-c{position:relative;aspect-ratio:1;display:grid;place-items:center;border-radius:10px;",
    "  font-size:12px;color:var(--text);font-variant-numeric:tabular-nums}",
    ".px-cal-c.today{background:linear-gradient(160deg,#e8cd94,var(--gold));color:#0b1524;font-weight:700}",
    ".px-cal-c.ev i{position:absolute;bottom:5px;width:4px;height:4px;border-radius:50%;background:var(--gold)}",
    ".px-cal-c.today.ev i{background:#0b1524}",
    ".px-ev-h{font-size:11.5px;color:var(--gold);margin:14px 2px 6px;padding-top:10px;border-top:1px solid var(--line2)}",
    ".px-ev{padding:9px 2px;border-bottom:1px solid var(--line2)}",
    ".px-ev:last-child{border-bottom:0}",
    ".px-ev-n{font-size:12.5px;color:var(--text)}",
    ".px-ev-m{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:3px;font-size:10.5px;color:var(--muted)}",
    ".px-ev-m b{color:var(--muted2);font-weight:600}",
    ".px-ev.near .px-ev-m b{color:var(--gold-soft)}",
    ".px-ev-empty{text-align:center;color:var(--muted2);font-size:11.5px;padding:10px 0}"
  ].join("\n");
  document.head.appendChild(s);
}

/* ---------------- تشغيل ---------------- */
function start(){
  css();
  buildCountdown();
  buildCalendar();
  renderCountdown();
  setInterval(renderCountdown, 1000);

  /* أول ما التطبيق يرجع للواجهة: نعيد الحساب فورًا */
  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "visible") renderCountdown();
  });
  window.addEventListener("focus", renderCountdown);
  window.addEventListener("pageshow", renderCountdown);

  /* المواقيت بتوصل من الشبكة بعد شوية — نعيد القراءة كل دقيقة */
  setInterval(function(){ readTimings(); renderCountdown(); }, 60000);
  setInterval(function(){ if(HIJ_OK) renderEvents(); }, 1800000);
}

function boot(){
  if(!$("plist")) return setTimeout(boot, 400);
  start();
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
})();
