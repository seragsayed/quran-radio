# quran/text — the bundled Uthmani text

The mushaf draws its text from here instead of from a third-party API.

## What is in this folder

| File | What it is |
| --- | --- |
| `uthmani.json` | the text: 114 surahs, 6,236 ayahs, one surah per line |
| `manifest.json` | provenance, sha256 of the bundle and of every surah, totals, the page map hash |
| `NOTICE.txt` | the source copyright block, verbatim, plus the source link |

Source: **Tanzil Quran Text (Uthmani, Version 1.1)**, Tanzil Project, <https://tanzil.net/>.
Licence: Creative Commons Attribution 3.0. The text is copied verbatim; this project does not edit it.

## Shape

```json
{
  "schema": "quran-text-bundle/1",
  "source": { "name": "...", "project": "Tanzil Project", "version": "1.1", "license": "Creative Commons Attribution 3.0", "copyright": "...", "url": "..." },
  "basmala": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
  "surahs": {
    "1": { "basmala": null, "verses": [ { "verse_key": "1:1", "text_uthmani": "..." } ] },
    "2": { "basmala": "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", "verses": [ { "verse_key": "2:1", "text_uthmani": "الٓمٓ" } ] }
  }
}
```

Two rules a reader of this file needs:

1. **The basmala is not inside the first ayah.** Tanzil writes it at the start of ayah 1 for surahs 2–114; here it is stored once per surah in `basmala` and the ayah holds only the ayah. Put it back in front of ayah 1 and the source line is reproduced byte for byte — the build checks exactly that, ayah by ayah.
2. **Two surahs carry a shadda in the basmala.** 95 (At-Tin) and 97 (Al-Qadr) have `بِّسْمِ` with a shadda on the ب, as Tanzil gives it. Draw the basmala from the surah's own `basmala` field, not from a hardcoded string, or those two lose the mark.

Surah 1 has no separate basmala (its basmala *is* ayah 1). Surah 9 has none.

## Building and checking

```bash
node scripts/build-quran-text.mjs              # download the pinned file and rebuild everything
node scripts/build-quran-text.mjs --offline    # rebuild from scripts/.cache (git-ignored)
node scripts/build-quran-text.mjs --check      # integrity against the manifest, no network
node scripts/build-quran-text.mjs --check-source   # re-download and prove the bundle is unchanged
node verify/render-check.mjs                   # paint all 604 pages from the bundle and diff
```

`.github/workflows/quran-text.yml` runs the last three on every push.

When Tanzil publishes a new version: change `SOURCE.version` and `SOURCE.url` in the build script, run the build, run the checks, commit the new bundle and manifest together. Subscribe to <https://tanzil.net/updates/> — the licence asks users of the text to be able to track changes.
