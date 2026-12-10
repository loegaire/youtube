#!/usr/bin/env python3
"""OCR-verified focus overrides (FOCUS-SYNC GATE, precheck stage).

The lexical assignment in tools/emit_pace_host.py scores gate TEXT. The gate
is measured on RENDERED PIXELS: a region can hold the right string and still
read wrong (ellipsised wrap, a 15 px sliver, an icon in the crop). So after a
precheck capture this tool OCRs the real crop for every candidate region of a
beat and keeps the one whose pixels carry the spoken words.

Inputs:  qa-precheck/bNN/kNN.png (full 1920x1080 frame at the beat's focus
         moment), the emitted plan + manifest, out/focus-elems.json regions.
Output:  out/focus-override.json  {block: {beat_no: {el, gate}}}

tools/emit_pace_host.py applies this file after its lexical pass, so the
override survives re-emits.

Usage: /usr/bin/python3 tools/refocus_ocr_host.py [--max-cand 4] [--only-bad]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_lex import gate_text, material, score  # noqa: E402
import focus_geom  # noqa: E402

TMP = Path(tempfile.mkdtemp(prefix="refocus_"))
OCR = None


def ocr_crop(img: Image.Image) -> str:
    global OCR
    if OCR is None:
        from rapidocr_onnxruntime import RapidOCR
        OCR = RapidOCR()
    if img.width < 24 or img.height < 12:
        return ""
    up = max(2.0, min(3.0, 150.0 / img.height))
    big = img.resize((int(img.width * up), int(img.height * up)), Image.LANCZOS)
    p = TMP / "c.png"
    big.save(p)
    res, _ = OCR(str(p))
    return re.sub(r"\s+", " ", " ".join(x[1] for x in (res or []))).strip()


def crop_rect(img: Image.Image, rect: dict, pad: int = 8) -> Image.Image:
    x0 = int(round(rect["cx"] - rect["w"] / 2)) - pad
    y0 = int(round(rect["cy"] - rect["h"] / 2)) - pad
    x1 = int(round(rect["cx"] + rect["w"] / 2)) + pad
    y1 = int(round(rect["cy"] + rect["h"] / 2)) + pad
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(img.width, x1), min(img.height, y1)
    return img.crop((x0, y0, x1, y1))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", default=str(HERE / "stage-plan-host.json"))
    ap.add_argument("--manifest", default=str(HERE / "out/beat-manifest.json"))
    ap.add_argument("--elems", default=str(HERE / "out/focus-elems.json"))
    ap.add_argument("--frames", default=str(HERE / "qa-precheck"))
    ap.add_argument("--out", default=str(HERE / "out/focus-override.json"))
    ap.add_argument("--max-cand", type=int, default=5)
    ap.add_argument("--only-bad", action="store_true", default=True,
                    help="only beats whose current cue measures < 0.2 (default)")
    ap.add_argument("--all", action="store_true", help="re-measure every beat")
    args = ap.parse_args()

    plan = json.loads(Path(args.plan).read_text())
    man = json.loads(Path(args.manifest).read_text())
    elems = json.loads(Path(args.elems).read_text())
    frames = Path(args.frames)
    overrides: dict[str, dict[str, dict]] = {}
    changed = 0
    total = 0

    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        els = {e["id"]: e for e in pb["elements"]}
        beat_of = {id(b): i for i, b in enumerate(mb["beats"])}
        # gates revealed on or before each beat
        revealed: dict[str, list[str]] = {eid: [] for eid in els}
        for k, b in enumerate(mb["beats"]):
            for g, _kd in (b.get("reveals") or [[b["reveal"], b["kind"]]]):
                if g not in revealed[b["el"]]:
                    revealed[b["el"]].append(g)
            for ex in b.get("extra") or []:
                if ex["el"] in revealed:
                    for g, _kd in ex["reveals"]:
                        if g not in revealed[ex["el"]]:
                            revealed[ex["el"]].append(g)
            png = frames / f"b{bi:02d}" / f"k{k:02d}.png"
            if not png.exists():
                continue
            total += 1
            img = Image.open(png).convert("RGB")
            beat = dict(b)
            want = material(b["cap"])
            if not want:
                continue
            # current cue measurement
            cur_el = b.get("focusEl", b["el"])
            regs = (elems.get(f"{bi}:{cur_el}") or {}).get("regions") or {}
            reg = regs.get(b["focus"]) or regs.get(b["reveal"])
            cur_txt = ocr_crop(crop_rect(img, focus_geom.screen_rect(pb, beat, reg, cur_el))) if reg else ""
            cur_sc = score(want, cur_txt)[1]
            if not args.all and cur_sc >= 0.2:
                continue
            # candidates: gates of every element revealed so far — the gate's
            # staged TEXT must name the spoken words (that is what the audit's
            # "available" list means); OCR then decides which one really reads.
            cands = []
            for eid in els:
                regs2 = (elems.get(f"{bi}:{eid}") or {}).get("regions") or {}
                for g in revealed[eid]:
                    r = regs2.get(g)
                    if not r:
                        continue
                    lx = score(want, gate_text(els[eid], g, regs2))[1]
                    if lx <= 0.0:
                        continue
                    cands.append((lx, eid, g, r))
            if not cands:
                continue
            cands.sort(reverse=True)
            cands = cands[:args.max_cand]
            # rank by pixel OCR score first, then by lexical score of gate text
            ranked = []
            for lx, eid, g, r in cands:
                t = ocr_crop(crop_rect(img, focus_geom.screen_rect(pb, {**beat, "el": eid}, r, eid)))
                px = score(want, t)[1]
                ranked.append((px + 0.001 * lx, px, eid, g, t))
            ranked.sort(reverse=True)
            best_sc, best_px, best_el, best_g, best_t = ranked[0]
            if best_px >= max(0.2, cur_sc + 1e-9) and (best_el, best_g) != (cur_el, b["focus"]):
                overrides.setdefault(str(bi), {})[str(k + 1)] = {"el": best_el, "gate": best_g}
                changed += 1
                print(f"b{bi:02d} k{k+1:02d} {cur_el}:{b['focus']}({cur_sc:.2f}) -> "
                      f"{best_el}:{best_g}({best_px:.2f})  {best_t[:54]!r}")
            elif cur_sc < 0.2 and best_px < 0.2:
                print(f"b{bi:02d} k{k+1:02d} NO-CANDIDATE carries the words "
                      f"(best {best_px:.2f} {best_el}:{best_g}) {best_t[:40]!r}")

    Path(args.out).write_text(json.dumps(overrides, indent=1))
    print(f"beats scanned={total} overrides={changed} -> {args.out}")


if __name__ == "__main__":
    main()
