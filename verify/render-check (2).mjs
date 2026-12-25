#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   render-check.mjs — proves the app paints the bundled text correctly.

   It copies the app into a temp directory, serves it locally, injects a fetch
   shim that answers the app's quran.com request from quran/text/uthmani.json,
   then drives the app's own renderPage() through all 604 pages in headless
   Chrome and reads the DOM back. Nothing in the app is modified: the copy gets
   one appended line that exposes renderPage().

   For every page it checks:
     - the page holds exactly the ayahs the page map gives it, in order
     - every rendered ayah is byte-identical to the bundled text
     - the medallion number of each ayah
     - the surah cartouche is present once per surah starting on that page
     - the basmala is present for every surah except 1 and 9, and matches
       the bundle's own basmala for that surah (letters, and reported exactly)

   Usage: node verify/render-check.mjs [--keep]
--------------------------------------------------------------------------- */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEEP = process.argv.includes('--keep');
if (typeof WebSocket === 'undefined') {
  console.error('FAILED: this check needs Node 22 or newer (it uses the built-in WebSocket client). Running: ' + process.version);
  process.exit(1);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'quran-render-'));

const die = m => { console.error('FAILED: ' + m); cleanup(); process.exit(1); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function cleanup() { try { if (!KEEP) fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { } }

/* ---------- load the bundle and the page map ---------- */
const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'quran', 'text', 'uthmani.json'), 'utf8'));
const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'quran', 'pages.json'), 'utf8'));
const surahs = JSON.parse(fs.readFileSync(path.join(ROOT, 'quran', 'surahs.json'), 'utf8'));

const surahAyahs = {};
for (const k of Object.keys(bundle.surahs)) surahAyahs[Number(k)] = bundle.surahs[k].verses.length;
const gIdx = (s, a) => { let n = 0; for (let i = 1; i < s; i++) n += surahAyahs[i]; return n + a; };

/* expected page contents, straight from the bundle */
const expected = [];
for (let p = 1; p <= 604; p++) {
  const st = pages.starts[p - 1], nx = pages.starts[p] || null;
  const fromG = gIdx(st[0], st[1]);
  const toG = nx ? gIdx(nx[0], nx[1]) - 1 : 6236;
  const items = [];
  for (let s = st[0]; s <= (nx ? nx[0] : 114); s++) {
    for (const v of bundle.surahs[String(s)].verses) {
      const a = Number(v.verse_key.split(':')[1]);
      const g = gIdx(s, a);
      if (g >= fromG && g <= toG) items.push({ s, a, text: v.text_uthmani });
    }
  }
  expected.push({ page: p, items });
}

/* ---------- build the harness copy ---------- */
function copyTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'audio' || e.name === 'scripts' || e.name === 'verify' || e.name === 'node_modules') continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyTree(s, d); else fs.copyFileSync(s, d);
  }
}
copyTree(ROOT, TMP);

const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const marker = '\nmsHandlers();\n})();';
if (!appSrc.includes(marker)) die('app.js no longer ends the way this harness expects');
const hooked = appSrc.replace(marker, '\nmsHandlers();\nwindow.__V = { renderPage: renderPage };\n})();');
fs.writeFileSync(path.join(TMP, 'app.verify.js'), hooked);

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
html = html.replace(/<script src="\.\/app\.js[^"]*"><\/script>/, '<script src="./app.verify.js"></script>');
if (!html.includes('app.verify.js')) die('could not swap the app script in index.html');

/* fetch shim: serve the app's per-surah request from the bundle */
const shim = `<script>
(function(){
  var BUNDLE = null;
  var orig = window.fetch;
  window.fetch = function(input, init){
    var url = (typeof input === 'string') ? input : (input && input.url) || '';
    var m = /api\\.quran\\.com\\/api\\/v4\\/quran\\/verses\\/uthmani\\?chapter_number=(\\d+)/.exec(url);
    if (!m) return orig.apply(this, arguments);
    return (BUNDLE ? Promise.resolve(BUNDLE) : orig.call(window, 'quran/text/uthmani.json').then(function(r){ return r.json(); }).then(function(j){ BUNDLE = j; return j; }))
      .then(function(j){
        var s = String(Number(m[1]));
        return { ok: true, json: function(){ return Promise.resolve({ verses: j.surahs[s].verses }); } };
      });
  };
})();
</script>
`;
html = html.replace('<script src="./app.verify.js"></script>', shim + '<script src="./app.verify.js"></script>');
fs.writeFileSync(path.join(TMP, 'verify.html'), html);

/* ---------- static server ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'verify.html';
  const file = path.join(TMP, rel);
  if (!file.startsWith(TMP) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;

/* ---------- chrome ---------- */
const candidates = [process.env.CHROME_PATH, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean);
let chrome = null, chromeErr = null;
const dbgPort = 9400 + (process.pid % 400);
for (const bin of candidates) {
  try {
    chrome = spawn(bin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
      '--remote-debugging-port=' + dbgPort, '--user-data-dir=' + path.join(TMP, '.chrome'), '--window-size=430,932', 'about:blank'],
      { stdio: 'ignore' });
    await sleep(1500);
    if (chrome.exitCode === null) break;
    chrome = null;
  } catch (e) { chromeErr = e; chrome = null; }
}
if (!chrome) die('no Chrome/Chromium found — set CHROME_PATH to the browser binary; last error: ' + (chromeErr && chromeErr.message));

let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    const r = await fetch(`http://127.0.0.1:${dbgPort}/json/list`);
    const list = await r.json();
    const page = list.find(t => t.type === 'page');
    if (page) wsUrl = page.webSocketDebuggerUrl;
  } catch (e) { }
  if (!wsUrl) await sleep(300);
}
if (!wsUrl) die('chrome did not expose a debug target');

/* ---------- CDP ---------- */
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let msgId = 0; const pending = new Map();
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
};
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++msgId; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression, timeout = 60000) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout });
  if (r.exceptionDetails) throw new Error('page exception: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/verify.html` });
await sleep(2000);
const ready = await evaluate(`(function(){ return new Promise(function(res){ var t0=Date.now(); (function tick(){ if(window.__V) return res('ready'); if(Date.now()-t0>30000) return res('no hook'); setTimeout(tick,100); })(); }); })()`, 40000);
if (ready !== 'ready') die('harness did not load: ' + ready);

const EXTRACT = n => `(async () => {
  const arNum = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const host = document.getElementById('qtext');
  const target = arNum(${n});
  const waitFor = (fn, ms) => new Promise((res, rej) => { const t0 = Date.now(); (function tick(){ let v=false; try{ v=fn(); }catch(e){} if(v) return res(true); if(Date.now()-t0>ms) return rej(new Error('timeout on page ${n}')); setTimeout(tick,40); })(); });
  window.__V.renderPage(${n}, 0);
  await waitFor(() => { const f = host.querySelector('.mpageno'); if (f && f.textContent.indexOf(target) > -1) return true; const e = host.querySelector('.empty'); if (e && e.textContent.indexOf('تعذّر') > -1) throw new Error('render error on page ${n}'); return false; }, 30000);
  const items = [];
  Array.prototype.forEach.call(host.querySelectorAll('.mpage > *'), el => {
    if (el.classList.contains('msurah')) items.push({ t: 'surah', text: el.textContent.trim() });
    else if (el.classList.contains('mbasm')) items.push({ t: 'basmala', text: el.textContent.trim() });
    else if (el.classList.contains('ayah')) { const c = el.cloneNode(true); const num = c.querySelector('.num'); const nt = num ? num.textContent.trim() : ''; if (num) num.remove(); items.push({ t: 'ayah', num: nt, text: c.textContent.replace(/\\s+/g, ' ').trim() }); }
  });
  return { page: ${n}, items };
})()`;

const arDigits = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const letters = s => Array.from(String(s)).filter(ch => !/\p{Mn}|\p{Cf}/u.test(ch) && ch !== '\u0640').join('').replace(/\s+/g, ' ').trim();

const problems = [];
let pagesRendered = 0, ayahsChecked = 0, wordsChecked = 0, basmalasChecked = 0, cartouchesChecked = 0, medallionsChecked = 0;
const basmalaExact = { ok: 0, lettersOnly: 0, differs: [] };

for (const exp of expected) {
  let got;
  try { got = await evaluate(EXTRACT(exp.page), 60000); }
  catch (e) { problems.push({ page: exp.page, kind: 'render failed', detail: String(e.message).slice(0, 160) }); continue; }
  pagesRendered++;
  const ay = got.items.filter(x => x.t === 'ayah');
  const bas = got.items.filter(x => x.t === 'basmala');
  const car = got.items.filter(x => x.t === 'surah');
  if (ay.length !== exp.items.length) problems.push({ page: exp.page, kind: 'ayah count', got: ay.length, want: exp.items.length });
  for (let i = 0; i < Math.min(ay.length, exp.items.length); i++) {
    ayahsChecked++;
    wordsChecked += exp.items[i].text.split(' ').filter(t => /\p{L}/u.test(t)).length;
    if (ay[i].text !== exp.items[i].text) problems.push({ page: exp.page, ayah: `${exp.items[i].s}:${exp.items[i].a}`, kind: 'text differs from the bundle', got: ay[i].text.slice(0, 60), want: exp.items[i].text.slice(0, 60) });
    if (ay[i].num !== arDigits(exp.items[i].a)) problems.push({ page: exp.page, ayah: `${exp.items[i].s}:${exp.items[i].a}`, kind: 'medallion number', got: ay[i].num });
    medallionsChecked++;
  }
  // basmala: one for every surah starting here except 1 and 9
  const starting = exp.items.filter(x => x.a === 1).map(x => x.s);
  const wantBasm = starting.filter(s => s !== 1 && s !== 9);
  if (bas.length !== wantBasm.length) problems.push({ page: exp.page, kind: 'basmala count', got: bas.length, want: wantBasm.length });
  wantBasm.forEach((s, i) => {
    basmalasChecked++;
    const shown = bas[i] ? bas[i].text : '';
    const want = bundle.surahs[String(s)].basmala;
    if (letters(shown) !== letters(want)) problems.push({ page: exp.page, surah: s, kind: 'basmala letters differ', got: shown, want });
    else if (shown !== want) { basmalaExact.lettersOnly++; basmalaExact.differs.push({ surah: s, page: exp.page, shown, want }); }
    else basmalaExact.ok++;
  });
  if (car.length !== starting.length) problems.push({ page: exp.page, kind: 'cartouche count', got: car.length, want: starting.length });
  cartouchesChecked += car.length;
}

/* ---------- report ---------- */
console.log('pages rendered      ' + pagesRendered + ' / 604');
console.log('ayahs checked       ' + ayahsChecked + ' / 6236');
console.log('words on screen     ' + wordsChecked);
console.log('medallions checked  ' + medallionsChecked);
console.log('basmala checked     ' + basmalasChecked + ' (letters match: ' + (basmalasChecked - (basmalasChecked - basmalaExact.ok - basmalaExact.lettersOnly)) + ', exact: ' + basmalaExact.ok + ')');
console.log('cartouches checked  ' + cartouchesChecked);
if (basmalaExact.differs.length) {
  console.log('basmala differs only in marks, not letters (' + basmalaExact.lettersOnly + ' of ' + basmalasChecked + '; the app draws its own basmala string rather than the bundle\'s):');
  for (const d of basmalaExact.differs) console.log('  surah ' + d.surah + ' (page ' + d.page + '): app "' + d.shown + '" vs bundle "' + d.want + '"');
}
if (problems.length) {
  console.error('\nPROBLEMS (' + problems.length + '):');
  for (const p of problems.slice(0, 25)) console.error(' - ' + JSON.stringify(p));
  cleanup();
  process.exit(1);
}
console.log('\nrender check passed: the app paints the bundled text exactly, on all 604 pages');
cleanup();
process.exit(0);
