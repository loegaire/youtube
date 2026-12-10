// Shared scene primitives for this video (path-traversal copy): label chips, verdict stamps, window
// frames, lower-third banners, callout ticks, quiz rows and checklist rows.
// Flattened from the deserialization sibling; flat theme, square corners.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, createRef, easeOutCubic } from "@motion-canvas/core";
import { C, MONO } from "./palette";
import { FA, wrapText } from "./house";

/** Label chip: small raised box with bold mono text. */
export function Chip({
  text,
  color = C.mint,
  size = 20,
  fill = C.raised,
  ...rest
}: NodeProps & { text: string; color?: string; size?: number; fill?: string }) {
  return (
    <Rect
      {...rest}
      height={46}
      paddingLeft={16}
      paddingRight={16}
      fill={fill}
      stroke={color}
      lineWidth={2}
      layout
      alignItems="center"
      gap={10}
    >
      <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={700} />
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
      <Rect
        height={48}
        paddingLeft={16}
        paddingRight={16}
        fill={C.canvas}
        stroke={color}
        lineWidth={3.5}
        layout
        alignItems="center"
        gap={8}
      >
        <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={800} letterSpacing={2} />
      </Rect>
    </Node>
  );
}

/** Flat window frame with a header strip (browser chrome, devtools, panels). */
export function Win({
  x = 0,
  y = 0,
  w = 800,
  h = 520,
  title = "",
  icon = FA.terminal,
  accent = C.rule,
  children,
  ...rest
}: NodeProps & {
  w?: number;
  h?: number;
  title?: string;
  icon?: string;
  accent?: string;
  children?: any;
}) {
  return (
    <Rect {...rest} x={x} y={y} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
      <Rect width={w} height={40} y={-h / 2 + 20} fill={C.raised}>
        <Txt
          text={`${icon}  ${title}`}
          fill={accent}
          fontFamily={MONO}
          fontSize={18}
          fontWeight={700}
          x={-w / 2 + 16}
          offsetX={-1}
          letterSpacing={1}
        />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 40} fill={C.rule} />
      {children}
    </Rect>
  );
}

/** Lower-third banner (slides in; starts hidden). */
export function Banner({
  text,
  color = C.amber,
  icon = FA.triangleExclamation,
  w = 1700,
  ...rest
}: NodeProps & { text: string; color?: string; icon?: string; w?: number }) {
  return (
    <Node {...rest} opacity={0}>
      <Rect width={w} height={86} fill={C.panel} stroke={color} lineWidth={3}>
        <Rect x={-w / 2 + 6} width={12} height={86} fill={color} opacity={0.9} />
        <Txt
          text={`${icon}  ${text}`}
          fill={color}
          fontFamily={MONO}
          fontSize={24}
          fontWeight={700}
          width={w - 80}
          textAlign="center"
        />
      </Rect>
    </Node>
  );
}

/** Callout tick: a hairline down to a centred label — used to bracket tokens. */
export function Callout({
  x = 0,
  y = 0,
  text,
  color = C.amber,
  drop = 18,
  size = 18,
  ...rest
}: NodeProps & { x?: number; y?: number; text: string; color?: string; drop?: number; size?: number }) {
  return (
    <Node {...rest} x={x} y={y} opacity={0}>
      <Line points={[[0, 0], [0, drop]]} stroke={color} lineWidth={2} opacity={0.8} />
      <Txt text={text} y={drop + 16} fill={color} fontFamily={MONO} fontSize={size} fontWeight={700} />
    </Node>
  );
}

/** Quiz answer row (digits everywhere — labels, captions and VO agree). */
export class QuizOption extends Node {
  public readonly rowRect = createRef<Rect>();
  public readonly mark = createRef<Txt>();
  public readonly num = createRef<Txt>();
  public constructor(props?: NodeProps & { n: string; text: string; w?: number; fs?: number }) {
    const { n = "", text = "", w = 1240, fs = 23, ...rest } = props ?? {};
    super(rest);
    const lines = wrapText(text, Math.floor((w - 220) / (fs * 0.604)));
    const h = Math.max(66, lines.split("\n").length * 31 + 28);
    this.add(
      <Rect ref={this.rowRect} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Rect width={58} height={h} x={-w / 2 + 29} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt ref={this.num} text={n} fill={C.muted} fontFamily={MONO} fontSize={29} fontWeight={800} />
        </Rect>
        <Txt
          ref={this.mark}
          text={lines}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={fs}
          width={w - 150}
          textAlign="left"
          x={(w - 150) / 2 - w / 2 + 118}
        />
      </Rect>,
    );
  }
  public highlight(ok: boolean) {
    const color = ok ? C.safe : C.dim;
    this.rowRect().stroke(color);
    this.mark().fill(ok ? C.safe : C.dim);
    this.num().fill(ok ? C.safe : C.dim);
    this.rowRect().lineWidth(ok ? 4 : 2);
  }
}

/** Numbered checklist row with a checkbox (tick() marks it). */
export class CheckItem extends Node {
  public readonly shell = createRef<Rect>();
  public readonly box = createRef<Rect>();
  public readonly check = createRef<Txt>();

  public constructor(props?: NodeProps & { n: string; title: string; sub: string; w?: number; h?: number; fs?: number }) {
    const { n = "", title = "", sub = "", w = 1500, h = 104, fs = 24, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.shell} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Txt text={n} fill={C.token} fontFamily={MONO} fontSize={30} fontWeight={800} x={-w / 2 + 46} />
        <Txt
          text={title}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={fs}
          fontWeight={700}
          x={-w / 2 + 84}
          y={-16}
          offsetX={-1}
        />
        <Txt text={sub} fill={C.muted} fontFamily={MONO} fontSize={17} x={-w / 2 + 84} y={22} offsetX={-1} />
        <Rect
          ref={this.box}
          width={44}
          height={44}
          x={w / 2 - 44}
          fill={C.canvas}
          stroke={C.rule}
          lineWidth={3}
          layout
          alignItems="center"
          justifyContent="center"
        >
          <Txt ref={this.check} text="" fill={C.valid} fontFamily={MONO} fontSize={28} />
        </Rect>
      </Rect>,
    );
  }

  public *tick(d = 0.34) {
    this.box().stroke(C.valid, 0);
    this.shell().stroke(C.valid, 0);
    this.check().text(FA.check);
    yield* all(this.check().scale(1.7, d * 0.4, easeOutCubic), this.box().fill(C.raised, 0));
    yield* this.check().scale(1, d * 0.6, easeOutCubic);
  }
}

/** Key/value text row used inside inspector panels. */
export function KV({
  x = 0,
  y = 0,
  k,
  v,
  kw = 300,
  size = 19,
  kc = C.muted,
  vc = C.ink,
}: {
  x?: number;
  y?: number;
  k: string;
  v: string;
  kw?: number;
  size?: number;
  kc?: string;
  vc?: string;
}) {
  return (
    <Node x={x} y={y}>
      <Txt text={k} fill={kc} fontFamily={MONO} fontSize={size} x={-kw} offsetX={-1} />
      <Txt text={v} fill={vc} fontFamily={MONO} fontSize={size} x={-kw + kw + 16} offsetX={-1} />
    </Node>
  );
}
