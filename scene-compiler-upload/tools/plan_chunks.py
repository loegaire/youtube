#!/usr/bin/env python3
"""Plan memory-bounded render chunks for the 261-scene master.

The Motion Canvas player instantiates one Scene object (and a 1920x1080
canvas) per scene at load, so a 261-scene project peaks near the box's free
memory and the renderer tab is OOM-killed mid duration pass (observed: 240
scenes resolve, 261 crash). Rendering in bounded chunks with the same encoder
and one continuous ffmpeg pipe keeps the master single-encoded and frame-exact.

Each chunk is cut on scene boundaries whose cumulative frame count is EVEN, so
the 60 fps -> 30 fps frame map (2 source frames per output frame) is exact.
"""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPS = 60


def main() -> None:
    manifest = json.loads((ROOT / "out/beat-manifest.json").read_text())
    spans = [b["t1"] - b["t0"] for bl in manifest["blocks"] for b in bl["beats"]]
    frames = [max(24, round(s * FPS)) for s in spans]

    full = (ROOT / "src/project.ts").read_text()
    imports = [l for l in full.splitlines() if l.startswith("import s")]
    assert len(imports) == len(spans), (len(imports), len(spans))

    target = int(__import__("os").environ.get("CHUNK_SCENES", "60"))
    chunks, start, acc = [], 0, 0
    for i, f in enumerate(frames):
        acc += f
        if i - start + 1 >= target and acc % 2 == 0:
            chunks.append({"start": start, "end": i + 1, "frames": acc})
            start, acc = i + 1, 0
    if start < len(frames):
        # tail: extend the previous chunk by one scene if parity is odd
        if acc % 2 and chunks:
            prev = chunks.pop()
            start = prev["start"]
            acc += prev["frames"]
            if acc % 2 == 0:
                chunks.append({"start": start, "end": len(frames), "frames": acc})
            else:
                chunks.append(prev)
                chunks.append({"start": prev["end"], "end": len(frames), "frames": acc - prev["frames"]})
        else:
            chunks.append({"start": start, "end": len(frames), "frames": acc})

    total = sum(c["frames"] for c in chunks)
    assert total == sum(frames), (total, sum(frames))
    assert all(c["frames"] % 2 == 0 for c in chunks), chunks

    # PACE: the master timeline is narration-real.wav + the documented silent
    # holds, i.e. narration-paced.wav (falls back when the tiler has not run)
    paced = ROOT / "narration-paced.wav"
    out = {
        "fps": FPS,
        "narration": str(paced if paced.exists() else ROOT / "narration-real.wav"),
        "totalFrames": total,
        "imports": imports,
        "chunks": chunks,
    }
    (ROOT / "out/render-chunks.json").write_text(json.dumps(out, indent=1))
    dump = round(total / FPS, 4)
    print(f"chunks={len(chunks)} scenes={len(frames)} frames={total} ({dump} s)")
    for c in chunks:
        print(f"  scenes {c['start']+1:3d}-{c['end']:3d}  {c['end']-c['start']:3d} scenes  {c['frames']:5d} fr "
              f"{c['frames']/FPS:8.3f} s")
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                            "-of", "default=nw=1:nk=1", out["narration"]],
                           capture_output=True, text=True).stdout.strip()
    print(f"narration {float(probe):.3f} s vs plan {dump:.3f} s -> delta {dump - float(probe):+.3f} s")


if __name__ == "__main__":
    main()
