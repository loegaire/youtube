#!/usr/bin/env python3
"""Scaffold a TEMPLATE-v2 (legibility-first) 1080x1920 Short from a finished master.

Differences from the v1 scaffolder: the master scene is NOT fit to the vertical
canvas (uniform 0.5625 whole-scene fits are banned). Instead the content is
wrapped in a focal-crop Node (default scale 0.80 + per-short x/y pan), the
1920-only masthead is replaced by a short header, and the caption rail is
re-styled for a 1080-wide phone frame (42 px / 52 line height / 38-char wrap,
bottom edge y=+870).

Usage:
  python3 scripts/scaffold_short_v2.py --master <master dir> --name auth-01 \
      --scene 01-part1 --port 9031 [--scale 0.8] [--cx 0] [--cy -60] \
      [--start S --dur D]

Spans default to the scene's cumulative D ledger.
"""
import argparse
import json
import pathlib
import re
import shutil
import subprocess
import sys

CANVAS_FILL = "#0A0D0B"

CAPTION_STYLE = """  const cap = new CaptionRail();
  // ---- TEMPLATE v2 caption re-style (1080-wide phone frame) ----
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(250).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  capPanel.children()[1].width(880).fontSize(42).lineHeight(52);
  cap.y(870 - 125);"""

SHORT_HEADER = """
      <Txt text={tag.toUpperCase()} y={-848} fill={C.mint} fontFamily={MONO}
        fontSize={34} fontWeight={700} letterSpacing={5} />
      <Line points={[[-500, -800], [500, -800]]} stroke={C.rule} lineWidth={2} />
"""


def patch(path: pathlib.Path, pairs, required=True):
    s = path.read_text()
    for old, new in pairs:
        if old not in s:
            if required:
                sys.exit(f"patch miss in {path.name}: {old[:70]!r}")
            continue
        s = s.replace(old, new)
    path.write_text(s)


def scene_order(master: pathlib.Path):
    src = (master / "src/project.ts").read_text()
    return re.findall(r'import \w+ from "\./scenes/([^?"]+)\?scene";', src)


def scene_span(master: pathlib.Path, stem: str):
    pos = 0.0
    for s in scene_order(master):
        text = (master / "src/scenes" / f"{s}.tsx").read_text()
        m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", text)
        if not m:
            sys.exit(f"D record not found in {s}.tsx")
        try:
            total = sum(float(v) for _, v in re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
        except ValueError as exc:
            sys.exit(f"bad D value in {s}.tsx: {exc}")
        if s == stem:
            return round(pos, 3), round(total, 3)
        pos += total
    sys.exit(f"scene {stem!r} not found in project.ts order")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--master", required=True)
    ap.add_argument("--name", required=True)
    ap.add_argument("--scene", required=True)
    ap.add_argument("--port", type=int, default=9031)
    ap.add_argument("--scale", type=float, default=0.80)
    ap.add_argument("--cx", type=float, default=0.0)
    ap.add_argument("--cy", type=float, default=-60.0)
    ap.add_argument("--start", type=float)
    ap.add_argument("--dur", type=float)
    ap.add_argument("--shorts-dir",
                    default=str(pathlib.Path.home() / "proj/youtube/shorts"))
    a = ap.parse_args()

    master = pathlib.Path(a.master).resolve()
    out = pathlib.Path(a.shorts_dir) / a.name
    start, dur = a.start, a.dur
    if start is None or dur is None:
        start, dur = scene_span(master, a.scene)
    if out.exists():
        try:
            shutil.rmtree(out)
        except OSError as exc:
            sys.exit(f"cannot clear {out}: {exc}")
    out.mkdir(parents=True)

    for f in ["package.json", "tsconfig.json", "vite.config.ts", "vite.preview.config.ts"]:
        shutil.copy2(master / f, out / f)
    shutil.copytree(master / "preview", out / "preview")
    shutil.copytree(master / "scripts", out / "scripts")
    shutil.copytree(master / "src/components", out / "src/components")
    shutil.copy2(master / "src/theme.ts", out / "src/theme.ts")
    shutil.copy2(master / "src/global.d.ts", out / "src/global.d.ts")
    (out / "src/scenes").mkdir()
    (out / "node_modules").symlink_to(master / "node_modules", target_is_directory=True)

    try:
        meta = json.loads((master / "src/project.meta").read_text())
    except (OSError, ValueError) as exc:
        sys.exit(f"cannot read {master / 'src/project.meta'}: {exc}")
    meta["shared"]["size"] = {"x": 1080, "y": 1920}
    (out / "src/project.meta").write_text(json.dumps(meta, indent=2))

    # ---- preview port ----
    pkg = out / "package.json"
    s = pkg.read_text()
    s = re.sub(r"--port \d+", f"--port {a.port}", s)
    pkg.write_text(s)

    # ---- vertical canvas for render + capture ----
    for fname in ["render-from-dev.mjs", "capture-frames.mjs", "shotoverrun.mjs"]:
        p = out / "scripts" / fname
        if not p.exists():
            continue
        patch(p, [
            ("viewport: { width: 1920, height: 1080 }", "viewport: { width: 1080, height: 1920 }"),
            ("item.width === 1920 && item.height === 1080", "item.width === 1080 && item.height === 1920"),
        ], required=False)

    # ---- Backdrop -> vertical canvas + short header ----
    house = out / "src/components/house.tsx"
    hs = house.read_text()
    hs = hs.replace('<Rect width={1920} height={1080} fill={C.canvas} />',
                    f'<Rect width={{1080}} height={{1920}} fill={{{CANVAS_FILL!r}}} />')
    hs = hs.replace("{[-830, -520, -210, 100, 410, 720].map((x) => (\n        <Line points={[[x, -540], [x, 540]]} stroke={\"#26332B42\"} lineWidth={1} />\n      ))}",
                    "{[0].map((x) => (\n        <Line points={[[x, -960], [x, 960]]} stroke={\"#26332B42\"} lineWidth={1} />\n      ))}")
    hs = re.sub(
        r'      <Line points=\{\[\[-850, -484\], \[850, -484\]\]\} stroke=\{C\.rule\} lineWidth=\{2\} />.*?fontWeight=\{650\}\n      />',
        SHORT_HEADER,
        hs, flags=re.S,
    )
    hs = hs.replace("wrapText(text, 44)", "wrapText(text, 38)")
    house.write_text(hs)

    # ---- scene: caption restyle + focal-crop wrapper ----
    scene = out / "src/scenes" / f"{a.scene}.tsx"
    src = (master / "src/scenes" / f"{a.scene}.tsx").read_text()
    if "  const cap = new CaptionRail();" not in src:
        sys.exit(f"scene {a.scene} does not match the house caption line; edit manually")
    src = src.replace("  const cap = new CaptionRail();", CAPTION_STYLE)

    head, tail = "    <>\n", "      {cap}"
    if head not in src or tail not in src:
        sys.exit("scene view.add block shape not recognised; wrap manually")
    i0 = src.index(head) + len(head)
    i1 = src.index(tail)
    inner = src[i0:i1]
    # keep the Backdrop (canvas + short header) OUT of the focal crop so the
    # header stays pinned and the grid never scales
    m = re.search(r"[ \t]*<Backdrop[^>]*/>\n", inner)
    backdrop = m.group(0) if m else ""
    body = inner[m.end():] if m else inner
    wrapped = (
        backdrop
        + f"      <Node scale={{{a.scale}}} x={{{a.cx}}} y={{{a.cy}}}>\n"
        + body
        + "      </Node>\n"
    )
    src = src[:i0] + wrapped + src[i1:]
    scene.write_text(src)

    (out / "src/project.ts").write_text(
        'import { makeProject } from "@motion-canvas/core";\n'
        f'import scene from "./scenes/{a.scene}?scene";\n\n'
        "export default makeProject({\n  scenes: [scene],\n  audio: \"/narration-cut.wav\",\n});\n"
    )

    # ---- audio: cut the master's narration at the span, peak-normalize to -3 dB ----
    cut = out / "narration-cut.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}",
                    "-i", str(master / "narration-real.wav"), "-c:a", "pcm_s16le", str(cut)],
                   check=True)
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(cut), "-af", "volumedetect",
                            "-f", "null", "-"], capture_output=True, text=True)
    m = re.search(r"max_volume: (-?(?:[\d.]+|inf)) dB", probe.stderr)
    if not m:
        sys.exit(f"volumedetect failed:\n{probe.stderr[-400:]}")
    peak = m.group(1)
    try:
        peak_db = float(peak)
    except ValueError:
        peak_db = -120.0  # ffmpeg prints -inf for digital silence
    if peak_db < -60.0:
        # placeholder/confidently-silent narration cut: leave the level alone
        print(f"WARNING: {cut.name} is silent (peak {peak} dB) — audio not usable yet")
        gain = 0.0
    else:
        gain = -3.0 - peak_db
    tmp = cut.with_name(cut.name + ".tmp.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(cut),
                    "-af", f"volume={gain:.2f}dB", "-c:a", "pcm_s16le", str(tmp)], check=True)
    tmp.replace(cut)

    print(f"{a.name}: scene {a.scene} span {start:.3f}+{dur:.3f}s crop S={a.scale} "
          f"x={a.cx} y={a.cy} port {a.port} gain {gain:+.1f}dB")
    print(f"next: cd {out} && npm run build && npm run preview:serve")
    print(f"then: node scripts/render-from-dev.mjs --url http://127.0.0.1:{a.port}/ "
          f"--output {out}/output/{a.name}.mp4 --audio {out}/narration-cut.wav")


if __name__ == "__main__":
    main()
