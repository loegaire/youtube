#!/usr/bin/env python3
"""Build the QA frame map from the scene D records.

Samples every shot at the requested points (default 45%/90%) and writes
qa-frames.json: [{"shot": "3", "scene": "03-keys", "t": 12.3, "frame": 369}].
Usage: python3 scripts/qa-map.py [--points 0.45,0.90]
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS = 30

SCENES = [
    ("01-hook", ["0", "1", "2", "3"]),
    ("02-cache", ["4", "5", "6", "7"]),
    ("03-keys", ["8", "9", "10", "11"]),
    ("04-quiz1", ["12", "13"]),
    ("05-poison", ["14", "15", "16"]),
    ("06-attack", ["17", "18", "19", "20", "21"]),
    ("07-test", ["22", "23", "24"]),
    ("08-quiz2", ["25", "26"]),
    ("09-forms", ["27", "28", "29"]),
    ("10-impact", ["30", "31"]),
    ("11-defense", ["32", "33", "34", "35"]),
    ("12-recap", ["36", "37", "38"]),
]


def main() -> None:
    points = [0.45, 0.90]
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
