#!/usr/bin/env python3
"""Verdict-exact focus fixer: for each MISMATCH beat, try every visible region
candidate (element, gate) and pick the one that makes tools/focus_audit.py's
verdict MATCH, using the audit's own cached frame OCR tokens and rules.

Writes picks into out/focus-map.json (overrides win at emit time).
Usage: python3 tools/fix_focus_verdict.py --audit qa-focus/v12 [--apply]
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
import focus_audit as FA  # noqa: E402
from focus_geom import pose  # noqa: E402
from refocus_v9 import rect_of  # noqa: E402


def whole_rect(frames, bi, el, scale, px, py):
    fr = frames[el]
    cx = fr["x"] * scale + px + 960
    cy = fr["y"] * scale + py + 540
    w = (fr["w"] - 20) * scale
    h = (fr["h"] - 20) * scale
    return (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)


def raw_cover(tk, box):
    """fraction of the token's area geometrically inside the rect (no pad)"""
    b = tk["box"]
    ix = max(0.0, min(b[2], box[2]) - max(b[0], box[0]))
    iy = max(0.0, min(b[3], box[3]) - max(b[1], box[1]))
    area = max(1.0, (b[2] - b[0]) * (b[3] - b[1]))
    return (ix * iy) / area


def verdict(tokens, box, spoken, elements, scale, px, py, focus_id):
    inb = [tk for tk in tokens if FA.in_box(tk, box)]
    inside_txt = " ".join(tk["txt"] for tk in inb).lower()
    inside_tok = FA.toks(inside_txt)
    i_stems = {FA.stem(x) for x in inside_tok} | inside_tok
    hit_in = [w for w in spoken if FA.found(w, inside_txt, i_stems, inside_tok)]
    other = []
    for tk in tokens:
        if FA.in_box(tk, box):
            continue
        cx = (tk["box"][0] + tk["box"][2]) / 2
        cy = (tk["box"][1] + tk["box"][3]) / 2
        o = FA.owner_of(cx, cy, elements, scale, px, py)
        if o is not None and o != focus_id:
            other.append(tk)
    other_txt = " ".join(tk["txt"] for tk in other).lower()
    other_tok = FA.toks(other_txt)
    o_stems = {FA.stem(x) for x in other_tok} | other_tok
    hit_out = [w for w in spoken if w not in hit_in and FA.found(w, other_txt, o_stems, other_tok)]
    score = min(1.0, len(hit_in) / max(1, min(len(spoken), 4)))
    better = len(hit_out) > len(hit_in)
    ok = bool(spoken) and (score >= 0.34 or (hit_in and not better))
    # geometric margin: how well the hit-bearing tokens sit inside the rect
    mins = [raw_cover(tk, box) for tk in inb if any(w in tk["txt"].lower() for w in hit_in)] if hit_in else []
    margin = min(mins) if mins else 0.0
    return ok, hit_in, hit_out, inside_txt, margin


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audit", default=str(HERE / "qa-focus/v12"))
    ap.add_argument("--map", default=str(HERE / "out/focus-map.json"))
    ap.add_argument("--elems", default=str(HERE / "out/focus-elems.json"))
    ap.add_argument("--manifest", default=str(HERE / "out/beat-manifest.json"))
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    adir = Path(args.audit)
    rows = json.loads((adir / "audit.json").read_text())["rows"]
    elems = json.loads(Path(args.elems).read_text())
    man = json.loads(Path(args.manifest).read_text())
    fmap = json.loads(Path(args.map).read_text())

    flat = []
    for bi, bl in enumerate(man["blocks"], 1):
        for k, b in enumerate(bl["beats"]):
            flat.append((bi, bl, b, k))

    fixed, stuck = [], []
    for i, r in enumerate(rows):
        if r["verdict"] != "MISMATCH":
            continue
        bi, bl, b, k = flat[i]
        frames = {e["id"]: e["frame"] for e in bl["elements"]}
        scale, px, py = pose(b, bl["elements"])
        pre = {x["reveal"] for x in bl["beats"][:k]} | {b["reveal"]}
        tokens = json.loads((adir / "ocr" / f"{i:06d}.json").read_text())["tokens"]
        spoken = r["spoken"]
        # current assignment for reference
        best = None
        for el in [e["id"] for e in bl["elements"]]:
            e = elems.get(f"{bi}:{el}")
            if not e:
                continue
            gates = set(e.get("gates") or [])
            cand = [(g, rect_of(elems, frames, bi, el, g, scale, px, py))
                    for g in e["regions"]
                    if not (g in gates and g not in pre)]
            cand.append(("element", whole_rect(frames, bi, el, scale, px, py)))
            for gate, rect in cand:
                if not rect or (rect[3] - rect[1]) < 9:
                    continue
                box = tuple(int(v) for v in rect)
                ok, hin, hout, itxt, margin = verdict(tokens, box, spoken, bl["elements"], scale, px, py, el)
                if not ok:
                    continue
                area = (rect[2] - rect[0]) * (rect[3] - rect[1])
                robust = 1 if margin >= 0.75 else 0
                key = (robust, len(hin), -area)
                if best is None or key > best[0]:
                    best = (key, el, gate, hin, hout, area, margin)
        if best:
            _, el, gate, hin, hout, area, margin = best
            fixed.append((f"{bi}:{b['id']}", r["said"], el, gate, hin, hout, round(margin, 2)))
            fmap[f"{bi}:{b['id']}"] = {"focusEl": el, "focus": gate, "score": 1.0,
                                       "hit": hin, "said": r["said"], "source": "verdict-v12"}
        else:
            stuck.append((f"{bi}:{b['id']}", r["said"], r["hits_out"]))

    print(f"mismatch={len(fixed) + len(stuck)} fixed={len(fixed)} stuck={len(stuck)}")
    for x in fixed:
        print("  FIX", x[0], repr(x[1][:44]), "->", f"{x[2]}:{x[3]}", x[4], "out_left", x[5])
    for x in stuck:
        print("  STUCK", x)
    if args.apply:
        Path(args.map).write_text(json.dumps(fmap, indent=1, ensure_ascii=False))
        print("applied; map entries:", len(fmap))


if __name__ == "__main__":
    main()
