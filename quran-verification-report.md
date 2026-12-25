# Quran text verification — Serag Quran Radio (mushaf mode, 604 pages)

Generated: 2026-12-25 00:34:32 UTC

- App: https://seragsayed.github.io/quran-radio/ (mushaf / page mode)
- Repo: seragsayed/quran-radio, commit `12ba1e4e9814f6c6d74c35905c826fe508f082f6`
- Verified assets: the deployed `app.js` (sha256 `651305ef…aac7d43`) and `quran/pages.json` (sha256 `a118a98b…8637ada`) are byte-identical to the repo files checked here.

## الخلاصة (Arabic summary)

اتفحص المصحف كله، ٦٠٤ صفحة و٦٢٣٦ آية و٧٧٤٣٣ كلمة، كلمة بكلمة وحرف بحرف. النص اللي التطبيق بيعرضه مطابق تماماً لملف نص تنزيل العثماني (إصدار ١.١) اللي اتنزّل من tanzil.net النهاردة: ٦١٢٦ آية متطابقة حرف بحرف و١١٠ آية الفرق بينها مسافة واحدة في أول النص من جهة الـ API. مفيش ولا حرف ناقص أو زيادة أو متبدل، ولا ترتيب كلمات اتغير، ولا آية ضاعت أو اتكررت في أي صفحة. الفروق الوحيدة اللي ظهرت كانت بين التطبيق ونسخة أقدم من نفس النص عند alquran.cloud (كلمتين في ١٢:٣٩ و١٢:٤١، وتقسيم «بعدما» في ثلاث آيات)، واتأكد إن ملف تنزيل الأصلي متوافق مع التطبيق. صفحة ٢٤٠ اتشاف شكلها كمان مش بس نصها.

## Verdict

**Clean.** All 604 pages, 6,236 ayahs and 77,433 words were compared word by word against two independent digital sources of the Uthmani text, and the text the app actually renders was extracted from the live page and compared separately. No letter is added, missing or substituted anywhere; no word is dropped, duplicated or reordered; no page starts or ends on the wrong ayah; all 112 basmalas and all 114 surah cartouches are correct.

Against the pinned Tanzil file itself (tanzil.net, Uthmani v1.1, downloaded 2026-12-25, sha256 `7f30c647…82a7f326`) the app is not merely clean, it is the same text: 6,126 of 6,236 ayahs byte-for-byte identical including every diacritic, and the other 110 differing by exactly one character, a leading space in quran.com's API string that HTML collapses.

Against the copy of the same Tanzil edition that alquran.cloud serves, two verses differ in one carrier glyph (12:39 and 12:41) and three in word segmentation only (2:181, 8:6, 13:37). Both are explained below with the evidence; they belong to that copy, not to Tanzil, and not to the app.

> **Correction, 2026-12-25 02:35.** The first version of this report attributed those five differences to Tanzil itself. They are differences against alquran.cloud's copy. The pinned Tanzil v1.1 file downloaded directly from tanzil.net was compared afterwards and matches the app on all 6,236 ayahs.

## Numbers

| Measure | Count |
| --- | --- |
| Pages verified | 604 |
| Ayahs verified | 6,236 |
| Words rendered (app) | 77,433 |
| Words, quran.com text | 77,433 |
| Words, Tanzil text | 77,430 |
| Pages where all three word counts agree | 601 / 604 (the other 3 are the بعدما split below) |
| Pages with any difference | 4 (page 240 carrier glyph; pages 27, 177, 254 segmentation) |
| Ayahs identical to quran.com text | 6,236 / 6,236 |
| Ayahs byte-identical to the pinned Tanzil v1.1 file | 6,126 / 6,236 |
| Ayahs differing from the pinned Tanzil file by one leading space only | 110 / 6,236 |
| Ayahs identical to the pinned Tanzil file at letter level | 6,236 / 6,236 |
| Ayahs identical to the alquran.cloud copy, letter level | 6,234 / 6,236 |
| Ayahs identical to the alquran.cloud copy including all diacritics | 2,717 / 6,236 |
| Basmalas rendered and verified | 112 (every surah except 1 and 9, never doubled) |
| Surah cartouches rendered and verified | 114 |
| Ayah medallion numbers checked | 6,236 |
| Page-division mismatches (pages.json vs quran.com page map) | 0 |

## Sources and editions

| # | URL | Edition / field | Used for |
| --- | --- | --- | --- |
| 1 | `https://api.alquran.cloud/v1/page/{1..604}/quran-uthmani` | edition `quran-uthmani` (Tanzil Uthmani text) | reference text, page by page |
| 2 | `https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number={1..114}` | `text_uthmani` — exactly the endpoint the app fetches at runtime | second reference, and the text the app renders |
| 3 | `https://api.quran.com/api/v4/verses/by_page/{1..604}?fields=text_uthmani` | `text_uthmani` grouped by page | independent page division |
| 4 | `https://api.quran.com/api/v4/quran/verses/qpc_hafs?chapter_number={1..114}` | KFGQPC QPC Hafs — the digital text built for the printed Madinah mushaf | third reference |
| 5 | `https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=txt-2&marks=true&sajdah=true&rub=true&alef=true&tatweel=true&agree=true` | Tanzil Quran Text (Uthmani, Version 1.1), downloaded 2026-12-25, sha256 `7f30c647331a61100ebf24a80507dc0fcdd9f2df97f1312b5b2dfcb982a7f326` | the text as the publisher distributes it; the decisive comparison |

Additional editions fetched for the 12:39 / 12:41 question: `https://api.alquran.cloud/v1/ayah/12:39/{edition}` with `quran-uthmani-min`, `quran-unicode` (Khaled Hosny), `quran-uthmani-quran-academy`, and `https://api.quran.com/api/v4/verses/by_key/12:39?fields=text_uthmani,text_uthmani_simple,text_imlaei`.

Both reference 1 and reference 2 are independent digital renditions of the Uthmani rasm of the Madinah mushaf (King Fahd Complex). They are served by different organisations from different data sets, so agreement between them is meaningful.

## Method

### 1. Page division
The app does not store page boundaries by hand: it loads `quran/pages.json` (604 start positions, taken from the alquran.cloud metadata) and slices the surah text by ayah index. Each of the 604 pages was compared as a set and as an ordered list against the page map returned by quran.com (`verses/by_page/{n}`) and against the alquran.cloud page endpoint. **0 mismatches**: every page begins and ends on the same ayah in all three.

### 2. Ayah text, word by word
For each page, each ayah was compared across the two references:

- **Letters** — every combining mark removed, whitespace removed, so any added, missing, substituted or reordered letter shows up. Result: 6,234 of 6,236 ayahs identical; the two exceptions are the carrier glyph at 12:39 and 12:41.
- **Words** — the letter-level form split on spaces, so any dropped, duplicated or reordered word shows up, and word counts per ayah per source. Result: 3 word-count differences, all of them `بعدما` vs `بعد ما`.
- **Full diacritics** — after normalising only encoding conventions (see below), 2,717 ayahs are byte-identical. The rest differ only in recitation marks, pause signs and the iqlab marker, which the two editions draw differently: Tanzil uses U+06ED SMALL LOW MEEM 4,807 times, the quran.com text uses U+06E2 SMALL HIGH MEEM ISOLATED FORM 510 times. These are presentation marks, not letters.

Normalisation was applied **only** to encoding conventions that denote the same glyph, and each rule was checked against character frequencies in both corpora:

- U+0640 TATWEEL removed. quran.com uses it as the carrier for the superscript alef (`مَـٰن`), Tanzil does not (`مَٰن`).
- TATWEEL + U+0654 HAMZA ABOVE → U+0621 HAMZA. quran.com encodes a hamza on the line that way (`ٱلْـَٔاخِرَةِ`); Tanzil writes `ٱلْءَاخِرَةِ`.
- U+06E7 SMALL HIGH YEH → U+06E6 SMALL YEH. Counts match exactly after mapping (995 = 957 + 38).
- U+06DD (end of ayah), U+06DE (rub el hizb), U+06E9 (sajdah sign) removed as layout symbols; whitespace collapsed.

**Never normalised:** any base letter, any hamza form, alef vs alef wasla, alef maksura vs yeh, word order, or word boundaries. A pass never depended on a folding step; the alef-folding comparison appears only as a diagnostic.

### 3. What the app actually renders
The deployed page was loaded in headless Chrome and driven through all 604 pages using the app's own `renderPage()` from the deployed `app.js`, with a single appended line exposing that function (no rendering code was modified; the instrumented copy is byte-identical to `app.js` apart from that one hook). For each page the DOM was read back: the ayah spans, the injected basmala elements, the surah cartouches and the medallion numbers. All 604 pages rendered without a failure.

This catches what a data-only comparison cannot: wrong page slicing, a dropped last ayah, a duplicated basmala, a wrong cartouche, a wrong medallion, or a word lost between the API response and the screen.

## Results

| Check | Result |
| --- | --- |
| Rendered ayahs per page vs reference | 604 / 604 pages, same count, same order, same first and last ayah |
| Rendered ayah text vs the quran.com text the app fetched | 6,236 / 6,236 identical (6,126 byte-for-byte; the other 110 differ only by a leading space in the API string, which HTML collapses) |
| Rendered ayah text vs Tanzil, letters only | 6,234 / 6,236 identical |
| Medallion numbers | 6,236 / 6,236 correct (Arabic-Indic, restarting at 1 for each surah) |
| Basmalas | 112 rendered, none on surah 1 (its basmala is ayah 1) and none on surah 9; each one identical to 1:1 in both references, diacritics included |
| Surah cartouches | 114 rendered, one per surah, name matches the surah list |
| Total words on screen across the 604 pages | 77,433 |

Visual check: pages 1, 2, 240 and 604 were screenshotted and inspected. Page 604 (Al-Ikhlas, Al-Falaq, An-Nas) shows three cartouches with a basmala under each and correct medallions; page 1 shows the Fatiha with no injected basmala; page 240 shows 12:38–12:43 with the dagger alefs drawn in صَاحِبَيِ.

## Every difference found

### A. 12:39 and 12:41 — one carrier glyph, against the alquran.cloud copy (page 240)

- App: `يَـٰصَـٰحِبَىِ ٱلسِّجْنِ`  ·  alquran.cloud copy: `يَٰصَىٰحِبَىِ ٱلسِّجْنِ`
- Difference: at the word صَاحِبَيِ, the alquran.cloud copy puts U+0649 ALEF MAKSURA before U+0670 SUPERSCRIPT ALEF; the app text carries the same superscript alef on U+0640 TATWEEL. Nothing else in the two verses differs.
- Which side is right: the app. The pinned Tanzil v1.1 file downloaded from tanzil.net writes the tatweel carrier, exactly like the app. The KFGQPC QPC Hafs text reads `يَٰصَٰحِبَيِ` with no carrier letter at all, and the `quran-unicode` and `quran-uthmani-quran-academy` editions also use the tatweel form. The alquran.cloud copy is the only one of the five that puts an alef maksura there. No reading changes either way: both are صَاحِبَيِ.
- Action: none needed. This is not a spelling error in the app, and not a difference from Tanzil.

### B. 2:181, 8:6, 13:37 — word segmentation only, against the alquran.cloud copy (pages 27, 177, 254)

- App: `بَعْدَ مَا` (two words); alquran.cloud copy: `بَعْدَمَا` (one word). The pinned Tanzil v1.1 file writes `بَعْدَ مَا`, like the app.
- Letters and order are identical; nothing is added or lost. This is the whole of the 3-word difference in the totals (77,433 vs 77,430).
- Action: none needed.

### C. QPC Hafs cross-check (informational)

A whole-Quran comparison against the QPC Hafs text is not meaningful at character level, because that text uses its own glyph conventions for the QPC font: it writes ئ as ى, أ as ء in some words, and drops the small yeh. After folding those conventions, 15 ayahs still differ, every one of them a hamza-carrier difference of the same kind (QPC writes ى where the display text writes ئ, and ء where it writes أ). None of them is a difference in the app's text against the other two references.

The 15: `2:72`, `10:15`, `16:90`, `20:130`, `24:11`, `28:30`, `30:8`, `30:16`, `35:43`, `42:51`, `52:21`, `56:23`, `70:38`, `74:52`, `80:37`.

### D. Surah names (not Quran text)

Two cartouche names use a hamza form that differs from the alquran.cloud list: 82 «الإنفطار» and 84 «الإنشقاق» (alquran.cloud: «الانفطار», «الانشقاق»). The app copies quran.com's chapter names, which use the hamza form, so it is consistent with its source. Both spellings circulate in printed indexes; this is not part of the Quran text and was not changed.

## What I could not verify

- No scan of a printed Madinah mushaf page was inspected. The printed standard is represented by the KFGQPC QPC Hafs digital text plus two Uthmani editions; page-image hosts refused automated requests.
- The app has no bundled Quran text: it fetches `api.quran.com` at runtime. This verifies the text as served on 2026-12-25. If that API ever changes or fails, the app changes with it — see the note at the end.
- Recitation audio, translations and the adhkar/mushaf fonts were out of scope.
- The alquran.cloud copy was compared as an edition in its own right, not as a proxy for Tanzil. Where the two disagree, the pinned file from tanzil.net is the authority, and it agrees with the app.

## A note on the runtime dependency

Because the text comes from `api.quran.com` on every first view of a surah, the app has no offline copy and no control over the text. For an app that is going to be published, shipping a local, checksummed copy of the Uthmani text (and comparing it against this report's hashes at build time) would remove both the availability risk and the third-party dependency. That is a change to the app, not to the text, and was not made.

## Appendix — per-page results

`words` columns: Tanzil (alquran.cloud) / quran.com / rendered on screen. `match` means all three counts agree and no text difference was found on that page.

| Page | Ayahs | First | Last | Words Tanzil | Words quran.com | Words rendered | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 7 | 1:1 | 1:7 | 29 | 29 | 29 | match |
| 2 | 5 | 2:1 | 2:5 | 36 | 36 | 36 | match |
| 3 | 11 | 2:6 | 2:16 | 127 | 127 | 127 | match |
| 4 | 8 | 2:17 | 2:24 | 134 | 134 | 134 | match |
| 5 | 5 | 2:25 | 2:29 | 125 | 125 | 125 | match |
| 6 | 8 | 2:30 | 2:37 | 138 | 138 | 138 | match |
| 7 | 11 | 2:38 | 2:48 | 129 | 129 | 129 | match |
| 8 | 9 | 2:49 | 2:57 | 120 | 120 | 120 | match |
| 9 | 4 | 2:58 | 2:61 | 125 | 125 | 125 | match |
| 10 | 8 | 2:62 | 2:69 | 134 | 134 | 134 | match |
| 11 | 7 | 2:70 | 2:76 | 141 | 141 | 141 | match |
| 12 | 7 | 2:77 | 2:83 | 119 | 119 | 119 | match |
| 13 | 5 | 2:84 | 2:88 | 115 | 115 | 115 | match |
| 14 | 5 | 2:89 | 2:93 | 121 | 121 | 121 | match |
| 15 | 8 | 2:94 | 2:101 | 123 | 123 | 123 | match |
| 16 | 4 | 2:102 | 2:105 | 123 | 123 | 123 | match |
| 17 | 7 | 2:106 | 2:112 | 139 | 139 | 139 | match |
| 18 | 7 | 2:113 | 2:119 | 132 | 132 | 132 | match |
| 19 | 7 | 2:120 | 2:126 | 146 | 146 | 146 | match |
| 20 | 8 | 2:127 | 2:134 | 132 | 132 | 132 | match |
| 21 | 7 | 2:135 | 2:141 | 134 | 134 | 134 | match |
| 22 | 4 | 2:142 | 2:145 | 132 | 132 | 132 | match |
| 23 | 8 | 2:146 | 2:153 | 121 | 121 | 121 | match |
| 24 | 10 | 2:154 | 2:163 | 130 | 130 | 130 | match |
| 25 | 6 | 2:164 | 2:169 | 136 | 136 | 136 | match |
| 26 | 7 | 2:170 | 2:176 | 133 | 133 | 133 | match |
| 27 | 5 | 2:177 | 2:181 | 125 | 126 | 126 | match |
| 28 | 5 | 2:182 | 2:186 | 123 | 123 | 123 | match |
| 29 | 4 | 2:187 | 2:190 | 122 | 122 | 122 | match |
| 30 | 6 | 2:191 | 2:196 | 155 | 155 | 155 | match |
| 31 | 6 | 2:197 | 2:202 | 113 | 113 | 113 | match |
| 32 | 8 | 2:203 | 2:210 | 123 | 123 | 123 | match |
| 33 | 5 | 2:211 | 2:215 | 141 | 141 | 141 | match |
| 34 | 4 | 2:216 | 2:219 | 124 | 124 | 124 | match |
| 35 | 5 | 2:220 | 2:224 | 122 | 122 | 122 | match |
| 36 | 6 | 2:225 | 2:230 | 150 | 150 | 150 | match |
| 37 | 3 | 2:231 | 2:233 | 142 | 142 | 142 | match |
| 38 | 4 | 2:234 | 2:237 | 132 | 132 | 132 | match |
| 39 | 8 | 2:238 | 2:245 | 116 | 116 | 116 | match |
| 40 | 3 | 2:246 | 2:248 | 127 | 127 | 127 | match |
| 41 | 4 | 2:249 | 2:252 | 111 | 111 | 111 | match |
| 42 | 4 | 2:253 | 2:256 | 147 | 147 | 147 | match |
| 43 | 3 | 2:257 | 2:259 | 134 | 134 | 134 | match |
| 44 | 5 | 2:260 | 2:264 | 136 | 136 | 136 | match |
| 45 | 5 | 2:265 | 2:269 | 120 | 120 | 120 | match |
| 46 | 5 | 2:270 | 2:274 | 110 | 110 | 110 | match |
| 47 | 7 | 2:275 | 2:281 | 134 | 134 | 134 | match |
| 48 | 1 | 2:282 | 2:282 | 128 | 128 | 128 | match |
| 49 | 4 | 2:283 | 2:286 | 136 | 136 | 136 | match |
| 50 | 9 | 3:1 | 3:9 | 135 | 135 | 135 | match |
| 51 | 6 | 3:10 | 3:15 | 116 | 116 | 116 | match |
| 52 | 7 | 3:16 | 3:22 | 116 | 116 | 116 | match |
| 53 | 7 | 3:23 | 3:29 | 145 | 145 | 145 | match |
| 54 | 8 | 3:30 | 3:37 | 145 | 145 | 145 | match |
| 55 | 8 | 3:38 | 3:45 | 131 | 131 | 131 | match |
| 56 | 7 | 3:46 | 3:52 | 127 | 127 | 127 | match |
| 57 | 9 | 3:53 | 3:61 | 123 | 123 | 123 | match |
| 58 | 9 | 3:62 | 3:70 | 134 | 134 | 134 | match |
| 59 | 7 | 3:71 | 3:77 | 139 | 139 | 139 | match |
| 60 | 6 | 3:78 | 3:83 | 124 | 124 | 124 | match |
| 61 | 8 | 3:84 | 3:91 | 127 | 127 | 127 | match |
| 62 | 9 | 3:92 | 3:100 | 141 | 141 | 141 | match |
| 63 | 8 | 3:101 | 3:108 | 129 | 129 | 129 | match |
| 64 | 7 | 3:109 | 3:115 | 118 | 118 | 118 | match |
| 65 | 6 | 3:116 | 3:121 | 130 | 130 | 130 | match |
| 66 | 11 | 3:122 | 3:132 | 126 | 126 | 126 | match |
| 67 | 8 | 3:133 | 3:140 | 114 | 114 | 114 | match |
| 68 | 8 | 3:141 | 3:148 | 132 | 132 | 132 | match |
| 69 | 5 | 3:149 | 3:153 | 102 | 102 | 102 | match |
| 70 | 4 | 3:154 | 3:157 | 146 | 146 | 146 | match |
| 71 | 8 | 3:158 | 3:165 | 142 | 142 | 142 | match |
| 72 | 8 | 3:166 | 3:173 | 133 | 133 | 133 | match |
| 73 | 7 | 3:174 | 3:180 | 143 | 143 | 143 | match |
| 74 | 6 | 3:181 | 3:186 | 118 | 118 | 118 | match |
| 75 | 8 | 3:187 | 3:194 | 127 | 127 | 127 | match |
| 76 | 6 | 3:195 | 3:200 | 118 | 118 | 118 | match |
| 77 | 6 | 4:1 | 4:6 | 139 | 139 | 139 | match |
| 78 | 5 | 4:7 | 4:11 | 131 | 131 | 131 | match |
| 79 | 3 | 4:12 | 4:14 | 119 | 119 | 119 | match |
| 80 | 5 | 4:15 | 4:19 | 114 | 114 | 114 | match |
| 81 | 4 | 4:20 | 4:23 | 99 | 99 | 99 | match |
| 82 | 3 | 4:24 | 4:26 | 114 | 114 | 114 | match |
| 83 | 7 | 4:27 | 4:33 | 115 | 115 | 115 | match |
| 84 | 4 | 4:34 | 4:37 | 109 | 109 | 109 | match |
| 85 | 7 | 4:38 | 4:44 | 136 | 136 | 136 | match |
| 86 | 7 | 4:45 | 4:51 | 139 | 139 | 139 | match |
| 87 | 8 | 4:52 | 4:59 | 143 | 143 | 143 | match |
| 88 | 6 | 4:60 | 4:65 | 119 | 119 | 119 | match |
| 89 | 9 | 4:66 | 4:74 | 127 | 127 | 127 | match |
| 90 | 5 | 4:75 | 4:79 | 153 | 153 | 153 | match |
| 91 | 7 | 4:80 | 4:86 | 138 | 138 | 138 | match |
| 92 | 5 | 4:87 | 4:91 | 135 | 135 | 135 | match |
| 93 | 3 | 4:92 | 4:94 | 115 | 115 | 115 | match |
| 94 | 7 | 4:95 | 4:101 | 144 | 144 | 144 | match |
| 95 | 4 | 4:102 | 4:105 | 119 | 119 | 119 | match |
| 96 | 8 | 4:106 | 4:113 | 131 | 131 | 131 | match |
| 97 | 8 | 4:114 | 4:121 | 120 | 120 | 120 | match |
| 98 | 6 | 4:122 | 4:127 | 126 | 126 | 126 | match |
| 99 | 7 | 4:128 | 4:134 | 130 | 130 | 130 | match |
| 100 | 6 | 4:135 | 4:140 | 138 | 138 | 138 | match |
| 101 | 7 | 4:141 | 4:147 | 128 | 128 | 128 | match |
| 102 | 7 | 4:148 | 4:154 | 131 | 131 | 131 | match |
| 103 | 8 | 4:155 | 4:162 | 138 | 138 | 138 | match |
| 104 | 8 | 4:163 | 4:170 | 124 | 124 | 124 | match |
| 105 | 5 | 4:171 | 4:175 | 123 | 123 | 123 | match |
| 106 | 3 | 4:176 | 5:2 | 125 | 125 | 125 | match |
| 107 | 3 | 5:3 | 5:5 | 135 | 135 | 135 | match |
| 108 | 4 | 5:6 | 5:9 | 116 | 116 | 116 | match |
| 109 | 4 | 5:10 | 5:13 | 107 | 107 | 107 | match |
| 110 | 4 | 5:14 | 5:17 | 108 | 108 | 108 | match |
| 111 | 6 | 5:18 | 5:23 | 132 | 132 | 132 | match |
| 112 | 8 | 5:24 | 5:31 | 130 | 130 | 130 | match |
| 113 | 5 | 5:32 | 5:36 | 124 | 124 | 124 | match |
| 114 | 5 | 5:37 | 5:41 | 125 | 125 | 125 | match |
| 115 | 4 | 5:42 | 5:45 | 113 | 113 | 113 | match |
| 116 | 5 | 5:46 | 5:50 | 136 | 136 | 136 | match |
| 117 | 7 | 5:51 | 5:57 | 149 | 149 | 149 | match |
| 118 | 7 | 5:58 | 5:64 | 148 | 148 | 148 | match |
| 119 | 6 | 5:65 | 5:70 | 129 | 129 | 129 | match |
| 120 | 6 | 5:71 | 5:76 | 126 | 126 | 126 | match |
| 121 | 6 | 5:77 | 5:82 | 110 | 110 | 110 | match |
| 122 | 7 | 5:83 | 5:89 | 132 | 132 | 132 | match |
| 123 | 6 | 5:90 | 5:95 | 145 | 145 | 145 | match |
| 124 | 8 | 5:96 | 5:103 | 137 | 137 | 137 | match |
| 125 | 5 | 5:104 | 5:108 | 142 | 142 | 142 | match |
| 126 | 5 | 5:109 | 5:113 | 127 | 127 | 127 | match |
| 127 | 7 | 5:114 | 5:120 | 158 | 158 | 158 | match |
| 128 | 8 | 6:1 | 6:8 | 123 | 123 | 123 | match |
| 129 | 10 | 6:9 | 6:18 | 132 | 132 | 132 | match |
| 130 | 9 | 6:19 | 6:27 | 157 | 157 | 157 | match |
| 131 | 8 | 6:28 | 6:35 | 147 | 147 | 147 | match |
| 132 | 9 | 6:36 | 6:44 | 140 | 140 | 140 | match |
| 133 | 8 | 6:45 | 6:52 | 139 | 139 | 139 | match |
| 134 | 7 | 6:53 | 6:59 | 136 | 136 | 136 | match |
| 135 | 9 | 6:60 | 6:68 | 142 | 142 | 142 | match |
| 136 | 5 | 6:69 | 6:73 | 128 | 128 | 128 | match |
| 137 | 8 | 6:74 | 6:81 | 132 | 132 | 132 | match |
| 138 | 9 | 6:82 | 6:90 | 119 | 119 | 119 | match |
| 139 | 4 | 6:91 | 6:94 | 144 | 144 | 144 | match |
| 140 | 7 | 6:95 | 6:101 | 135 | 135 | 135 | match |
| 141 | 9 | 6:102 | 6:110 | 133 | 133 | 133 | match |
| 142 | 8 | 6:111 | 6:118 | 130 | 130 | 130 | match |
| 143 | 6 | 6:119 | 6:124 | 130 | 130 | 130 | match |
| 144 | 7 | 6:125 | 6:131 | 127 | 127 | 127 | match |
| 145 | 6 | 6:132 | 6:137 | 103 | 103 | 103 | match |
| 146 | 5 | 6:138 | 6:142 | 115 | 115 | 115 | match |
| 147 | 4 | 6:143 | 6:146 | 130 | 130 | 130 | match |
| 148 | 5 | 6:147 | 6:151 | 127 | 127 | 127 | match |
| 149 | 6 | 6:152 | 6:157 | 126 | 126 | 126 | match |
| 150 | 8 | 6:158 | 6:165 | 155 | 155 | 155 | match |
| 151 | 11 | 7:1 | 7:11 | 109 | 109 | 109 | match |
| 152 | 11 | 7:12 | 7:22 | 147 | 147 | 147 | match |
| 153 | 8 | 7:23 | 7:30 | 134 | 134 | 134 | match |
| 154 | 7 | 7:31 | 7:37 | 147 | 147 | 147 | match |
| 155 | 6 | 7:38 | 7:43 | 138 | 138 | 138 | match |
| 156 | 8 | 7:44 | 7:51 | 137 | 137 | 137 | match |
| 157 | 6 | 7:52 | 7:57 | 132 | 132 | 132 | match |
| 158 | 10 | 7:58 | 7:67 | 133 | 133 | 133 | match |
| 159 | 6 | 7:68 | 7:73 | 123 | 123 | 123 | match |
| 160 | 8 | 7:74 | 7:81 | 115 | 115 | 115 | match |
| 161 | 6 | 7:82 | 7:87 | 108 | 108 | 108 | match |
| 162 | 8 | 7:88 | 7:95 | 140 | 140 | 140 | match |
| 163 | 9 | 7:96 | 7:104 | 121 | 121 | 121 | match |
| 164 | 16 | 7:105 | 7:120 | 129 | 129 | 129 | match |
| 165 | 10 | 7:121 | 7:130 | 124 | 124 | 124 | match |
| 166 | 7 | 7:131 | 7:137 | 120 | 120 | 120 | match |
| 167 | 6 | 7:138 | 7:143 | 124 | 124 | 124 | match |
| 168 | 6 | 7:144 | 7:149 | 123 | 123 | 123 | match |
| 169 | 6 | 7:150 | 7:155 | 135 | 135 | 135 | match |
| 170 | 4 | 7:156 | 7:159 | 112 | 112 | 112 | match |
| 171 | 4 | 7:160 | 7:163 | 107 | 107 | 107 | match |
| 172 | 7 | 7:164 | 7:170 | 131 | 131 | 131 | match |
| 173 | 8 | 7:171 | 7:178 | 127 | 127 | 127 | match |
| 174 | 9 | 7:179 | 7:187 | 144 | 144 | 144 | match |
| 175 | 8 | 7:188 | 7:195 | 135 | 135 | 135 | match |
| 176 | 11 | 7:196 | 7:206 | 125 | 125 | 125 | match |
| 177 | 8 | 8:1 | 8:8 | 104 | 105 | 105 | match |
| 178 | 8 | 8:9 | 8:16 | 124 | 124 | 124 | match |
| 179 | 9 | 8:17 | 8:25 | 124 | 124 | 124 | match |
| 180 | 8 | 8:26 | 8:33 | 122 | 122 | 122 | match |
| 181 | 7 | 8:34 | 8:40 | 115 | 115 | 115 | match |
| 182 | 5 | 8:41 | 8:45 | 119 | 119 | 119 | match |
| 183 | 7 | 8:46 | 8:52 | 123 | 123 | 123 | match |
| 184 | 9 | 8:53 | 8:61 | 134 | 134 | 134 | match |
| 185 | 8 | 8:62 | 8:69 | 133 | 133 | 133 | match |
| 186 | 6 | 8:70 | 8:75 | 135 | 135 | 135 | match |
| 187 | 6 | 9:1 | 9:6 | 121 | 121 | 121 | match |
| 188 | 7 | 9:7 | 9:13 | 113 | 113 | 113 | match |
| 189 | 7 | 9:14 | 9:20 | 127 | 127 | 127 | match |
| 190 | 6 | 9:21 | 9:26 | 111 | 111 | 111 | match |
| 191 | 5 | 9:27 | 9:31 | 114 | 114 | 114 | match |
| 192 | 5 | 9:32 | 9:36 | 112 | 112 | 112 | match |
| 193 | 4 | 9:37 | 9:40 | 118 | 118 | 118 | match |
| 194 | 7 | 9:41 | 9:47 | 111 | 111 | 111 | match |
| 195 | 7 | 9:48 | 9:54 | 117 | 117 | 117 | match |
| 196 | 7 | 9:55 | 9:61 | 121 | 121 | 121 | match |
| 197 | 7 | 9:62 | 9:68 | 109 | 109 | 109 | match |
| 198 | 4 | 9:69 | 9:72 | 106 | 106 | 106 | match |
| 199 | 7 | 9:73 | 9:79 | 124 | 124 | 124 | match |
| 200 | 7 | 9:80 | 9:86 | 137 | 137 | 137 | match |
| 201 | 7 | 9:87 | 9:93 | 123 | 123 | 123 | match |
| 202 | 6 | 9:94 | 9:99 | 121 | 121 | 121 | match |
| 203 | 7 | 9:100 | 9:106 | 124 | 124 | 124 | match |
| 204 | 5 | 9:107 | 9:111 | 126 | 126 | 126 | match |
| 205 | 6 | 9:112 | 9:117 | 120 | 120 | 120 | match |
| 206 | 5 | 9:118 | 9:122 | 131 | 131 | 131 | match |
| 207 | 7 | 9:123 | 9:129 | 112 | 112 | 112 | match |
| 208 | 6 | 10:1 | 10:6 | 125 | 125 | 125 | match |
| 209 | 8 | 10:7 | 10:14 | 122 | 122 | 122 | match |
| 210 | 6 | 10:15 | 10:20 | 133 | 133 | 133 | match |
| 211 | 5 | 10:21 | 10:25 | 142 | 142 | 142 | match |
| 212 | 8 | 10:26 | 10:33 | 135 | 135 | 135 | match |
| 213 | 9 | 10:34 | 10:42 | 158 | 158 | 158 | match |
| 214 | 11 | 10:43 | 10:53 | 144 | 144 | 144 | match |
| 215 | 8 | 10:54 | 10:61 | 147 | 147 | 147 | match |
| 216 | 9 | 10:62 | 10:70 | 126 | 126 | 126 | match |
| 217 | 8 | 10:71 | 10:78 | 139 | 139 | 139 | match |
| 218 | 10 | 10:79 | 10:88 | 134 | 134 | 134 | match |
| 219 | 9 | 10:89 | 10:97 | 131 | 131 | 131 | match |
| 220 | 9 | 10:98 | 10:106 | 140 | 140 | 140 | match |
| 221 | 8 | 10:107 | 11:5 | 128 | 128 | 128 | match |
| 222 | 7 | 11:6 | 11:12 | 130 | 130 | 130 | match |
| 223 | 7 | 11:13 | 11:19 | 137 | 137 | 137 | match |
| 224 | 9 | 11:20 | 11:28 | 133 | 133 | 133 | match |
| 225 | 9 | 11:29 | 11:37 | 143 | 143 | 143 | match |
| 226 | 8 | 11:38 | 11:45 | 140 | 140 | 140 | match |
| 227 | 8 | 11:46 | 11:53 | 141 | 141 | 141 | match |
| 228 | 9 | 11:54 | 11:62 | 153 | 153 | 153 | match |
| 229 | 9 | 11:63 | 11:71 | 130 | 130 | 130 | match |
| 230 | 10 | 11:72 | 11:81 | 148 | 148 | 148 | match |
| 231 | 7 | 11:82 | 11:88 | 126 | 126 | 126 | match |
| 232 | 9 | 11:89 | 11:97 | 127 | 127 | 127 | match |
| 233 | 11 | 11:98 | 11:108 | 136 | 136 | 136 | match |
| 234 | 9 | 11:109 | 11:117 | 132 | 132 | 132 | match |
| 235 | 10 | 11:118 | 12:4 | 112 | 112 | 112 | match |
| 236 | 10 | 12:5 | 12:14 | 133 | 133 | 133 | match |
| 237 | 8 | 12:15 | 12:22 | 123 | 123 | 123 | match |
| 238 | 8 | 12:23 | 12:30 | 135 | 135 | 135 | match |
| 239 | 7 | 12:31 | 12:37 | 142 | 142 | 142 | match |
| 240 | 6 | 12:38 | 12:43 | 128 | 128 | 128 | carrier-glyph (12:39, 12:41) |
| 241 | 9 | 12:44 | 12:52 | 144 | 144 | 144 | match |
| 242 | 11 | 12:53 | 12:63 | 133 | 133 | 133 | match |
| 243 | 6 | 12:64 | 12:69 | 139 | 139 | 139 | match |
| 244 | 9 | 12:70 | 12:78 | 133 | 133 | 133 | match |
| 245 | 8 | 12:79 | 12:86 | 133 | 133 | 133 | match |
| 246 | 9 | 12:87 | 12:95 | 124 | 124 | 124 | match |
| 247 | 8 | 12:96 | 12:103 | 138 | 138 | 138 | match |
| 248 | 8 | 12:104 | 12:111 | 130 | 130 | 130 | match |
| 249 | 5 | 13:1 | 13:5 | 117 | 117 | 117 | match |
| 250 | 8 | 13:6 | 13:13 | 132 | 132 | 132 | match |
| 251 | 5 | 13:14 | 13:18 | 152 | 152 | 152 | match |
| 252 | 10 | 13:19 | 13:28 | 145 | 145 | 145 | match |
| 253 | 6 | 13:29 | 13:34 | 153 | 153 | 153 | match |
| 254 | 8 | 13:35 | 13:42 | 139 | 140 | 140 | match |
| 255 | 6 | 13:43 | 14:5 | 101 | 101 | 101 | match |
| 256 | 5 | 14:6 | 14:10 | 120 | 120 | 120 | match |
| 257 | 8 | 14:11 | 14:18 | 122 | 122 | 122 | match |
| 258 | 6 | 14:19 | 14:24 | 129 | 129 | 129 | match |
| 259 | 9 | 14:25 | 14:33 | 126 | 126 | 126 | match |
| 260 | 9 | 14:34 | 14:42 | 130 | 130 | 130 | match |
| 261 | 10 | 14:43 | 14:52 | 117 | 117 | 117 | match |
| 262 | 15 | 15:1 | 15:15 | 111 | 111 | 111 | match |
| 263 | 16 | 15:16 | 15:31 | 128 | 128 | 128 | match |
| 264 | 20 | 15:32 | 15:51 | 127 | 127 | 127 | match |
| 265 | 19 | 15:52 | 15:70 | 124 | 124 | 124 | match |
| 266 | 20 | 15:71 | 15:90 | 120 | 120 | 120 | match |
| 267 | 15 | 15:91 | 16:6 | 102 | 102 | 102 | match |
| 268 | 8 | 16:7 | 16:14 | 111 | 111 | 111 | match |
| 269 | 12 | 16:15 | 16:26 | 124 | 124 | 124 | match |
| 270 | 8 | 16:27 | 16:34 | 127 | 127 | 127 | match |
| 271 | 8 | 16:35 | 16:42 | 136 | 136 | 136 | match |
| 272 | 12 | 16:43 | 16:54 | 141 | 141 | 141 | match |
| 273 | 10 | 16:55 | 16:64 | 136 | 136 | 136 | match |
| 274 | 8 | 16:65 | 16:72 | 148 | 148 | 148 | match |
| 275 | 7 | 16:73 | 16:79 | 133 | 133 | 133 | match |
| 276 | 8 | 16:80 | 16:87 | 117 | 117 | 117 | match |
| 277 | 6 | 16:88 | 16:93 | 122 | 122 | 122 | match |
| 278 | 9 | 16:94 | 16:102 | 124 | 124 | 124 | match |
| 279 | 8 | 16:103 | 16:110 | 112 | 112 | 112 | match |
| 280 | 8 | 16:111 | 16:118 | 125 | 125 | 125 | match |
| 281 | 10 | 16:119 | 16:128 | 131 | 131 | 131 | match |
| 282 | 7 | 17:1 | 17:7 | 106 | 106 | 106 | match |
| 283 | 10 | 17:8 | 17:17 | 135 | 135 | 135 | match |
| 284 | 10 | 17:18 | 17:27 | 130 | 130 | 130 | match |
| 285 | 11 | 17:28 | 17:38 | 144 | 144 | 144 | match |
| 286 | 11 | 17:39 | 17:49 | 147 | 147 | 147 | match |
| 287 | 9 | 17:50 | 17:58 | 133 | 133 | 133 | match |
| 288 | 8 | 17:59 | 17:66 | 126 | 126 | 126 | match |
| 289 | 9 | 17:67 | 17:75 | 132 | 132 | 132 | match |
| 290 | 11 | 17:76 | 17:86 | 136 | 136 | 136 | match |
| 291 | 10 | 17:87 | 17:96 | 141 | 141 | 141 | match |
| 292 | 8 | 17:97 | 17:104 | 134 | 134 | 134 | match |
| 293 | 11 | 17:105 | 18:4 | 127 | 127 | 127 | match |
| 294 | 11 | 18:5 | 18:15 | 134 | 134 | 134 | match |
| 295 | 5 | 18:16 | 18:20 | 126 | 126 | 126 | match |
| 296 | 7 | 18:21 | 18:27 | 135 | 135 | 135 | match |
| 297 | 7 | 18:28 | 18:34 | 136 | 136 | 136 | match |
| 298 | 11 | 18:35 | 18:45 | 152 | 152 | 152 | match |
| 299 | 8 | 18:46 | 18:53 | 129 | 129 | 129 | match |
| 300 | 8 | 18:54 | 18:61 | 132 | 132 | 132 | match |
| 301 | 13 | 18:62 | 18:74 | 149 | 149 | 149 | match |
| 302 | 9 | 18:75 | 18:83 | 138 | 138 | 138 | match |
| 303 | 14 | 18:84 | 18:97 | 160 | 160 | 160 | match |
| 304 | 13 | 18:98 | 18:110 | 153 | 153 | 153 | match |
| 305 | 11 | 19:1 | 19:11 | 110 | 110 | 110 | match |
| 306 | 14 | 19:12 | 19:25 | 128 | 128 | 128 | match |
| 307 | 13 | 19:26 | 19:38 | 138 | 138 | 138 | match |
| 308 | 13 | 19:39 | 19:51 | 145 | 145 | 145 | match |
| 309 | 13 | 19:52 | 19:64 | 146 | 146 | 146 | match |
| 310 | 12 | 19:65 | 19:76 | 136 | 136 | 136 | match |
| 311 | 19 | 19:77 | 19:95 | 125 | 125 | 125 | match |
| 312 | 15 | 19:96 | 20:12 | 115 | 115 | 115 | match |
| 313 | 25 | 20:13 | 20:37 | 134 | 134 | 134 | match |
| 314 | 14 | 20:38 | 20:51 | 151 | 151 | 151 | match |
| 315 | 13 | 20:52 | 20:64 | 131 | 131 | 131 | match |
| 316 | 12 | 20:65 | 20:76 | 152 | 152 | 152 | match |
| 317 | 11 | 20:77 | 20:87 | 135 | 135 | 135 | match |
| 318 | 11 | 20:88 | 20:98 | 138 | 138 | 138 | match |
| 319 | 15 | 20:99 | 20:113 | 139 | 139 | 139 | match |
| 320 | 12 | 20:114 | 20:125 | 134 | 134 | 134 | match |
| 321 | 10 | 20:126 | 20:135 | 139 | 139 | 139 | match |
| 322 | 10 | 21:1 | 21:10 | 104 | 104 | 104 | match |
| 323 | 14 | 21:11 | 21:24 | 137 | 137 | 137 | match |
| 324 | 11 | 21:25 | 21:35 | 127 | 127 | 127 | match |
| 325 | 9 | 21:36 | 21:44 | 116 | 116 | 116 | match |
| 326 | 13 | 21:45 | 21:57 | 125 | 125 | 125 | match |
| 327 | 15 | 21:58 | 21:72 | 117 | 117 | 117 | match |
| 328 | 9 | 21:73 | 21:81 | 113 | 113 | 113 | match |
| 329 | 9 | 21:82 | 21:90 | 112 | 112 | 112 | match |
| 330 | 11 | 21:91 | 21:101 | 109 | 109 | 109 | match |
| 331 | 11 | 21:102 | 21:112 | 109 | 109 | 109 | match |
| 332 | 5 | 22:1 | 22:5 | 123 | 123 | 123 | match |
| 333 | 10 | 22:6 | 22:15 | 150 | 150 | 150 | match |
| 334 | 8 | 22:16 | 22:23 | 129 | 129 | 129 | match |
| 335 | 7 | 22:24 | 22:30 | 116 | 116 | 116 | match |
| 336 | 8 | 22:31 | 22:38 | 136 | 136 | 136 | match |
| 337 | 8 | 22:39 | 22:46 | 123 | 123 | 123 | match |
| 338 | 9 | 22:47 | 22:55 | 129 | 129 | 129 | match |
| 339 | 9 | 22:56 | 22:64 | 120 | 120 | 120 | match |
| 340 | 8 | 22:65 | 22:72 | 135 | 135 | 135 | match |
| 341 | 6 | 22:73 | 22:78 | 113 | 113 | 113 | match |
| 342 | 17 | 23:1 | 23:17 | 111 | 111 | 111 | match |
| 343 | 10 | 23:18 | 23:27 | 143 | 143 | 143 | match |
| 344 | 15 | 23:28 | 23:42 | 141 | 141 | 141 | match |
| 345 | 17 | 23:43 | 23:59 | 133 | 133 | 133 | match |
| 346 | 15 | 23:60 | 23:74 | 136 | 136 | 136 | match |
| 347 | 15 | 23:75 | 23:89 | 129 | 129 | 129 | match |
| 348 | 15 | 23:90 | 23:104 | 131 | 131 | 131 | match |
| 349 | 14 | 23:105 | 23:118 | 126 | 126 | 126 | match |
| 350 | 10 | 24:1 | 24:10 | 138 | 138 | 138 | match |
| 351 | 10 | 24:11 | 24:20 | 144 | 144 | 144 | match |
| 352 | 7 | 24:21 | 24:27 | 127 | 127 | 127 | match |
| 353 | 4 | 24:28 | 24:31 | 132 | 132 | 132 | match |
| 354 | 5 | 24:32 | 24:36 | 140 | 140 | 140 | match |
| 355 | 7 | 24:37 | 24:43 | 154 | 154 | 154 | match |
| 356 | 10 | 24:44 | 24:53 | 146 | 146 | 146 | match |
| 357 | 5 | 24:54 | 24:58 | 129 | 129 | 129 | match |
| 358 | 3 | 24:59 | 24:61 | 118 | 118 | 118 | match |
| 359 | 5 | 24:62 | 25:2 | 116 | 116 | 116 | match |
| 360 | 9 | 25:3 | 25:11 | 126 | 126 | 126 | match |
| 361 | 9 | 25:12 | 25:20 | 121 | 121 | 121 | match |
| 362 | 12 | 25:21 | 25:32 | 124 | 124 | 124 | match |
| 363 | 11 | 25:33 | 25:43 | 118 | 118 | 118 | match |
| 364 | 12 | 25:44 | 25:55 | 134 | 134 | 134 | match |
| 365 | 12 | 25:56 | 25:67 | 129 | 129 | 129 | match |
| 366 | 10 | 25:68 | 25:77 | 113 | 113 | 113 | match |
| 367 | 19 | 26:1 | 26:19 | 133 | 133 | 133 | match |
| 368 | 20 | 26:20 | 26:39 | 133 | 133 | 133 | match |
| 369 | 21 | 26:40 | 26:60 | 134 | 134 | 134 | match |
| 370 | 23 | 26:61 | 26:83 | 126 | 126 | 126 | match |
| 371 | 28 | 26:84 | 26:111 | 141 | 141 | 141 | match |
| 372 | 25 | 26:112 | 26:136 | 136 | 136 | 136 | match |
| 373 | 23 | 26:137 | 26:159 | 131 | 131 | 131 | match |
| 374 | 24 | 26:160 | 26:183 | 137 | 137 | 137 | match |
| 375 | 23 | 26:184 | 26:206 | 128 | 128 | 128 | match |
| 376 | 21 | 26:207 | 26:227 | 119 | 119 | 119 | match |
| 377 | 13 | 27:1 | 27:13 | 138 | 138 | 138 | match |
| 378 | 9 | 27:14 | 27:22 | 131 | 131 | 131 | match |
| 379 | 13 | 27:23 | 27:35 | 134 | 134 | 134 | match |
| 380 | 9 | 27:36 | 27:44 | 159 | 159 | 159 | match |
| 381 | 11 | 27:45 | 27:55 | 113 | 113 | 113 | match |
| 382 | 8 | 27:56 | 27:63 | 124 | 124 | 124 | match |
| 383 | 13 | 27:64 | 27:76 | 142 | 142 | 142 | match |
| 384 | 12 | 27:77 | 27:88 | 143 | 143 | 143 | match |
| 385 | 10 | 27:89 | 28:5 | 112 | 112 | 112 | match |
| 386 | 8 | 28:6 | 28:13 | 125 | 125 | 125 | match |
| 387 | 8 | 28:14 | 28:21 | 146 | 146 | 146 | match |
| 388 | 7 | 28:22 | 28:28 | 133 | 133 | 133 | match |
| 389 | 7 | 28:29 | 28:35 | 128 | 128 | 128 | match |
| 390 | 8 | 28:36 | 28:43 | 119 | 119 | 119 | match |
| 391 | 7 | 28:44 | 28:50 | 131 | 131 | 131 | match |
| 392 | 9 | 28:51 | 28:59 | 131 | 131 | 131 | match |
| 393 | 11 | 28:60 | 28:70 | 131 | 131 | 131 | match |
| 394 | 7 | 28:71 | 28:77 | 133 | 133 | 133 | match |
| 395 | 7 | 28:78 | 28:84 | 139 | 139 | 139 | match |
| 396 | 10 | 28:85 | 29:6 | 123 | 123 | 123 | match |
| 397 | 8 | 29:7 | 29:14 | 122 | 122 | 122 | match |
| 398 | 9 | 29:15 | 29:23 | 129 | 129 | 129 | match |
| 399 | 7 | 29:24 | 29:30 | 120 | 120 | 120 | match |
| 400 | 8 | 29:31 | 29:38 | 112 | 112 | 112 | match |
| 401 | 7 | 29:39 | 29:45 | 111 | 111 | 111 | match |
| 402 | 7 | 29:46 | 29:52 | 121 | 121 | 121 | match |
| 403 | 11 | 29:53 | 29:63 | 129 | 129 | 129 | match |
| 404 | 11 | 29:64 | 30:5 | 109 | 109 | 109 | match |
| 405 | 10 | 30:6 | 30:15 | 124 | 124 | 124 | match |
| 406 | 9 | 30:16 | 30:24 | 118 | 118 | 118 | match |
| 407 | 8 | 30:25 | 30:32 | 127 | 127 | 127 | match |
| 408 | 9 | 30:33 | 30:41 | 139 | 139 | 139 | match |
| 409 | 9 | 30:42 | 30:50 | 142 | 142 | 142 | match |
| 410 | 10 | 30:51 | 30:60 | 136 | 136 | 136 | match |
| 411 | 11 | 31:1 | 31:11 | 116 | 116 | 116 | match |
| 412 | 8 | 31:12 | 31:19 | 146 | 146 | 146 | match |
| 413 | 9 | 31:20 | 31:28 | 145 | 145 | 145 | match |
| 414 | 6 | 31:29 | 31:34 | 139 | 139 | 139 | match |
| 415 | 11 | 32:1 | 32:11 | 131 | 131 | 131 | match |
| 416 | 9 | 32:12 | 32:20 | 126 | 126 | 126 | match |
| 417 | 10 | 32:21 | 32:30 | 115 | 115 | 115 | match |
| 418 | 6 | 33:1 | 33:6 | 116 | 116 | 116 | match |
| 419 | 9 | 33:7 | 33:15 | 133 | 133 | 133 | match |
| 420 | 7 | 33:16 | 33:22 | 146 | 146 | 146 | match |
| 421 | 8 | 33:23 | 33:30 | 124 | 124 | 124 | match |
| 422 | 5 | 33:31 | 33:35 | 102 | 102 | 102 | match |
| 423 | 8 | 33:36 | 33:43 | 147 | 147 | 147 | match |
| 424 | 7 | 33:44 | 33:50 | 124 | 124 | 124 | match |
| 425 | 4 | 33:51 | 33:54 | 140 | 140 | 140 | match |
| 426 | 8 | 33:55 | 33:62 | 127 | 127 | 127 | match |
| 427 | 11 | 33:63 | 33:73 | 128 | 128 | 128 | match |
| 428 | 7 | 34:1 | 34:7 | 120 | 120 | 120 | match |
| 429 | 7 | 34:8 | 34:14 | 142 | 142 | 142 | match |
| 430 | 8 | 34:15 | 34:22 | 137 | 137 | 137 | match |
| 431 | 9 | 34:23 | 34:31 | 132 | 132 | 132 | match |
| 432 | 8 | 34:32 | 34:39 | 136 | 136 | 136 | match |
| 433 | 9 | 34:40 | 34:48 | 148 | 148 | 148 | match |
| 434 | 9 | 34:49 | 35:3 | 132 | 132 | 132 | match |
| 435 | 8 | 35:4 | 35:11 | 151 | 151 | 151 | match |
| 436 | 7 | 35:12 | 35:18 | 129 | 129 | 129 | match |
| 437 | 12 | 35:19 | 35:30 | 127 | 127 | 127 | match |
| 438 | 8 | 35:31 | 35:38 | 128 | 128 | 128 | match |
| 439 | 6 | 35:39 | 35:44 | 151 | 151 | 151 | match |
| 440 | 13 | 35:45 | 36:12 | 108 | 108 | 108 | match |
| 441 | 15 | 36:13 | 36:27 | 129 | 129 | 129 | match |
| 442 | 13 | 36:28 | 36:40 | 129 | 129 | 129 | match |
| 443 | 14 | 36:41 | 36:54 | 140 | 140 | 140 | match |
| 444 | 16 | 36:55 | 36:70 | 122 | 122 | 122 | match |
| 445 | 13 | 36:71 | 36:83 | 122 | 122 | 122 | match |
| 446 | 24 | 37:1 | 37:24 | 125 | 125 | 125 | match |
| 447 | 27 | 37:25 | 37:51 | 135 | 135 | 135 | match |
| 448 | 25 | 37:52 | 37:76 | 123 | 123 | 123 | match |
| 449 | 26 | 37:77 | 37:102 | 135 | 135 | 135 | match |
| 450 | 24 | 37:103 | 37:126 | 106 | 106 | 106 | match |
| 451 | 27 | 37:127 | 37:153 | 116 | 116 | 116 | match |
| 452 | 29 | 37:154 | 37:182 | 121 | 121 | 121 | match |
| 453 | 16 | 38:1 | 38:16 | 138 | 138 | 138 | match |
| 454 | 10 | 38:17 | 38:26 | 145 | 145 | 145 | match |
| 455 | 16 | 38:27 | 38:42 | 138 | 138 | 138 | match |
| 456 | 19 | 38:43 | 38:61 | 133 | 133 | 133 | match |
| 457 | 22 | 38:62 | 38:83 | 149 | 149 | 149 | match |
| 458 | 10 | 38:84 | 39:5 | 118 | 118 | 118 | match |
| 459 | 5 | 39:6 | 39:10 | 146 | 146 | 146 | match |
| 460 | 11 | 39:11 | 39:21 | 150 | 150 | 150 | match |
| 461 | 10 | 39:22 | 39:31 | 137 | 137 | 137 | match |
| 462 | 9 | 39:32 | 39:40 | 123 | 123 | 123 | match |
| 463 | 7 | 39:41 | 39:47 | 129 | 129 | 129 | match |
| 464 | 9 | 39:48 | 39:56 | 137 | 137 | 137 | match |
| 465 | 11 | 39:57 | 39:67 | 120 | 120 | 120 | match |
| 466 | 7 | 39:68 | 39:74 | 125 | 125 | 125 | match |
| 467 | 8 | 39:75 | 40:7 | 109 | 109 | 109 | match |
| 468 | 9 | 40:8 | 40:16 | 124 | 124 | 124 | match |
| 469 | 9 | 40:17 | 40:25 | 124 | 124 | 124 | match |
| 470 | 8 | 40:26 | 40:33 | 142 | 142 | 142 | match |
| 471 | 7 | 40:34 | 40:40 | 127 | 127 | 127 | match |
| 472 | 9 | 40:41 | 40:49 | 125 | 125 | 125 | match |
| 473 | 9 | 40:50 | 40:58 | 109 | 109 | 109 | match |
| 474 | 8 | 40:59 | 40:66 | 118 | 118 | 118 | match |
| 475 | 11 | 40:67 | 40:77 | 130 | 130 | 130 | match |
| 476 | 8 | 40:78 | 40:85 | 128 | 128 | 128 | match |
| 477 | 11 | 41:1 | 41:11 | 114 | 114 | 114 | match |
| 478 | 9 | 41:12 | 41:20 | 134 | 134 | 134 | match |
| 479 | 9 | 41:21 | 41:29 | 134 | 134 | 134 | match |
| 480 | 9 | 41:30 | 41:38 | 122 | 122 | 122 | match |
| 481 | 8 | 41:39 | 41:46 | 146 | 146 | 146 | match |
| 482 | 8 | 41:47 | 41:54 | 144 | 144 | 144 | match |
| 483 | 10 | 42:1 | 42:10 | 125 | 125 | 125 | match |
| 484 | 5 | 42:11 | 42:15 | 134 | 134 | 134 | match |
| 485 | 7 | 42:16 | 42:22 | 128 | 128 | 128 | match |
| 486 | 9 | 42:23 | 42:31 | 145 | 145 | 145 | match |
| 487 | 13 | 42:32 | 42:44 | 147 | 147 | 147 | match |
| 488 | 7 | 42:45 | 42:51 | 139 | 139 | 139 | match |
| 489 | 12 | 42:52 | 43:10 | 108 | 108 | 108 | match |
| 490 | 12 | 43:11 | 43:22 | 130 | 130 | 130 | match |
| 491 | 11 | 43:23 | 43:33 | 133 | 133 | 133 | match |
| 492 | 14 | 43:34 | 43:47 | 125 | 125 | 125 | match |
| 493 | 13 | 43:48 | 43:60 | 128 | 128 | 128 | match |
| 494 | 13 | 43:61 | 43:73 | 117 | 117 | 117 | match |
| 495 | 16 | 43:74 | 43:89 | 131 | 131 | 131 | match |
| 496 | 18 | 44:1 | 44:18 | 111 | 111 | 111 | match |
| 497 | 21 | 44:19 | 44:39 | 131 | 131 | 131 | match |
| 498 | 20 | 44:40 | 44:59 | 104 | 104 | 104 | match |
| 499 | 13 | 45:1 | 45:13 | 143 | 143 | 143 | match |
| 500 | 9 | 45:14 | 45:22 | 127 | 127 | 127 | match |
| 501 | 10 | 45:23 | 45:32 | 161 | 161 | 161 | match |
| 502 | 10 | 45:33 | 46:5 | 126 | 126 | 126 | match |
| 503 | 9 | 46:6 | 46:14 | 153 | 153 | 153 | match |
| 504 | 6 | 46:15 | 46:20 | 144 | 144 | 144 | match |
| 505 | 8 | 46:21 | 46:28 | 141 | 141 | 141 | match |
| 506 | 7 | 46:29 | 46:35 | 136 | 136 | 136 | match |
| 507 | 11 | 47:1 | 47:11 | 139 | 139 | 139 | match |
| 508 | 8 | 47:12 | 47:19 | 152 | 152 | 152 | match |
| 509 | 10 | 47:20 | 47:29 | 122 | 122 | 122 | match |
| 510 | 9 | 47:30 | 47:38 | 126 | 126 | 126 | match |
| 511 | 9 | 48:1 | 48:9 | 104 | 104 | 104 | match |
| 512 | 6 | 48:10 | 48:15 | 136 | 136 | 136 | match |
| 513 | 8 | 48:16 | 48:23 | 137 | 137 | 137 | match |
| 514 | 5 | 48:24 | 48:28 | 129 | 129 | 129 | match |
| 515 | 5 | 48:29 | 49:4 | 117 | 117 | 117 | match |
| 516 | 7 | 49:5 | 49:11 | 143 | 143 | 143 | match |
| 517 | 7 | 49:12 | 49:18 | 141 | 141 | 141 | match |
| 518 | 15 | 50:1 | 50:15 | 120 | 120 | 120 | match |
| 519 | 20 | 50:16 | 50:35 | 153 | 153 | 153 | match |
| 520 | 16 | 50:36 | 51:6 | 114 | 114 | 114 | match |
| 521 | 24 | 51:7 | 51:30 | 136 | 136 | 136 | match |
| 522 | 21 | 51:31 | 51:51 | 143 | 143 | 143 | match |
| 523 | 23 | 51:52 | 52:14 | 114 | 114 | 114 | match |
| 524 | 17 | 52:15 | 52:31 | 131 | 131 | 131 | match |
| 525 | 18 | 52:32 | 52:49 | 134 | 134 | 134 | match |
| 526 | 26 | 53:1 | 53:26 | 138 | 138 | 138 | match |
| 527 | 18 | 53:27 | 53:44 | 151 | 151 | 151 | match |
| 528 | 24 | 53:45 | 54:6 | 108 | 108 | 108 | match |
| 529 | 21 | 54:7 | 54:27 | 138 | 138 | 138 | match |
| 530 | 22 | 54:28 | 54:49 | 135 | 135 | 135 | match |
| 531 | 22 | 54:50 | 55:16 | 90 | 90 | 90 | match |
| 532 | 24 | 55:17 | 55:40 | 127 | 127 | 127 | match |
| 533 | 27 | 55:41 | 55:67 | 117 | 117 | 117 | match |
| 534 | 27 | 55:68 | 56:16 | 99 | 99 | 99 | match |
| 535 | 34 | 56:17 | 56:50 | 122 | 122 | 122 | match |
| 536 | 26 | 56:51 | 56:76 | 122 | 122 | 122 | match |
| 537 | 23 | 56:77 | 57:3 | 114 | 114 | 114 | match |
| 538 | 8 | 57:4 | 57:11 | 152 | 152 | 152 | match |
| 539 | 7 | 57:12 | 57:18 | 137 | 137 | 137 | match |
| 540 | 6 | 57:19 | 57:24 | 132 | 132 | 132 | match |
| 541 | 5 | 57:25 | 57:29 | 124 | 124 | 124 | match |
| 542 | 6 | 58:1 | 58:6 | 121 | 121 | 121 | match |
| 543 | 5 | 58:7 | 58:11 | 151 | 151 | 151 | match |
| 544 | 10 | 58:12 | 58:21 | 149 | 149 | 149 | match |
| 545 | 4 | 58:22 | 59:3 | 116 | 116 | 116 | match |
| 546 | 6 | 59:4 | 59:9 | 136 | 136 | 136 | match |
| 547 | 7 | 59:10 | 59:16 | 130 | 130 | 130 | match |
| 548 | 8 | 59:17 | 59:24 | 114 | 114 | 114 | match |
| 549 | 5 | 60:1 | 60:5 | 139 | 139 | 139 | match |
| 550 | 6 | 60:6 | 60:11 | 152 | 152 | 152 | match |
| 551 | 7 | 60:12 | 61:5 | 119 | 119 | 119 | match |
| 552 | 9 | 61:6 | 61:14 | 159 | 159 | 159 | match |
| 553 | 8 | 62:1 | 62:8 | 118 | 118 | 118 | match |
| 554 | 7 | 62:9 | 63:4 | 119 | 119 | 119 | match |
| 555 | 7 | 63:5 | 63:11 | 118 | 118 | 118 | match |
| 556 | 9 | 64:1 | 64:9 | 135 | 135 | 135 | match |
| 557 | 9 | 64:10 | 64:18 | 106 | 106 | 106 | match |
| 558 | 5 | 65:1 | 65:5 | 134 | 134 | 134 | match |
| 559 | 7 | 65:6 | 65:12 | 153 | 153 | 153 | match |
| 560 | 7 | 66:1 | 66:7 | 125 | 125 | 125 | match |
| 561 | 5 | 66:8 | 66:12 | 124 | 124 | 124 | match |
| 562 | 12 | 67:1 | 67:12 | 131 | 131 | 131 | match |
| 563 | 14 | 67:13 | 67:26 | 151 | 151 | 151 | match |
| 564 | 19 | 67:27 | 68:15 | 119 | 119 | 119 | match |
| 565 | 27 | 68:16 | 68:42 | 151 | 151 | 151 | match |
| 566 | 18 | 68:43 | 69:8 | 122 | 122 | 122 | match |
| 567 | 26 | 69:9 | 69:34 | 138 | 138 | 138 | match |
| 568 | 28 | 69:35 | 70:10 | 121 | 121 | 121 | match |
| 569 | 29 | 70:11 | 70:39 | 134 | 134 | 134 | match |
| 570 | 15 | 70:40 | 71:10 | 127 | 127 | 127 | match |
| 571 | 18 | 71:11 | 71:28 | 140 | 140 | 140 | match |
| 572 | 13 | 72:1 | 72:13 | 136 | 136 | 136 | match |
| 573 | 15 | 72:14 | 72:28 | 149 | 149 | 149 | match |
| 574 | 19 | 73:1 | 73:19 | 121 | 121 | 121 | match |
| 575 | 18 | 73:20 | 74:17 | 129 | 129 | 129 | match |
| 576 | 30 | 74:18 | 74:47 | 158 | 158 | 158 | match |
| 577 | 28 | 74:48 | 75:19 | 126 | 126 | 126 | match |
| 578 | 26 | 75:20 | 76:5 | 126 | 126 | 126 | match |
| 579 | 20 | 76:6 | 76:25 | 147 | 147 | 147 | match |
| 580 | 25 | 76:26 | 77:19 | 107 | 107 | 107 | match |
| 581 | 31 | 77:20 | 77:50 | 128 | 128 | 128 | match |
| 582 | 30 | 78:1 | 78:30 | 105 | 105 | 105 | match |
| 583 | 25 | 78:31 | 79:15 | 113 | 113 | 113 | match |
| 584 | 31 | 79:16 | 79:46 | 134 | 134 | 134 | match |
| 585 | 42 | 80:1 | 80:42 | 133 | 133 | 133 | match |
| 586 | 29 | 81:1 | 81:29 | 104 | 104 | 104 | match |
| 587 | 25 | 82:1 | 83:6 | 105 | 105 | 105 | match |
| 588 | 28 | 83:7 | 83:34 | 135 | 135 | 135 | match |
| 589 | 27 | 83:35 | 84:25 | 116 | 116 | 116 | match |
| 590 | 22 | 85:1 | 85:22 | 109 | 109 | 109 | match |
| 591 | 32 | 86:1 | 87:15 | 118 | 118 | 118 | match |
| 592 | 30 | 87:16 | 88:26 | 107 | 107 | 107 | match |
| 593 | 23 | 89:1 | 89:23 | 111 | 111 | 111 | match |
| 594 | 27 | 89:24 | 90:20 | 108 | 108 | 108 | match |
| 595 | 29 | 91:1 | 92:14 | 99 | 99 | 99 | match |
| 596 | 26 | 92:15 | 94:8 | 93 | 93 | 93 | match |
| 597 | 27 | 95:1 | 96:19 | 106 | 106 | 106 | match |
| 598 | 12 | 97:1 | 98:7 | 103 | 103 | 103 | match |
| 599 | 18 | 98:8 | 100:9 | 88 | 88 | 88 | match |
| 600 | 21 | 100:10 | 102:8 | 73 | 73 | 73 | match |
| 601 | 17 | 103:1 | 105:5 | 70 | 70 | 70 | match |
| 602 | 14 | 106:1 | 108:3 | 52 | 52 | 52 | match |
| 603 | 14 | 109:1 | 111:5 | 68 | 68 | 68 | match |
| 604 | 15 | 112:1 | 114:6 | 58 | 58 | 58 | match |

## Reproducing

Raw reference data, the comparison scripts and the rendered-DOM dump are kept in the working directory of the verification run (`qdata/`, `compare2.mjs`, `analyze.mjs`, `harness/`, `render-raw.json`). The machine-readable summary is `quran-verification.json`, prepared for the repo root: one object with the sources, the totals, the checks, every difference found and a 604-row table of per-page word counts.