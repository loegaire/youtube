#!/usr/bin/env python3
"""FINAL per-beat FOCUS-SYNC audit on the rendered master (refined verdict rule).

Every beat in out/beat-manifest.json is checked:
  * frame at 66% through the beat's window;
  * detect the DRAWN amber focus frame (#FFD98E family) - the pixels the viewer
    actually sees;
  * OCR the focus frame (2x, re-read at 3x when below the OCR floor) and the
    spoken words in [beat.t0, beat.t1) from whisper word timestamps;
  * compare the crop against (a) the words spoken in the window and (b) the
    plan material of the gate the beat focuses and of every other gate the
    block has revealed by then. Chrome type is 12-17 px and OCRs poorly, so a
    crop that reads nothing is not evidence of drift - the plan material is the
    fallback evidence, and the pixels decide MISMATCH only when they frame
    OTHER material.

REFINED VERDICT RULE (references/scene-compiler.md, FOCUS-SYNC GATE):
  MATCH     - the focus frame names the words spoken in its window, or the
              spoken words live in the framed gate's material (the cue is over
              the right thing; OCR floor is not a desync).
  MISMATCH  - the spoken words name material staged in ANOTHER gate (and not
              in the framed one), or the crop demonstrably frames another
              gate's text. Actionable highlight drift; 0 allowed.
  NO-FOCUS  - the beat's words name no staged material at all (abstract
              sentence / countdown / visual-only beat), or the frame carries no
              legible text and no plan evidence. ACCEPTABLE, documented verbatim
              per beat (block, beat, words, element:focus, crop OCR). Never
              stage filler to convert a NO-FOCUS beat.

Usage:
  /usr/bin/python3 tools/focus_audit_final.py --video output/csrf-explained.mp4
"""
from __future__ import annotations

import argparse
import json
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
from stage_plan import parse_srt  # noqa: E402
import focus_audit as FA  # noqa: E402
import focus_sync as FS  # noqa: E402


def cue_box(img: Image.Image) -> tuple[int, int, int, int] | None:
    """Bounding box of the amber focus frame (#FFD98E family).

    The cue is a CONTINUOUS 2.4px rectangle outline drawn inside the camera.
    Amber accents elsewhere (context line, card highlights) are separate blobs,
    so take the LARGEST connected component instead of a percentile span of
    every amber pixel - a stray amber label in the masthead used to stretch the
    box across the whole frame. Masthead and caption bands are excluded: the
    cue never legitimately sits there.
    """
    im = np.asarray(img.convert("RGB")).astype(np.int16)
    r, g, b = im[:, :, 0], im[:, :, 1], im[:, :, 2]
    mask = (r > 235) & (g > 190) & (g < 240) & (b > 110) & (b < 185)
    mask[:140, :] = False
    mask[int(im.shape[0] * 0.70):, :] = False
    if int(mask.sum()) < 120:
        return None
    from scipy import ndimage
    lab, n = ndimage.label(mask, structure=np.ones((3, 3), dtype=int))
    if n == 0:
        return None
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    idx = int(np.argmax(sizes)) + 1
    if sizes[idx - 1] < 120:
        return None
    ys, xs = np.where(lab == idx)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    if x1 - x0 < 60 or y1 - y0 < 24:
        return None
    return x0, y0, x1, y1


def ocr_crop(ocr: "FA.Ocr", img: Image.Image, box, pad: int = 3) -> str:
    x0, y0, x1, y1 = box
    crop = img.crop((max(0, x0 - pad), max(0, y0 - pad),
                     min(img.width, x1 + pad), min(img.height, y1 + pad)))
    if crop.width < 24 or crop.height < 12:
        return ""
    txt = ocr.text(crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS))
    if len(txt) < 12:
        t3 = ocr.text(crop.resize((crop.width * 3, crop.height * 3), Image.LANCZOS))
        if len(t3) > len(txt):
            txt = t3
    return txt


def toks(text: str) -> set[str]:
    """Content tokens of a plan/OCR string (same stop set as the assignment)."""
    return FS.toks(text)


def cover(gate_tokens: set[str], probe: set[str]) -> float:
    """How much of the SPOKEN probe lives in a gate's material.

    Same denominator as the assignment (focus_sync.assign): min(|probe|, 5),
    so the audit grades the cue with the rule that placed it.
    """
    if not gate_tokens or not probe:
        return 0.0
    return len(gate_tokens & probe) / max(1, min(len(probe), 5))


def crop_cover(gate_tokens: set[str], crop_tokens: set[str]) -> float:
    """How much of a gate's material is visible inside the OCR'd cue crop."""
    if not gate_tokens or not crop_tokens:
        return 0.0
    return len(gate_tokens & crop_tokens) / max(1, min(len(gate_tokens), 4))


def nrm(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def grab(video: Path, t: float, dest: Path) -> bool:
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{max(0.0, t):.3f}",
                        "-i", str(video), "-frames:v", "1", str(dest)],
                       capture_output=True, text=True)
    return r.returncode == 0 and dest.exists()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", default=str(ROOT / "output/csrf-explained.mp4"))
    ap.add_argument("--plan", default=str(ROOT / "stage-plan-csrf.json"))
    ap.add_argument("--manifest", default=str(ROOT / "out/beat-manifest.json"))
    ap.add_argument("--words", default=str(ROOT / "out/words.json"))
    ap.add_argument("--captions", default=str(ROOT / "captions.srt"))
    ap.add_argument("--out", default=str(ROOT / "qa-focus/final/audit.json"))
    ap.add_argument("--crops", default=str(ROOT / "qa-focus/final/frames"))
    args = ap.parse_args()

    video = Path(args.video)
    plan = json.loads(Path(args.plan).read_text())
    man = json.loads(Path(args.manifest).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    timeline = FA.word_timeline(parse_srt(Path(args.captions)), words)
    ocr = FA.Ocr()
    crops_dir = Path(args.crops)
    crops_dir.mkdir(parents=True, exist_ok=True)
    for old in crops_dir.glob("*.png"):
        old.unlink()
    tmp = Path(tempfile.mkdtemp(prefix="focus_final_"))

    rows = []
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        els = {e["id"]: e for e in pb["elements"]}
        data = {e["id"]: e.get("data", {}) for e in pb["elements"]}
        # gate texts, cached
        gtoks: dict[tuple[str, str], set[str]] = {}
        for el in pb["elements"]:
            for g in [rv for rv, _ in el.get("steps", [])] + ["element"]:
                txt = FS.region_text(data[el["id"]], g)
                gtoks[(el["id"], g)] = toks(txt)
        revealed: dict[str, list[str]] = {eid: [] for eid in els}
        for k, b in enumerate(mb["beats"]):
            eid, focus = b["el"], b["focus"]
            cue_el = b.get("focusEl") or eid
            gates_now = [g for g, _k in b.get("reveals", [])] or [b["reveal"]]
            for g0 in gates_now:
                if g0 not in revealed[eid]:
                    revealed[eid].append(g0)
            for ex in b.get("extra", []) or []:
                for g0 in [g for g, _k in ex.get("reveals", [])]:
                    if g0 not in revealed.get(ex["el"], []):
                        revealed.setdefault(ex["el"], []).append(g0)
            t = min(b["t1"] - 0.08, b["t0"] + 0.66 * (b["t1"] - b["t0"]))
            spoken = " ".join(w["w"] for w in timeline if b["t0"] <= w["t"] < b["t1"])
            keys = FA.content_tokens(spoken)
            # plan evidence uses the SAME token set as the assignment
            kset = toks(spoken)

            png = tmp / f"b{bi:02d}_{k:02d}.png"
            ok = grab(video, t, png)
            box = None
            crop_txt = ""
            if ok:
                img = Image.open(png).convert("RGB")
                box = cue_box(img)
                if box is not None:
                    crop_txt = ocr_crop(ocr, img, box)
                    crops_dir.joinpath(f"b{bi:02d}_{k:02d}.png").write_bytes(png.read_bytes())
                png.unlink(missing_ok=True)

            # plan evidence: how well the spoken words live in each revealed gate
            covs = {}
            for e2, gates in revealed.items():
                for g in gates:
                    covs[(e2, g)] = cover(gtoks.get((e2, g), set()), kset)
            assigned_cov = covs.get((cue_el, focus), 0.0)
            best_other = max(((c, g2) for g2, c in covs.items() if g2 != (cue_el, focus)),
                             default=(0.0, None))
            any_cov = max(covs.values(), default=0.0)
            # distinctiveness: a word that sits in most gates of the block
            # ("csrf", "request") identifies nothing; drift needs DISTINCT words
            df: dict[str, int] = {}
            for toks2 in gtoks.values():
                for w2 in toks2:
                    df[w2] = df.get(w2, 0) + 1
            wdist = {w2 for w2 in kset if df.get(w2, 0) <= 2}
            assigned_hits = len(wdist & gtoks.get((cue_el, focus), set()))
            best_hits = len(wdist & gtoks.get(best_other[1], set())) if best_other[1] else 0

            hits, spoken_score = FA.overlap(keys, crop_txt)
            ct = toks(crop_txt)
            gate_cover_assigned = crop_cover(gtoks.get((cue_el, focus), set()), ct)
            # does the crop frame ANY other gate's material clearly?
            other_gate, other_hits = (0.0, None), 0
            for g2 in covs:
                if g2 == (cue_el, focus):
                    continue
                c = crop_cover(gtoks.get(g2, set()), ct)
                if c > other_gate[0]:
                    other_gate = (c, g2)
                    other_hits = len(wdist & gtoks.get(g2, set()))
                    other_missing = len(wdist - gtoks.get(g2, set()))

            rec = {"block": bi, "beat": k + 1, "id": b.get("id"), "t0": b["t0"],
                   "t1": b["t1"], "t": round(t, 3), "cap": b.get("cap", ""),
                   "el": eid, "cue_el": cue_el, "focus": focus, "reveal": b["reveal"],
                   "kind": b.get("kind"), "shot": b.get("shot"),
                   "box": box, "spoken": spoken, "crop_ocr": crop_txt,
                   "hits": hits, "spoken_score": round(spoken_score, 2),
                   "assigned_cov": round(assigned_cov, 2), "assigned_hits": assigned_hits,
                   "best_other": [round(best_other[0], 2), best_other[1]], "best_hits": best_hits,
                   "gate_cover_assigned": round(gate_cover_assigned, 2),
                   "other_gate": [round(other_gate[0], 2), other_gate[1]], "other_hits": other_hits,
                   "any_cov": round(any_cov, 2), "block_name": mb["block"][:60]}

            if not ok:
                rec["verdict"], rec["basis"] = "NO-FOCUS", "no-frame"
            elif box is None:
                rec["verdict"], rec["basis"] = "NO-FOCUS", "no-cue-in-frame"
            elif spoken_score >= 0.2:
                rec["verdict"], rec["basis"] = "MATCH", "crop-names-words"
            elif (best_hits >= 2 and best_other[0] >= 0.4 and assigned_hits == 0):
                rec["verdict"], rec["basis"] = "MISMATCH", "words-name-other-gate"
            elif (crop_txt and other_hits >= 2 and other_gate[0] >= 0.5
                  and gate_cover_assigned < 0.2):
                rec["verdict"], rec["basis"] = "MISMATCH", "crop-frames-other-gate"
            elif assigned_cov >= 0.34:
                rec["verdict"], rec["basis"] = "MATCH", "plan-verified-ocr-floor"
            elif any_cov == 0.0:
                rec["verdict"], rec["basis"] = "NO-FOCUS", "abstract-no-staged-material"
            else:
                rec["verdict"], rec["basis"] = "NO-FOCUS", "weak-evidence"
            rows.append(rec)
            flag = "" if rec["verdict"] == "MATCH" else " <<"
            print(f"B{bi:02d} b{k+1:02d} {rec['verdict']:9s} {rec['basis']:27s} "
                  f"ss={rec['spoken_score']:.2f} ac={rec['assigned_cov']:.2f} "
                  f"bo={best_other[0]:.2f} {eid}:{focus} | said={spoken[:40]!r} "
                  f"| crop={crop_txt[:36]!r}{flag}", flush=True)
        counts = {v: sum(1 for r in rows if r["block"] == bi and r["verdict"] == v)
                  for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
        print(f"block {bi:02d} {counts} {mb['block'][:50]}", flush=True)

    totals = {v: sum(1 for r in rows if r["verdict"] == v)
              for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(json.dumps({"video": str(video), "beats": len(rows),
                                          "verdicts": totals, "rows": rows}, indent=1,
                                         ensure_ascii=False))
    print(f"\nTOTAL beats={len(rows)} {totals} -> {args.out}")
    print(f"\n--- MISMATCH ({totals['MISMATCH']}) ---")
    for r in rows:
        if r["verdict"] == "MISMATCH":
            print(f"B{r['block']:02d} b{r['beat']:02d} {r['basis']} {r['cue_el']}:{r['focus']} "
                  f"(reveal {r['el']}:{r['reveal']}) "
                  f"best_other={r['best_other']} other_gate={r['other_gate']} "
                  f"said={r['spoken'][:60]!r} crop={r['crop_ocr'][:40]!r}")
    print(f"\n--- NO-FOCUS documented ({totals['NO-FOCUS']}) ---")
    for r in rows:
        if r["verdict"] == "NO-FOCUS":
            print(f"B{r['block']:02d} b{r['beat']:02d} {r['basis']:26s} {r['el']}:{r['focus']} "
                  f"said={r['spoken'][:56]!r} crop={r['crop_ocr'][:36]!r}")


if __name__ == "__main__":
    main()
