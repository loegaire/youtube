// Insecure-deserialization domain primitives: the recurring Serialization Loop
// rail, gadget dominoes, wire-fingerprint rows, lower-third banners, callout
// ticks, quiz options and checklist rows. Flat house theme — square corners,
// opaque fills, JetBrainsMono NF everywhere.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, createRef, easeOutCubic, waitFor } from "@motion-canvas/core";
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
      <Rect width={w} height={42} y={-h / 2 + 21} fill={C.raised}>
        <Txt
          text={`${icon}  ${title}`}
          fill={accent}
          fontFamily={MONO}
          fontSize={19}
          fontWeight={700}
          x={-w / 2 + 16}
          offsetX={-1}
          letterSpacing={1}
        />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 42} fill={C.rule} />
      {children}
    </Rect>
  );
}

/** The five-stage Serialization Loop — built once per scene, re-highlighted. */
export const LOOP_STAGES = [
  { n: "1", title: "OBJECT", sub: "live in RAM" },
  { n: "2", title: "SERIALIZE", sub: "unbolt to bytes" },
  { n: "3", title: "FLAT BLOB", sub: "text or binary" },
  { n: "4", title: "DESERIALIZE", sub: "rebuild instance" },
  { n: "5", title: "OBJECT + HOOKS", sub: "class methods fire" },
];

export class LoopStrip extends Node {
  public readonly shells: Rect[] = [];
  public readonly subs: Txt[] = [];
  public readonly heads: Txt[] = [];
  public readonly links: Line[] = [];
  public readonly step: number;
  public readonly boxW: number;
  /** Vertical cards (a column) rather than a row. */
  public readonly vertical: boolean;
  public readonly boxH: number;

  public constructor(
    props?: NodeProps & { w?: number; h?: number; gap?: number; fs?: number; vertical?: boolean },
  ) {
    const { w = 286, h = 116, gap = 50, fs = 19, vertical = false, ...rest } = props ?? {};
    super(rest);
    const step = (vertical ? h : w) + gap;
    this.step = step;
    this.vertical = vertical;
    this.boxW = w;
    this.boxH = h;
    for (let i = 0; i < LOOP_STAGES.length; i++) {
      const s = LOOP_STAGES[i];
      const x = vertical ? 0 : -2 * step + i * step;
      const y = vertical ? -2 * step + i * step : 0;
      const head = new Txt({
        text: `${s.n}  ${s.title}`,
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
        fontSize: 17,
        y: 24,
        width: w - 18,
        textAlign: "center",
      });
      const rect = new Rect({ x, y, width: w, height: h, fill: C.panel, stroke: C.rule, lineWidth: 2.5 });
      rect.add(new Rect({ width: w, height: 44, y: -h / 2 + 22, fill: C.raised, children: [head] }));
      rect.add(sub);
      this.add(rect);
      this.shells.push(rect);
      this.subs.push(sub);
      this.heads.push(head);
      if (i < LOOP_STAGES.length - 1) {
        const link = vertical
          ? new Line({
              points: [[0, y + h / 2], [0, y + h / 2 + gap]],
              stroke: C.rule,
              lineWidth: 3,
              endArrow: true,
              arrowSize: 13,
            })
          : new Line({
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

  public lit(i: number, color: string = C.mint) {
    this.shells[i].stroke(color, 0);
    this.shells[i].lineWidth(4, 0);
    this.shells[i].fill(C.panel, 0);
    this.heads[i].fill(color, 0);
    this.subs[i].fill(C.mintSoft, 0);
  }

  public dim(i: number) {
    this.shells[i].stroke(C.rule, 0);
    this.shells[i].lineWidth(2.5, 0);
    this.shells[i].fill(C.panel, 0);
    this.heads[i].fill(C.muted, 0);
    this.subs[i].fill(C.dim, 0);
  }

  public dead(i: number, note?: string) {
    this.shells[i].stroke(C.dim, 0);
    this.shells[i].lineWidth(2, 0);
    this.shells[i].fill(C.canvas, 0);
    this.heads[i].fill(C.dim, 0);
    this.subs[i].fill(C.dim, 0);
    if (note) this.subs[i].text(note);
  }

  public dimAll() {
    for (let i = 0; i < LOOP_STAGES.length; i++) this.dim(i);
  }

  public litLinks(color: string = C.mint) {
    for (const l of this.links) l.stroke(color);
  }

  /** Coral slash across one link — the "this arrow is the problem" mark. */
  public sever(i: number, color: string = C.coral) {
    const x = this.vertical ? 0 : -2 * this.step + i * this.step + this.boxW / 2 + 0;
    const y = this.vertical ? -2 * this.step + i * this.step + this.boxH / 2 + 0 : 0;
    const slash = new Line({
      points: this.vertical ? [[-26, y + 25], [26, y + 25]] : [[x + 25, -26], [x + 25, 26]],
      stroke: color,
      lineWidth: 6,
    });
    this.add(slash);
    return slash;
  }
}

/** Gadget domino — an ordinary method already standing on the server's shelves. */
export class Domino extends Node {
  public readonly body = createRef<Rect>();
  public constructor(props?: NodeProps & { label: string; sub: string; color?: string; w?: number; h?: number }) {
    const { label, sub, color = C.amber, w = 176, h = 250, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.body} width={w} height={h} fill={C.panel} stroke={color} lineWidth={3}>
        <Rect width={w} height={6} y={-h / 2 + 3} fill={color} />
        <Txt
          text={label}
          fill={color}
          fontFamily={MONO}
          fontSize={22}
          fontWeight={800}
          width={w - 20}
          textAlign="center"
          y={-44}
        />
        <Txt
          text={sub}
          fill={C.blob}
          fontFamily={MONO}
          fontSize={17}
          width={w - 18}
          textAlign="center"
          y={44}
        />
      </Rect>,
    );
  }
}

/** Wire-fingerprint row: format label + hex + Base64 signatures. */
export class FingerRow extends Node {
  public readonly shell = createRef<Rect>();
  public readonly name = createRef<Txt>();
  public readonly parts: Txt[] = [];
  public constructor(
    props?: NodeProps & { label: string; color?: string; cells?: { t: string; c: string; w: number }[]; w?: number },
  ) {
    const { label, color = C.amber, cells = [], w = 840, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.shell} width={w} height={92} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Rect width={250} height={92} x={-w / 2 + 125} fill={C.raised}>
          <Txt
            ref={this.name}
            text={label}
            fill={color}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={800}
            letterSpacing={1}
          />
        </Rect>
        {cells.map((cell, i) => {
          const cellNode = new Node({ x: -w / 2 + 268 + i * 268 });
          const txt = new Txt({
            text: cell.t,
            fill: cell.c,
            fontFamily: MONO,
            fontSize: 21,
            x: 0,
            offsetX: -1,
            width: 268,
          });
          cellNode.add(txt);
          this.parts.push(txt);
          return cellNode;
        })}
      </Rect>,
    );
  }
}

/** Lower-third strip: one invariant across the bottom of the canvas. */
export function Banner({
  text,
  color = C.amber,
  icon = FA.triangleExclamation,
  w = 1700,
  ...rest
}: NodeProps & { text: string; color?: string; icon?: string; w?: number }) {
  return (
    <Node {...rest} opacity={0}>
      <Rect width={w} height={96} fill={C.panel} stroke={color} lineWidth={3}>
        <Rect x={-w / 2 + 6} width={12} height={96} fill={color} opacity={0.9} />
        <Txt
          text={`${icon}  ${text}`}
          fill={color}
          fontFamily={MONO}
          fontSize={25}
          fontWeight={700}
          width={w - 70}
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

/** Quiz answer row (digits 1-3 everywhere — labels, captions and VO agree). */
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
  public fadeOut(d = 0.35) {
    return all(this.opacity(0, d), this.rowRect().stroke(C.rule, d));
  }
}

/** Checklist row with a checkbox + number + title + sub (tick() marks it). */
export class CheckItem extends Node {
  public readonly shell = createRef<Rect>();
  public readonly box = createRef<Rect>();
  public readonly check = createRef<Txt>();
  public readonly title = createRef<Txt>();
  public readonly sub = createRef<Txt>();

  public constructor(props?: NodeProps & { n: string; title: string; sub: string; w?: number; h?: number; fs?: number }) {
    const { n = "", title = "", sub = "", w = 1480, h = 118, fs = 26, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.shell} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Txt text={n} fill={C.amber} fontFamily={MONO} fontSize={34} fontWeight={800} x={-w / 2 + 50} y={-12} />
        <Txt
          ref={this.title}
          text={title}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={fs}
          fontWeight={700}
          x={-w / 2 + 92}
          y={-20}
          offsetX={-1}
        />
        <Txt
          ref={this.sub}
          text={sub}
          fill={C.muted}
          fontFamily={MONO}
          fontSize={18}
          x={-w / 2 + 92}
          y={26}
          offsetX={-1}
        />
        <Rect
          ref={this.box}
          width={48}
          height={48}
          x={w / 2 - 46}
          fill={C.canvas}
          stroke={C.rule}
          lineWidth={3}
          layout
          alignItems="center"
          justifyContent="center"
        >
          <Txt ref={this.check} text="" fill={C.valid} fontFamily={MONO} fontSize={31} />
        </Rect>
      </Rect>,
    );
  }

  public *tick(d = 0.36) {
    this.box().stroke(C.valid, 0);
    this.shell().stroke(C.valid, 0);
    this.check().text(FA.check);
    yield* all(this.check().scale(1.7, d * 0.4, easeOutCubic), this.box().fill(C.raised, 0));
    yield* this.check().scale(1, d * 0.6, easeOutCubic);
  }
}

/** Small "live object" card: class name + fields, optionally with method gears. */
export class ObjectCard extends Node {
  public readonly shell = createRef<Rect>();
  public readonly fields: Txt[] = [];
  public constructor(
    props?: NodeProps & { title: string; rows?: [string, string][]; color?: string; w?: number; icon?: string },
  ) {
    const { title, rows = [], color = C.obj, w = 420, icon = FA.box, ...rest } = props ?? {};
    super(rest);
    const h = 76 + rows.length * 38;
    const shell = new Rect({ ref: this.shell, width: w, height: h, fill: C.panel, stroke: color, lineWidth: 2.5, clip: true });
    shell.add(
      new Rect({
        width: w,
        height: 50,
        y: -h / 2 + 25,
        fill: C.raised,
        children: [
          new Txt({
            text: `${icon}  ${title}`,
            fill: color,
            fontFamily: MONO,
            fontSize: 20,
            fontWeight: 800,
            x: -w / 2 + 16,
            offsetX: -1,
          }),
        ],
      }),
    );
    shell.add(new Rect({ width: w, height: 2, y: -h / 2 + 50, fill: C.rule }));
    rows.forEach(([k, v], i) => {
      const t = new Txt({
        text: `${k}  ${v}`,
        fill: C.blob,
        fontFamily: MONO,
        fontSize: 20,
        x: -w / 2 + 18,
        offsetX: -1,
        y: -h / 2 + 78 + i * 38,
      });
      shell.add(t);
      this.fields.push(t);
    });
    this.add(shell);
  }
}

/** Re-usable one-line mono caption under a figure. */
export function Note({
  text,
  color = C.muted,
  size = 19,
  children,
  ...rest
}: NodeProps & { text: string; color?: string; size?: number }) {
  void children;
  return <Txt {...rest} text={text} fill={color} fontFamily={MONO} fontSize={size} />;
}

/** Wait helper kept local so scenes read cleanly. */
export function* hold(sec: number) {
  if (sec > 0) yield* waitFor(sec);
}

export { waitFor };
