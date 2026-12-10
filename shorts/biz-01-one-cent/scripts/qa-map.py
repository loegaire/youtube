#!/usr/bin/env python3
"""Build the QA frame map from the scene D records.

Samples every shot at three points (early 25%, mid 55%, late 88%) and writes
qa-frames.json: [{"shot": "3", "scene": "02-origin", "t": 12.3, "frame": 369}].
Usage: python3 scripts/qa-map.py [--points 0.25,0.55,0.88]
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS = 30

SCENES = [
    ("01-part1", ["0", "1", "2", "3", "4", "5", "6"]),
    ("02-lab", ["7", "8", "9", "10", "11", "12", "13", "14"]),
    ("03-workflow", ["15", "16", "17", "18", "19"]),
    ("04-detect", ["20", "21"]),
    ("05-fix", ["22", "23", "24", "25", "26"]),
    ("06-recap", ["27"]),
]


def main() -> None:
    points = [0.25, 0.55, 0.88]
    for i, a in enumerate(sys.argv):
        if a == "--points":
            points = [float(x) for x in sys.argv[i + 1].split(",")]
    out = []
    pos = 0.0
    for scene, shots in SCENES:
        src = (ROOT / "src/scenes" / f"{scene}.tsx").read_text()
        m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", src)
        if not m:
            sys.exit(f"D record not found in {scene}")
        ds = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
        for shot in shots:
            d = float(ds[shot])
            for p in points:
                t = pos + p * d
                out.append({"shot": shot, "scene": scene, "t": round(t, 3), "frame": int(round(t * FPS))})
            pos += d
    (ROOT / "qa-frames.json").write_text(json.dumps(out, indent=0))
    print(f"{len(out)} probes, total {pos:.3f}s")
    print("--frames " + ",".join(str(o["frame"]) for o in out))


if __name__ == "__main__":
    main()
