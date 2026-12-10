// Web-cache domain primitives: cache box with stored slots, cache key box,
// mini shop page, response snapshot, user figure, stamp/chip, odometer.
// Flat house theme — square corners, opaque fills, JetBrainsMono NF.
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
      height={58}
      paddingLeft={20}
      paddingRight={20}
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

/** Person figure: icon disc + label under. */
export function UserFigure({
  label,
  sub = "USER",
  color = C.user,
  icon = FA.user,
  ...rest
}: NodeProps & { label: string; sub?: string; color?: string; icon?: string }) {
  return (
    <Node {...rest}>
      <Circle width={150} height={150} fill={C.panel} stroke={color} lineWidth={3}>
        <Txt text={icon} fill={color} fontFamily={MONO} fontSize={64} />
      </Circle>
      <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={38} fontWeight={700} y={118} />
      <Txt text={sub} fill={color} fontFamily={MONO} fontSize={24} letterSpacing={3} y={160} />
    </Node>
  );
}

/** Cache box: header strip + badge + a body area where scenes drop slot cards. */
export class CacheBox extends Node {
  public readonly body = createRef<Node>();
  public readonly badge = createRef<Rect>();
  public readonly badgeTxt = createRef<Txt>();

  public constructor(
    props?: NodeProps & { w?: number; h?: number; title?: string; accent?: string; icon?: string },
  ) {
    const { w = 320, h = 380, title = "CACHE", accent = C.cache, icon = FA.database, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
        <Rect width={w} height={60} y={-h / 2 + 30} fill={C.raised}>
          <Txt text={`${icon}  ${title}`} fill={accent} fontFamily={MONO} fontSize={32} fontWeight={700} x={-w / 2 + 20} offsetX={-1} />
          <Rect ref={this.badge} x={w / 2 - 78} width={136} height={42} fill={C.canvas} stroke={accent} lineWidth={2} layout alignItems="center" justifyContent="center">
            <Txt ref={this.badgeTxt} text="" fill={accent} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={2} />
          </Rect>
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 60} fill={C.rule} />
        <Node ref={this.body} y={-h / 2 + 60} />
        <Txt text="KEY → VALUE STORE" fill={C.dim} fontFamily={MONO} fontSize={20} letterSpacing={3} y={h / 2 - 20} />
      </Rect>,
    );
  }

  public setBadge(text: string, color: string = C.miss) {
    this.badgeTxt().text(text);
    this.badgeTxt().fill(color, 0);
    this.badge().stroke(color, 0);
  }
}

/** Cache key box: rows added dynamically (method, path, host). */
export class KeyBox extends Node {
  public readonly rowsRef = createRef<Node>();
  public readonly rows: Rect[] = [];

  public constructor(props?: NodeProps & { w?: number; h?: number; accent?: string }) {
    const { w = 380, h = 260, accent = C.key, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5}>
        <Rect width={w} height={60} y={-h / 2 + 30} fill={C.raised}>
          <Txt text={`${FA.key}  CACHE KEY`} fill={accent} fontFamily={MONO} fontSize={32} fontWeight={700} x={-w / 2 + 20} offsetX={-1} />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 60} fill={C.rule} />
        <Node ref={this.rowsRef} x={-w / 2 + 20} y={-h / 2 + 78} />
        <Txt text="ONLY THESE PARTS ARE COMPARED" fill={C.dim} fontFamily={MONO} fontSize={18} letterSpacing={2} y={h / 2 - 20} />
      </Rect>,
    );
  }

  /** Adds a row at the next slot; returns it for entrance tweens. */
  public addRow(label: string, value: string, color: string = C.key, w = 344): Rect {
    const y = this.rows.length * 74;
    const row = new Rect({
      width: w,
      height: 62,
      y,
      x: w / 2,
      fill: C.canvas,
      stroke: color,
      lineWidth: 2,
      layout: true,
      alignItems: "center",
      paddingLeft: 12,
      gap: 10,
      opacity: 0,
    });
    row.add(new Txt({ text: label, fill: C.dim, fontFamily: MONO, fontSize: 22, letterSpacing: 2 }));
    row.add(new Txt({ text: value, fill: color, fontFamily: MONO, fontSize: 30, fontWeight: 700 }));
    this.rowsRef().add(row);
    this.rows.push(row);
    return row;
  }
}

/** Mini shop webpage: chrome, nav, product grid. */
export function MiniPage({
  w = 560,
  h = 360,
  url = "https://shop.example/",
  accent = C.origin,
  label = "SHOP.EXAMPLE",
  ...rest
}: NodeProps & { w?: number; h?: number; url?: string; accent?: string; label?: string }) {
  return (
    <Rect {...rest} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
      <Rect width={w} height={40} y={-h / 2 + 20} fill={C.raised}>
        <Rect x={-w / 2 + 22} width={10} height={10} fill={C.dim} />
        <Rect x={-w / 2 + 40} width={10} height={10} fill={C.dim} />
        <Rect x={-w / 2 + 58} width={10} height={10} fill={C.dim} />
        <Rect x={20} width={w - 170} height={26} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={12}>
          <Txt text={url} fill={C.silver} fontFamily={MONO} fontSize={15} />
        </Rect>
      </Rect>
      <Rect width={w} height={4} y={-h / 2 + 42} fill={C.rule} />
      <Rect width={w} height={38} y={-h / 2 + 64} fill={C.canvas}>
        <Txt text={`${FA.house}  ${label}`} fill={accent} fontFamily={MONO} fontSize={17} fontWeight={700} x={-w / 2 + 20} offsetX={-1} />
        <Txt text="HOME    PRODUCTS    ACCOUNT" fill={C.muted} fontFamily={MONO} fontSize={14} x={w / 2 - 20} offsetX={1} />
      </Rect>
      <Txt text="Fresh finds" fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={800} x={-w / 2 + 28} y={-h / 2 + 112} offsetX={-1} />
      {[-1, 0, 1].map((i) => (
        <Node key={String(i)} x={i * 150} y={-h / 2 + 196}>
          <Rect width={126} height={92} fill={C.raised} stroke={C.rule} lineWidth={2}>
            <Txt text={FA.cube} fill={accent} fontFamily={MONO} fontSize={34} />
          </Rect>
          <Txt text={`ITEM ${i + 1}`} fill={C.muted} fontFamily={MONO} fontSize={13} y={58} />
        </Node>
      ))}
      <Txt text={`${FA.code}  <script src="https://shop.example/app.js">`} fill={C.dim} fontFamily={MONO} fontSize={13} x={-w / 2 + 28} y={h / 2 - 30} offsetX={-1} />
    </Rect>
  );
}

/** Response snapshot card (header + body lines). */
export function ResponseCard({
  w = 300,
  h = 170,
  status = "200 OK",
  lines = [],
  accent = C.origin,
  warn = false,
  ...rest
}: NodeProps & {
  w?: number;
  h?: number;
  status?: string;
  lines?: string[];
  accent?: string;
  warn?: boolean;
}) {
  return (
    <Rect {...rest} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
      <Rect width={w} height={48} y={-h / 2 + 24} fill={C.raised}>
        <Txt text={`${warn ? FA.triangleExclamation : FA.fileCode}  ${status}`} fill={accent} fontFamily={MONO} fontSize={24} fontWeight={700} x={-w / 2 + 14} offsetX={-1} />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 48} fill={C.rule} />
      {lines.map((l, i) => (
        <Txt
          key={String(i)}
          text={l}
          fill={i === 0 ? C.ink : C.muted}
          fontFamily={MONO}
          fontSize={22}
          x={-w / 2 + 16}
          y={-h / 2 + 70 + i * 30}
          offsetX={-1}
        />
      ))}
    </Rect>
  );
}

/** Odometer counter for victims / requests. */
export class Counter extends Node {
  public readonly num = createRef<Txt>();
  public readonly label = createRef<Txt>();

  public constructor(props?: NodeProps & { label?: string; color?: string; value?: number }) {
    const { label = "VISITORS SERVED", color = C.coral, value = 0, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={470} height={150} fill={C.panel} stroke={color} lineWidth={2.5}>
        <Txt ref={this.label} text={label} fill={C.muted} fontFamily={MONO} fontSize={22} letterSpacing={3} y={-46} />
        <Txt ref={this.num} text={value.toLocaleString("en-US")} fill={color} fontFamily={MONO} fontSize={62} fontWeight={800} y={22} />
      </Rect>,
    );
  }

  public set(value: number) {
    this.num().text(value.toLocaleString("en-US"));
  }
}

/** Long, suspicious header bar (oversized-header DoS). */
export function LongHeader({
  w = 560,
  label = "X-Long-Header:",
  color = C.coral,
  ...rest
}: NodeProps & { w?: number; label?: string; color?: string }) {
  return (
    <Rect {...rest} width={w} height={52} fill={C.canvas} stroke={color} lineWidth={2} layout alignItems="center" paddingLeft={12} gap={10}>
      <Txt text={label} fill={color} fontFamily={MONO} fontSize={17} fontWeight={800} />
      <Rect width={w - 240} height={22} fill={color} opacity={0.35} />
      <Txt text="9,999 B" fill={color} fontFamily={MONO} fontSize={15} fontWeight={700} />
    </Rect>
  );
}

/** Header chip for request/response header lines. */
export function HeaderChip({
  name,
  value,
  color,
  w = 330,
  ...rest
}: NodeProps & { name: string; value: string; color: string; w?: number }) {
  return (
    <Rect {...rest} width={w} height={60} fill={C.canvas} stroke={color} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={10}>
      <Txt text={name} fill={color} fontFamily={MONO} fontSize={26} fontWeight={800} />
      <Txt text={value} fill={C.mintSoft} fontFamily={MONO} fontSize={26} />
    </Rect>
  );
}

/** Reusable caret rect for cursors. */
export function caret(color = C.ink) {
  return new Rect({ width: 4, height: 30, fill: color });
}

/** Dashed route line, fully drawn (draw manually if needed). */
export function RouteLine({ points, color = C.muted }: { points: [number, number][]; color?: string }) {
  return <Line points={points} stroke={color} lineWidth={2.5} lineDash={[9, 8]} />;
}
