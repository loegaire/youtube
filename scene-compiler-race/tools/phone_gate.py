#!/usr/bin/env python3
"""Phone-scale gate: 9 frames at 405x720 + edge-clipping sweep.

Checks, for 9 evenly spread beats (60% through each chosen beat):
  * the caption rail under the stage is OCR-legible (>= 12 chars over the
    band, at least one line);
  * the frame as a whole carries OCR text (entity strip / stage labels);
  * the 1920x1080 source frame has no non-background content within 3 px of
    the left/right frame edge above the caption rail (nothing clipped).

Writes qa-encode/phone/ and out/phone-gate.json. Exit 0 = PASS.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image
import numpy as np

ROOT = Path("/home/thinh/proj/youtube/scene-compiler-race")
MASTER = ROOT / "output/race-conditions-explained.mp4"
PH = ROOT / "qa-encode/phone"
PH.mkdir(parents=True, exist_ok=True)
BG = 12  # background is #0A0D0B, near-black; > this = content


def ocr(img):
    from rapidocr_onnxruntime import RapidOCR
    global ENGINE
    try:
        ENGINE
    except NameError:
        ENGINE = RapidOCR()
    p = PH / "_tmp.png"
    img.save(p)
    res, _ = ENGINE(str(p))
    txt = " ".join(x[1] for x in (res or []))
    p.unlink(missing_ok=True)
    return re.sub(r"\s+", " ", txt).strip()


def main() -> None:
    man = json.loads((ROOT / "out/beat-manifest.json").read_text())
    beats = [b for bl in man["blocks"] for b in bl["beats"]]
    n = 9
    step = max(1, len(beats) // n)
    rows = []
    ok_cap = ok_frame = ok_edge = 0
    for k in range(n):
        b = beats[min(len(beats) - 1, k * step)]
        t = b["t0"] + (b["t1"] - b["t0"]) * 0.6
        src = PH / f"_full{k:02d}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(MASTER),
                        "-frames:v", "1", str(src)], check=True)
        full = Image.open(src).convert("RGB")
        phone = PH / f"phone{k:02d}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(MASTER),
                        "-frames:v", "1", "-vf",
                        "scale=405:-1,pad=405:720:(ow-iw)/2:(oh-ih)/2:color=#0A0D0B",
                        str(phone)], check=True)
        pim = Image.open(phone).convert("RGB")
        # the 405x228 video area is vertically centered in the 720 pad
        top = (720 - (full.height * 405 // full.width)) // 2
        vh = full.height * 405 // full.width
        cap_band = pim.crop((0, top + int(vh * 0.72), 405, top + vh))
        cap_txt = ocr(cap_band)
        full_txt = ocr(pim)
        # edge clip: content within 3 px of L/R edge, above caption rail (y<350)
        a = np.asarray(full.convert("L"))
        stage = a[:350, :]
        left = int((stage[:, :3] > BG).sum())
        right = int((stage[:, -3:] > BG).sum())
        rows.append({"beat": k * step + 1, "t": round(t, 2), "phone": phone.name,
                     "caption_ocr": cap_txt, "frame_ocr": full_txt,
                     "caption_chars": len(cap_txt), "frame_chars": len(full_txt),
                     "edge_px_left": left, "edge_px_right": right})
        ok_cap += len(cap_txt) >= 12
        ok_frame += len(full_txt) >= 40
        ok_edge += (left == 0 and right == 0)
        src.unlink(missing_ok=True)
        print(f"{phone.name} t={t:6.2f}s cap={len(cap_txt):3d} frame={len(full_txt):3d} "
              f"edgeL={left} edgeR={right} | {cap_txt[:70]}")
    report = {"frames": n, "caption_ok": ok_cap, "frame_ok": ok_frame,
              "edge_ok": ok_edge, "rows": rows,
              "verdict": "PASS" if ok_cap == n and ok_frame == n and ok_edge == n else "FAIL"}
    (ROOT / "out/phone-gate.json").write_text(json.dumps(report, indent=1))
    print(f"phone-scale: caption {ok_cap}/{n}, frame {ok_frame}/{n}, edge {ok_edge}/{n} -> {report['verdict']}")
    sys.exit(0 if report["verdict"] == "PASS" else 1)


if __name__ == "__main__":
    main()
