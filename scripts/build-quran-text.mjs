#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   build-quran-text.mjs — builds the bundled Uthmani text for the mushaf.

   Source : Tanzil Quran Text (Uthmani, Version 1.1), Tanzil Project.
            Licence: Creative Commons Attribution 3.0.
            https://tanzil.net/docs/text_license
   Output : quran/text/uthmani.json   the text, one surah per line
            quran/text/manifest.json  provenance, sha256 per surah, totals
            NOTICE.txt                the source copyright block, verbatim

   The text is copied verbatim. The only structural change is that the
   basmala that Tanzil puts at the start of the first ayah of surahs 2-114 is
   stored once per surah in "basmala" instead of inside the ayah; the build
   proves, ayah by ayah, that putting it back reproduces the source line byte
   for byte (see --check).

   Usage:
     node scripts/build-quran-text.mjs            build from the network
     node scripts/build-quran-text.mjs --offline  build from scripts/.cache
     node scripts/build-quran-text.mjs --check    verify the committed bundle
     node scripts/build-quran-text.mjs --check-source
                                                  re-download and compare with
                                                  the committed bundle
--------------------------------------------------------------------------- */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'quran', 'text');
const BUNDLE = path.join(OUT_DIR, 'uthmani.json');
const MANIFEST = path.join(OUT_DIR, 'manifest.json');
const CACHE = path.join(ROOT, 'scripts', '.cache', 'tanzil-uthmani-1.1.txt');

const SOURCE = {
  name: 'Tanzil Quran Text (Uthmani)',
  project: 'Tanzil Project',
  version: '1.1',
  license: 'Creative Commons Attribution 3.0',
  copyright: 'Copyright (C) 2007-2026 Tanzil Project',
  url: 'https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=txt-2&marks=true&sajdah=true&rub=true&alef=true&tatweel=true&agree=true',
  reference: 'https://tanzil.net/download/',
  options: { marks: true, sajdah: true, rub: true, alef: true, tatweel: true, laa: false, stanween: false }
};

const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
/* letters only: drops every combining mark and the tatweel, so two encodings of the
   same word compare equal. Used ONLY to recognise the basmala prefix; the text that
   is stored and checked is always the verbatim source characters. */
const letters = s => Array.from(String(s)).filter(ch => !/\p{Mn}|\p{Cf}/u.test(ch) && ch !== '\u0640').join('').replace(/\s+/g, ' ').trim();
/* a token is a word when it carries at least one letter; standalone pause marks are not words */
const isWord = tok => /\p{L}/u.test(tok);   /* a word carries at least one letter */
const countWords = s => String(s).split(' ').filter(isWord).length;
const die = msg => { console.error('ERROR: ' + msg); process.exit(1); };

async function download() {
  const res = await fetch(SOURCE.url, { headers: { 'user-agent': 'quran-radio-text-build/1.0' } });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' from ' + SOURCE.url);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1000000) throw new Error('suspiciously small download: ' + buf.length + ' bytes');
  return buf;
}

/* ---------- parse ---------- */
function parse(buf) {
  const text = buf.toString('utf8').replace(/^\uFEFF/, '');
  const lines = text.split('\n');
  const notice = [];
  const rows = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    if (line.startsWith('#')) { if (!rows.length) notice.push(line); continue; }
    const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line);
    if (!m) die('unexpected line: ' + JSON.stringify(line.slice(0, 60)));
    rows.push({ surah: Number(m[1]), ayah: Number(m[2]), text: m[3] });
  }
  return { notice, rows };
}

function structure(rows) {
  const surahs = new Map();
  for (const r of rows) {
    if (!surahs.has(r.surah)) surahs.set(r.surah, []);
    const list = surahs.get(r.surah);
    if (r.ayah !== list.length + 1) die(`non-contiguous ayah ${r.surah}:${r.ayah}`);
    list.push(r.text);
  }
  if (surahs.size !== 114) die('expected 114 surahs, got ' + surahs.size);
  for (let s = 1; s <= 114; s++) if (!surahs.has(s)) die('missing surah ' + s);
  const total = rows.length;
  if (total !== 6236) die('expected 6236 ayahs, got ' + total);
  return surahs;
}

/* ---------- model ---------- */
function buildModel(rows) {
  const surahs = structure(rows);
  const basmala = surahs.get(1)[0];               // 1:1 is the basmala, verbatim
  const model = { schema: 'quran-text-bundle/1', source: SOURCE, basmala, surahs: {} };
  for (let s = 1; s <= 114; s++) {
    const texts = surahs.get(s).slice();
    let surahBasmala = null;
    if (s !== 1) {
      const first = texts[0];
      const parts = first.split(' ');
      const head = parts.slice(0, basmala.split(' ').length).join(' ');
      if (letters(head) === letters(basmala)) {
        surahBasmala = head;                      /* keep the source characters exactly */
        texts[0] = parts.slice(basmala.split(' ').length).join(' ');
        if (!texts[0]) die('surah ' + s + ' has no ayah text after the basmala');
      }
    }
    model.surahs[s] = {
      basmala: surahBasmala,
      verses: texts.map((t, i) => ({ verse_key: `${s}:${i + 1}`, text_uthmani: t }))
    };
  }
  return { model, surahs, basmala };
}

/* ---------- serialise: one surah per line, so a diff stays per surah ---------- */
function serialise(model) {
  const head = {
    schema: model.schema,
    source: {
      name: model.source.name, project: model.source.project, version: model.source.version,
      license: model.source.license, copyright: model.source.copyright, url: model.source.url
    },
    basmala: model.basmala
  };
  const lines = ['{'];
  lines.push(' "schema": ' + JSON.stringify(head.schema) + ',');
  lines.push(' "source": ' + JSON.stringify(head.source) + ',');
  lines.push(' "basmala": ' + JSON.stringify(head.basmala) + ',');
  lines.push(' "surahs": {');
  const keys = Object.keys(model.surahs);
  keys.forEach((k, i) => {
    lines.push('  ' + JSON.stringify(k) + ': ' + JSON.stringify(model.surahs[k]) + (i < keys.length - 1 ? ',' : ''));
  });
  lines.push(' }');
  lines.push('}');
  return lines.join('\n') + '\n';
}

function reconstruct(model, surah, ayah) {
  const entry = model.surahs[surah];
  const verse = entry.verses[ayah - 1];
  if (!verse) return null;
  return (ayah === 1 && entry.basmala ? entry.basmala + ' ' : '') + verse.text_uthmani;
}

/* ---------- checks over a model ---------- */
function checks(model, surahs /* may be null: structural checks only */) {
  const problems = [];
  let ayahs = 0, words = 0, wordsNoBasmala = 0, chars = 0;
  for (let s = 1; s <= 114; s++) {
    const entry = model.surahs[s];
    if (s === 1 && entry.basmala) problems.push('surah 1 must not carry a separate basmala');
    if (s > 1 && s !== 9 && (!entry.basmala || letters(entry.basmala) !== letters(model.basmala))) problems.push('surah ' + s + ' basmala missing or different');
    if (s === 9 && entry.basmala) problems.push('surah 9 must not carry a basmala');
    if (surahs && entry.verses.length !== surahs.get(s).length) problems.push('surah ' + s + ' ayah count');
    entry.verses.forEach((v, i) => {
      const expectKey = `${s}:${i + 1}`;
      if (v.verse_key !== expectKey) problems.push('key ' + v.verse_key + ' != ' + expectKey);
      if (!v.text_uthmani || !v.text_uthmani.trim()) problems.push('empty ayah ' + v.verse_key);
      if (/[\n\r|]/.test(v.text_uthmani)) problems.push('control character in ' + v.verse_key);
      if (/[A-Za-z]/.test(v.text_uthmani)) problems.push('latin letters in ' + v.verse_key);
      if (v.text_uthmani !== v.text_uthmani.trim()) problems.push('outer whitespace in ' + v.verse_key);
      if (/\s{2,}/.test(v.text_uthmani)) problems.push('double space in ' + v.verse_key);
      ayahs++; chars += Array.from(v.text_uthmani).length;
      wordsNoBasmala += countWords(v.text_uthmani);
      words += countWords(v.text_uthmani) + (i === 0 && entry.basmala ? countWords(entry.basmala) : 0);
      // verbatim reconstruction against the source row, when the source is at hand
      if (surahs) {
        const src = surahs.get(s)[i];
        const rebuilt = (i === 0 && entry.basmala ? entry.basmala + ' ' : '') + v.text_uthmani;
        if (rebuilt !== src) problems.push('verbatim mismatch at ' + v.verse_key);
      }
    });
  }
  if (ayahs !== 6236) problems.push('ayah total ' + ayahs);
  return { problems, totals: { surahs: 114, ayahs, words, words_without_basmala: wordsNoBasmala, characters: chars } };
}

/* ---------- page map ---------- */
function pageCheck(SURAH_AYAHS) {
  const pagesPath = path.join(ROOT, 'quran', 'pages.json');
  const raw = fs.readFileSync(pagesPath);
  const pj = JSON.parse(raw.toString('utf8'));
  const problems = [];
  if (!Array.isArray(pj.starts) || pj.starts.length !== 604) problems.push('pages.json must hold 604 starts');
  const starts = pj.starts;
  if (starts[0][0] !== 1 || starts[0][1] !== 1) problems.push('page 1 must start at 1:1');
  const idx = (s, a) => { let n = 0; for (let i = 1; i < s; i++) n += SURAH_AYAHS[i]; return n + a; };
  let prev = 0;
  for (const [s, a] of starts) {
    const g = idx(s, a);
    if (g <= prev) problems.push('page starts not increasing at ' + s + ':' + a);
    prev = g;
  }
  if (prev > 6236) problems.push('page start beyond the last ayah');
  return { problems, sha256: sha256(raw), bytes: raw.length, count: starts.length, pages: pj };
}


/* ---------- modes ---------- */
async function main() {
  const args = process.argv.slice(2);
  const mode = args.includes('--check') ? 'check'
    : args.includes('--check-source') ? 'check-source'
      : args.includes('--offline') ? 'offline' : 'build';

  let buf = null;
  if (mode === 'check') {
    buf = fs.existsSync(CACHE) ? fs.readFileSync(CACHE) : null;   /* optional: offline check needs no source */
  } else if (mode === 'offline') {
    if (!fs.existsSync(CACHE)) die('no cached source at ' + CACHE + '; run the build once with network');
    buf = fs.readFileSync(CACHE);
  } else {
    try { buf = await download(); }
    catch (e) {
      if (mode === 'check-source') {
        console.log('::warning::could not reach Tanzil (' + e.message + '); source provenance not re-checked this run');
        process.exit(0);
      }
      if (fs.existsSync(CACHE)) { console.log('network failed (' + e.message + '), using the cached source'); buf = fs.readFileSync(CACHE); }
      else die('cannot download the source: ' + e.message);
    }
  }

  const parsed = buf ? parse(buf) : null;
  const built = parsed ? buildModel(parsed.rows) : null;
  const model = built ? built.model : null;
  const surahs = built ? built.surahs : null;
  const result = model ? checks(model, surahs) : null;
  if (result && result.problems.length) {
    console.error('model problems:\n - ' + result.problems.slice(0, 20).join('\n - '));
    process.exit(1);
  }
  const SURAH_AYAHS = surahs ? Object.fromEntries([...surahs].map(([k, v]) => [k, v.length])) : {};
  const pages = pageCheck(SURAH_AYAHS);
  if (pages.problems.length) { console.error('page map problems:\n - ' + pages.problems.join('\n - ')); process.exit(1); }

  if (mode === 'build' || mode === 'offline') {
    if (!model) die('no source text to build from');
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, buf);

    const bundleText = serialise(model);
    fs.writeFileSync(BUNDLE, bundleText);

    // NOTICE.txt: the source block verbatim, then our own provenance lines
    const notice = [
      ...parsed.notice,
      '',
      'This copy is bundled with the Quran Radio app from the Tanzil download above.',
      'Source: ' + SOURCE.url,
      'Project: https://tanzil.net/  ·  Licence text: https://tanzil.net/docs/text_license',
      'Generated by scripts/build-quran-text.mjs. The text itself is not edited by this project.'
    ].join('\n') + '\n';
    fs.writeFileSync(path.join(ROOT, 'NOTICE.txt'), notice);
    fs.writeFileSync(path.join(OUT_DIR, 'NOTICE.txt'), notice);

    const bundleBuf = fs.readFileSync(BUNDLE);
    const manifest = {
      schema: 'quran-text-manifest/1',
      bundle: { file: 'uthmani.json', bytes: bundleBuf.length, sha256: sha256(bundleBuf) },
      source: {
        name: SOURCE.name, project: SOURCE.project, version: SOURCE.version,
        license: SOURCE.license, copyright: SOURCE.copyright, url: SOURCE.url,
        reference: SOURCE.reference, options: SOURCE.options,
        bytes: buf.length, sha256: sha256(buf)
      },
      totals: result.totals,
      basmala_surahs: Object.values(model.surahs).filter(s => s.basmala).length,
      surahs: Object.keys(model.surahs).map(k => {
        const entry = model.surahs[k];
        const json = JSON.stringify(entry);
        return { surah: Number(k), ayahs: entry.verses.length, bytes: Buffer.byteLength(json), sha256: sha256(Buffer.from(json)) };
      }),
      pages: { file: '../pages.json', count: pages.count, bytes: pages.bytes, sha256: pages.sha256 }
    };
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
    console.log('built ' + path.relative(ROOT, BUNDLE) + ' (' + bundleBuf.length + ' bytes) and manifest');
    console.log('ayahs ' + result.totals.ayahs + ' · words ' + result.totals.words + ' · surahs 114 · basmala surahs ' + manifest.basmala_surahs);
    console.log('source sha256 ' + manifest.source.sha256);
    console.log('bundle sha256 ' + manifest.bundle.sha256);
    return;
  }

  // ---- check modes ----
  const problems = [];
  if (!fs.existsSync(BUNDLE)) die('no bundle at ' + BUNDLE);
  if (!fs.existsSync(MANIFEST)) die('no manifest at ' + MANIFEST);
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const bundleBuf = fs.readFileSync(BUNDLE);
  const bundle = JSON.parse(bundleBuf.toString('utf8'));

  if (sha256(bundleBuf) !== manifest.bundle.sha256) problems.push('bundle sha256 does not match the manifest');
  if (bundleBuf.length !== manifest.bundle.bytes) problems.push('bundle size does not match the manifest');
  if (bundle.schema !== 'quran-text-bundle/1') problems.push('bundle schema');
  if (manifest.source.version !== '1.1') problems.push('unexpected source version ' + manifest.source.version);
  if (buf) {
    if (manifest.source.sha256 !== sha256(buf)) problems.push('source sha256 differs from the manifest');
    const rebuiltText = serialise(model);
    if (rebuiltText !== bundleBuf.toString('utf8')) problems.push('bundle content differs from a fresh build of the source');
  }

  // per-surah hashes
  for (const row of manifest.surahs) {
    const entry = bundle.surahs[String(row.surah)];
    if (!entry) { problems.push('missing surah ' + row.surah); continue; }
    const json = JSON.stringify(entry);
    if (sha256(Buffer.from(json)) !== row.sha256) problems.push('surah ' + row.surah + ' sha256');
    if (Buffer.byteLength(json) !== row.bytes) problems.push('surah ' + row.surah + ' size');
    if (entry.verses.length !== row.ayahs) problems.push('surah ' + row.surah + ' ayah count');
  }
  // totals
  const totals = checks(bundle, null).totals;
  for (const k of ['ayahs', 'words', 'words_without_basmala', 'characters', 'surahs']) {
    if (totals[k] !== manifest.totals[k]) problems.push('total ' + k + ' is ' + totals[k] + ', manifest says ' + manifest.totals[k]);
  }
  if (pages.sha256 !== manifest.pages.sha256) problems.push('pages.json sha256 differs from the manifest');
  if (pages.count !== 604) problems.push('page count');

  if (problems.length) {
    console.error('CHECK FAILED:\n - ' + problems.slice(0, 20).join('\n - '));
    process.exit(1);
  }
  console.log('bundle ok: ' + totals.ayahs + ' ayahs, ' + totals.words + ' words, 114 surahs, ' + manifest.basmala_surahs + ' basmalas');
  console.log('bundle sha256 ' + manifest.bundle.sha256 + ' (' + bundleBuf.length + ' bytes)');
  if (buf) console.log('source sha256 ' + manifest.source.sha256 + ' — matches the pinned Tanzil file');
  console.log('mode ' + mode + ': ' + (buf ? (mode === 'check-source' ? 'source re-downloaded, bundle rebuilt and identical' : 'bundle checked against the cached source')
    : 'bundle integrity only (no source at hand; run --check-source to re-download it)'));
}

main().catch(e => { console.error('FAILED: ' + e.message); process.exit(1); });
