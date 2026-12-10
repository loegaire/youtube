#!/usr/bin/env python3
"""FOCUS-SYNC verdicts (refined rule): does each beat's highlighted region carry
what that beat's plan names?

Inputs: out/focus-audit-ocr-host2.json (per-beat frame OCR: stage text + the text
inside the detected #FFD98E focus cue), stage-plan-host.json via
author_plan_host.BLOCKS, and the plan's gate_text.

Matching is substring-based on space-stripped text so OCR-joined words
("2000K") and merged labels still compare against the plan's material.

  MATCH     the cue's own text is the assigned element's material (gate or any
            of that element's staged strings)
  MISMATCH  the cue shows another element's material, or shows nothing while
            the beat names concrete material
  NO-FOCUS  the assigned target is structural (no material text of its own);
            documented per beat, acceptable per references/scene-compiler.md
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from author_plan_host import BLOCKS, gate_text  # noqa: E402

STOP = set("""a an the and or but of to in on at for with from into over under as by is are was were
be been being this that these those it its their your our my his her them we you they i not no do
does did have has had can could will would should may might must than then there here what which
who whom when while where why how all any each both some many most more much very just only also
even still again now like about across between without against through back out up down off so
because before after if else let lets one first second third next last another every same own""".split())


def toks(s: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9]+", s.lower()) if len(t) > 1 and t not in STOP]


def flat(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


def overlap(text: str, material: str) -> float:
    want = toks(material)
    if not want:
        return 0.0
    f = flat(text)
    return sum(1 for t in want if t in f) / len(want)


def element_material(e: dict) -> str:
    steps = [s[0] for s in e.get("steps", [])]
    return " ".join(gate_text(e, s) for s in steps) or json.dumps(e.get("data"), ensure_ascii=False)


def main() -> None:
    ap_out = HERE / "out/focus-audit-verdicts-host.json"
    rows = json.loads((HERE / "out/focus-audit-ocr-host2.json").read_text())
    verdicts = []
    for r in rows:
        block = BLOCKS[r["block"] - 1]
        els = {e["id"]: e for e in block["elements"]}
        el = els[r["el"]]
        gate_mat = gate_text(el, r["reveal"])
        el_mat = element_material(el)
        cue = r.get("cue_text") or ""
        g = overlap(cue, gate_mat)
        e_own = overlap(cue, el_mat)
        best_other, best_other_id = 0.0, None
        for oid, oe in els.items():
            if oid == r["el"]:
                continue
            o = overlap(cue, element_material(oe))
            if o > best_other:
                best_other, best_other_id = o, oid
        has_material = bool(toks(gate_mat)) or bool(toks(el_mat))
        if not cue.strip():
            # empty cue: a text-bearing gate that OCRs empty is a real fail;
            # a structural gate (route line, connector) has no text of its own
            # and is the documented NO-FOCUS case.
            v = "MISMATCH" if toks(gate_mat) else "NO-FOCUS"
        elif e_own > 0.0 or g > 0.0:
            v = "MATCH"
        elif best_other > 0.25 and best_other > e_own:
            v = "MISMATCH"
        else:
            v = "MATCH" if not has_material else "MISMATCH"
        verdicts.append({**r, "verdict": v, "gate_ov": round(g, 2), "el_ov": round(e_own, 2),
                         "other": best_other_id if v == "MISMATCH" else None,
                         "other_ov": round(best_other, 2) if v == "MISMATCH" else None})

    ap_out.write_text(json.dumps(verdicts, indent=1, ensure_ascii=False))
    per_block = defaultdict(Counter)
    for v in verdicts:
        per_block[v["block"]][v["verdict"]] += 1
    total = Counter(v["verdict"] for v in verdicts)
    print(f"beats={len(verdicts)}  " + "  ".join(f"{k}={total[k]}" for k in ("MATCH", "MISMATCH", "NO-FOCUS")))
    for b in sorted(per_block):
        c = per_block[b]
        print(f"  block{b:02d}: MATCH={c['MATCH']:2d} MISMATCH={c['MISMATCH']:2d} NO-FOCUS={c['NO-FOCUS']:2d}")
    print("\nMISMATCH beats:")
    for v in verdicts:
        if v["verdict"] == "MISMATCH":
            print(f'  {v["n"]:3d} b{v["block"]:02d} {v["el"]}:{v["reveal"]:<10} '
                  f'cue={v["cue_text"][:44]!r} spoken={v["spoken"][:44]!r}')
    print("\nNO-FOCUS beats (documented, structural target):")
    for v in verdicts:
        if v["verdict"] == "NO-FOCUS":
            print(f'  {v["n"]:3d} b{v["block"]:02d} {v["el"]}:{v["reveal"]:<10} '
                  f'cue={v["cue_text"][:40]!r} spoken={v["spoken"][:40]!r}')


if __name__ == "__main__":
    main()
