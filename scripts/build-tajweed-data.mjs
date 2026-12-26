/* يولّد tajweed-data.js: نص أمثلة التجويد مأخوذ حرفيًا من quran-uthmani.json
   (نص مصحف المدينة، رواية حفص عن عاصم) — مفيش نص مكتوب بإيد هنا.
   كل مثال بيتحقق: لازم الكلمة المطلوبة تكون موجودة في الآية نفسها، وإلا السكربت يفشل.
   التشغيل: node scripts/build-tajweed-data.mjs */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const QURAN = JSON.parse(fs.readFileSync(path.join(root, "quran-uthmani.json"), "utf8"));
const SURAHS = JSON.parse(fs.readFileSync(path.join(root, "quran", "surahs.json"), "utf8"));
const nameOf = new Map(SURAHS.map((s) => [s.number, s.name]));

/* الحكم | السورة | الآية | الكلمة (بإملاء عادي، والمطابقة بتتجاهل التشكيل) */
const EXAMPLES = [
  ["mad-tab",            2,  30, "قَالَ",              "مد طبيعي"],
  ["mad-mottasil",      63,  11, "جَاءَ",              "مد متصل"],
  ["mad-monfasil",       2,   4, "بِمَا أُنزِلَ",        "مد منفصل"],
  ["mad-lazim",          1,   7, "الضَّالِّينَ",          "مد لازم"],
  ["mad-ared",           1,   5, "نَسْتَعِينُ",          "مد عارض للسكون"],
  ["ghunna-noon",        2,   6, "إِنَّ",               "غنة النون المشددة"],
  ["ghunna-meem",        2,  29, "ثُمَّ",               "غنة الميم المشددة"],
  ["izhar",              2,  62, "مَنْ آمَنَ",           "إظهار حلقي"],
  ["idgham-bighunna",   99,   7, "فَمَن يَعْمَلْ",       "إدغام بغنة"],
  ["idgham-bilaghunna",  2,   5, "مِّن رَّبِّهِمْ",        "إدغام بغير غنة"],
  ["iqlab",              2,  27, "مِن بَعْدِ",           "إقلاب"],
  ["ikhfa",              3, 160, "يَنصُرْكُمُ",          "إخفاء حقيقي"],
  ["ikhfa-shafawi",    105,   4, "تَرْمِيهِم بِحِجَارَةٍ", "إخفاء شفوي"],
  ["qalqala-sughra",   112,   3, "يَلِدْ",              "قلقلة صغرى"],
  ["qalqala-kubra",    112,   1, "أَحَدٌ",              "قلقلة كبرى"],
];

/* التشكيل وعلامات الوقف بتتشال، والهمزة المفردة بتتشال، والألف بتتوحّد —
   والمطابقة بترجع لمكان الحروف الأصلية عشان التلوين يقع على النص الصح. */
const SKIP = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u0653-\u0655\u06e5\u06e6\u06df\u06e2\u06e7\u06e8\ufeff]/;
const WAQF = new Set([" "].concat(Array.from({ length: 0x18 }, (_, i) => String.fromCharCode(0x6d6 + i))));

function collapse(text) {
  const chars = [];
  const at = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (SKIP.test(ch)) continue;
    let c = ch;
    if ("آأإٱ".includes(ch)) c = "ا";
    else if (ch === "ى") c = "ي";
    else if (ch === "ة") c = "ه";
    else if (ch === "ؤ") c = "و";
    else if (ch === "ئ") c = "ي";
    else if (ch === "ء") continue;
    else if (!(ch === " " || (ch >= "\u0621" && ch <= "\u064a"))) continue;
    chars.push(c);
    at.push(i);
  }
  return { flat: chars.join(""), at };
}
const flat = (s) => collapse(s).flat;
const BASMALA = flat("بسم الله الرحمن الرحيم");

function ayahText(surah, ayah) {
  const surahObj = QURAN.surahs.find((s) => s.n === surah);
  if (!surahObj) throw new Error("سورة غير موجودة: " + surah);
  const row = surahObj.ayahs.find((a) => a[0] === ayah);
  if (!row) throw new Error("آية غير موجودة: " + surah + ":" + ayah);
  return row[2];
}

/* البسملة متخزّنة جوّه أول آية في كل سورة ما عدا الفاتحة — بتتشال */
function stripBasmala(text, surah, ayah) {
  if (surah === 1 || ayah !== 1) return text;
  if (!flat(text).startsWith(BASMALA)) return text;
  let cut = 0;
  for (let i = 1; i <= text.length; i++) {
    if (collapse(text.slice(0, i)).at.length > BASMALA.length) { cut = i; break; }
  }
  return text.slice(cut).replace(/^\s+/, "");
}

/* آيات التطبيق العملي: بتتحفظ كاملة عشان تتعرض في الدرس وتفتح في المصحف */
const APPLY = [[112, 1], [112, 2], [112, 3], [112, 4]];

const out = {};
const ayat = {};
for (const [surah, ayah] of APPLY) {
  const text = stripBasmala(ayahText(surah, ayah), surah, ayah);
  ayat[surah + ":" + ayah] = { s: surah, a: ayah, name: nameOf.get(surah) || "", text };
  console.log("• تطبيق", surah + ":" + ayah, "→", text);
}
for (const [id, surah, ayah, needle, label] of EXAMPLES) {
  const text = stripBasmala(ayahText(surah, ayah), surah, ayah);
  const { flat: hay, at } = collapse(text);
  const want = flat(needle);
  const pos = hay.indexOf(want);
  if (pos < 0) throw new Error("الكلمة مش موجودة في الآية: " + id + " → " + surah + ":" + ayah + " (" + needle + ")");
  let start = at[pos];
  let end = at[pos + want.length - 1] + 1;
  while (end < text.length && !WAQF.has(text[end])) end++;
  out[id] = { s: surah, a: ayah, name: nameOf.get(surah) || "", label, text, start, end };
  console.log("✓", id, surah + ":" + ayah, "→", text.slice(start, end));
}

const header = `/* أمثلة التجويد — النص القرآني مأخوذ حرفيًا من quran-uthmani.json في المستودع
   (نص مصحف المدينة، رواية حفص عن عاصم). متولّد من scripts/build-tajweed-data.mjs — متعدّلوش بإيد.
   start/end = موضع الكلمة اللي عليها الحكم جوّه الآية. */
`;
fs.writeFileSync(path.join(root, "tajweed-data.js"),
  header + "window.QRTJ = " + JSON.stringify(out, null, 1) + ";\n" +
  "window.QRTJ_AYAT = " + JSON.stringify(ayat, null, 1) + ";\n");
console.log("كتبنا tajweed-data.js —", Object.keys(out).length, "مثال");
