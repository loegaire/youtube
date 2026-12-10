// Smuggling domain primitives: user figures, parser boxes, the shared
// connection, byte strips with \\r\\n cells, header chips, quiz option rows.
// All flat house theme — square corners, opaque fills, JetBrainsMono NF.
import { Circle, Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { createRef } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA } from "./house";

/** Label chip: small raised box with bold mono text. */
export function Chip({
  text,
  color = C.mint,
  size = 20,
  w,
  fill = C.raised,
  ...rest
}: NodeProps & { text: string; color?: string; size?: number; w?: number; fill?: string }) {
  return (
    <Rect
      {...rest}
      height={44}
      paddingLeft={16}
      paddingRight={16}
      fill={fill}
      stroke={color}
      lineWidth={2}
      layout
      alignItems="center"
      gap={10}
    >
      <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={700} width={w} />
    </Rect>
  );
}

/** Rotated verdict stamp. Bakes opacity 0 — fade the Stamp node itself. */
export function Stamp({
  text,
  color = C.mint,
  size = 19,
  rotate = -6,
  ...rest
}: NodeProps & { text: string; color?: string; size?: number; rotate?: number }) {
  return (
    <Node {...rest} rotation={rotate} opacity={0}>
      <Rect height={46} paddingLeft={16} paddingRight={16} fill={C.canvas} stroke={color} lineWidth={3.5} layout alignItems="center" gap={8}>
        <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={800} letterSpacing={2} />
      </Rect>
    </Node>
  );
}

/** Person figure: icon disc + label under. The recurring client/user actor. */
export function UserFigure({
  label,
  color = C.user,
  icon = FA.user,
  ...rest
}: NodeProps & { label: string; color?: string; icon?: string }) {
  return (
    <Node {...rest}>
      <Circle width={110} height={110} fill={C.panel} stroke={color} lineWidth={3}>
        <Txt text={icon} fill={color} fontFamily={MONO} fontSize={46} />
      </Circle>
      <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={700} y={86} />
      <Txt text={color === C.attacker ? "ATTACKER" : "VICTIM"} fill={color} fontFamily={MONO} fontSize={16} letterSpacing={3} y={116} />
    </Node>
  );
}

/** Parser box: front-end / back-end server with a header strip, a body slot
 *  area and an optional "READS: <header>" chip pinned to the bottom. */
export function ParserBox({
  title,
  icon = FA.server,
  accent = C.mint,
  w = 330,
  h = 190,
  reads = "",
  sub = "",
  ...rest
}: NodeProps & { title: string; icon?: string; accent?: string; w?: number; h?: number; reads?: string; sub?: string }) {
  const rows: string[] = sub ? sub.split("\n") : [];
  return (
    <Node {...rest}>
      <Rect width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
        <Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>
          <Txt text={`${icon}  ${title}`} fill={accent} fontFamily={MONO} fontSize={20} fontWeight={700} x={-w / 2 + 16} offsetX={-1} />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />
        {reads ? (
          <Rect
            y={h / 2 - 34}
            width={w - 24}
            height={40}
            fill={C.canvas}
            stroke={accent}
            lineWidth={2}
            layout
            alignItems="center"
            justifyContent="center"
            gap={8}
          >
            <Txt text="READS" fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
            <Txt text={reads} fill={accent} fontFamily={MONO} fontSize={18} fontWeight={800} />
          </Rect>
        ) : null}
        {rows.map((r, i) => (
          <Txt
            key={String(i)}
            text={r}
            fill={C.silver}
            fontFamily={MONO}
            fontSize={17}
            x={-w / 2 + 16}
            offsetX={-1}
            y={-h / 2 + 66 + i * 30}
          />
        ))}
      </Rect>
    </Node>
  );
}

/** The shared front-end -> back-end connection: one long pipe with a label. */
export function ConnectionPipe({
  label = "ONE SHARED CONNECTION",
  y = 0,
  x = 0,
  w = 620,
}: {
  label?: string;
  y?: number;
  x?: number;
  w?: number;
}) {
  return (
    <Node x={x} y={y}>
      <Line points={[[-w / 2, 0], [w / 2, 0]]} stroke={C.pipe} lineWidth={6} />
      <Rect x={-w / 2} width={16} height={16} y={0} fill={C.pipe} />
      <Rect x={w / 2} width={16} height={16} y={0} fill={C.pipe} />
      <Txt text={label} fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={3} y={26} />
    </Node>
  );
}

export type StripCell = { t: string; n: number; c: string };

/** Byte strip: one cell per token; \r\n cells are double width and tagged 2B.
 *  Cells are individually addressable for highlight / detach animations. */
export class ByteStrip extends Node {
  public readonly cells: Rect[] = [];
  public readonly texts: Txt[] = [];
  public readonly widths: number[] = [];

  public constructor(
    props?: NodeProps & {
      cells?: StripCell[];
      cellW?: number;
      h?: number;
      fs?: number;
      gap?: number;
    },
  ) {
    const { cells = [], cellW = 44, h = 56, fs = 24, gap = 5, ...rest } = props ?? {};
    super(rest);
    let x = 0;
    for (const cell of cells) {
      const wpx = cell.n * cellW;
      const r = new Rect({
        x: x + wpx / 2,
        width: wpx,
        height: h,
        fill: C.raised,
        stroke: cell.c,
        lineWidth: 2,
        layout: true,
        alignItems: "center",
        justifyContent: "center",
      });
      const t = new Txt({ text: cell.t, fill: cell.c, fontFamily: MONO, fontSize: cell.n > 1 ? fs - 4 : fs, fontWeight: 700 });
      r.add(t);
      if (cell.n > 1) {
        r.add(new Txt({ text: "2B", fill: C.dim, fontFamily: MONO, fontSize: 11, y: h / 2 - 9 }));
      }
      this.add(r);
      this.cells.push(r);
      this.texts.push(t);
      this.widths.push(wpx);
      x += wpx + gap;
    }
  }

  public cell(i: number): Rect {
    return this.cells[i];
  }

  public static widthOf(cells: StripCell[], cellW = 44, gap = 5) {
    return cells.reduce((a, c) => a + c.n * cellW + gap, -gap);
  }
}

/** Quiz option row: numbered flat tab, highlightable. */
export function QuizOption({
  n,
  text,
  accent = C.mint,
  w = 560,
  ...rest
}: NodeProps & { n: string; text: string; accent?: string; w?: number }) {
  return (
    <Rect {...rest} width={w} height={62} fill={C.panel} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={18} gap={14}>
      <Rect width={44} height={44} fill={C.canvas} stroke={accent} lineWidth={2} layout alignItems="center" justifyContent="center">
        <Txt text={n} fill={accent} fontFamily={MONO} fontSize={24} fontWeight={800} />
      </Rect>
      <Txt text={text} fill={C.ink} fontFamily={MONO} fontSize={21} />
    </Rect>
  );
}

/** Header chip for Content-Length / Transfer-Encoding lines. */
export function HeaderChip({
  name,
  value,
  color,
  w = 330,
  ...rest
}: NodeProps & { name: string; value: string; color: string; w?: number }) {
  return (
    <Rect {...rest} width={w} height={48} fill={C.canvas} stroke={color} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={8}>
      <Txt text={name} fill={color} fontFamily={MONO} fontSize={19} fontWeight={800} />
      <Txt text={value} fill={C.mintSoft} fontFamily={MONO} fontSize={19} />
    </Rect>
  );
}

/** Small square marker that pins a byte position (parser's end-of-request). */
export function EndMarker({
  label,
  color,
  from = "above",
  ...rest
}: NodeProps & { label: string; color: string; from?: "above" | "below" }) {
  const dir = from === "above" ? 1 : -1;
  return (
    <Node {...rest}>
      <Line points={[[0, 0], [0, 34 * dir]]} stroke={color} lineWidth={3} />
      <Rect y={52 * dir} height={40} paddingLeft={10} paddingRight={10} fill={C.canvas} stroke={color} lineWidth={2} layout alignItems="center">
        <Txt text={label} fill={color} fontFamily={MONO} fontSize={15} fontWeight={800} />
      </Rect>
    </Node>
  );
}

/** Reusable caret rect for cursors. */
export function caret(color = C.ink) {
  return new Rect({ width: 4, height: 34, fill: color });
}

export const SMUGGLE_FS = 23;
