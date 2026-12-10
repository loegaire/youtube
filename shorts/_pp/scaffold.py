#!/usr/bin/env python3
"""Scaffold a TEMPLATE-v2 vertical Short from the finished prototype-pollution master.

Writes <master>/shorts/<slug>/ with configs, preview, scripts patched to
1080x1920, the master's components with v2 type/caption patches, project.meta
1080x1920, and narration-cut.wav cut from the master narration at the shot span,
peak-normalized to -3 dB. The master (outside shorts/) is never written to.
"""
import json, pathlib, re, shutil, subprocess, sys

MASTER = pathlib.Path("/home/thinh/proj/youtube/prototype-pollution")
OUTROOT = MASTER / "shorts"

# shot id -> (cumulative start, duration) measured from the master D ledgers
SPANS = {
    "0": (0.000, 32.5),
    "2": (82.700, 35.53333333333333),
    "6": (280.96666666666667, 31.9),
    "8": (329.300, 79.36666666666666),
    "12": (542.8666666666667, 55.3),
}

CAPTION_V2 = '''/** Burned-in Shorts caption: 42px, <=3 lines, panel bottom edge y=+870. */
export class CaptionRail extends Node {
  public readonly txt = createRef<Txt>();
  private box = createRef<Rect>();
  private edge = createRef<Rect>();

  public constructor(props?: NodeProps) {
    super(props ?? {});
    this.add(
      <Rect ref={this.box} width={940} height={220} y={0} fill={"#111713B8"} lineWidth={0}>
        <Rect ref={this.edge} x={-470 + 20} width={12} height={220} fill={C.mint} />
        <Txt
          ref={this.txt}
          width={920}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={42}
          lineHeight={52}
          textAlign="center"
        />
      </Rect>,
    );
    this.opacity(0);
  }

  public set(text: string) {
    const wrapped = wrapText(text, 36);
    this.txt().text(wrapped);
    const lines = wrapped ? wrapped.split("\\n").length : 0;
    const h = Math.min(240, Math.max(110, lines * 52 + 48));
    this.box().height(h).y(0); // reset the baked y=442
    this.edge().height(h);
    this.y(870 - h / 2); // panel bottom edge at y=+870
  }
}

/** Vertical canvas + short-only header (topic tag, index, rule). */
export function ShortBackdrop({
  tag,
  index,
  series = "",
}: {
  tag: string;
  index: string;
  series?: string;
}) {
  return (
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      {[-330, -110, 110, 330].map((x) => (
        <Line key={String(x)} points={[[x, -960], [x, 960]]} stroke={"#26332B38"} lineWidth={1} />
      ))}
      <Rect x={-470} y={-833} width={8} height={26} fill={C.mint} />
      <Txt
        text={tag.toUpperCase()}
        x={-452}
        y={-820}
        offsetX={-1}
        fill={C.mint}
        fontFamily={MONO}
        fontSize={34}
        fontWeight={700}
        letterSpacing={5}
      />
      <Txt
        text={series ? `${series}  ${index}` : index}
        x={470}
        y={-820}
        offsetX={1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={30}
        fontWeight={650}
        letterSpacing={3}
      />
      <Line points={[[-470, -780], [470, -780]]} stroke={C.rule} lineWidth={2} />
    </>
  );
}
'''


CUES_V2 = """/**
 * Split narration into caption cues that never wrap past three rail lines:
 * sentence boundaries first, then the longest word prefix that still fits.
 */
export function captionCues(text: string, maxChars = 102): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const lines = (s: string) => wrapText(s, 36).split("\\n").length;
  const sentences = clean.split(/(?<=[.?!])\\s+/);
  const out: string[] = [];
  for (const s of sentences) {
    const words = s.split(" ");
    let i = 0;
    while (i < words.length) {
      let best = 1;
      for (let j = i + 1; j <= words.length; j++) {
        if (lines(words.slice(i, j).join(" ")) <= 3) best = j - i;
        else break;
      }
      out.push(words.slice(i, i + best).join(" "));
      i += best;
    }
  }
  const merged: string[] = [];
  for (const c of out) {
    const last = merged[merged.length - 1];
    if (last && c.split(" ").length <= 3 && lines(last + " " + c) <= 3) merged[merged.length - 1] = last + " " + c;
    else merged.push(c);
  }
  return merged;
}

"""

def patch(path, pairs):
    s = path.read_text()
    for old, new in pairs:
        if old not in s:
            sys.exit(f"patch miss in {path}: {old[:70]!r}")
        s = s.replace(old, new, 1)
    path.write_text(s)


def main(slug, scene, shot, port):
    start, dur = SPANS[shot]
    out = OUTROOT / slug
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

    scene_stem = pathlib.Path(scene).stem
    (out / "src/project.ts").write_text(
        'import { makeProject } from "@motion-canvas/core";\n'
        f'import scene from "./scenes/{scene_stem}?scene";\n\n'
        'export default makeProject({\n  scenes: [scene],\n  audio: "/narration-cut.wav",\n});\n'
    )

    patch(out / "package.json", [("--port 9023 --strictPort", f"--port {port} --strictPort")])

    for fname in ["render-from-dev.mjs", "capture-frames.mjs"]:
        f = out / "scripts" / fname
        s = f.read_text()
        s = s.replace("viewport: { width: 1920, height: 1080 }", "viewport: { width: 1080, height: 1920 }")
        s = s.replace("item.width === 1920 && item.height === 1080", "item.width === 1080 && item.height === 1920")
        f.write_text(s)

    # ---- components: v2 captions + short header ----
    house = out / "src/components/house.tsx"
    s = house.read_text()
    i = s.index("/** Burned-in narration caption rail (one cue at a time, two lines maximum). */")
    house.write_text(s[:i] + CAPTION_V2)
    # cue splitter must guarantee <=3 wrapped lines (v2 caption gate)
    s = house.read_text()
    a = s.index("/**\n * Split a shot's narration")
    b = s.index("/** Burned-in Shorts caption")
    house.write_text(s[:a] + CUES_V2 + s[b:])

    # ---- kit: quiz + window type bumps (per-short copies only) ----
    kit = out / "src/components/kit.tsx"
    patch(kit, [
        # QuizCard
        ("const qLines = wrapText(question, Math.floor((w - 130) / (28 * 0.604)));",
         "const qLines = wrapText(question, Math.floor((w - 170) / (40 * 0.604)));"),
        ("const qH = qLines.split(\"\\n\").length * 36;", "const qH = qLines.split(\"\\n\").length * 52;"),
        ("const h = 52 + qH + 40;", "const h = 64 + qH + 40;"),
        ("width={320}\n          height={52}\n          x={-w / 2 + 190}\n          y={-h / 2 + 26}",
         "width={400}\n          height={64}\n          x={-w / 2 + 230}\n          y={-h / 2 + 32}"),
        ("fontSize={24} fontWeight={800} letterSpacing={2} />", "fontSize={30} fontWeight={800} letterSpacing={2} />"),
        ("fontSize={28}\n          width={w - 80}", "fontSize={40}\n          width={w - 100}"),
        ("y={-h / 2 + 52 + qH / 2 + 8}", "y={-h / 2 + 64 + qH / 2 + 8}"),
        # TimerRing
        ("<Circle ref={this.ring} width={210} height={210}", "<Circle ref={this.ring} width={260} height={260}"),
        ("fontSize={70} fontWeight={800} />", "fontSize={86} fontWeight={800} />"),
        ("fontSize={16} letterSpacing={3} y={-70} />", "fontSize={22} letterSpacing={3} y={-86} />"),
    ])

    # ---- parts: Chip / Stamp / Banner type bumps ----
    parts = out / "src/components/parts.tsx"
    patch(parts, [
        ("      height={46}\n      paddingLeft={16}\n      paddingRight={16}", "      height={66}\n      paddingLeft={20}\n      paddingRight={20}"),
        ("        height={48}\n        paddingLeft={16}\n        paddingRight={16}", "        height={72}\n        paddingLeft={24}\n        paddingRight={24}"),
        ("          fontSize={24}\n          fontWeight={700}\n          width={w - 80}", "          fontSize={34}\n          fontWeight={700}\n          width={w - 80}"),
        # QuizOption (lives in parts.tsx)
        ("const { n = \"\", text = \"\", w = 1240, fs = 23, ...rest } = props ?? {};",
         "const { n = \"\", text = \"\", w = 1240, fs = 34, ...rest } = props ?? {};"),
        ("const h = Math.max(66, lines.split(\"\\n\").length * 31 + 28);",
         "const h = Math.max(84, lines.split(\"\\n\").length * 46 + 30);"),
        ("<Rect width={58} height={h} x={-w / 2 + 29}", "<Rect width={78} height={h} x={-w / 2 + 39}"),
        ("fontSize={29} fontWeight={800} />", "fontSize={40} fontWeight={800} />"),
        ("x={(w - 150) / 2 - w / 2 + 118}", "x={(w - 170) / 2 - w / 2 + 128}"),
        ("width={w - 150}", "width={w - 170}"),
        # Win header (lives in parts.tsx)
        ("<Rect width={w} height={40} y={-h / 2 + 20} fill={C.raised}>",
         "<Rect width={w} height={58} y={-h / 2 + 29} fill={C.raised}>"),
        ("fontSize={18}\n          fontWeight={700}\n          x={-w / 2 + 16}", "fontSize={26}\n          fontWeight={700}\n          x={-w / 2 + 20}"),
        ("<Rect width={w} height={2} y={-h / 2 + 40} fill={C.rule} />\n      {children}",
         "<Rect width={w} height={2} y={-h / 2 + 58} fill={C.rule} />\n      {children}"),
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
    print(f"{slug}: shot {shot} span {start:.3f}+{dur:.3f}s port {port} gain {gain:+.1f}dB -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]))
