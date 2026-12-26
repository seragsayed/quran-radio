/* ============================================================================
   radar.js — "رادار التلاوة" لتطبيق إذاعة القرآن الكريم
   يسمع ٢٠ ثانية من بث مباشر، يفرّغها بنموذج Quran ASR داخل الصفحة (مجانًا،
   بدون سيرفر ولا مفاتيح)، ويطابقها مع الـ٦٢٣٦ آية. يرجّع إما آية بثقة عالية
   أو حالة صريحة "مفيش تلاوة".
   ============================================================================ */

export const RADAR_DEFAULTS = {
  modelId: "nael239/tasme3-whisper-base-ar-quran-web",
  dtype: "q8",
  // نسخة transformers.js مثبّتة — نفس الإصدار اللي اتجرّب عليه
  transformersUrl: "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js",
  corpusUrl: "./quran-uthmani.json",
  captureSeconds: 30,
  sampleRate: 16000,
  // "wasm" هو الافتراضي: بيشتغل على كل المتصفحات من غير COOP/COEP.
  // سيبها "auto" لو عايزه يجرّب WebGPU الأول (أسرع على الأجهزة اللي بتدعمه).
  device: "wasm",
  appUrl: "https://seragsayed.github.io/quran-radio/",

  /* ---------------- بوابات القبول (اتظبطت على قياسات حقيقية) ----------------
     في ٤ تسجيلات تلاوة حقيقية من الراديو: F1 للآية الصح = ٠٫٧٥ – ٠٫٨١
     والوصيف التاني بعيد بفارق ٠٫٢١ – ٠٫٤٤.
     في مقطع كلام مذيع (مش تلاوة): أعلى نتيجة كانت ٠٫٤٠ — فلازم نرفضها.
     minF1: أقل درجة تطابق مقبولة (F1 بين كلمات النص والآية).
     minMargin: أقل فارق بين الأولى والتانية، وإلا يبقى فيه لبس ومش هنخمّن.
     minTokens: أقل عدد كلمات في النص المفرَّغ قبل ما نحاول أصلًا.        */
  minF1: 0.55,
  minMargin: 0.12,
  minTokens: 4,
};

/* ------------------------------ نصوص عربية ------------------------------ */
const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const NON_ARABIC = /[^\u0621-\u064A]+/g;

export function normalizeArabic(input) {
  let s = String(input || "").replace(/\uFEFF/g, "");
  s = s.replace(DIACRITICS, "");
  s = s.replace(/[آأإٱ]/g, "ا");
  s = s.replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "");
  s = s.replace(NON_ARABIC, " ");
  return s.trim().replace(/\s+/g, " ");
}

const BASMALA = normalizeArabic("بسم الله الرحمن الرحيم");
const ISTIADHA = [
  normalizeArabic("اعوذ بالله من الشيطان الرجيم"),
  normalizeArabic("اعوذ بالله السميع العليم من الشيطان الرجيم"),
  normalizeArabic("استعذ بالله من الشيطان الرجيم"),
];

/** يشيل البسملة والاستعاذة من نص المفرَّغ — من غيرهم بيجيبوا نتايج غلط
 *  (١:١ و ٢٧:٣٠ و ١٦:٩٨) لأنهم جزء من آيات تانية. */
export function stripOpeners(text) {
  let t = " " + normalizeArabic(text) + " ";
  for (const p of ISTIADHA) t = t.split(" " + p + " ").join(" ");
  t = t.split(" " + BASMALA + " ").join(" ");
  if (t.trim().startsWith(BASMALA + " ")) t = t.slice(BASMALA.length + 1);
  return t.trim().replace(/\s+/g, " ");
}

const tokensOf = (s) => s.split(" ").filter(Boolean);

/* --------------------------- تشابه الكلمات --------------------------- */
function levenshtein(a, b) {
  const n = a.length, m = b.length;
  if (!n) return m;
  if (!m) return n;
  let prev = new Array(m + 1);
  for (let j = 0; j <= m; j++) prev[j] = j;
  for (let i = 1; i <= n; i++) {
    const cur = [i];
    for (let j = 1; j <= m; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[m];
}

function makeSim() {
  const cache = new Map();
  return (a, b) => {
    if (a === b) return 1;
    const k = a + "\u0001" + b;
    let v = cache.get(k);
    if (v === undefined) {
      v = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
      cache.set(k, v);
    }
    return v;
  };
}

/** أطول تسلسل مشترك بين كلمتين مع اعتبار التشابه ≥ ٠٫٧٥ مطابقة */
function lcsFuzzy(A, B, sim, threshold = 0.75) {
  const n = A.length, m = B.length;
  if (!n || !m) return 0;
  let prev = new Uint16Array(m + 1);
  for (let i = 1; i <= n; i++) {
    const cur = new Uint16Array(m + 1);
    const ai = A[i - 1];
    for (let j = 1; j <= m; j++) {
      cur[j] = sim(ai, B[j - 1]) >= threshold ? prev[j - 1] + 1 : (prev[j] >= cur[j - 1] ? prev[j] : cur[j - 1]);
    }
    prev = cur;
  }
  return prev[m];
}

/* --------------------------- فهرسة 4-grams --------------------------- */
function hash4(str, out) {
  const s = str.replace(/ /g, "");
  let k = 0;
  for (let i = 0; i + 4 <= s.length; i++) {
    let h = 2166136261;
    for (let j = 0; j < 4; j++) {
      h ^= s.charCodeAt(i + j);
      h = Math.imul(h, 16777619);
    }
    out[k++] = h >>> 0;
  }
  out.sort();
  return k;
}

function intersectCount(sortedA, sortedB) {
  let i = 0, j = 0, c = 0;
  while (i < sortedA.length && j < sortedB.length) {
    const a = sortedA[i], b = sortedB[j];
    if (a === b) { c++; i++; j++; }
    else if (a < b) i++;
    else j++;
  }
  return c;
}

/* ------------------------------ الكوربوس ------------------------------ */
/**
 * ملف الآيات: { "surahs": [ { "n":1, "name":"سُورَةُ الفَاتِحَةِ",
 *   "ayahs": [[رقم الآية, رقم الصفحة, النص], ...] } ] }
 */
export async function loadCorpus(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("تعذّر تحميل ملف الآيات: " + res.status);
  const total = Number(res.headers.get("content-length") || 0);
  let text;
  if (onProgress && total && res.body && res.body.getReader) {
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress(Math.min(1, got / total));
    }
    const buf = new Uint8Array(got);
    let off = 0;
    for (const c of chunks) { buf.set(c, off); off += c.length; }
    text = new TextDecoder("utf-8").decode(buf);
  } else {
    text = await res.text();
  }
  return buildIndex(JSON.parse(text));
}

export function buildIndex(raw) {
  const ayahs = [];       // { s, a, page, text, norm }
  const windows = [];     // { s, i0, i1, hashes }
  const surahs = raw.surahs.map((su) => ({ n: su.n, name: su.name, count: su.ayahs.length }));

  for (const su of raw.surahs) {
    const base = ayahs.length;
    for (const [a, page, text] of su.ayahs) {
      let norm = normalizeArabic(text);
      if (a === 1 && su.n !== 1 && norm.startsWith(BASMALA)) norm = norm.slice(BASMALA.length).trim();
      ayahs.push({ s: su.n, a, page, text, norm });
    }
    const count = su.ayahs.length;
    for (let i = 0; i < count; i++) {
      for (let L = 1; L <= 3; L++) {
        if (i + L > count) continue;
        let joined = "";
        for (let k = 0; k < L; k++) joined += (k ? " " : "") + ayahs[base + i + k].norm;
        if (!joined) continue;
        const buf = new Uint32Array(Math.max(0, joined.replace(/ /g, "").length - 3));
        const len = hash4(joined, buf);
        windows.push({ s: su.n, i0: i, i1: i + L - 1, base: base + i, hashes: buf.subarray(0, len) });
      }
    }
  }
  return { ayahs, windows, surahs };
}

/* --------------------------- المطابقة --------------------------- */
/**
 * يرجّع أعلى ٣ مواضع + قرار القبول.
 * status: "match" أو "none"
 */
export function matchTranscript(transcript, index, cfg = RADAR_DEFAULTS) {
  const cleaned = stripOpeners(transcript);
  const T = tokensOf(cleaned);
  const empty = { status: "none", reason: "empty", top: [], transcript };

  if (T.length < cfg.minTokens) {
    return { ...empty, reason: T.length ? "too_short" : "empty" };
  }

  const buf = new Uint32Array(Math.max(0, cleaned.replace(/ /g, "").length - 3));
  const len = hash4(cleaned, buf);
  const GT = buf.subarray(0, len);

  // فلترة سريعة بـ 4-grams، وبعدين محاذاة كلمات على أفضل ٣٠٠ مرشح
  const pre = [];
  for (const w of index.windows) {
    const c = intersectCount(GT, w.hashes);
    if (c >= 3) pre.push([c, w]);
  }
  pre.sort((x, y) => y[0] - x[0]);

  const sim = makeSim();
  const scored = [];
  for (const [, w] of pre.slice(0, 300)) {
    const parts = [];
    for (let k = w.i0; k <= w.i1; k++) parts.push(index.ayahs[w.base + (k - w.i0)].norm);
    const W = tokensOf(parts.join(" "));
    if (!W.length) continue;
    const m = lcsFuzzy(T, W, sim);
    if (m < 2) continue;
    const prec = m / T.length;
    const rec = m / W.length;
    scored.push({ s: w.s, a0: w.i0 + 1, a1: w.i1 + 1, f1: (2 * prec * rec) / (prec + rec), prec, rec, matched: m });
  }
  scored.sort((x, y) => y.f1 - x.f1);

  // نشيل التكرار: أي موضع متداخل مع واحد أعلى منه بيتشال
  const picked = [];
  for (const c of scored) {
    if (picked.some((p) => p.s === c.s && !(c.a1 < p.a0 || c.a0 > p.a1))) continue;
    picked.push(c);
    if (picked.length === 3) break;
  }
  if (!picked.length) return { ...empty, reason: "no_match" };

  const top = picked.map((c) => {
    const first = index.ayahs.find((x) => x.s === c.s && x.a === c.a0);
    const surah = index.surahs.find((x) => x.n === c.s);
    const text = index.ayahs
      .filter((x) => x.s === c.s && x.a >= c.a0 && x.a <= c.a1)
      .map((x) => x.text)
      .join(" ");
    return {
      surah: c.s,
      surahName: surah ? surah.name : "",
      ayah: c.a0,
      ayahTo: c.a1,
      page: first ? first.page : 1,
      text,
      f1: +c.f1.toFixed(3),
      precision: +c.prec.toFixed(3),
      recall: +c.rec.toFixed(3),
      matchedTokens: c.matched,
    };
  });

  const best = top[0];
  const second = top[1] ? top[1].f1 : 0;
  const margin = +(best.f1 - second).toFixed(3);
  const accepted = best.f1 >= cfg.minF1 && margin >= cfg.minMargin && best.matchedTokens >= cfg.minTokens;

  return {
    status: accepted ? "match" : "none",
    reason: accepted ? "ok" : best.f1 < cfg.minF1 ? "low_confidence" : "ambiguous",
    confidence: best.f1,
    margin,
    result: accepted ? best : null,
    top,
    transcript: cleaned,
  };
}

/* --------------------------- تحميل النموذج --------------------------- */
/**
 * ينزّل النموذج (≈١٠٥ ميجا) أول مرة ويخزّنه في كاش المتصفح.
 * onProgress({phase, percent, loaded, total})
 */
export async function loadEngine(cfg = RADAR_DEFAULTS, onProgress = () => {}) {
  const mod = await import(/* @vite-ignore */ cfg.transformersUrl);
  const { pipeline, env } = mod;
  if (env) {
    env.allowLocalModels = false;
    // الكاش الافتراضي بيرمي QuotaExceededError على ملفات الـ wasm في بعض
    // المتصفحات، فبنعتمد على كاش HTTP بتاع المتصفح نفسه.
    if (env.useBrowserCache !== undefined) env.useBrowserCache = false;
    if (env.backends && env.backends.onnx && env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1;
  }
  const files = new Map();
  const progress_callback = (p) => {
    if (!p || !p.file) return;
    if (p.status === "progress" && p.total) files.set(p.file, { loaded: p.loaded || 0, total: p.total });
    let loaded = 0, total = 0;
    for (const v of files.values()) { loaded += v.loaded; total += v.total; }
    if (total) onProgress({ phase: "download", percent: Math.min(100, (loaded / total) * 100), loaded, total, file: p.file });
  };
  const device = cfg.device === "auto" ? (typeof navigator !== "undefined" && navigator.gpu ? "webgpu" : "wasm") : cfg.device;
  let asr;
  try {
    asr = await pipeline("automatic-speech-recognition", cfg.modelId, { dtype: cfg.dtype, device, progress_callback });
  } catch (err) {
    if (device !== "wasm") asr = await pipeline("automatic-speech-recognition", cfg.modelId, { dtype: cfg.dtype, device: "wasm", progress_callback });
    else throw err;
  }
  onProgress({ phase: "ready", percent: 100 });
  return asr;
}

/* --------------------------- تسجيل من البث --------------------------- */
function resample(input, from, to) {
  if (from === to) return input;
  const ratio = to / from;
  const out = new Float32Array(Math.round(input.length * ratio));
  for (let i = 0; i < out.length; i++) {
    const pos = i / ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(input.length - 1, i0 + 1);
    const f = pos - i0;
    out[i] = input[i0] * (1 - f) + input[i1] * f;
  }
  return out;
}

/**
 * يسجّل من عنصر <audio> شغّال (بث مباشر) لمدة seconds ثانية.
 * العنصر لازم يكون crossOrigin="anonymous" (كل بثوث التطبيق بتسمح بذلك).
 * onLevel(0..1) بيتنادى ~٢٠ مرة في الثانية لعمل مؤشر المستوى.
 */
const sessions = new WeakMap();

/** جلسة صوت واحدة لكل عنصر <audio>: createMediaElementSource بتشتغل مرة واحدة
 *  بس للعنصر، فبنعملها مرة ونعيد استخدامها في كل ضغطة. */
function sessionFor(el, sampleRate) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error("المتصفح ما بيدعمش Web Audio");
  let s = sessions.get(el);
  if (s && s.ctx.state !== "closed") return s;
  let ctx;
  try { ctx = new AC({ sampleRate }); } catch (e) { ctx = new AC(); }
  const src = ctx.createMediaElementSource(el);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  const mute = ctx.createGain();
  mute.gain.value = 0.0001;
  const processor = ctx.createScriptProcessor(4096, 1, 1);
  src.connect(analyser);
  analyser.connect(ctx.destination);      // يسمع البث أثناء التسجيل
  src.connect(processor);
  processor.connect(mute);
  mute.connect(ctx.destination);          // لازم يتوصل عشان المعالج يشتغل
  s = { ctx, src, analyser, processor, mute };
  sessions.set(el, s);
  return s;
}

/**
 * يسجّل من عنصر <audio> شغّال (بث مباشر) لمدة seconds ثانية.
 * العنصر لازم يكون crossOrigin="anonymous" (بثوث التطبيق كلها بتسمح بذلك).
 * onLevel(0..1) بيتنادى ~٢٠ مرة في الثانية لمؤشر المستوى.
 */
export async function captureFromElement(el, { seconds = 20, onLevel, sampleRate = 16000 } = {}) {
  if (!el) throw new Error("مفيش عنصر صوت");
  const { ctx, analyser, processor } = sessionFor(el, sampleRate);
  el.crossOrigin = "anonymous";
  if (ctx.state === "suspended") await ctx.resume();

  const chunks = [];
  let frames = 0;
  const levels = new Uint8Array(analyser.frequencyBinCount);
  let levelTimer = null;
  if (onLevel) {
    levelTimer = setInterval(() => {
      analyser.getByteFrequencyData(levels);
      let sum = 0;
      for (let i = 0; i < levels.length; i++) sum += levels[i];
      onLevel(Math.min(1, sum / levels.length / 90));
    }, 50);
  }

  const done = new Promise((resolve) => {
    processor.onaudioprocess = (ev) => {
      const ch = ev.inputBuffer.getChannelData(0);
      chunks.push(new Float32Array(ch));
      frames += ch.length;
      if (frames >= seconds * ctx.sampleRate) resolve();
    };
  });

  try { await done; }
  finally {
    processor.onaudioprocess = null;
    if (levelTimer) clearInterval(levelTimer);
  }

  const merged = new Float32Array(frames);
  let off = 0;
  for (const c of chunks) { merged.set(c, off); off += c.length; }
  const audio = ctx.sampleRate === sampleRate ? merged : resample(merged, ctx.sampleRate, sampleRate);
  return { audio, sampleRate, duration: frames / ctx.sampleRate };
}

/* --------------------------- التفريغ --------------------------- */
export async function transcribe(asr, audio, cfg = RADAR_DEFAULTS) {
  const t0 = performance.now();
  const out = await asr(audio, { language: "ar", task: "transcribe", chunk_length_s: 30, stride_length_s: 5 });
  return { text: (out && out.text) || "", ms: Math.round(performance.now() - t0) };
}

/* --------------------------- الواجهة الكاملة --------------------------- */
export async function createRadar(cfg = {}) {
  const config = { ...RADAR_DEFAULTS, ...cfg };
  let index = null, asr = null;

  return {
    config,
    async prepare(onProgress = () => {}) {
      if (!index) {
        onProgress({ phase: "corpus", percent: 0 });
        index = await loadCorpus(config.corpusUrl, (p) => onProgress({ phase: "corpus", percent: p * 100 }));
      }
      if (!asr) {
        asr = await loadEngine(config, (p) => {
          if (p.phase === "download") onProgress({ phase: "model", percent: p.percent, loaded: p.loaded, total: p.total });
          else onProgress({ phase: "model_ready", percent: 100 });
        });
      }
      return true;
    },
    async listen(el, { seconds = config.captureSeconds, onLevel } = {}) {
      const { audio, sampleRate } = await captureFromElement(el, { seconds, onLevel, sampleRate: config.sampleRate });
      return this.fromAudio(audio, sampleRate);
    },
    async fromAudio(audio, sampleRate = config.sampleRate) {
      if (!asr || !index) throw new Error("لازم prepare() الأول");
      const { text, ms } = await transcribe(asr, audio, config);
      const verdict = matchTranscript(text, index, config);
      return { ...verdict, asrMs: ms, audioSeconds: +(audio.length / sampleRate).toFixed(1) };
    },
    match: (text) => matchTranscript(text, index, config),
  };
}

/* --------------------------- مساعدات عرض --------------------------- */
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
export const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);
export const mushafLink = (page, cfg = RADAR_DEFAULTS) => `${cfg.appUrl}#quran`;
