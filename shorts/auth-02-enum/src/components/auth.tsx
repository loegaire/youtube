// AUTHENTICATION domain primitives: the recurring Auth Journey strip, side-door
// branches, timing bars, response diffs, chips and stamps.
// All flat house theme — square corners, opaque fills, JetBrainsMono NF.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import {
  all,
  createRef,
  easeOutBack,
  easeOutCubic,
  waitFor,
} from "@motion-canvas/core";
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
      <Rect
        height={46}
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

/** Flat window frame with a header strip (devtools, responses, tiles). */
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

/** Quiz answer row (digits 1-3 everywhere — labels, captions and VO agree). */
export class QuizOption extends Node {
  public readonly rowRect = createRef<Rect>();
  public readonly mark = createRef<Txt>();
  public readonly num = createRef<Txt>();

  public constructor(props?: NodeProps & { n: string; text: string; w?: number; fs?: number }) {
    const { n = "", text = "", w = 1240, fs = 24, ...rest } = props ?? {};
    super(rest);
    const lines = wrapText(text, Math.floor((w - 220) / (fs * 0.604)));
    const h = Math.max(70, lines.split("\n").length * 32 + 30);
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

  public heightPx(): number {
    return (this.children()[0] as Rect).height();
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

/** The four stages of the Auth Journey — built once, re-highlighted everywhere. */
export const AUTH_STAGES = [
  { n: "1", title: "LOGIN FORM", sub: "user submits credentials" },
  { n: "2", title: "VALIDATE CREDENTIALS", sub: "server checks the hash" },
  { n: "3", title: "SESSION ISSUED", sub: "cookie / token minted" },
  { n: "4", title: "PROTECTED ACTION", sub: "session is presented" },
];

export class AuthJourney extends Node {
  public readonly shells: Rect[] = [];
  public readonly heads: Txt[] = [];
  public readonly subs: Txt[] = [];
  public readonly chips: Rect[] = [];
  public readonly links: Line[] = [];
  public readonly doors: Rect[] = [];
  public readonly doorLabels: Txt[] = [];
  public readonly doorArrows: Line[] = [];
  public readonly bus: Line;
  public readonly step: number;
  public readonly centers: number[] = [];
  private readonly lockIcons: Txt[] = [];

  public constructor(
    props?: NodeProps & { w?: number; h?: number; gap?: number; fs?: number; doors?: boolean },
  ) {
    const { w = 300, h = 104, gap = 56, fs = 15, doors = false, ...rest } = props ?? {};
    super(rest);
    const step = w + gap;
    this.step = step;
    const x0 = -(2 * w + 1.5 * gap);
    for (let i = 0; i < AUTH_STAGES.length; i++) {
      const s = AUTH_STAGES[i];
      const x = x0 + w / 2 + i * step;
      this.centers.push(x);
      const head = new Txt({
        text: `${s.n}  ${s.title}`,
        fill: C.muted,
        fontFamily: MONO,
        fontSize: fs,
        fontWeight: 800,
        x: -w / 2 + 14,
        offsetX: -1,
        y: -h / 2 + 17,
      });
      const sub = new Txt({
        text: s.sub,
        fill: C.dim,
        fontFamily: MONO,
        fontSize: 16,
        y: 22,
        width: w - 16,
        textAlign: "center",
      });
      const shell = new Rect({ x, width: w, height: h, fill: C.panel, stroke: C.rule, lineWidth: 2.5 });
      shell.add(
        new Rect({
          width: w,
          height: 34,
          y: -h / 2 + 17,
          fill: C.raised,
          children: [head],
        }),
      );
      const lock = new Txt({
        text: FA.lock,
        fill: C.dim,
        fontFamily: MONO,
        fontSize: 26,
        x: w / 2 - 22,
        y: -h / 2 + 17,
        opacity: 0,
      });
      shell.add(sub);
      shell.add(lock);
      this.lockIcons.push(lock);
      this.add(shell);
      this.shells.push(shell);
      this.heads.push(head);
      this.subs.push(sub);
      if (i < AUTH_STAGES.length - 1) {
        const link = new Line({
          points: [[x + w / 2, 0], [x + w / 2 + gap, 0]],
          stroke: C.rule,
          lineWidth: 3,
          endArrow: true,
          arrowSize: 13,
        });
        link.end(0);
        this.add(link);
        this.links.push(link);
      }
    }

    // side doors fanning up into SESSION ISSUED (stage index 2)
    const doorW = 214;
    const doorGap = 14;
    const doorY = h / 2 + 96;
    const cx = this.centers[2];
    const totalW = 3 * doorW + 2 * doorGap;
    this.bus = new Line({
      points: [[cx - totalW / 2, doorY - 22], [cx + totalW / 2, doorY - 22]],
      stroke: C.rule,
      lineWidth: 2,
      lineDash: [8, 7],
      opacity: 0,
    });
    this.add(this.bus);
    const names = ["PASSWORD RESET", "MFA STEP", "CHANGE EMAIL"];
    for (let i = 0; i < 3; i++) {
      const dx = cx - totalW / 2 + doorW / 2 + i * (doorW + doorGap);
      const chip = new Rect({
        x: dx,
        y: doorY,
        width: doorW,
        height: 40,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
        opacity: 0,
      });
      const label = new Txt({
        text: names[i],
        fill: C.dim,
        fontFamily: MONO,
        fontSize: 16,
        fontWeight: 700,
        letterSpacing: 1,
      });
      chip.add(label);
      this.add(chip);
      const up = new Line({
        points: [[dx, doorY - 20], [dx, h / 2 + 6]],
        stroke: C.rule,
        lineWidth: 2.5,
        lineDash: [7, 6],
        endArrow: true,
        arrowSize: 11,
        opacity: 0,
      });
      up.end(0);
      this.add(up);
      this.doors.push(chip);
      this.doorLabels.push(label);
      this.doorArrows.push(up);
    }
    if (!doors) {
      for (const d of this.doors) d.opacity(0);
      for (const a of this.doorArrows) a.opacity(0);
      this.bus.opacity(0);
    }
  }

  public stage(i: number) {
    return this.shells[i];
  }

  public lit(i: number, color: string = C.mint) {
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

  /** Dead / bypassed stage: hollow, dimmed. */
  public offStage(i: number, note?: string) {
    this.shells[i].stroke(C.dim, 0);
    this.shells[i].lineWidth(2, 0);
    this.shells[i].fill(C.canvas, 0);
    this.heads[i].fill(C.dim, 0);
    this.subs[i].fill(C.dim, 0);
    if (note) this.subs[i].text(note);
  }

  public litLinks(color: string = C.mint) {
    for (const l of this.links) {
      l.stroke(color);
      l.lineWidth(4);
    }
  }

  public lock(i: number, color: string = C.safe) {
    const l = this.lockIcons[i];
    l.fill(color, 0);
    l.opacity(1);
    l.scale(1.6);
    return all(l.scale(1, 0.28, easeOutBack));
  }

  public doorOpen(i: number, color: string = C.coral) {
    this.doors[i].stroke(color, 0);
    this.doors[i].opacity(1);
    this.doorLabels[i].fill(color, 0);
    this.doorArrows[i].stroke(color, 0);
    this.doorArrows[i].opacity(1);
    this.bus.stroke(C.dim, 0);
    this.bus.opacity(1);
    return this.doorArrows[i].end(1, 0.35, easeOutCubic);
  }

  /** Instant "already built" pose — later scenes re-highlight, never rebuild. */
  public built(color: string = C.mint) {
    for (let i = 0; i < AUTH_STAGES.length; i++) {
      this.shells[i].stroke(color, 0);
      this.shells[i].lineWidth(2.5, 0);
      this.heads[i].fill(color, 0);
    }
    for (const l of this.links) {
      l.end(1);
      l.stroke(color);
    }
  }

  /** Assembly animation for Part 1 (nodes + links draw in left to right). */
  public *build(stagger = 0.42) {
    for (const l of this.links) l.end(0);
    for (const shell of this.shells) {
      shell.opacity(0);
      shell.scale(0.92);
    }
    yield* all(this.shells[0].opacity(1, 0.3, easeOutCubic), this.shells[0].scale(1, 0.3, easeOutBack));
    for (let i = 0; i < this.links.length; i++) {
      yield* this.links[i].end(1, 0.22, easeOutCubic);
      yield* waitFor(stagger * 0.18);
      yield* all(this.shells[i + 1].opacity(1, 0.26, easeOutCubic), this.shells[i + 1].scale(1, 0.26, easeOutBack));
    }
    this.built();
  }
}

/** Horizontal timing/rate bar with a right-aligned value label. */
export class TimingBar extends Node {
  public readonly fillRef = createRef<Rect>();
  public readonly val = createRef<Txt>();
  private readonly w: number;
  private readonly color: string;

  public constructor(props?: NodeProps & { label: string; max: number; w?: number; color?: string }) {
    const { label = "", max = 500, w = 560, color = C.amber, ...rest } = props ?? {};
    super(rest);
    this.w = w;
    this.color = color;
    this.add(
      <Node>
        <Txt text={label} fill={C.muted} fontFamily={MONO} fontSize={19} x={-w / 2} y={-26} offsetX={-1} />
        <Rect width={w} height={34} y={12} fill={C.canvas} stroke={C.rule} lineWidth={2} x={0}>
          <Rect ref={this.fillRef} width={2} height={30} x={-w / 2 + 1} fill={color} />
        </Rect>
        <Txt
          ref={this.val}
          text={`0 / ${max} ms`}
          fill={C.muted}
          fontFamily={MONO}
          fontSize={19}
          x={w / 2}
          y={12}
          offsetX={1}
        />
      </Node>,
    );
    void max;
  }

  public *runTo(value: number, label: string, d = 0.8) {
    const px = Math.min(this.w, Math.max(2, (value / 500) * this.w));
    yield* all(
      this.fillRef().width(px, d, easeOutCubic),
      this.val().text(label, 0),
    );
    this.val().fill(this.color);
  }
}

/** One-line response body with an optional per-character highlight band. */
export function ResponseLine({
  x,
  y,
  label,
  text,
  color = C.code,
  w = 700,
}: {
  x: number;
  y: number;
  label: string;
  text: string;
  color?: string;
  w?: number;
}) {
  return (
    <Node x={x} y={y}>
      <Txt text={label} fill={C.dim} fontFamily={MONO} fontSize={15} x={0} offsetX={-1} y={-30} letterSpacing={1} />
      <Txt text={text} fill={color} fontFamily={MONO} fontSize={22} x={0} offsetX={-1} width={w} />
    </Node>
  );
}
