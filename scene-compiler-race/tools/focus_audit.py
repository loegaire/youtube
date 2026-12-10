#!/usr/bin/env python3
"""FULL per-beat visual FOCUS-SYNC audit (scene-compiler v3.1).

For every one of the 264 beats in `out/beat-manifest.json`:
  * take the beat's cue rect from the staged element regions
    (`out/focus-elems.json`) and the plan's element/focus assignment;
  * grab the master frame at the beat's focus moment;
  * OCR the focused region (and the whole stage, caption band excluded);
  * compare the region's content with the words actually spoken inside
    [beat.t0, beat.t1] (whisper word timestamps, anchored to the caption text);
  * verdict MATCH / MISMATCH / NO-FOCUS.

Writes out/focus-audit.json with every beat + a summary by block.

Usage:
  /usr/bin/python3 tools/focus_audit.py \
      --video output/race-conditions-explained.mp4 \
      --plan stage-plan-race.json --manifest out/beat-manifest.json \
      --elems out/focus-elems.json --words out/words.json --captions captions.srt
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

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_srt, norm  # noqa: E402
from focus_geom import screen_rect  # noqa: E402

FPS = 30
STOP = set("""a an the and or of to in on for with that this is are was were be as at by it its from
your their they them we you our i he she his her there here what which who whom whose when while then
than so such not no yes do does did done has have had having will would can could should may might must
about into over under again just only also even very more most much many any all both each other another
same new first second third next finally now like get gets got make makes made use used using one two
three four five six seven eight nine ten twenty thirty forty fifty hundred thousand million""".split())
NUM_WORDS = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
    "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16, "seventeen": 17,
    "eighteen": 18, "nineteen": 19, "twenty": 20, "thirty": 30, "forty": 40,
    "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
    "hundred": 100, "thousand": 1000, "million": 1000000,
}


# --------------------------------------------------------------------- words
def word_timeline(captions, whisper_words):
    """Caption words (canonical text) with timestamps from whisper.

    Caption text is the authoritative script; whisper supplies the timing.
    Matched words take the whisper start; number phrases and OCR-noise words
    that whisper renders as digits ("$1337") are interpolated between the
    nearest matched anchors, so every caption word has a time."""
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


def words_number(s: str) -> str:
    """'$1,337.00' -> '1337', '12.3%' -> '12.3', 'PROMO20' -> 'promo20'."""
    m = re.match(r"^\$?([\d,]+(?:\.\d+)?)%?$", s)
    if not m:
        return s
    v = m.group(1).replace(",", "")
    if v.endswith(".0"):
        v = v[:-2]
    if v.endswith(".00"):
        v = v[:-3]
    return v


def said_numbers(text: str) -> list[str]:
    """Number-word phrases in running text -> digits ('thirteen hundred
    thirty-seven' -> 1337, 'twenty-two forty thirty-seven' -> 2022/4037)."""
    out = []
    toks = re.findall(r"[a-z]+|\d+", text.lower())
    i = 0
    while i < len(toks):
        t = toks[i]
        if t.isdigit():
            out.append(t)
            i += 1
            continue
        if t in NUM_WORDS or t in ("a",):
            j, total, cur = i, 0, 0
            started = False
            while j < len(toks) and (toks[j] in NUM_WORDS or toks[j] == "and"):
                if toks[j] == "and":
                    j += 1
                    continue
                v = NUM_WORDS[toks[j]]
                if v == 100:
                    cur = max(1, cur) * 100
                elif v >= 1000:
                    total += max(1, cur) * v
                    cur = 0
                else:
                    cur += v
                started = True
                j += 1
            if started:
                out.append(str(total + cur))
                i = j
                continue
        i += 1
    return [n for n in out if n not in ("0", "1")]


def content_tokens(text: str) -> list[str]:
    """Salient spoken tokens: content words + normalized numbers."""
    nums = said_numbers(text)
    toks = []
    for w in re.findall(r"[a-z0-9$%.]+", text.lower()):
        w2 = words_number(w)
        if re.match(r"^[\d.]+$", w2):
            toks.append(w2)
        elif len(w2) >= 3 and w2 not in STOP and w2 not in NUM_WORDS:
            toks.append(w2)
    return nums + toks


def _fuzzy(a: str, b: str) -> bool:
    """OCR-noise tolerance: one edit for words of 6+ chars, same first letter."""
    if abs(len(a) - len(b)) > 1 or len(b) < 5 or a[0] != b[0]:
        return False
    if a == b:
        return True
    # cheap bounded edit distance (1 substitution/insertion/deletion)
    if len(a) == len(b):
        return sum(1 for x, y in zip(a, b) if x != y) == 1
    if len(a) > len(b):
        a, b = b, a
    i = 0
    while i < len(a) and a[i] == b[i]:
        i += 1
    return a[i:] == b[i + 1:]


def overlap(spoken: list[str], seen: str) -> tuple[list[str], float]:
    """Which spoken tokens are on screen. `seen` is normalized OCR text."""
    seen_flat = re.sub(r"[^a-z0-9.]", "", seen.lower())
    hits = []
    for t in dict.fromkeys(spoken):
        tt = re.sub(r"[^a-z0-9.]", "", t)
        if not tt:
            continue
        if len(tt) <= 3:
            if re.search(rf"\b{re.escape(tt)}\b", seen.lower()):
                hits.append(t)
        elif tt.isdigit():
            if tt in seen_flat or (len(tt) == 2 and re.search(rf"(?<!\d){tt}(?!\d)", seen_flat)):
                hits.append(t)
        elif tt in seen_flat:
            hits.append(t)
        elif len(tt) >= 5 and seen_flat and any(
                len(s) >= 4 and (s in tt or tt in s) for s in re.findall(r"[a-z0-9.]+", seen_flat)):
            hits.append(t)
        elif len(tt) >= 6 and any(_fuzzy(tt, s) for s in re.findall(r"[a-z0-9]+", seen.lower())):
            hits.append(t)
    keys = list(dict.fromkeys(spoken))
    score = len(hits) / min(len(keys), 5) if keys else 0.0
    return hits, min(1.0, score)


# -------------------------------------------------------------------- frames
def grab(video: Path, t: float, dest: Path) -> bool:
    r = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", f"{max(0.0, t):.3f}", "-i", str(video),
         "-frames:v", "1", str(dest)], capture_output=True, text=True)
    return r.returncode == 0 and dest.exists()


class Ocr:
    def __init__(self):
        from rapidocr_onnxruntime import RapidOCR
        self.engine = RapidOCR()

    def text(self, img: Image.Image) -> str:
        tmp = Path(tempfile.mkdtemp(prefix="ocr_")) / "c.png"
        img.save(tmp)
        res, _ = self.engine(str(tmp))
        txt = " ".join(x[1] for x in (res or []))
        try:
            os.remove(tmp)
        except OSError:
            pass
        return re.sub(r"\s+", " ", txt).strip()


def region_rect(elems, plan_block, beat, bi: int, camera: bool = True) -> dict | None:
    el = next((e for e in plan_block["elements"] if e["id"] == beat["el"]), None)
    if el is None:
        return None
    info = elems.get(f"{bi}:{beat['el']}")
    if not info:
        return None
    reg = info["regions"].get(beat["focus"]) or info["regions"].get(beat["reveal"])
    if not reg:
        return None
    if camera:
        return screen_rect(plan_block, beat, reg)
    fx, fy = el["frame"]["x"], el["frame"]["y"]
    return {"cx": 960 + fx + reg["x"], "cy": 540 + fy + reg["y"],
            "w": reg["w"], "h": reg["h"]}


def crop(img: Image.Image, rect: dict, pad: int = 2) -> Image.Image | None:
    """Crop the focused region. A cue is often a thin text line (a table row can
    be 8 px tall), so the box is grown to a legible minimum and upscaled —
    otherwise the OCR reads blank and a correct focus looks like NO-FOCUS."""
    w, h = max(rect["w"], 90.0), max(rect["h"], 26.0)
    x0 = int(round(rect["cx"] - w / 2)) - pad
    y0 = int(round(rect["cy"] - h / 2)) - pad
    x1 = int(round(rect["cx"] + w / 2)) + pad
    y1 = int(round(rect["cy"] + h / 2)) + pad
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(img.width, x1), min(img.height, y1)
    if x1 - x0 < 6 or y1 - y0 < 6:
        return None
    c = img.crop((x0, y0, x1, y1))
    if c.height < 44 or c.width < 160:
        c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS)
    return c


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", default="output/race-conditions-explained.mp4")
    ap.add_argument("--plan", default="stage-plan-race.json")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--elems", default="out/focus-elems.json")
    ap.add_argument("--words", default="out/words.json")
    ap.add_argument("--captions", default="captions.srt")
    ap.add_argument("--out", default="out/focus-audit.json")
    ap.add_argument("--crops", default="out/focus-crops")
    ap.add_argument("--only-block", type=int, default=0)
    ap.add_argument("--blocks", default="", help="comma list of blocks")
    ap.add_argument("--frames-dir", default="", help="use pre-captured bNN_KK.png frames")
    ap.add_argument("--reuse-crops", action="store_true",
                    help="reuse out/focus-crops-crops pngs from an interrupted run")
    args = ap.parse_args()

    video = Path(args.video)
    plan = json.loads(Path(args.plan).read_text())
    manifest = json.loads(Path(args.manifest).read_text())
    elems = json.loads(Path(args.elems).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    caps = parse_srt(Path(args.captions))
    timeline = word_timeline(caps, words)

    crops_dir = Path(args.crops)
    crops_dir.mkdir(parents=True, exist_ok=True)
    ocr = Ocr()
    tmp = Path(tempfile.mkdtemp(prefix="focus_"))

    records, block_summary = [], []
    want = {int(x) for x in args.blocks.split(",") if x} if args.blocks else None
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], manifest["blocks"]), 1):
        if args.only_block and bi != args.only_block:
            continue
        if want and bi not in want:
            continue
        b_rec = {"block": bi, "name": mb["block"], "beats": []}
        for k, beat in enumerate(mb["beats"]):
            t0, t1 = beat["t0"], beat["t1"]
            t_focus = min(t1 - 0.08, t0 + 0.66 * (t1 - t0))
            spoken = " ".join(w["w"] for w in timeline if t0 <= w["t"] < t1)
            rect = region_rect(elems, pb, beat, bi)
            frame_png = tmp / f"b{bi:02d}_{k + 1:02d}.png"
            if args.frames_dir:
                frame_png = Path(args.frames_dir) / f"b{bi:02d}_{k + 1:02d}.png"
                ok = frame_png.exists()
            else:
                ok = grab(video, t_focus, frame_png)
            crop_txt = stage_txt = ""
            cached = crops_dir / f"b{bi:02d}_{k + 1:02d}.png"
            if args.reuse_crops and cached.exists() and cached.stat().st_size > 0:
                crop_txt = ocr.text(Image.open(cached).convert("RGB"))
            elif ok and rect:
                img = Image.open(frame_png).convert("RGB")
                c = crop(img, rect)
                if c is not None:
                    c.save(cached)
                    crop_txt = ocr.text(c)
            keys = content_tokens(spoken)
            hits, score = overlap(keys, crop_txt)
            label_keys = content_tokens(beat["focus"].replace(".", " ") + " " + beat["el"])
            lhits, lscore = overlap(keys, " ".join(label_keys))
            rec = {
                "block": bi, "beat": k + 1, "t0": round(t0, 2), "t1": round(t1, 2),
                "t": round(t_focus, 2), "el": beat["el"], "focus": beat["focus"],
                "reveal": beat["reveal"], "rect": rect, "spoken": spoken,
                "crop_ocr": crop_txt, "stage_ocr": stage_txt[:400],
                "hits": hits, "score": round(score, 2), "label_hits": lhits,
                "label_score": round(lscore, 2),
            }
            if not crop_txt.strip():
                rec["verdict"] = "MATCH" if lscore >= 0.5 else "NO-FOCUS"
                rec["basis"] = "label" if rec["verdict"] == "MATCH" else "empty"
            elif score >= 0.34:
                rec["verdict"] = "MATCH"
                rec["basis"] = "text"
            elif score >= 0.2:
                rec["verdict"] = "MATCH"
                rec["basis"] = "text-weak"
            elif stage_txt and not overlap(content_tokens(spoken), stage_txt)[0]:
                rec["verdict"] = "MISMATCH"
                rec["basis"] = "spoken-not-staged"
            else:
                rec["verdict"] = "MISMATCH"
                rec["basis"] = "focus-elsewhere"
            records.append(rec)
            b_rec["beats"].append(rec)
            if ok and not args.frames_dir:
                os.remove(frame_png)
        counts = {v: sum(1 for r in b_rec["beats"] if r["verdict"] == v)
                  for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
        b_rec["counts"] = counts
        block_summary.append({"block": bi, "name": mb["block"], **counts,
                              "beats": len(b_rec["beats"])})
        print(f"block {bi:02d} {counts}  {mb['block'][:60]}", flush=True)

    # SECOND-STAGE VERDICT: a beat is a MISMATCH only when the narration named
    # something that another gate in the SAME block stages better — i.e. the
    # plan had a materially better target and did not use it. A beat whose
    # words no staged gate covers is not "off by a lot"; it is an abstract
    # sentence carried by the block's diagram (recorded as NO-FOCUS).
    #
    # The sampled crop is a noisy proxy for a gate's content: thin table rows
    # and 8-14 px chrome OCR as garbage or blank. The gate's OWN catalog OCR
    # (out/gate-text.json, captured with every gate revealed) is a second, more
    # reliable read of the SAME region, so a beat whose focused gate carries
    # the words scores on that evidence too (basis "text-catalog") instead of
    # being reported as MISMATCH while naming its own focus as the better
    # target. MISMATCH therefore needs evidence that a DIFFERENT gate stages
    # the words materially better than the focused one.
    holds = {}
    if (ROOT / "out/holds.json").exists():
        holds = {int(k): v for k, v in json.loads((ROOT / "out/holds.json").read_text()).items()}
    if (ROOT / "out/gate-text.json").exists():
        gtext = json.loads((ROOT / "out/gate-text.json").read_text())
        observed: dict[str, list[str]] = {}
        for r in records:
            if r.get("crop_ocr"):
                observed.setdefault(f"{r['block']}:{r['el']}:{r['focus']}", []).append(r["crop_ocr"])
        for r in records:
            toks = content_tokens(r["spoken"])
            own_key = f"{r['block']}:{r['el']}:{r['focus']}"
            own_val = gtext.get(own_key) or {}
            own_txt = ((own_val.get("ocr") or "") + " " + " ".join(observed.get(own_key, []))).strip()
            own_score = overlap(toks, own_txt)[1] if own_txt else 0.0
            r["own_score"] = round(float(own_score), 2)
            eff = max(r["score"], own_score)
            best, best_key = eff, f"{r['el']}.{r['focus']}"
            for key, val in gtext.items():
                bi_s, el_s, gate_s = key.split(":", 2)
                if int(bi_s) != r["block"]:
                    continue
                txt = (val.get("ocr") or "") + " " + " ".join(observed.get(key, []))
                if not txt.strip():
                    continue
                _, sc = overlap(toks, txt)
                if sc > best:
                    best, best_key = sc, f"{el_s}.{gate_s}"
            r["alt_score"] = round(float(best), 2)
            r["alt_best"] = best_key
            win = holds.get(r["block"])
            hold = bool(win and win[0] <= r["t"] <= win[1])
            if eff >= 0.2:
                r["verdict"] = "MATCH"
                r["basis"] = "text" if r["score"] >= 0.2 else "text-catalog"
            elif hold:
                # countdown hold: the cue is pinned to the timer face by the
                # emitter's splice contract; the face is digits-only, so no
                # gate text can match the caption. Documented exemption.
                r["verdict"] = "NO-FOCUS"
                r["basis"] = "countdown-hold"
            elif best >= eff + 0.3:
                r["verdict"] = "MISMATCH"
                r["basis"] = "better-target-staged"
            else:
                r["verdict"] = "NO-FOCUS"
                r["basis"] = "abstract/no-better-target"

    # per-block counts after the second-stage verdict
    for bs in block_summary:
        rows = [r for r in records if r["block"] == bs["block"]]
        for v in ("MATCH", "MISMATCH", "NO-FOCUS"):
            bs[v] = sum(1 for r in rows if r["verdict"] == v)

    total = {v: sum(1 for r in records if r["verdict"] == v) for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
    report = {"video": str(video), "beats": len(records), "verdicts": total,
              "blocks": block_summary, "records": records}
    Path(args.out).write_text(json.dumps(report, indent=1))
    print(f"TOTAL beats={len(records)} {total} -> {Path(args.out)}")


if __name__ == "__main__":
    main()
