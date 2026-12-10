#!/usr/bin/env python3
"""Convert the scaffolded biz-01 short copy to TEMPLATE v2 (focal crop + pan,
short header, bottom caption band) and trim it to shots 0-1.

Idempotent-ish: refuses to run twice (checks for the CROP marker).
"""
import pathlib
import sys

p = pathlib.Path("src/scenes/01-part1.tsx")
src = p.read_text()
if "CROP-V2" in src:
    sys.exit("already converted")

# --- 1. caption band: legible bottom rail (v2: font 42, 940 wide, ~3 lines) ---
src = src.replace(
    """  const cap = new CaptionRail({ y: 660 });
  // bigger subtitle treatment for Shorts: re-style the rail's panel + text
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(330).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(52).lineHeight(66);
  railTxt.opacity(0.95);""",
    """  // CROP-V2 caption band: panel bottom edge at y=+870 (centre origin).
  const cap = new CaptionRail({ y: 705 });
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(940).height(330).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(880).fontSize(42).lineHeight(52);
  railTxt.opacity(0.95);
  const crop = createRef<Node>();""",
)

# --- 2. focal-crop wrapper + short header (no 1920 masthead) ---
src = src.replace(
    """      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
      <Backdrop tag="BUSINESS LOGIC · PART 1" index="01" />
      <Node ref={stage} />
      </Node>
      {cap}""",
    """      <Rect width={1080} height={1920} fill={C.canvas} />
      {/* short header — the 1920 masthead never survives the crop */}
      <Rect x={-476} y={-846} width={12} height={40} fill={C.mint} />
      <Txt text="BUSINESS LOGIC" x={-448} offsetX={-1} y={-816} fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={5} />
      <Txt text="PART 1 / 02" x={476} offsetX={1} y={-816} fill={C.dim} fontFamily={MONO} fontSize={28} letterSpacing={3} />
      <Line points={[[-480, -790], [480, -790]]} stroke={C.rule} lineWidth={2} />
      {/* CROP-V2: focal crop, beat 0 centres the balance column */}
      <Node ref={crop} scale={0.95} x={-608} y={66}>
      <Node ref={stage} />
      </Node>
      {cap}""",
)

# --- 3. trim to shots 0 and 1 ---
cut = src.index('  // ---------------- shot 2:')
src = src[:cut].rstrip() + "\n});\n"

# --- 4. pan the crop at the shot-1 seam (proxy + checkout side by side) ---
src = src.replace(
    '  yield* shot("1", (function* (): ThreadGenerator {',
    """  // CROP-V2 pan: pull the balance column off and frame the proxy + checkout pair
  yield* all(crop().position.x(-833, 0.5, easeInOutCubic), crop().position.y(66, 0.5, easeInOutCubic));
  yield* shot("1", (function* (): ThreadGenerator {""",
)

p.write_text(src)
print("converted", p, len(src))
