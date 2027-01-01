#!/usr/bin/env python3
"""Scaffold a vertical Short (1080x1920) for a scene-compiler master lane.

Usage: python3 _v3/scaffold.py <name> <lane_dir> <block_idx> <port>

Creates /home/thinh/proj/youtube/shorts/<name>/ with:
  - the shared vertical kit (components/, theme.ts, global.d.ts) copied from _v3/kit_src
  - preview/ (vertical player page), configs, scripts (render-from-dev.mjs vertical)
  - src/project.ts (single scene file src/scenes/<name>.tsx — placeholder written if absent)
  - src/project.meta 1080x1920
  - narration-cut.wav = master narration cut at the block span, peak-normalized -3 dB
  - span.json {start, dur, lane, block}
  - materials.json = the block's elements/beats + caption cues inside the window (relative)
  - node_modules -> symlink to the graphql lane's node_modules
"""
import json
import pathlib
import re
import shutil
import subprocess
import sys

ROOT = pathlib.Path("/home/thinh/proj/youtube")
SHORTS = ROOT / "shorts"
KIT = SHORTS / "_v3/kit_src"
NM = ROOT / "scene-compiler-graphql/node_modules"


def parse_srt(path):
    txt = path.read_text(encoding="utf-8")
    cues = []
    for m in re.finditer(r"(\d\d):(\d\d):(\d\d)[,.](\d\d\d)\s*-->\s*(\d\d):(\d\d):(\d\d)[,.](\d\d\d)\n(.*?)(?:\n\n|\Z)",
                         txt, re.S):
        g = m.groups()
        a = int(g[0]) * 3600 + int(g[1]) * 60 + int(g[2]) + int(g[3]) / 1000
        b = int(g[4]) * 3600 + int(g[5]) * 60 + int(g[6]) + int(g[7]) / 1000
        cues.append((round(a, 3), round(b, 3), " ".join(g[8].split())))
    return cues


def cut_audio(master_wav: pathlib.Path, start: float, dur: float, out: pathlib.Path):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}",
                    "-i", str(master_wav), "-c:a", "pcm_s16le", str(out)], check=True)
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(out), "-af", "volumedetect",
                            "-f", "null", "-"], capture_output=True, text=True)
    m = re.search(r"max_volume: (-?[\d.]+) dB", probe.stderr)
    gain = -3.0 - float(m.group(1))
    tmp = pathlib.Path(str(out) + ".tmp.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(out), "-af", f"volume={gain:.2f}dB",
                    "-c:a", "pcm_s16le", str(tmp)], check=True)
    tmp.replace(out)
    return gain


def main():
    name, lane_dir, block_idx, port = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    lane = ROOT / lane_dir
    man = json.loads((lane / "out/beat-manifest.json").read_text())
    blk = man["blocks"][block_idx - 1]
    beats = blk["beats"]
    t_first, t_last = beats[0]["t0"], beats[-1]["t1"]
    start = round(t_first, 3)
    dur = round(t_last - t_first, 3)

    out = SHORTS / name
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    # kit
    shutil.copytree(KIT / "components", out / "src/components")
    shutil.copy2(KIT / "theme.ts", out / "src/theme.ts")
    shutil.copy2(KIT / "global.d.ts", out / "src/global.d.ts")
    (out / "src/scenes").mkdir()
    (out / "preview").mkdir()
    (out / "scripts").mkdir()

    # configs
    pkg = json.loads((SHORTS / "oauth2-01-coldopen/package.json").read_text())
    pkg["name"] = name
    pkg["scripts"]["preview:serve"] = (pkg["scripts"]["preview:serve"]
                                       .replace("--port 9025", f"--port {port}"))
    (out / "package.json").write_text(json.dumps(pkg, indent=2))
    for f in ("tsconfig.json", "vite.config.ts", "vite.preview.config.ts"):
        shutil.copy2(SHORTS / "oauth2-01-coldopen" / f, out / f)
    for f in ("render-from-dev.mjs", "capture-frames.mjs", "probe-dur.mjs",
              "extract-qa.py", "qa-map.py", "tile.py"):
        src = SHORTS / "oauth2-01-coldopen/scripts" / f
        if src.exists():
            shutil.copy2(src, out / "scripts" / f)

    (out / "preview/index.html").write_text(
        '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n'
        '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n'
        f'    <title>{name} — short player</title>\n    <style>\n'
        '      html, body { margin: 0; width: 100%; min-height: 100%; overflow: hidden; background: #121418; }\n'
        '      motion-canvas-player { width: 1080px; height: 1920px; }\n'
        '      motion-canvas-player::part(overlay) { display: none; }\n    </style>\n  </head>\n  <body>\n'
        '    <motion-canvas-player id="player" auto src="/project-entry.ts"></motion-canvas-player>\n'
        '    <script type="module" src="./main.ts"></script>\n  </body>\n</html>\n'
    )
    (out / "preview/project-entry.ts").write_text(
        'import project from "../dist/project.js";\nexport default project;\n'
    )
    (out / "preview/main.ts").write_text(
        'import "@motion-canvas/player";\nimport project from "../dist/project.js";\nexport default project;\n'
    )

    (out / "src/project.meta").write_text(json.dumps({"version": 0, "shared": {"size": {"x": 1080, "y": 1920}}}, indent=2))
    scene_file = out / "src/scenes" / f"{name}.tsx"
    if not scene_file.exists():
        scene_file.write_text(
            "// TODO: author the vertical scene for this short (see _v3/BRIEF.md)\n"
            'import { Rect, makeScene2D } from "@motion-canvas/2d";\n'
            'import { C } from "../components";\n\n'
            "export default makeScene2D(function* (view) {\n"
            "  view.add(<Rect width={1080} height={1920} fill={C.canvas} />);\n"
            "  yield;\n});\n")
    (out / "src/project.ts").write_text(
        'import { makeProject } from "@motion-canvas/core";\n'
        f'import scene from "./scenes/{name}?scene";\n\n'
        'export default makeProject({\n  scenes: [scene],\n  audio: "/narration-cut.wav",\n});\n')

    (out / "node_modules").symlink_to(NM, target_is_directory=True)

    # audio
    gain = cut_audio(lane / "narration-real.wav", start, dur, out / "narration-cut.wav")
    (out / "span.json").write_text(json.dumps(
        {"name": name, "lane": lane_dir, "block": block_idx, "start": start, "dur": dur, "port": port}, indent=1))

    # materials
    cues = parse_srt(lane / "captions.srt")
    win = [{"t0": round(a - start, 3), "t1": round(b - start, 3), "text": t}
           for a, b, t in cues if a >= start - 0.05 and b <= start + dur + 0.6]
    mats = {
        "name": name, "lane": lane_dir, "block_idx": block_idx,
        "block_title": blk.get("block"), "block_context": blk.get("context"),
        "start": start, "dur": dur,
        "beats": [{"id": b["id"], "t0": round(b["t0"] - start, 3), "t1": round(b["t1"] - start, 3),
                   "cap": b["cap"], "el": b["el"], "reveal": b["reveal"],
                   "focusEl": b.get("focusEl"), "focus": b["focus"], "kind": b["kind"],
                   "shot": b["shot"], "trans": b["trans"]} for b in beats],
        "elements": blk["elements"],
        "captions": win,
    }
    (out / "materials.json").write_text(json.dumps(mats, indent=1, ensure_ascii=False))
    print(f"{name}: block {block_idx} '{blk.get('block','')[:44]}' span {start:.3f}+{dur:.3f}s port {port} gain {gain:+.1f}dB cues {len(win)}")


if __name__ == "__main__":
    main()
