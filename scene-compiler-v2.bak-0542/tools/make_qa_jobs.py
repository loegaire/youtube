#!/usr/bin/env python3
"""Build QA job list: 3 samples per caption cue + 1 per beat."""
import json, sys
from pathlib import Path

CAP = Path(sys.argv[1] if len(sys.argv) > 1 else "captions.srt")
MANIFEST = Path(sys.argv[2] if len(sys.argv) > 2 else "out/beat-manifest.json")
OUT = Path(sys.argv[3] if len(sys.argv) > 3 else "out/qa-jobs.json")

# local srt parser (no deps)
import re
cues = []
for b in re.split(r"\n\s*\n", CAP.read_text(encoding="utf-8", errors="replace")):
    m = re.search(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)", b)
    if not m:
        continue
    g = [int(x) for x in m.groups()]
    s = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
    e = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
    t = " ".join(l for l in b.splitlines()[2:] if l.strip()).strip()
    if t:
        cues.append({"start": s, "end": e, "text": t})

m = json.loads(MANIFEST.read_text())
jobs = []
for i, c in enumerate(cues):
    span = max(0.4, c["end"] - c["start"])
    for k, f in enumerate((0.2, 0.5, 0.8)):
        jobs.append({
            "id": f"c{i:03d}-{k}", "kind": "cue", "cue": i,
            "t": round(c["start"] + span * f, 3),
            "shot": k == 1, "text": c["text"],
        })
for si, sc in enumerate(m["scenes"]):
    for b in sc["beats"]:
        jobs.append({
            "id": f"s{si + 1:02d}-{b['id']}", "kind": "beat", "cue": si,
            "t": round((b["t0"] + b["t1"]) / 2, 3), "shot": False,
            "text": b["text"], "focus": f"{b['el']}.{b['target']}",
        })
OUT.write_text(json.dumps(jobs, indent=0))
print(f"{len(jobs)} jobs ({len(cues)} cues, {sum(len(s['beats']) for s in m['scenes'])} beats) -> {OUT}")
