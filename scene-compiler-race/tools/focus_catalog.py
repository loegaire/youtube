#!/usr/bin/env python3
"""Build the gate content catalog: OCR every named region of every staged
element from the fully-revealed block images (out/catalog/bNN.png), and attach
the element's final counter/typer text. Output: out/gate-text.json

  {"<block>:<element>:<gate>": {"ocr": "...", "preview": "...", "kind": "reveal"}}
"""
from __future__ import annotations

import json
import os
import re
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from focus_geom import pose  # noqa: E402


def main() -> None:
    plan = json.loads((ROOT / "stage-plan-race.json").read_text())
    cat = json.loads((ROOT / "out/catalog.json").read_text())
    from rapidocr_onnxruntime import RapidOCR
    engine = RapidOCR()
    tmpdir = Path(tempfile.mkdtemp(prefix="cat_"))
    out = {}
    for bi, block in enumerate(plan["blocks"], 1):
        img = Image.open(ROOT / f"out/catalog/b{bi:02d}.png").convert("RGB")
        beat = {"el": block["elements"][0]["id"], "shot": "wide"}
        scale, px, py = pose(block, beat)
        for spec in block["elements"]:
            info = cat.get(f"{bi}:{spec['id']}")
            if not info:
                continue
            for gate, reg in info["regions"].items():
                cx = (spec["frame"]["x"] + reg["x"]) * scale + px + 960
                cy = (spec["frame"]["y"] + reg["y"]) * scale + py + 540
                w, h = reg["w"] * scale, reg["h"] * scale
                x0, y0 = max(0, int(cx - w / 2) - 2), max(0, int(cy - h / 2) - 2)
                x1, y1 = min(img.width, int(cx + w / 2) + 2), min(img.height, int(cy + h / 2) + 2)
                if x1 - x0 < 4 or y1 - y0 < 4:
                    continue
                p = tmpdir / "c.png"
                img.crop((x0, y0, x1, y1)).save(p)
                res, _ = engine(str(p))
                txt = re.sub(r"\s+", " ", " ".join(x[1] for x in (res or []))).strip()
                out[f"{bi}:{spec['id']}:{gate}"] = {
                    "ocr": txt,
                    "preview": (info.get("preview") or {}).get(gate, ""),
                    "kind": (info.get("kinds") or {}).get(gate, "reveal"),
                    "rect": [x0, y0, x1, y1],
                }
        print(f"block {bi:02d}: {sum(1 for k in out if k.startswith(f'{bi}:'))} gates", flush=True)
    (ROOT / "out/gate-text.json").write_text(json.dumps(out, indent=1))
    print(f"gates={len(out)} -> out/gate-text.json")


if __name__ == "__main__":
    main()
