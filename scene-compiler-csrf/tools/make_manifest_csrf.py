#!/usr/bin/env python3
"""Build kaggle-tts/manifest/segments.json from the CSRF script dialogue.

17 script blocks; the two quiz blocks are split into
  question  -> "Six seconds. <verdict>"   (build_audio.py cuts the hold after
"Six seconds." using silencedetect), so the batch carries 19 segments.

TTS normalisation (house rules): acronyms spelled with dots, standalone
HTTP methods pronounced as words, SameSite -> "Same Site", digits already
written out in the script.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_script  # noqa: E402

SCRIPT = ROOT.parent / "portswigger-series/scripts/csrf/script.md"

ACRO = {
    "CSRF": "C.S.R.F.",
    "CVE": "C.V.E.",
    "DNS": "D.N.S.",
    "CISA": "C.I.S.A.",
    "CMS": "C.M.S.",
    "ASP.NET": "A.S.P. dot NET",
    "POST": "post",
    "GET": "get",
    "URL": "U.R.L.",
    "url": "U.R.L.",
    "HackerOne": "Hacker One",
    "SameSite": "Same Site",
    "csrf": "C.S.R.F.",
}


def norm_text(s: str) -> str:
    # longest tokens first so ASP.NET wins over any suffix match
    for k in sorted(ACRO, key=len, reverse=True):
        s = re.sub(rf"(?<![\w.]){re.escape(k)}(?![\w])", ACRO[k], s)
    s = s.replace("  ", " ")
    return s.strip()


def sentences(text: str):
    return [p.strip() for p in re.split(r"(?<=[.?!])\s+", text.strip()) if p.strip()]


def main() -> None:
    _parts, blocks = parse_script(SCRIPT)
    if len(blocks) != 17:
        raise SystemExit(f"{len(blocks)} blocks")
    segs = []
    n = 0
    for bi, b in enumerate(blocks, 1):
        d = b["dialogue"].strip()
        sents = sentences(d)
        quiz = bi in (7, 14)
        if not quiz:
            n += 1
            segs.append({"id": f"{n:03d}", "text": norm_text(d)})
            continue
        k = next(i for i, s in enumerate(sents) if s.lower().startswith("six seconds"))
        n += 1
        segs.append({"id": f"{n:03d}", "text": norm_text(" ".join(sents[:k]))})
        n += 1
        segs.append({"id": f"{n:03d}", "text": norm_text(" ".join(sents[k:]))})
    out = ROOT / "kaggle-tts/manifest/segments.json"
    out.write_text(json.dumps(segs, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    total = sum(len(s["text"].split()) for s in segs)
    print(f"wrote {out}: {len(segs)} segments, {total} words")
    for s in segs:
        print(f"{s['id']} [{len(s['text'].split()):3d}w] {s['text'][:110]}")


if __name__ == "__main__":
    main()
