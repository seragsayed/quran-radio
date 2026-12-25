#!/usr/bin/env python3
"""يتأكد إن كل حرف/رمز في صفحات المصحف موجود فعلاً في خط الصفحة (مفيش مربعات فاضية).

الاستخدام:  python3 tools/check_glyphs.py [1 2 50 ...]
بيرجع كود خروج 1 لو فيه أي رمز ناقص.
"""
import json, os, sys, glob
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = {}

def cmap_for(font_name):
    if font_name in CACHE:
        return CACHE[font_name]
    f = "QCF4_QBSML.woff2" if font_name == "QCF4_QBSML" else font_name + "_W.woff2"
    path = os.path.join(ROOT, "fonts", "qcf", f)
    cps = set(TTFont(path).getBestCmap().keys()) if os.path.exists(path) else None
    CACHE[font_name] = cps
    return cps

def check_page(n):
    key = "%03d" % n
    p = os.path.join(ROOT, "quran", "qcf", key + ".json")
    if not os.path.exists(p):
        return key, None, ["missing page file"]
    d = json.load(open(p, encoding="utf-8"))
    missing = []
    total = 0
    for ln in d["lines"]:
        for w in ln["words"]:
            cps = cmap_for(w["font"])
            if cps is None:
                missing.append("%s:font-file-missing" % w["font"])
                continue
            for ch in w["char"]:
                total += 1
                if ord(ch) not in cps:
                    missing.append("%s:U+%04X" % (w["font"], ord(ch)))
    return key, total, missing

def main():
    pages = [int(a) for a in sys.argv[1:]] or [1, 2, 3, 50, 100, 300, 604]
    bad = 0
    for n in pages:
        key, total, missing = check_page(n)
        uniq = sorted(set(missing))
        print("page %s: glyphs %s, missing %d%s" % (key, total if total is not None else "-", len(uniq),
              (" -> " + ", ".join(uniq[:6])) if uniq else ""))
        bad += len(uniq)
    print("TOTAL MISSING:", bad)
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
