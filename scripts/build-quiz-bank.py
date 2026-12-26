#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build-quiz-bank.py — يبني بنك أسئلة المسابقة التفاعلية (بند ١٤٩)

كل سؤال في المسابقة بيتولّد من بيانات الريبو نفسها، مفيش سؤال ولا إجابة
مكتوبة بإيد في الكود:

  • quran/surahs.json        → رقم السورة، اسمها، عدد آياتها، مكية/مدنية
  • quran/text/uthmani.json  → أول آية في كل سورة (مشروع تنزيل)
  • tafsir.json.gz           → معنى الآية من التفسير الميسر (نفس مصدر زرار «تفسير»)

المخرجات: quiz-bank.json (ملف واحد صغير، التطبيق بيحمّله مرة واحدة)

  {
    meta:   {what, from, builder, count}
    surahs: [{n, name, ayahs, place}]          ← 114 سورة
    first:  [{n, text}]                        ← أول آية في كل سورة
    tafsir: [{k:"2:2", a:"نص الآية", t:"معناها"}] ← جملة كاملة من التفسير
  }

قواعد الجودة في قسم التفسير (عشان السؤال يبقى مفهوم ومربوط بالآية فعلًا):
  • الآية قصيرة تبان كاملة على شاشة 320px.
  • التفسير لازم يبدأ بجملة كاملة (نهاية جملة جوه الحد)، مش مقطوعة.
  • الجملة لازم تشيل كلمتين من كلمات الآية نفسها (بعد شيل التشكيل) — ده اللي
    بيضمن إنها بتفسّر الآية دي، مش اللي قبلها.
  • الجملة متوقفش على كلمة معلّقة (قال، فقال، أن، من …) لأن المعنى يبقى ناقص.

لو النص القرآني أو التفسير اتغيّر، أعِد تشغيل السكربت:
    python3 scripts/build-quiz-bank.py
"""

import gzip
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

MAX_AYAH = 90          # أقصى طول لنص الآية في سؤال «معنى الآية»
MIN_TAF = 45           # أقل طول للتفسير الأصلي
MAX_GLOSS = 92         # أقصى طول للجملة اللي بتعرض كإجابة
MIN_GLOSS = 40         # أقل طول للجملة

SKIP_MARKERS = ("سبق الكلام", "تقدَّم", "سيأتي", "في الآية", "هذه الآية", "الآية السابقة")
SKIP_START = ("وأما", "أما ", "وكذلك", "وكذا")
DANGLING = {
    "قال", "قالوا", "فقال", "فقالوا", "للملك", "يعني", "أي", "مثل", "وهو", "وهي",
    "ثم", "أن", "إن", "في", "من", "على", "إلى", "عن", "أنهم", "و", "أو", "لكن",
}
# ضمائر وأدوات بتتكرر في كل آية تقريبًا — مش دليل إن الجملة بتفسّر الآية دي
STOP = {
    "اولئك", "هولاء", "الذين", "الذي", "التي", "ذلك", "هذه", "هذا", "كانوا",
    "كان", "يكون", "انهم", "منهم", "عليهم", "اليهم", "لهم", "بهم", "وما",
    "ومن", "ولا", "انما", "كل", "بعض", "غير", "حين", "يوم", "شيء", "قوم",
    "الناس", "الله", "ربهم", "ربك", "ربه", "عذاب", "جنه", "نار",
}

DIAC = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
CLEAN = re.compile(r"\s+")


def norm(s):
    return CLEAN.sub(" ", (s or "")).strip()


def bare(s):
    """نص من غير تشكيل ولا تطويل، وبألف موحّدة — للمقارنة بس."""
    s = DIAC.sub("", s or "")
    for a in ("أ", "إ", "آ", "ٱ"):
        s = s.replace(a, "ا")
    s = s.replace("ى", "ي").replace("ؤ", "و").replace("ئ", "ي").replace("ة", "ه")
    return s


def gloss_of(taf):
    """أول جملة كاملة تشرح الآية. مفيش نهاية جملة جوه الحد = مفيش سؤال."""
    t = norm(taf)
    if not t:
        return ""
    cut = -1
    for ch in ("؛", ".", "؟", "!", ":"):
        i = t.find(ch)
        if i > 0 and (cut < 0 or i < cut):
            cut = i
    if cut < 0:
        return ""
    g = t[:cut].strip(" -،")
    if len(g) > MAX_GLOSS:
        return ""
    return g


def tied_to_ayah(ayah, gloss):
    """هل الجملة فيها كلمتين من كلمات الآية على الأقل (بعد شيل التشكيل)؟
    كلمة واحدة ممكن تبقى ضمير بيتكرر في أي جملة، فبنطلب اتنين."""
    words = [w for w in bare(ayah).split() if len(w) >= 4 and w not in STOP]
    gb = bare(gloss)
    hits = 0
    for w in words:
        if w in gb:
            hits += 1
            if hits >= 2:
                return True
    return False


def main():
    with open(os.path.join(ROOT, "quran/surahs.json"), encoding="utf-8") as f:
        surahs = json.load(f)
    with open(os.path.join(ROOT, "quran/text/uthmani.json"), encoding="utf-8") as f:
        quran = json.load(f)
    with gzip.open(os.path.join(ROOT, "tafsir.json.gz"), "rt", encoding="utf-8") as f:
        tafsir = json.load(f)

    # ١) بيانات السور — من quran/surahs.json زي ما هي
    meta_surahs = []
    for s in surahs:
        meta_surahs.append({
            "n": int(s["number"]),
            "name": s["name"],
            "ayahs": int(s["numberOfAyahs"]),
            "place": s.get("placeAr") or ("مكية" if s.get("revelationType") == "Meccan" else "مدنية"),
        })

    # ٢) أول آية في كل سورة — من النص العثماني، والعدد لازم يطابق surahs.json
    first = []
    for s in meta_surahs:
        node = quran["surahs"].get(str(s["n"]))
        if not node or not node.get("verses"):
            raise SystemExit("سورة %s مش موجودة في uthmani.json" % s["n"])
        if len(node["verses"]) != s["ayahs"]:
            raise SystemExit(
                "عدد آيات سورة %s مختلف: surahs.json=%s uthmani=%s"
                % (s["n"], s["ayahs"], len(node["verses"]))
            )
        first.append({"n": s["n"], "text": norm(node["verses"][0]["text_uthmani"]).lstrip("\ufeff")})

    # ٣) معاني الآيات — من التفسير الميسر بفلاتر الجودة
    taf_items = []
    for surah_no, node in quran["surahs"].items():
        for v in node["verses"]:
            key = v["verse_key"]
            ayah = norm(v["text_uthmani"]).lstrip("\ufeff")
            if not ayah or len(ayah) > MAX_AYAH:
                continue
            taf = tafsir.get(key)
            if not taf or len(norm(taf)) < MIN_TAF:
                continue
            g = gloss_of(taf)
            if len(g) < MIN_GLOSS:
                continue
            if any(m in g for m in SKIP_MARKERS):
                continue
            if g.startswith(SKIP_START):
                continue
            if g.split()[-1].strip("،") in DANGLING:
                continue
            if not tied_to_ayah(ayah, g):
                continue
            taf_items.append({"k": key, "a": ayah, "t": g})

    out = {
        "meta": {
            "what": "بنك أسئلة المسابقة التفاعلية — مولّد من بيانات الريبو، مش مكتوب بإيد",
            "from": ["quran/surahs.json", "quran/text/uthmani.json", "tafsir.json.gz"],
            "builder": "scripts/build-quiz-bank.py",
            "count": {"surahs": len(meta_surahs), "first": len(first), "tafsir": len(taf_items)},
        },
        "surahs": meta_surahs,
        "first": first,
        "tafsir": taf_items,
    }
    dst = os.path.join(ROOT, "quiz-bank.json")
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", dst, out["meta"]["count"], os.path.getsize(dst), "bytes")


if __name__ == "__main__":
    main()
