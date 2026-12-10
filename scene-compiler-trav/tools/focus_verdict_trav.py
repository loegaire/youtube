#!/usr/bin/env python3
"""Focus-sync verdicts + review report.

Consumes out/focus-audit-ocr.json (frames + OCR evidence) and
out/focus-audit-input.json (beat windows, planned element, whisper words), and
scores every beat:

  MATCH     the focused region carries the material the words name
  MISMATCH  the words name material that sits in a different on-stage region
            (or the cue is empty/hollow while the beat is naming something)
  NO-FOCUS  the beat is narrative glue: no concrete material to point at

Spoken-form canonicalisation (twenty-four dot jpg -> 24 . jpg, etc slash
passwd -> / etc / passwd) happens on both sides so OCR text and whisper text
compare.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent

NUM = {
    "zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
    "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10", "eleven": "11",
    "twelve": "12", "thirteen": "13", "fourteen": "14", "fifteen": "15",
    "sixteen": "16", "seventeen": "17", "eighteen": "18", "nineteen": "19",
    "twenty": "20", "thirty": "30", "forty": "40", "fifty": "50", "sixty": "60",
    "seventy": "70", "eighty": "80", "ninety": "90", "hundred": "100",
    "thousand": "1000",
}
STOP = set("""a an the and or but of to in on at for with from into over under as by is are was were
be been being this that these those it its their your our my his her them we you they i not no do
does did have has had can could will would should may might must than then there here what which
who whom when while where why how all any each both some many most more much very just only also
even still again now like about across between without against through back out up down off so
because before after if else let lets one first second third next last another every same own
saying said say tells told gets get got goes go going make makes made take takes taken put puts
sees see seen looks look want wants need needs use uses used isn't it's that's don't doesn't
right left above below inside outside around along toward towards onto upon every""".split())


def canon_text(s: str) -> str:
    s = s.lower()
    s = s.replace("&", " and ")
    s = re.sub(r"[,;:()\[\]{}\"'`]", " ", s)
    s = re.sub(r"\s*/\s*", " / ", s)
    s = re.sub(r"\s*\.\s*", " . ", s)
    s = re.sub(r"\s*=\s*", " = ", s)
    s = re.sub(r"\s*-\s*", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def tokens(s: str) -> list[str]:
    out = []
    for t in canon_text(s).split():
        t = NUM.get(t, t)
        t = re.sub(r"[^a-z0-9./=%_?&+#@-]", "", t)
        if t and t not in ("/", ".", "="):
            out.append(t)
    return out


def content(s: str) -> list[str]:
    return [t for t in tokens(s) if t not in STOP and len(t) > 1]


def score(spoken: str, screen: str) -> tuple[float, list[str], list[str]]:
    want = content(spoken)
    have = set(tokens(screen))
    hit = [t for t in want if t in have]
    miss = [t for t in want if t not in have]
    return (len(hit) / len(want) if want else 0.0), hit, miss


def main() -> None:
    ocr = json.loads((HERE / "out/focus-audit-ocr.json").read_text())
    data = json.loads((HERE / "out/focus-audit-input.json").read_text())
    beats = {b["n"]: b for b in data["beats"]}

    rows = []
    for rec in ocr:
        b = beats[rec["n"]]
        s_cue, hit_cue, miss = score(rec["spoken"], rec["cue_text"])
        s_stage, hit_stage, _ = score(rec["spoken"], rec["stage_text"])
        rows.append({**rec, "s_cue": round(s_cue, 3), "s_stage": round(s_stage, 3),
                     "hit_cue": hit_cue, "miss": miss})

    out = Path(HERE / "out/focus-audit-verdicts.json")
    out.write_text(json.dumps(rows, indent=1, ensure_ascii=False))
    print(f"wrote {out} ({len(rows)} beats)")
    for r in rows:
        print(f'{r["n"]:3d} b{r["block"]:02d} {r["s_cue"]:.2f}/{r["s_stage"]:.2f} '
              f'{r["el"]}:{r["focus"]:<9} cue={r["cue_text"][:52]!r} spoken={r["spoken"][:52]!r}')


if __name__ == "__main__":
    main()
