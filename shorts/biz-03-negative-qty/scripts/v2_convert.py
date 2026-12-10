#!/usr/bin/env python3
"""Template-v2 conversion for a scaffolded business-logic short.

Keeps only the shots in --keep, re-frames them with a focal crop, installs the
vertical caption band, and rewrites the burned captions to <=3 lines.

Usage: python3 scripts/v2_convert.py --scene 01-part1 --keep 2 \
           --scale 1.15 --x -414 --y -60 [--pan-x ...]
"""
import argparse
import pathlib
import re
import sys

SHOTS = {
    # id -> (scene stem, comment marker of each shot section)
}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--scene", required=True)
    ap.add_argument("--keep", required=True, help="comma separated shot ids to keep")
    ap.add_argument("--scale", type=float, required=True)
    ap.add_argument("--x", type=float, required=True)
    ap.add_argument("--y", type=float, required=True)
    ap.add_argument("--caps", default="", help="id=text;;id=text overrides")
    args = ap.parse_args()

    p = pathlib.Path(f"src/scenes/{args.scene}.tsx")
    src = p.read_text()
    if "CROP-V2" in src:
        sys.exit(f"{p} already converted")

    keep = [k.strip() for k in args.keep.split(",")]

    # caption band: 3 lines max, bottom edge at y=+870 (centre origin)
    src = re.sub(
        r"  const cap = new CaptionRail\(\{ y: 660 \}\);.*?railTxt\.opacity\(0\.95\);",
        """  // CROP-V2 caption band: panel bottom edge at y=+870 (centre origin).
  const cap = new CaptionRail({ y: 750 });
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(940).height(240).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(880).fontSize(42).lineHeight(52);
  railTxt.opacity(0.95);
  const crop = createRef<Node>();""",
        src,
        flags=re.S,
    )

    # wrapper + short header
    src = re.sub(
        r"""      <Rect width=\{1080\} height=\{1920\} fill=\{C\.canvas\} />
      <Node scale=\{0\.5625\} y=\{-260\}>
      <Backdrop tag="[^"]*" index="[^"]*" />
      <Node ref=\{stage\} />
      </Node>""",
        f"""      <Rect width={{1080}} height={{1920}} fill={{C.canvas}} />
      {{/* short header — the 1920 masthead never survives the crop */}}
      <Rect x={{-476}} y={{-846}} width={{12}} height={{40}} fill={{C.mint}} />
      <Txt text="BUSINESS LOGIC" x={{-448}} offsetX={{-1}} y={{-816}} fill={{C.muted}} fontFamily={{MONO}} fontSize={{34}} letterSpacing={{5}} />
      <Txt text="PART 1 / 02" x={{476}} offsetX={{1}} y={{-816}} fill={{C.dim}} fontFamily={{MONO}} fontSize={{28}} letterSpacing={{3}} />
      <Line points={{[[-480, -790], [480, -790]]}} stroke={{C.rule}} lineWidth={{2}} />
      {{/* CROP-V2: focal crop {args.scale}x at ({args.x}, {args.y}) */}}
      <Node ref={{crop}} scale={{{args.scale}}} x={{{args.x}}} y={{{args.y}}}>
      <Node ref={{stage}} />
      </Node>""",
        src,
        flags=re.S,
    )

    # trim: keep only the requested shot sections
    ids = [int(i) for i in re.findall(r'yield\* shot\("(\d+)"', src)]
    markers = {}
    for sid in ids:
        m = re.search(rf"  // -+ shot {sid}: [^\n]*\n", src)
        markers[sid] = m.start() if m else src.index(f'  yield* shot("{sid}"')
    order = list(ids)
    # section for shot N runs from its marker to the next kept-order marker
    cut_ranges = []
    for n, sid in enumerate(order):
        if str(sid) in keep:
            continue
        start = markers[sid]
        end = markers[order[n + 1]] if n + 1 < len(order) else len(src)
        cut_ranges.append((start, end))
    for start, end in sorted(cut_ranges, reverse=True):
        src = src[:start] + src[end:]

    # close makeScene2D after the last remaining shot block
    tail = src.rindex("})(), w")
    end_of_block = src.index("\n", src.index(");", tail)) + 1
    src = src[:end_of_block].rstrip() + "\n});\n"

    # burned captions: <=3 lines at the 30-char wrap
    for pair in filter(None, args.caps.split(";;")):
        sid, text = pair.split("=", 1)
        src = re.sub(
            rf'  "{sid}": "[^"]*",',
            f'  "{sid}": "{text.strip()}",',
            src,
            count=1,
        )

    p.write_text(src)
    print(f"converted {p.name}: keep={keep} S={args.scale} ({args.x},{args.y})")


if __name__ == "__main__":
    main()
