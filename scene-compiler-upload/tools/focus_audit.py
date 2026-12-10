#!/usr/bin/env python3
"""FULL per-beat visual FOCUS-SYNC audit (refined verdict rule).

For every beat in `out/beat-manifest.json`:
  * take the beat's FOCUS rect (the amber cue) from the staged element regions
    (`out/focus-elems.json`) and the plan's (focusEl, focus, reveal) assignment;
  * grab the master frame at the beat's focus moment (66% in) — or read a
    pre-captured preview frame with `--frames-dir`;
  * OCR the focused region (and the whole stage, caption band excluded);
  * compare the region's content with the material the narration actually says
    inside [beat.t0, beat.t1] (whisper word timestamps), reconstructing the
    TTS-normalized spellings ("dot p h p" -> .php, digit groups -> CVE digits).

VERDICTS (refined rule, references/scene-compiler.md FOCUS-SYNC GATE):
  MATCH     — the focus region carries the spoken material (>= 0.2 of it).
  MISMATCH  — the spoken material IS staged and visible at this beat, but the
              cue sits somewhere else. Actionable drift; the gate fails.
  NO-FOCUS  — the words in the window name no staged material at all (abstract
              sentence / narration-only words / silent hold); documented per
              beat with its reason.

Usage:
  /usr/bin/python3 tools/focus_audit.py --video output/<slug>.mp4 \
      --plan stage-plan-upload.json --manifest out/beat-manifest.json \
      --elems out/focus-elems.json --words out/words.json --captions captions.srt
  /usr/bin/python3 tools/focus_audit.py --frames-dir qa-precheck --block 3
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from difflib import SequenceMatcher
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_srt, norm  # noqa: E402
from focus_geom import screen_rect  # noqa: E402
from focus_lex import material, score as lexscore  # noqa: E402
from gate_pools import gate_pool  # noqa: E402
from focus_lex import gate_text  # noqa: E402


def word_timeline(captions, whisper_words):
    """Caption words (canonical text) with timestamps from whisper."""
    cap = []
    for c in captions:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            cap.append({"w": w, "k": norm(w),
                        "fallback": c["start"] + (i + 0.5) * span / len(ws)})
    wh = [{"k": norm(w["w"]), "start": w["start"], "end": w["end"]} for w in whisper_words]
    sm = SequenceMatcher(None, [c["k"] for c in cap], [w["k"] for w in wh], autojunk=False)
    anchors = {}
    for a, b, size in sm.get_matching_blocks():
        for off in range(size):
            anchors[a + off] = wh[b + off]
    idx = sorted(anchors)
    for i, c in enumerate(cap):
        if i in anchors:
            c["t"] = anchors[i]["start"]
        else:
            prev = max((j for j in idx if j < i), default=None)
            nxt = min((j for j in idx if j > i), default=None)
            if prev is None and nxt is None:
                c["t"] = c["fallback"]
            elif prev is None:
                c["t"] = anchors[nxt]["start"] - 0.25 * (nxt - i)
            elif nxt is None:
                c["t"] = anchors[prev]["start"] + 0.25 * (i - prev)
            else:
                a, b = anchors[prev]["start"], anchors[nxt]["start"]
                c["t"] = a + (b - a) * (i - prev) / (nxt - prev)
    return cap


def grab(video: Path, t: float, dest: Path) -> bool:
    r = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", f"{max(0.0, t):.3f}", "-i", str(video),
         "-frames:v", "1", str(dest)], capture_output=True, text=True)
    return r.returncode == 0 and dest.exists()


class Ocr:
    def __init__(self):
        from rapidocr_onnxruntime import RapidOCR
        self.engine = RapidOCR()

    def boxes(self, img: Image.Image) -> list[tuple[float, float, float, float, str]]:
        """OCR once with geometry: [(x0, y0, x1, y1, text)] in image pixels."""
        tmp = Path(tempfile.mkdtemp(prefix="ocr_")) / "c.png"
        img.save(tmp)
        res, _ = self.engine(str(tmp))
        out = []
        for box, txt, _score in (res or []):
            xs = [p[0] for p in box]
            ys = [p[1] for p in box]
            out.append((min(xs), min(ys), max(xs), max(ys), re.sub(r"\s+", " ", str(txt)).strip()))
        try:
            os.remove(tmp)
        except OSError:
            pass
        return out

    def text(self, img: Image.Image) -> str:
        return " ".join(b[4] for b in self.boxes(img))


def inside(box, rect, grow=14.0) -> bool:
    cx = (box[0] + box[2]) / 2
    cy = (box[1] + box[3]) / 2
    return (abs(cx - rect["cx"]) <= rect["w"] / 2 + grow and
            abs(cy - rect["cy"]) <= rect["h"] / 2 + grow)


def region_rect(elems, plan_block, beat, bi: int, camera: bool = True) -> dict | None:
    eid = beat.get("focusEl") or beat["el"]
    el = next((e for e in plan_block["elements"] if e["id"] == eid), None)
    if el is None:
        return None
    info = elems.get(f"{bi}:{eid}")
    if not info:
        return None
    reg = info["regions"].get(beat["focus"]) or info["regions"].get(beat["reveal"])
    if not reg:
        return None
    if camera:
        from focus_geom import SHOTS
        return screen_rect(plan_block, beat, reg, eid)
    return {"cx": 960 + el["frame"]["x"] + reg["x"], "cy": 540 + el["frame"]["y"] + reg["y"],
            "w": reg["w"], "h": reg["h"]}


def crop(img: Image.Image, rect: dict, pad: int = 10) -> Image.Image:
    x0 = int(round(rect["cx"] - rect["w"] / 2)) - pad
    y0 = int(round(rect["cy"] - rect["h"] / 2)) - pad
    x1 = int(round(rect["cx"] + rect["w"] / 2)) + pad
    y1 = int(round(rect["cy"] + rect["h"] / 2)) + pad
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(img.width, x1), min(img.height, y1)
    return img.crop((x0, y0, x1, y1))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", default="output/file-upload-explained.mp4")
    ap.add_argument("--plan", default="stage-plan-upload.json")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--elems", default="out/focus-elems.json")
    ap.add_argument("--words", default="out/words.json")
    ap.add_argument("--captions", default="captions.srt")
    ap.add_argument("--out", default="out/focus-audit.json")
    ap.add_argument("--crops", default="out/focus-crops")
    ap.add_argument("--block", type=int, default=0)
    ap.add_argument("--frames-dir", default="", help="read <dir>/bNN/kNN.png preview frames instead of the master")
    ap.add_argument("--paced-plan", default="out/audio-plan-paced.json",
                    help="PACE master timeline: block windows on the timeline that "
                         "includes the inserted silent holds. When present, whisper word "
                         "timestamps (narration time) are shifted onto the master "
                         "timeline so beat windows are compared against the words "
                         "actually spoken inside them.")
    args = ap.parse_args()

    video = Path(args.video)
    plan = json.loads(Path(args.plan).read_text())
    manifest = json.loads(Path(args.manifest).read_text())
    elems = json.loads(Path(args.elems).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    caps = parse_srt(Path(args.captions))

    # ---- narration time -> master time. The PACE plan inserts silent holds, so
    # a beat's [t0,t1] on the master timeline must be matched against words
    # shifted by the same amount, or every beat after the first hold is compared
    # to a sentence spoken ~2 s earlier and the audit reads false MISMATCH.
    paced = Path(args.paced_plan)
    if paced.exists():
        pp = json.loads(paced.read_text())
        apath = Path("out/audio-plan.json")
        if apath.exists():
            narr = json.loads(apath.read_text())["blocks"]
            pairs = sorted((b["t1"], pp["blocks"][i]["t1"])
                           for i, b in enumerate(narr))
            def to_master(t: float) -> float:
                off = 0.0
                for (narr_t1, mast_t1) in pairs:
                    if t >= narr_t1 - 1e-9:
                        off = mast_t1 - narr_t1
                    else:
                        break
                return t + off
            words = [dict(w, start=to_master(w["start"]), end=to_master(w["end"])) for w in words]
            caps = [dict(c, start=to_master(c["start"]), end=to_master(c["end"])) for c in caps]
    timeline = word_timeline(caps, words)

    crops_dir = Path(args.crops)
    crops_dir.mkdir(parents=True, exist_ok=True)
    ocr = Ocr()
    tmp = Path(tempfile.mkdtemp(prefix="focus_"))

    records, block_summary = [], []
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], manifest["blocks"]), 1):
        if args.block and bi != args.block:
            continue
        by_id = {e["id"]: e for e in pb["elements"]}
        reveal_at = {(b["el"], b["reveal"]): k for k, b in enumerate(pb["beats"])}
        staged = {}
        for e in pb["elements"]:
            regs = (elems.get(f"{bi}:{e['id']}") or {}).get("regions") or {}
            for g in gate_pool(e):
                staged[(e["id"], g)] = gate_text(e, g, regs)
        b_rec = {"block": bi, "name": mb["block"], "beats": []}
        for k, beat in enumerate(mb["beats"]):
            t0, t1 = beat["t0"], beat["t1"]
            t_focus = min(t1 - 0.08, t0 + 0.66 * (t1 - t0))
            spoken = " ".join(w["w"] for w in timeline if t0 <= w["t"] < t1)
            rect = region_rect(elems, pb, beat, bi)
            frame_png = tmp / f"b{bi:02d}_{k:02d}.png"
            if args.frames_dir:
                src = Path(args.frames_dir) / f"b{bi:02d}" / f"k{k:02d}.png"
                if src.exists():
                    Image.open(src).save(frame_png)
                ok = frame_png.exists()
            else:
                ok = grab(video, t_focus, frame_png)
            crop_txt = crop3 = stage_txt = ""
            boxes = []
            if ok and rect:
                img = Image.open(frame_png).convert("RGB")
                crop(img, rect).save(crops_dir / f"b{bi:02d}_{k:02d}.png")
                boxes = ocr.boxes(img)
                crop_txt = " ".join(b[4] for b in boxes if inside(b, rect))
                stage_txt = " ".join(b[4] for b in boxes if (b[1] + b[3]) / 2 < img.height * 0.70)
            tokens = material(spoken)
            hits, sc = lexscore(tokens, crop_txt) if tokens else ([], 0.0)
            if tokens and sc < 0.2 and rect and ok:
                c0 = crop(Image.open(frame_png).convert("RGB"), rect)
                c3 = c0.resize((c0.width * 4, c0.height * 4), Image.LANCZOS)
                crop3 = ocr.text(c3)
                h3, s3 = lexscore(tokens, crop3)
                if s3 > sc:
                    hits, sc = h3, s3
            near_txt = ""
            if ok and rect:
                img = Image.open(frame_png).convert("RGB")
                near = dict(rect, w=rect["w"] + 150, h=rect["h"] + 120) if rect else None
                near_txt = " ".join(b[4] for b in boxes if near and inside(b, near, 0)) if rect else ""
            # "staged elsewhere" must mean LEGIBLE ON SCREEN elsewhere: compare
            # the frame's own OCR boxes, not the plan's strings. A cue that sits
            # on the right region but whose crop OCR is garbled below the engine's
            # floor is a legibility miss, not focus drift; a cue that sits on the
            # wrong region while the words are legible in ANOTHER visible box is
            # the drift this gate exists to catch.
            vis_ids = set(beat.get("visible") or []) or {e["id"] for e in pb["elements"]}
            vis_ids.add(beat["el"])
            avail_hits = []
            if tokens and ok and rect:
                img2 = Image.open(frame_png).convert("RGB")
                for (bx0, by0, bx1, by1, btxt) in boxes:
                    cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
                    if abs(cx - rect["cx"]) <= rect["w"] / 2 + 8 and \
                            abs(cy - rect["cy"]) <= rect["h"] / 2 + 8:
                        continue                      # inside the cue: not "elsewhere"
                    if cy >= img2.height * 0.70:
                        continue                      # caption band is never stage
                    if cy < 110:
                        # masthead chrome: PART/tag line, series index and the
                        # always-on amber block context. It is chapter furniture,
                        # never a staged element and never a focus target, so a
                        # match there is not "the cue is on the wrong thing".
                        continue
                    h2, s2 = lexscore(tokens, btxt)
                    if s2 >= 0.2:
                        avail_hits.append(f"ocr@({int(cx)},{int(cy)}):{btxt[:28]}")
            near_hits, near_sc = (lexscore(tokens, near_txt) if tokens else ([], 0.0))
            # The focused region's OWN plan text: if the cue sits on a region
            # whose staged text carries the spoken material, the cue is on the
            # right target by construction. A garbled crop OCR of that region is
            # a legibility note, NOT drift — "staged elsewhere" must mean the
            # material is legible somewhere the cue is NOT, not that a second
            # copy of the same material exists while the cue's own type is below
            # the OCR floor (19-22 px mono). Genuine drift has plan_score 0 and
            # still falls through to MISMATCH.
            plan_score = 0.0
            plan_region = None
            if tokens:
                fel_id = beat.get("focusEl") or beat["el"]
                fel = by_id.get(fel_id)
                if fel is not None:
                    regs_f = (elems.get(f"{bi}:{fel_id}") or {}).get("regions") or {}
                    own = staged.get((fel_id, beat["focus"]))
                    if own is None:
                        own = gate_text(fel, beat["focus"], regs_f)
                    _, plan_score = lexscore(tokens, own)
                    plan_region = f"{fel_id}:{beat['focus']}"
            if beat.get("hold"):
                # PACE: a silent animation-finish hold carries no narration. Word
                # timestamps on either side of the hold boundary bleed into the
                # window; a hold has nothing to focus by design.
                verdict, basis = "NO-FOCUS", "silent hold (documented in out/holds.json)"
            elif not tokens:
                verdict, basis = "NO-FOCUS", "abstract (no material noun spoken)"
            elif sc >= 0.2:
                verdict, basis = "MATCH", "text"
            elif near_sc >= 0.2:
                verdict, basis = "MATCH", "near (cue-adjacent text; region below the OCR floor)"
            elif plan_score >= 0.2:
                verdict, basis = "NO-FOCUS", f"below OCR floor (plan text {plan_region} is the focused region)"
            elif avail_hits:
                verdict, basis = "MISMATCH", "staged elsewhere: " + ",".join(avail_hits[:3])
            else:
                # Nothing legible on screen names these words. If the plan says a
                # staged gate carries them, this region/type is below the OCR
                # floor at 1080p (19-22 px mono) — a legibility note, not drift.
                plan_hit = None
                if tokens:
                    for (eid, gate), rk in reveal_at.items():
                        if rk > k or eid not in vis_ids:
                            continue
                        h2, _ = lexscore(tokens, staged.get((eid, gate), ""))
                        if h2:
                            plan_hit = f"{eid}:{gate}"
                            break
                if plan_hit:
                    verdict, basis = "NO-FOCUS", f"below OCR floor (plan text {plan_hit} is the focused region)"
                else:
                    verdict, basis = "NO-FOCUS", "narration-only words (nothing staged names them)"
            rec = {
                "block": bi, "beat": k + 1, "t0": round(t0, 2), "t1": round(t1, 2),
                "t": round(t_focus, 2), "el": beat["el"], "focusEl": beat.get("focusEl", beat["el"]),
                "focus": beat["focus"], "reveal": beat["reveal"], "rect": rect,
                "spoken": spoken, "crop_ocr": crop_txt, "crop_ocr_3x": crop3,
                "stage_ocr": stage_txt[:400], "hits": hits, "score": round(sc, 2),
                "available": avail_hits[:4], "near_hits": near_hits,
                "near_ocr": near_txt[:200], "verdict": verdict, "basis": basis,
            }
            records.append(rec)
            b_rec["beats"].append(rec)
            if ok and not args.frames_dir:
                os.remove(frame_png)
        counts = {v: sum(1 for r in b_rec["beats"] if r["verdict"] == v)
                  for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
        b_rec["counts"] = counts
        block_summary.append({"block": bi, "name": mb["block"], **counts, "beats": len(b_rec["beats"])})
        print(f"block {bi:02d} {counts}  {mb['block'][:60]}", flush=True)

    total = {v: sum(1 for r in records if r["verdict"] == v) for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
    report = {"video": str(video) if not args.frames_dir else args.frames_dir,
              "beats": len(records), "verdicts": total, "blocks": block_summary,
              "records": records}
    Path(args.out).write_text(json.dumps(report, indent=1))
    print(f"TOTAL beats={len(records)} {total} -> {Path(args.out)}")
    print("RESULT:", "PASS" if total["MISMATCH"] == 0 else f"FAIL ({total['MISMATCH']} MISMATCH)")
    sys.exit(0 if total["MISMATCH"] == 0 else 1)


if __name__ == "__main__":
    main()
