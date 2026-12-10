#!/usr/bin/env python3
"""Tile captured QA frames into contact sheets with shot/time labels.

Usage: python3 scripts/tile.py qa1 --cols 3 --rows 3 --tile 640
"""
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main() -> None:
    d = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "qa1")
    cols = int(sys.argv[sys.argv.index("--cols") + 1]) if "--cols" in sys.argv else 3
    rows = int(sys.argv[sys.argv.index("--rows") + 1]) if "--rows" in sys.argv else 3
    tw = int(sys.argv[sys.argv.index("--tile") + 1]) if "--tile" in sys.argv else 640
    th = tw * 1080 // 1920
    labels_file = d / "labels.json"
    if labels_file.exists():
        meta = {i: {"shot": lab["label"].split()[1], "t": lab["label"].split()[-1]} for i, lab in enumerate(json.loads(labels_file.read_text()))}
    else:
        meta = {o["frame"]: o for o in json.loads((ROOT / "qa-frames.json").read_text())}
    files = sorted(d.glob("frame_*.png"))
    font = ImageFont.truetype("/usr/share/fonts/JetBrainsMonoNerdFontMono-Bold.ttf", 22)
    per = cols * rows
    for s in range(0, len(files), per):
        chunk = files[s:s + per]
        sheet = Image.new("RGB", (cols * tw, rows * th), (10, 13, 11))
        dr = ImageDraw.Draw(sheet)
        for i, f in enumerate(chunk):
            frame = int(f.stem.split("_")[1])
            if labels_file.exists():
                frame = s + i
            im = Image.open(f).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
            x = (i % cols) * tw
            y = (i // cols) * th
            sheet.paste(im, (x, y))
            o = meta.get(frame, {})
            label = f"#{frame} shot {o.get('shot', '?')} t={o.get('t', '?')}"
            dr.rectangle([x, y, x + tw, y + 26], fill=(0, 0, 0))
            dr.text((x + 6, y + 2), label, fill=(220, 230, 200), font=font)
            dr.rectangle([x, y, x + tw - 1, y + th - 1], outline=(60, 80, 60))
        out = ROOT / f"{d.name}-sheet{s // per + 1}.png"
        sheet.save(out)
        print(out)


if __name__ == "__main__":
    main()
