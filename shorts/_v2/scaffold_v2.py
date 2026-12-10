#!/usr/bin/env python3
"""Scaffold a TEMPLATE-v2 vertical Short from the finished web-cache master.

Creates ~/proj/youtube/shorts/<name>/ with configs, preview, scripts patched to
1080x1920, the master's components (with short-sized type), theme, project.meta
1080x1920, project.ts pointing at the real scene (written separately), and a
narration-cut.wav cut from the master's narration at the scene span and
peak-normalized to -3 dB. The master is never written to.
"""
import json, pathlib, re, shutil, subprocess, sys

MASTER = pathlib.Path("/home/thinh/proj/youtube/web-cache")
SHORTS = pathlib.Path("/home/thinh/proj/youtube/shorts")
SPANS = {  # measured from the master D ledgers (cumulative shot sums)
    "01-hook":    (0.000, 34.900),
    "03-keys":    (84.133, 46.567),
    "04-quiz1":   (130.700, 31.900),
    "06-attack":  (199.667, 53.433),
    "11-defense": (375.267, 52.567),
}

def patch(path, pairs):
    s = path.read_text()
    for old, new in pairs:
        if old not in s:
            sys.exit(f"patch miss in {path}: {old[:60]!r}")
        s = s.replace(old, new)
    path.write_text(s)

def main(name, scene, port):
    start, dur = SPANS[scene]
    out = SHORTS / name
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for f in ["package.json", "tsconfig.json", "vite.config.ts", "vite.preview.config.ts"]:
        shutil.copy2(MASTER / f, out / f)
    shutil.copytree(MASTER / "preview", out / "preview")
    shutil.copytree(MASTER / "scripts", out / "scripts")
    shutil.copytree(MASTER / "src/components", out / "src/components")
    shutil.copy2(MASTER / "src/theme.ts", out / "src/theme.ts")
    shutil.copy2(MASTER / "src/global.d.ts", out / "src/global.d.ts")
    (out / "src/scenes").mkdir()
    (out / "node_modules").symlink_to(MASTER / "node_modules", target_is_directory=True)

    meta = json.loads((MASTER / "src/project.meta").read_text())
    meta["shared"]["size"] = {"x": 1080, "y": 1920}
    (out / "src/project.meta").write_text(json.dumps(meta, indent=2))

    (out / "src/project.ts").write_text(
        'import { makeProject } from "@motion-canvas/core";\n'
        f'import scene from "./scenes/{scene}?scene";\n\n'
        'export default makeProject({\n  scenes: [scene],\n  audio: "/narration-cut.wav",\n});\n'
    )

    # preview server on its own port
    patch(out / "package.json", [("--port 9016 --strictPort", f"--port {port} --strictPort")])

    # vertical canvas for render + capture
    for fname in ["render-from-dev.mjs", "capture-frames.mjs"]:
        patch(out / "scripts" / fname, [
            ("viewport: { width: 1920, height: 1080 }", "viewport: { width: 1080, height: 1920 }"),
            ("item.width === 1920 && item.height === 1080", "item.width === 1080 && item.height === 1920"),
        ])

    # ---- components: short-sized type (per-short copies only) ----
    patch(out / "src/components/house.tsx", [
        ("export function wrapText(text: string, max = 74): string {",
         "export function wrapText(text: string, max = 74): string {"),
    ])

    # audio cut + peak normalize to -3 dB
    cut = out / "narration-cut.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}",
                    "-i", str(MASTER / "narration-real.wav"), "-c:a", "pcm_s16le", str(cut)], check=True)
    probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(cut), "-af", "volumedetect", "-f", "null", "-"],
                           capture_output=True, text=True)
    m = re.search(r"max_volume: (-?[\d.]+) dB", probe.stderr)
    gain = -3.0 - float(m.group(1))
    tmp = pathlib.Path(str(cut) + ".tmp.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(cut), "-af", f"volume={gain:.2f}dB",
                    "-c:a", "pcm_s16le", str(tmp)], check=True)
    tmp.replace(cut)
    print(f"{name}: scene {scene} span {start:.3f}+{dur:.3f}s port {port} gain {gain:+.1f}dB")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]))
