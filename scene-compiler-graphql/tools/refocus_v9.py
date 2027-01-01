#!/usr/bin/env python3
"""Audit-driven focus re-point (v9 -> v10).

Reads the rendered master's focus audit (qa-focus/<tag>/audit.json + cached
per-frame OCR tokens) and, for every MISMATCH beat, finds the staged region
(element + gate) whose screen rect actually carries the spoken words that the
audit found staged OUTSIDE the cue. Writes those picks into out/focus-map.json
as overrides (overrides win in tools/emit_scenes_graphql.py).

Geometry: out/focus-elems.json (tools/focus-probe.mjs) gives every element's
named regions; element position = spec.frame.x/y (stage.tsx line 169); the cue
is drawn INSIDE the camera, so screen = stage*scale + cam + (960,540) using
tools/focus_geom.pose().

Usage:
  python3 tools/refocus_v9.py [--audit qa-focus/v9] [--apply] [--dry]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_geom import pose  # noqa: E402
from focus_audit import found, toks as audit_toks, stem  # noqa: E402

STOP = set("""a an the and or but if then than that this these those of to in on at for from with by as is are was were be been being it its
you your we our they their he she his her i me my mine do does did done have has had not no so just like about into over after before when while
because what which who whom whose how why there here also very much many more most some any each every all both one two three first second
can could should would will shall may might must going get got make makes made say said says look looks now out up down off again still
then them their with without within into onto over under again further once here there when where why how all any both each few more""".split())


def norm_toks(s: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9]+", s.lower()) if t not in STOP and len(t) > 1]


def rect_of(elems_probe, frames, bi, el, gate, scale, px, py):
    e = elems_probe.get(f"{bi}:{el}")
    if not e:
        return None
    reg = e["regions"].get(gate)
    if not reg:
        return None
    fr = frames[el]
    cx = fr["x"] + reg["x"]
    cy = fr["y"] + reg["y"]
    sx = cx * scale + px + 960
    sy = cy * scale + py + 540
    # graphql stage draws the cue at exactly reg.w x reg.h (no inflation)
    w = reg["w"] * scale
    h = reg["h"] * scale
    return (sx - w / 2, sy - h / 2, sx + w / 2, sy + h / 2)


def pad(b, p=10):
    return (b[0] - p, b[1] - p, b[2] + p, b[3] + p)


def contains(b, pt):
    return b[0] <= pt[0] <= b[2] and b[1] <= pt[1] <= b[3]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audit", default=str(HERE / "qa-focus/v9"))
    ap.add_argument("--map", default=str(HERE / "out/focus-map.json"))
    ap.add_argument("--elems", default=str(HERE / "out/focus-elems.json"))
    ap.add_argument("--manifest", default=str(HERE / "out/beat-manifest.json"))
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    audit_dir = Path(args.audit)
    rows = json.loads((audit_dir / "audit.json").read_text())["rows"]
    elems_probe = json.loads(Path(args.elems).read_text())
    man = json.loads(Path(args.manifest).read_text())
    fmap = json.loads(Path(args.map).read_text())

    beats, block_meta = [], {}
    for bi, blk in enumerate(man["blocks"], 1):
        frames = {e["id"]: e["frame"] for e in blk["elements"]}
        block_meta[bi] = {"frames": frames, "elements": blk["elements"],
                          "beats": blk["beats"]}
        for b in blk["beats"]:
            beats.append({"bi": bi, **b})

    # cached ocr tokens per frame index
    def tokens(i):
        p = audit_dir / "ocr" / f"{i:06d}.json"
        if not p.exists():
            return [], None
        d = json.loads(p.read_text())
        return d.get("tokens") or [], d.get("box")

    picks, stats = {}, {"mismatch": 0, "resolved": 0, "unresolved": 0}
    detail = []
    idx_by_key = {}
    for i, b in enumerate(beats):
        idx_by_key[(b["bi"], b["id"])] = i

    for r in rows:
        if r["verdict"] != "MISMATCH":
            continue
        stats["mismatch"] += 1
        bi, bid = r["block"], r["id"]
        i = idx_by_key[(bi, bid)]
        b = beats[i]
        blk = block_meta[bi]
        frames = blk["frames"]
        toks, box = tokens(i)
        hits = set(r.get("hits_out") or [])
        if not hits:
            # fall back to content words of the sentence that are NOT in the cue
            hits = set(r["spoken"]) - set(r.get("hits_in") or []) - STOP
        scale, px, py = pose(b, blk["elements"])
        # revealed gates at this beat
        k = next(j for j, x in enumerate(blk["beats"]) if x["id"] == bid)
        pre = {x["reveal"] for x in blk["beats"][:k]} | {b["reveal"], "element"}
        best = None
        for el in [e["id"] for e in blk["elements"]]:
            e = elems_probe.get(f"{bi}:{el}")
            if not e:
                continue
            gates = set(e.get("gates") or [])
            for gate in e["regions"]:
                # gate-backed regions are opaque until revealed; plain reg()
                # regions (not in `gates`) are always visible
                if gate in gates and gate not in pre:
                    continue
                rect = rect_of(elems_probe, frames, bi, el, gate, scale, px, py)
                if not rect:
                    continue
                rp = pad(rect, 10)
                inside = [tk for tk in toks if contains(rp, ((tk["box"][0] + tk["box"][2]) / 2, (tk["box"][1] + tk["box"][3]) / 2))]
                inside_txt = " ".join(tk["txt"] for tk in inside).lower()
                inside_tok = audit_toks(inside_txt)
                i_stems = {stem(x) for x in inside_tok} | inside_tok
                cover = {w for w in hits if found(w, inside_txt, i_stems, inside_tok)}
                if not cover:
                    continue
                area = (rect[2] - rect[0]) * (rect[3] - rect[1])
                # full coverage of the audit's out-words first, then smaller rect
                score = (len(cover), -area)
                if best is None or score > best[0]:
                    best = (score, el, gate, sorted(cover), area, rect)
        key = f"{bi}:{bid}"
        if best and len(best[3]) >= max(1, (len(hits) + 1) // 2):
            _, el, gate, cover, area, rect = best
            picks[key] = {"focusEl": el, "focus": gate, "score": round(len(cover) / max(1, min(len(hits), 4)), 2),
                          "hit": cover, "said": r["said"], "source": "audit-v9-refit"}
            stats["resolved"] += 1
            detail.append((key, r, el, gate, cover, rect))
        else:
            stats["unresolved"] += 1
            detail.append((key, r, None, None, (best[2] if best else None), None))

    print(json.dumps(stats))
    for key, r, el, gate, cover, rect in detail:
        tag = "-> " + f"{el}:{gate}" if el else "-- keep (" + str(cover) + ")"
        print(f"{key:8s} said={r['said'][:44]!r:48s} out={r['hits_out']} {tag}")
    if args.apply:
        n0 = len(fmap)
        changed = 0
        for k, v in picks.items():
            if fmap.get(k, {}).get("focusEl") != v["focusEl"] or fmap.get(k, {}).get("focus") != v["focus"]:
                changed += 1
            fmap[k] = v
        Path(args.map).write_text(json.dumps(fmap, indent=1, ensure_ascii=False))
        print(f"applied: {len(picks)} picks ({changed} changed), map {n0} -> {len(fmap)} entries")


if __name__ == "__main__":
    main()
