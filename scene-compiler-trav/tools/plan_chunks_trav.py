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
    manifest = json.loads((ROOT / "out/beat-manifest-trav.json").read_text())
    spans = [b["t1"] - b["t0"] for bl in manifest["blocks"] for b in bl["beats"]]
    # JS Math.round = floor(x + 0.5); Python round() is banker's rounding and a
    # single .5 tie (scene 52: 142.5 frames) desyncs the plan by one frame.
    frames = [max(24, __import__("math").floor(s * FPS + 0.5)) for s in spans]

    full = (ROOT / "src/project.ts").read_text()
    imports = [l for l in full.splitlines() if l.startswith("import s")]
    assert len(imports) == len(spans), (len(imports), len(spans))

    target = int(__import__("os").environ.get("CHUNK_SCENES", "60"))
    # Cut only on EVEN cumulative frame counts. Because the total is even, every
    # boundary (and therefore every chunk) is even: pick the first even prefix at
    # or after `target` scenes past the previous cut.
    prefix, acc = [], 0
    for f in frames:
        acc += f
        prefix.append(acc)
    # cuts land on even cumulative frames so every 60->30 fps map is exact; the
    # LAST chunk may be odd (single trailing half-frame, trimmed by -shortest).
    cuts, last = [], 0
    while True:
        nxt = next((k for k in range(last + target, len(frames)) if prefix[k] % 2 == 0), None)
        if nxt is None:
            break
        cuts.append(nxt + 1)
        last = nxt
    cuts.append(len(frames))
    chunks = [
        {"start": a, "end": b, "frames": prefix[b - 1] - (prefix[a - 1] if a else 0)}
        for a, b in zip([0] + cuts[:-1], cuts)
    ]

    total = sum(c["frames"] for c in chunks)
    assert total == sum(frames), (total, sum(frames))
    assert all(c["frames"] % 2 == 0 for c in chunks[:-1]), chunks

    out = {
        "fps": FPS,
        "narration": str(ROOT / "narration-real.wav"),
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
