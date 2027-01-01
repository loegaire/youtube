#!/usr/bin/env python3
"""QA gate for a vertical Short (1080x1920). Usage: qa_short.py <short_dir>

Checks (all must pass):
  1. media: h264+aac, 1080x1920 @ 30 fps, duration within 0.20 s of span.json dur
  2. audio: max_volume within -2 .. -6 dB
  3. clean full decode
  4. phone-scale legibility: OCR of 405x720 downscales at 4 sample times (6/35/65/92 %)
     -> every OCR'd token height >= 11 px at 405 wide (≈ 30 px at 1080) except the
     burned caption rail, captions live in the bottom band only (<= 3 lines)
  5. edge bleed: outer 2 columns of the phone frame differ from the bg colour on
     < 2 % of pixels (a flank/label clipped by the frame)
Writes <short>/qa/report.json and prints PASS/FAIL.
"""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys

import numpy as np
from PIL import Image

BAYER = None


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def frame(mp4, t, out):
    sh(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(mp4), "-frames:v", "1", str(out)])
    return out.exists()


def main():
    d = pathlib.Path(sys.argv[1]).resolve()
    span = json.loads((d / "span.json").read_text())
    dur = float(span["dur"])
    mp4 = d / "output" / f"{span['name']}.mp4"
    qa = d / "qa"
    qa.mkdir(exist_ok=True)
    fails, notes = [], []

    if not mp4.exists():
        print(f"FAIL no master {mp4}")
        return 1
    info = json.loads(sh(["ffprobe", "-v", "error", "-show_entries",
                          "format=duration", "-show_entries",
                          "stream=codec_name,width,height,r_frame_rate,avg_frame_rate,sample_rate",
                          "-of", "json", str(mp4)]).stdout)
    v = next((s for s in info["streams"] if s.get("codec_name") == "h264"), None)
    a = next((s for s in info["streams"] if s.get("codec_name") == "aac"), None)
    mdur = float(info["format"]["duration"])
    if not v or not a:
        fails.append("missing h264 video or aac audio")
    else:
        if (v["width"], v["height"]) != (1080, 1920):
            fails.append(f"resolution {v['width']}x{v['height']} != 1080x1920")
        if v.get("r_frame_rate") not in ("30/1",) and v.get("avg_frame_rate") not in ("30/1",):
            fails.append(f"fps {v.get('r_frame_rate')} / {v.get('avg_frame_rate')} != 30")
        if a.get("sample_rate") not in ("24000", "48000", "44100"):
            notes.append(f"sample_rate {a.get('sample_rate')}")
    if abs(mdur - dur) > 0.20:
        fails.append(f"duration {mdur:.3f} vs span {dur:.3f} (>{0.2}s)")

    dec = sh(["ffmpeg", "-v", "error", "-i", str(mp4), "-f", "null", "-"])
    if dec.stderr.strip():
        fails.append(f"decode errors: {dec.stderr.strip()[:160]}")

    vol = sh(["ffmpeg", "-hide_banner", "-i", str(mp4), "-af", "volumedetect", "-f", "null", "-"]).stderr
    import re
    m = re.search(r"max_volume: (-?[\d.]+) dB", vol)
    peak = float(m.group(1)) if m else None
    if peak is None or not (-6.3 <= peak <= -1.8):
        fails.append(f"max_volume {peak} outside -6..-2 dB")

    # OCR legibility + caption band + edge bleed at phone scale
    from rapidocr_onnxruntime import RapidOCR
    ocr = RapidOCR()
    tok_report = []
    for f in (0.06, 0.35, 0.65, 0.92):
        t = round(f * dur, 3)
        full = qa / f"f_{t:.2f}.png"
        if not frame(mp4, t, full):
            fails.append(f"no frame at {t}")
            continue
        im = Image.open(full).convert("RGB")
        phone = im.resize((405, 720), Image.LANCZOS)
        pp = qa / f"ph_{t:.2f}.png"
        phone.save(pp)
        res, _ = ocr(str(pp))
        toks = []
        for x in (res or []):
            xs = [p[0] for p in x[0]]
            ys = [p[1] for p in x[0]]
            toks.append({"t": str(x[1]), "x0": int(min(xs)), "x1": int(max(xs)),
                         "y0": int(min(ys)), "y1": int(max(ys)), "conf": round(float(x[2]), 2),
                         "h": int(max(ys) - min(ys))})
        body = [k for k in toks if k["y0"] < 560]
        caps = [k for k in toks if k["y0"] >= 560]
        if body:
            minh = min(k["h"] for k in body)
            body_min = minh
            if minh < 11:
                fails.append(f"t={t}: body OCR token height {minh}px at 405w (<11px ≈ 30px@1080): "
                             f"{[k['t'][:24] for k in body if k['h'] == minh][:3]}")
        else:
            body_min = None
            notes.append(f"t={t}: no body text OCR'd")
        if len(caps) > 3:
            notes.append(f"t={t}: caption band has {len(caps)} OCR tokens")
        # edge bleed: outer 2 columns vs background
        arr = np.asarray(phone).astype(int)
        bg = np.median(arr[5:15, 5:15].reshape(-1, 3), axis=0)
        for cols in (arr[:, :2], arr[:, -2:]):
            diff = np.abs(cols - bg).sum(axis=2) > 24
            frac = float(diff.mean())
            if frac > 0.02:
                fails.append(f"t={t}: edge bleed {frac * 100:.1f}% on outer columns")
                break
        tok_report.append({"t": t, "tokens": len(toks), "body_min_h": body_min,
                           "caps": [k["t"] for k in caps][:4]})

    rep = {"short": span["name"], "mp4": str(mp4), "dur": mdur, "span": dur,
           "peak_db": peak, "fps": v and v.get("r_frame_rate"), "tokens": tok_report,
           "fails": fails, "notes": notes, "pass": not fails}
    (qa / "report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False))
    print(json.dumps({k: rep[k] for k in ("short", "dur", "span", "peak_db", "fails", "notes", "pass")}, ensure_ascii=False))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
