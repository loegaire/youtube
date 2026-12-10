#!/usr/bin/env python3
"""Apply the TEMPLATE-v2 type bumps to a scaffolded short's component copies."""
import pathlib, sys

def patch(path, pairs):
    s = path.read_text()
    for old, new in pairs:
        if old not in s:
            sys.exit(f"patch miss in {path.name}: {old[:70]!r}")
        s = s.replace(old, new, 1)
    path.write_text(s)

CAPTION_V2 = '''/** Burned-in Shorts caption: big text, <=3 lines, panel bottom edge y=1830. */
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
    const h = Math.min(240, Math.max(96, lines * 52 + 48));
    this.box().height(h).y(0); // reset the baked y=442
    this.edge().height(h);
    this.y(1830 - h / 2);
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

def main(d):
    d = pathlib.Path(d)
    house = d / "src/components/house.tsx"
    s = house.read_text()
    i = s.index("/** Burned-in narration caption rail at the bottom of the frame. */")
    house.write_text(s[:i] + CAPTION_V2)

    cache = d / "src/components/cache.tsx"
    patch(cache, [
        # Chip
        ("      height={44}\n      paddingLeft={16}\n      paddingRight={16}",
         "      height={58}\n      paddingLeft={20}\n      paddingRight={20}"),
        # UserFigure
        ("<Circle width={108} height={108}", "<Circle width={150} height={150}"),
        ("fontSize={46} />\n      </Circle>", "fontSize={64} />\n      </Circle>"),
        ('text={label} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} y={84} />',
         'text={label} fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={700} y={112} />'),
        ('fontSize={15} letterSpacing={3} y={112} />',
         'fontSize={22} letterSpacing={3} y={152} />'),
        # CacheBox
        ("<Rect width={w} height={46} y={-h / 2 + 23} fill={C.raised}>",
         "<Rect width={w} height={60} y={-h / 2 + 30} fill={C.raised}>"),
        ('text={`${icon}  ${title}`} fill={accent} fontFamily={MONO} fontSize={21} fontWeight={700} x={-w / 2 + 16} offsetX={-1} />',
         'text={`${icon}  ${title}`} fill={accent} fontFamily={MONO} fontSize={32} fontWeight={700} x={-w / 2 + 20} offsetX={-1} />'),
        ("<Rect ref={this.badge} x={w / 2 - 62} width={104} height={30}",
         "<Rect ref={this.badge} x={w / 2 - 78} width={136} height={42}"),
        ('text="" fill={accent} fontFamily={MONO} fontSize={17} fontWeight={800} letterSpacing={2} />',
         'text="" fill={accent} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={2} />'),
        ("<Rect width={w} height={2} y={-h / 2 + 46} fill={C.rule} />\n        <Node ref={this.body} y={-h / 2 + 46} />",
         "<Rect width={w} height={2} y={-h / 2 + 60} fill={C.rule} />\n        <Node ref={this.body} y={-h / 2 + 60} />"),
        ('text="KEY → VALUE STORE" fill={C.dim} fontFamily={MONO} fontSize={13} letterSpacing={3} y={h / 2 - 16} />',
         'text="KEY → VALUE STORE" fill={C.dim} fontFamily={MONO} fontSize={20} letterSpacing={3} y={h / 2 - 20} />'),
        # KeyBox
        ("<Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>",
         "<Rect width={w} height={60} y={-h / 2 + 30} fill={C.raised}>"),
        ('text={`${FA.key}  CACHE KEY`} fill={accent} fontFamily={MONO} fontSize={20} fontWeight={700} x={-w / 2 + 16} offsetX={-1} />',
         'text={`${FA.key}  CACHE KEY`} fill={accent} fontFamily={MONO} fontSize={32} fontWeight={700} x={-w / 2 + 20} offsetX={-1} />'),
        ("<Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />\n        <Node ref={this.rowsRef} x={-w / 2 + 18} y={-h / 2 + 58} />",
         "<Rect width={w} height={2} y={-h / 2 + 60} fill={C.rule} />\n        <Node ref={this.rowsRef} x={-w / 2 + 20} y={-h / 2 + 78} />"),
        ('text="ONLY THESE PARTS ARE COMPARED" fill={C.dim} fontFamily={MONO} fontSize={12} letterSpacing={2} y={h / 2 - 16} />',
         'text="ONLY THESE PARTS ARE COMPARED" fill={C.dim} fontFamily={MONO} fontSize={18} letterSpacing={2} y={h / 2 - 20} />'),
        ("const y = this.rows.length * 58;", "const y = this.rows.length * 74;"),
        ("      height: 48,\n      y,", "      height: 62,\n      y,"),
        ('new Txt({ text: label, fill: C.dim, fontFamily: MONO, fontSize: 15, letterSpacing: 2 })',
         'new Txt({ text: label, fill: C.dim, fontFamily: MONO, fontSize: 22, letterSpacing: 2 })'),
        ('new Txt({ text: value, fill: color, fontFamily: MONO, fontSize: 19, fontWeight: 700 })',
         'new Txt({ text: value, fill: color, fontFamily: MONO, fontSize: 30, fontWeight: 700 })'),
        # ResponseCard
        ("<Rect width={w} height={34} y={-h / 2 + 17} fill={C.raised}>",
         "<Rect width={w} height={48} y={-h / 2 + 24} fill={C.raised}>"),
        ('text={`${warn ? FA.triangleExclamation : FA.fileCode}  ${status}`} fill={accent} fontFamily={MONO} fontSize={15} fontWeight={700} x={-w / 2 + 12} offsetX={-1} />',
         'text={`${warn ? FA.triangleExclamation : FA.fileCode}  ${status}`} fill={accent} fontFamily={MONO} fontSize={24} fontWeight={700} x={-w / 2 + 14} offsetX={-1} />'),
        ("<Rect width={w} height={2} y={-h / 2 + 34} fill={C.rule} />",
         "<Rect width={w} height={2} y={-h / 2 + 48} fill={C.rule} />"),
        ("          fontSize={14}\n          x={-w / 2 + 14}\n          y={-h / 2 + 56 + i * 24}",
         "          fontSize={22}\n          x={-w / 2 + 16}\n          y={-h / 2 + 70 + i * 30}"),
        # Counter
        ("<Rect width={420} height={118} fill={C.panel} stroke={color} lineWidth={2.5}>",
         "<Rect width={470} height={150} fill={C.panel} stroke={color} lineWidth={2.5}>"),
        ('text={label} fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={3} y={-34} />',
         'text={label} fill={C.muted} fontFamily={MONO} fontSize={22} letterSpacing={3} y={-46} />'),
        ('fill={color} fontFamily={MONO} fontSize={48} fontWeight={800} y={18} />',
         'fill={color} fontFamily={MONO} fontSize={62} fontWeight={800} y={22} />'),
        # HeaderChip
        ("<Rect {...rest} width={w} height={44} fill={C.canvas} stroke={color} lineWidth={2} layout alignItems=\"center\" paddingLeft={12} gap={8}>\n      <Txt text={name} fill={color} fontFamily={MONO} fontSize={17} fontWeight={800} />\n      <Txt text={value} fill={C.mintSoft} fontFamily={MONO} fontSize={17} />",
         "<Rect {...rest} width={w} height={60} fill={C.canvas} stroke={color} lineWidth={2} layout alignItems=\"center\" paddingLeft={14} gap={10}>\n      <Txt text={name} fill={color} fontFamily={MONO} fontSize={26} fontWeight={800} />\n      <Txt text={value} fill={C.mintSoft} fontFamily={MONO} fontSize={26} />"),
    ])

    kit = d / "src/components/kit.tsx"
    patch(kit, [
        # CodeEditor header / title / body origin
        ("<Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>",
         "<Rect width={w} height={56} y={-h / 2 + 28} fill={C.raised}>"),
        ("<Node x={-w / 2 + 18} y={-h / 2 + 22}>", "<Node x={-w / 2 + 18} y={-h / 2 + 28}>"),
        ("              fontSize={20}\n              fontWeight={700}\n              x={dots ? -w / 2 + 66 : -w / 2 + 18}",
         "              fontSize={28}\n              fontWeight={700}\n              x={dots ? -w / 2 + 80 : -w / 2 + 20}"),
        ("<Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />\n        <Node ref={this.body} x={-w / 2 + 30} y={-h / 2 + 86} />",
         "<Rect width={w} height={2} y={-h / 2 + 56} fill={C.rule} />\n        <Node ref={this.body} x={-w / 2 + 30} y={-h / 2 + 96} />"),
        # ServerChassis
        ("        height: 46,\n        y: -h / 2 + 23,", "        height: 58,\n        y: -h / 2 + 29,"),
        ("            fontSize: 21,\n            fontWeight: 700,\n            x: -w / 2 + 16,",
         "            fontSize: 30,\n            fontWeight: 700,\n            x: -w / 2 + 20,"),
        ("    shell.add(new Rect({ width: w, height: 2, y: -h / 2 + 46, fill: C.rule }));",
         "    shell.add(new Rect({ width: w, height: 2, y: -h / 2 + 58, fill: C.rule }));"),
        ("        y: -h / 2 + 46 + 14 + slotH / 2 + i * (slotH + 10),",
         "        y: -h / 2 + 58 + 14 + slotH / 2 + i * (slotH + 10),"),
        ('row.add(new Txt({ text: FA.bolt, fill: C.dim, fontFamily: MONO, fontSize: 16 }));',
         'row.add(new Txt({ text: FA.bolt, fill: C.dim, fontFamily: MONO, fontSize: 22 }));'),
        ('const label = new Txt({ text: slots[i], fill: C.silver, fontFamily: MONO, fontSize: 17 });',
         'const label = new Txt({ text: slots[i], fill: C.silver, fontFamily: MONO, fontSize: 24 });'),
        # QuizCard
        ("    const qLines = wrapText(question, Math.floor((w - 130) / (28 * 0.604)));\n    const qH = qLines.split(\"\\n\").length * 36;\n    const h = 52 + qH + 40;",
         "    const qLines = wrapText(question, Math.floor((w - 130) / (40 * 0.604)));\n    const qH = qLines.split(\"\\n\").length * 54;\n    const h = 62 + qH + 52;"),
        ("          width={320}\n          height={52}\n          x={-w / 2 + 190}\n          y={-h / 2 + 26}",
         "          width={390}\n          height={64}\n          x={-w / 2 + 215}\n          y={-h / 2 + 32}"),
        ('text={`${FA.circleQuestion}  QUIZ #${n}`} fill={C.canvas} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={2} />',
         'text={`${FA.circleQuestion}  QUIZ #${n}`} fill={C.canvas} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={2} />'),
        ("          fontSize={28}\n          width={w - 80}\n          textAlign=\"center\"\n          y={-h / 2 + 52 + qH / 2 + 8}",
         "          fontSize={40}\n          width={w - 90}\n          textAlign=\"center\"\n          y={-h / 2 + 62 + qH / 2 + 12}"),
        # TimerRing
        ("<Circle ref={this.ring} width={210} height={210}", "<Circle ref={this.ring} width={250} height={250}"),
        ('text={String(seconds)} fill={C.ink} fontFamily={MONO} fontSize={70} fontWeight={800} />',
         'text={String(seconds)} fill={C.ink} fontFamily={MONO} fontSize={92} fontWeight={800} />'),
        ('text="SECONDS" fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={4} y={-82} />',
         'text="SECONDS" fill={C.muted} fontFamily={MONO} fontSize={22} letterSpacing={4} y={-100} />'),
        # VerdictBadge
        ("fontSize={60} fontWeight={800} letterSpacing={6} y={sub ? -16 : 0}", "fontSize={60} fontWeight={800} letterSpacing={6} y={sub ? -16 : 0}"),
        ('text={sub} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={700} y={42} letterSpacing={2} />',
         'text={sub} fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} y={46} letterSpacing={2} />'),
    ])

    # ShotRunner gains an optional pan camera driven by a per-shot FOCUS map.
    shot = d / "src/components/shot.ts"
    s = shot.read_text()
    s = s.replace("import { all, linear, waitFor, type Signal, type ThreadGenerator } from \"@motion-canvas/core\";",
                  "import { all, easeInOutCubic, linear, waitFor, type Signal, type ThreadGenerator } from \"@motion-canvas/core\";")
    s = s.replace("    private readonly CAPS: Record<string, string>,\n  ) {}",
                  "    private readonly CAPS: Record<string, string>,\n    private readonly cam?: Node,\n    private readonly scale = 1,\n    private readonly FOCUS: Record<string, [number, number]> = {},\n  ) {}")
    s = s.replace("""    yield* all(
      self.clock(d, d, linear),
      (function* (): ThreadGenerator {""",
                  """    const focus = self.FOCUS[id] ?? [0, 0];
    const pan = self.cam
      ? all(
          self.cam.position.x(-self.scale * focus[0], 0.45, easeInOutCubic),
          self.cam.position.y(-250 - self.scale * focus[1], 0.45, easeInOutCubic),
        )
      : undefined;
    yield* all(
      self.clock(d, d, linear),
      (function* (): ThreadGenerator {""")
    s = s.replace("        if (fades.length) yield* all(...fades);\n        yield* body;",
                  "        if (fades.length) yield* all(...fades);\n        if (pan) yield* all(pan, body);\n        else yield* body;")
    shot.write_text(s)
    print("components patched:", d.name)

if __name__ == "__main__":
    main(sys.argv[1])
