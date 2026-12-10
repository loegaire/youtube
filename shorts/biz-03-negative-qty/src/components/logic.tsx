// Business-logic domain primitives: the recurring Trusted Flow diagram,
// incident cards, cart rows, quiz answer rows, chips and stamps.
// All flat house theme — square corners, opaque fills, JetBrainsMono NF.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, createRef, waitFor } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";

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

/** Flat window frame with a header strip (proxy, repeater, responses, code). */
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
      <Rect width={w} height={42} y={-h / 2 + 21} fill={C.raised}>
        <Txt text={`${icon}  ${title}`} fill={accent} fontFamily={MONO} fontSize={19} fontWeight={700} x={-w / 2 + 16} offsetX={-1} letterSpacing={1} />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 42} fill={C.rule} />
      {children}
    </Rect>
  );
}

/** Quiz answer row (digits 1/2/3 everywhere — labels, captions and VO agree). */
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
  public wrong() {
    this.rowRect().stroke(C.coral);
    this.mark().fill(C.coral);
    this.num().fill(C.coral);
  }
  public fadeOut(d = 0.35) {
    return all(this.opacity(0, d), this.rowRect().stroke(C.rule, d));
  }
}

/** The recurring Trusted Flow: Client action -> Server step 1 -> Server step 2 -> Commit. */
export type StageSpec = { head: string; sub: string };

export const FLOW: StageSpec[] = [
  { head: "CLIENT ACTION", sub: "you send the request" },
  { head: "SERVER STEP 1", sub: "validate the input" },
  { head: "SERVER STEP 2", sub: "check credit / role" },
  { head: "COMMIT", sub: "state changes" },
];

export class TrustedFlow extends Node {
  public readonly shells: Rect[] = [];
  public readonly heads: Txt[] = [];
  public readonly subs: Txt[] = [];
  public readonly links: Line[] = [];
  public readonly xs: number[] = [];
  public readonly w: number;
  public readonly h: number;

  public constructor(
    props?: NodeProps & { w?: number; h?: number; gap?: number; fs?: number; stages?: StageSpec[] },
  ) {
    const { w = 340, h = 132, gap = 76, fs = 19, stages = FLOW, ...rest } = props ?? {};
    super(rest);
    this.w = w;
    this.h = h;
    const step = w + gap;
    const x0 = -(3 * step) / 2 + w / 2 - (w / 2); // first centre
    void x0;
    const first = -1.5 * step;
    for (let i = 0; i < 4; i++) {
      const s = stages[i];
      const x = first + i * step;
      this.xs.push(x);
      const head = new Txt({
        text: `${i + 1}  ${s.head}`,
        fill: C.muted,
        fontFamily: MONO,
        fontSize: fs,
        fontWeight: 800,
        x: -w / 2 + 14,
        offsetX: -1,
        y: -h / 2 + 24,
      });
      const sub = new Txt({
        text: s.sub,
        fill: C.dim,
        fontFamily: MONO,
        fontSize: 18,
        y: 22,
        width: w - 18,
        textAlign: "center",
      });
      const rect = new Rect({ x, width: w, height: h, fill: C.panel, stroke: C.rule, lineWidth: 2.5 });
      rect.add(
        new Rect({
          width: w,
          height: 44,
          y: -h / 2 + 22,
          fill: C.raised,
          children: [head],
        }),
      );
      rect.add(sub);
      this.add(rect);
      this.shells.push(rect);
      this.heads.push(head);
      this.subs.push(sub);
      if (i < 3) {
        const link = new Line({
          points: [[x + w / 2, 0], [x + w / 2 + gap, 0]],
          stroke: C.rule,
          lineWidth: 3,
          endArrow: true,
          arrowSize: 13,
        });
        this.add(link);
        this.links.push(link);
      }
    }
  }

  public stage(i: number) {
    return this.shells[i];
  }

  public head(i: number) {
    return this.heads[i];
  }

  public sub(i: number) {
    return this.subs[i];
  }

  public link(i: number) {
    return this.links[i];
  }

  public mid(i: number): [number, number] {
    return [this.xs[i] + this.w / 2 + 38, 0];
  }

  public setHead(i: number, text: string) {
    this.heads[i].text(`${i + 1}  ${text}`);
  }

  public setSub(i: number, text: string) {
    this.subs[i].text(text);
  }

  public lit(i: number, color: string = C.flow) {
    this.shells[i].stroke(color, 0);
    this.shells[i].lineWidth(4, 0);
    this.heads[i].fill(color, 0);
    this.subs[i].fill(C.mintSoft, 0);
  }

  public dimStage(i: number) {
    this.shells[i].stroke(C.rule, 0);
    this.shells[i].lineWidth(2.5, 0);
    this.heads[i].fill(C.muted, 0);
    this.subs[i].fill(C.dim, 0);
    this.shells[i].fill(C.panel, 0);
  }

  /** Skipped / off-path stage: hollow and dimmed. */
  public offStage(i: number, note?: string) {
    this.shells[i].stroke(C.dim, 0);
    this.shells[i].lineWidth(2, 0);
    this.shells[i].fill(C.canvas, 0);
    this.heads[i].fill(C.dim, 0);
    this.subs[i].fill(C.dim, 0);
    if (note) this.subs[i].text(note);
  }

  public litLink(i: number, color: string = C.flow) {
    this.links[i].stroke(color, 0);
    this.links[i].lineWidth(4, 0);
  }

  public dimLink(i: number) {
    this.links[i].stroke(C.rule, 0);
    this.links[i].lineWidth(3, 0);
  }

  /** Curved bypass arc vaulting over stage `over` from stage i to stage j. */
  public arc(from: number, to: number, color: string = C.coral, rise = 130): Line {
    const x1 = this.xs[from] + 40;
    const x2 = this.xs[to] - 40;
    const yTop = -this.h / 2 - 4;
    const pts: [number, number][] = [];
    const n = 26;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const y = (1 - t) * (1 - t) * yTop + 2 * (1 - t) * t * (yTop - rise) + t * t * yTop;
      pts.push([x, y]);
    }
    const line = new Line({ points: pts, stroke: color, lineWidth: 4, endArrow: true, arrowSize: 16 });
    line.end(0);
    this.add(line);
    return line;
  }
}

/** Ticks a numeric text from `from` to `to` in `steps` (money counters). */
export function* countTxt(
  txt: Txt,
  from: number,
  to: number,
  dur: number,
  fmt: (v: number) => string,
  steps = 12,
) {
  for (let k = 0; k <= steps; k++) {
    const v = from + ((to - from) * k) / steps;
    txt.text(fmt(v));
    yield* waitFor(dur / steps);
  }
}
