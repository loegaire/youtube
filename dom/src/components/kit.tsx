// JWT domain primitives: browser, server chassis, sessions-DB cylinder, load
// balancer, microservices, key badges, code editor w/ span highlighting,
// terminal, quiz card + timer ring, verdict badges, checklist, comparison
// table, token bar, attack cursor, gate. All flat house theme — square
// corners, opaque fills, semantic strokes (script.md color code).
import {
  Circle,
  Line,
  Node,
  NodeProps,
  Rect,
  Txt,
} from "@motion-canvas/2d";
import { all, createRef, easeOutCubic, linear, waitFor, type ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";

export type Span = { t: string; c: string };

/** Browser window with traffic dots, address bar (prefix/id/suffix) and viewport. */
export class Browser extends Node {
  public readonly pre = createRef<Txt>();
  public readonly id = createRef<Txt>();
  public readonly suf = createRef<Txt>();
  public readonly viewport = createRef<Rect>();
  public readonly flash = createRef<Rect>();
  public readonly caret = createRef<Rect>();

  public constructor(props?: NodeProps & { url?: string; w?: number; h?: number }) {
    const { url = "https://app.example.com/login", w = 1140, h = 620, ...rest } = props ?? {};
    const cut = url.lastIndexOf("/");
    const pre = url.slice(0, cut + 1);
    const id = url.slice(cut + 1);
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
        {/* chrome */}
        <Rect width={w} height={58} y={-h / 2 + 29} fill={C.raised}>
          <Rect x={-w / 2 + 34} y={0} width={14} height={14} fill={C.dim} />
          <Rect x={-w / 2 + 62} y={0} width={14} height={14} fill={C.dim} />
          <Rect x={-w / 2 + 90} y={0} width={14} height={14} fill={C.dim} />
          <Rect
            x={90}
            width={w - 180}
            height={38}
            fill={C.canvas}
            stroke={C.rule}
            lineWidth={2}
            clip
            layout
            direction="row"
            alignItems="center"
            paddingLeft={18}
          >
            <Txt ref={this.pre} text={pre} fill={C.silver} fontFamily={MONO} fontSize={23} />
            <Txt ref={this.id} text={id} fill={C.warn} fontFamily={MONO} fontSize={23} />
            <Rect ref={this.caret} width={3} height={26} fill={C.warn} opacity={0} marginLeft={4} />
            <Txt ref={this.suf} text="" fill={C.silver} fontFamily={MONO} fontSize={23} />
          </Rect>
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 58} fill={C.rule} />
        {/* viewport */}
        <Rect ref={this.viewport} width={w - 4} height={h - 60} y={30} fill={C.canvas} clip />
        <Rect ref={this.flash} width={w} height={h} fill={C.sig} opacity={0} />
      </Rect>,
    );
  }

  public setUrl(pre: string, id: string, suf = "") {
    this.pre().text(pre);
    this.id().text(id);
    this.suf().text(suf);
  }
}

/** Server chassis with a header strip and slot rows (returned via slot()). */
export class ServerChassis extends Node {
  public readonly slotNodes: Rect[] = [];
  public readonly slotTexts: Txt[] = [];

  public constructor(
    props?: NodeProps & {
      w?: number;
      h?: number;
      title?: string;
      icon?: string;
      accent?: string;
      slots?: string[];
      slotH?: number;
    },
  ) {
    const {
      w = 360,
      h = 260,
      title = "APP SERVER",
      icon = FA.server,
      accent = C.silver,
      slots = [],
      slotH = 40,
      ...rest
    } = props ?? {};
    super(rest);
    const shell = new Rect({
      width: w,
      height: h,
      fill: C.panel,
      stroke: accent,
      lineWidth: 2.5,
      clip: true,
    });
    shell.add(
      new Rect({
        width: w,
        height: 46,
        y: -h / 2 + 23,
        fill: C.raised,
        children: [
          new Txt({
            text: `${icon}  ${title}`,
            fill: accent,
            fontFamily: MONO,
            fontSize: 21,
            fontWeight: 700,
            x: -w / 2 + 16,
            offsetX: -1,
          }),
        ],
      }),
    );
    shell.add(new Rect({ width: w, height: 2, y: -h / 2 + 46, fill: C.rule }));
    this.add(shell);
    for (let i = 0; i < slots.length; i++) {
      const row = new Rect({
        width: w - 28,
        height: slotH,
        y: -h / 2 + 46 + 14 + slotH / 2 + i * (slotH + 10),
        x: 0,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
        layout: true,
        alignItems: "center",
        paddingLeft: 12,
        gap: 10,
      });
      row.add(new Txt({ text: FA.bolt, fill: C.dim, fontFamily: MONO, fontSize: 16 }));
      const label = new Txt({ text: slots[i], fill: C.silver, fontFamily: MONO, fontSize: 17 });
      row.add(label);
      shell.add(row);
      this.slotNodes.push(row);
      this.slotTexts.push(label);
    }
  }

  public slot(i: number): Rect {
    return this.slotNodes[i];
  }

  public setSlot(i: number, text: string, color = C.silver) {
    this.slotTexts[i].text(text);
    this.slotTexts[i].fill(color, 0);
  }
}

/** Sessions DB cylinder: squashed-ellipse top/bottom caps + row stack. */
export class DbCylinder extends Node {
  public readonly rowsNode = createRef<Node>();
  public readonly shell = createRef<Rect>();
  public readonly rows: Node[] = [];

  public constructor(props?: NodeProps & { w?: number; h?: number; label?: string; accent?: string }) {
    const { w = 340, h = 380, label = "SESSIONS DB", accent = C.silver, ...rest } = props ?? {};
    super(rest);
    const ry = 30;
    this.add(
      <Node>
        <Rect
          ref={this.shell}
          width={w}
          height={h}
          fill={C.panel}
          stroke={accent}
          lineWidth={3}
        />
        <Rect width={w - 8} height={h - ry * 2} fill={C.panel} />
        {/* top cap */}
        <Circle width={w} height={ry * 2} y={-h / 2} fill={C.raised} stroke={accent} lineWidth={3} />
        <Txt text={FA.database} fill={accent} fontFamily={MONO} fontSize={28} y={-h / 2} />
        {/* bottom cap (lower half only visible below the body) */}
        <Circle width={w} height={ry * 2} y={h / 2} fill={C.panel} stroke={accent} lineWidth={3} />
        <Rect width={w - 8} height={ry * 2} y={h / 2 - 1} fill={C.panel} />
        <Txt
          text={label}
          fill={accent}
          fontFamily={MONO}
          fontSize={22}
          fontWeight={700}
          letterSpacing={2}
          y={-h / 2 + 66}
        />
        <Rect width={w - 30} height={2} y={-h / 2 + 92} fill={C.rule} />
        <Node ref={this.rowsNode} y={-h / 2 + 110} />
      </Node>,
    );
  }

  /** Appends a session row card into the cylinder; slide it in with tweens. */
  public makeRow(w: number, children: Node[]): Rect {
    const row = new Rect({
      width: w,
      height: 58,
      y: this.rows.length * 70,
      fill: C.canvas,
      stroke: C.rule,
      lineWidth: 2,
      layout: true,
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
      opacity: 0,
    });
    for (const child of children) row.add(child);
    this.rowsNode().add(row);
    this.rows.push(row);
    return row;
  }
}

/** Load balancer: flat box with a shuffle glyph. */
export class LoadBalancer extends Node {
  public constructor(props?: NodeProps & { w?: number; h?: number }) {
    const { w = 380, h = 74, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.sig} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={16}>
        <Txt text={FA.shuffle} fill={C.sig} fontFamily={MONO} fontSize={26} />
        <Txt text="LOAD BALANCER" fill={C.sig} fontFamily={MONO} fontSize={22} fontWeight={700} letterSpacing={2} />
      </Rect>,
    );
  }
}

/** Small service box (Billing / Profile / Notifications). */
export function ServiceNode({
  label,
  icon,
  color = C.silver,
  w = 250,
  h = 66,
  ...rest
}: NodeProps & { label: string; icon: string; color?: string; w?: number; h?: number }) {
  const accent = color;
  return (
    <Rect {...rest} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} layout alignItems="center" paddingLeft={14} gap={12}>
      <Txt text={icon} fill={accent} fontFamily={MONO} fontSize={24} />
      <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
    </Rect>
  );
}

/** Gold/silver key badge: shared secret / locked private key / open public key. */
export function KeyBadge({
  text,
  kind,
  w = 300,
  h = 64,
  ...rest
}: NodeProps & {
  text: string;
  kind: "gold-secret" | "gold-private" | "silver-public";
  w?: number;
  h?: number;
}) {
  const color = kind === "silver-public" ? C.silver : C.gold;
  const icon = kind === "gold-private" ? FA.lock : FA.key;
  return (
    <Rect {...rest} width={w} height={h} fill={C.panel} stroke={color} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
      <Txt text={icon} fill={color} fontFamily={MONO} fontSize={24} />
      <Txt text={text} fill={color} fontFamily={MONO} fontSize={19} fontWeight={700} letterSpacing={1} />
    </Rect>
  );
}

/**
 * Code / JSON panel: token-colored spans, mac dots, highlight bars over
 * [line, from, to) ranges, mutable spans for tamper shots. Coordinates are
 * body-relative so children never double-offset.
 */
export class CodeEditor extends Node {
  public readonly box = createRef<Rect>();
  public readonly body = createRef<Node>();
  private lineRefs: Txt[][] = [];
  private fs = 26;

  public constructor(
    props?: NodeProps & {
      w?: number;
      h?: number;
      title?: string;
      accent?: string;
      fs?: number;
      dots?: boolean;
    },
  ) {
    const { w = 760, h = 400, title = "", accent = C.rule, fs = 26, dots = true, ...rest } = props ?? {};
    super(rest);
    this.fs = fs;
    this.add(
      <Rect ref={this.box} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
        <Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>
          {dots ? (
            <Node x={-w / 2 + 18} y={-h / 2 + 22}>
              <Rect width={11} height={11} x={0} fill={C.header} />
              <Rect width={11} height={11} x={20} fill={C.warn} />
              <Rect width={11} height={11} x={40} fill={C.valid} />
            </Node>
          ) : null}
          {title ? (
            <Txt
              text={title}
              fill={accent}
              fontFamily={MONO}
              fontSize={20}
              fontWeight={700}
              x={dots ? -w / 2 + 66 : -w / 2 + 18}
              offsetX={-1}
              letterSpacing={1}
            />
          ) : null}
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />
        <Node ref={this.body} x={-w / 2 + 30} y={-h / 2 + 86} />
      </Rect>,
    );
  }

  private charW() {
    return this.fs * 0.604;
  }

  public setLines(lines: Span[][], lineH?: number) {
    this.lineRefs = [];
    const lh = lineH ?? this.fs + 22;
    for (let i = 0; i < lines.length; i++) {
      const rowNode = new Node({ y: i * lh });
      const texts: Txt[] = [];
      let cursor = 0;
      for (const span of lines[i]) {
        const t = new Txt({
          text: span.t,
          fill: span.c,
          fontFamily: MONO,
          fontSize: this.fs,
          x: cursor,
          offsetX: -1,
        });
        cursor += span.t.length * this.charW();
        rowNode.add(t);
        texts.push(t);
      }
      this.body().add(rowNode);
      this.lineRefs.push(texts);
    }
  }

  public lineX(line: number, char: number) {
    let pos = 0;
    let seen = 0;
    for (const span of this.lineRefs[line]) {
      if (seen + span.text().length >= char) {
        pos += (char - seen) * this.charW();
        return pos;
      }
      pos += span.text().length * this.charW();
      seen += span.text().length;
    }
    return pos;
  }

  /** Flat highlight rectangle over [line, from, to) — body-relative, returned for tweening. */
  public highlight(line: number, from: number, to: number, color: string, pad = 4): Rect {
    const x = this.lineX(line, from);
    const width = Math.max(2, (to - from) * this.charW());
    const lh = this.fs + 22;
    const rect = new Rect({
      x: x + width / 2,
      y: line * lh,
      width: width + pad * 2,
      height: this.fs + pad,
      fill: color,
      opacity: 0.22,
      stroke: color,
      lineWidth: 2,
    });
    this.body().add(rect);
    return rect;
  }

  /** Underline bracket with end hooks below the given range (body-relative). */
  public bracket(line: number, from: number, to: number, color: string): Line {
    const x1 = this.lineX(line, from) - 3;
    const x2 = this.lineX(line, to) + 3;
    const lh = this.fs + 22;
    const y = line * lh + this.fs / 2 + 10;
    const mark = new Line({
      points: [[x1, y], [x2, y]],
      stroke: color,
      lineWidth: 5,
      endArrow: true,
      startArrow: true,
      arrowSize: 9,
    });
    this.body().add(mark);
    return mark;
  }

  public span(line: number, idx: number): Txt {
    return this.lineRefs[line][idx];
  }

  /** Line-by-line fade-in cascade (per shot reveal). */
  public *revealLines(d = 1.2) {
    for (const row of this.lineRefs) {
      for (const t of row) {
        t.opacity(0);
      }
    }
    const per = d / Math.max(1, this.lineRefs.length);
    for (const row of this.lineRefs) {
      yield* all(...row.map((t) => t.opacity(1, per * 0.7)));
      yield* waitFor(per * 0.3);
    }
  }

  /** Rewrites one span and shifts later spans on the same line by the delta. */
  public setSpan(line: number, idx: number, text: string, color?: string) {
    const t = this.span(line, idx);
    const old = t.text();
    t.text(text);
    if (color) t.fill(color, 0);
    const delta = (text.length - old.length) * this.charW();
    if (delta !== 0) {
      for (let j = idx + 1; j < this.lineRefs[line].length; j++) {
        const s = this.lineRefs[line][j];
        s.x(s.x() + delta);
      }
    }
  }
}

/** Terminal window with span-colored output lines. */
export class TerminalWindow extends Node {
  public readonly lines = createRef<Node>();
  private rowCount = 0;

  public constructor(props?: NodeProps & { w?: number; h?: number; title?: string }) {
    const { w = 900, h = 480, title = "attacker@box: ~", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.canvas} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>
          <Node x={-w / 2 + 18} y={-h / 2 + 22}>
            <Rect width={11} height={11} x={0} fill={C.header} />
            <Rect width={11} height={11} x={20} fill={C.warn} />
            <Rect width={11} height={11} x={40} fill={C.valid} />
          </Node>
          <Txt text={`${FA.terminal}  ${title}`} fill={C.muted} fontFamily={MONO} fontSize={19} x={46} offsetX={-1} />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />
        <Node ref={this.lines} x={-w / 2 + 26} y={-h / 2 + 84} />
      </Rect>,
    );
  }

  /** Appends a span-colored line at the next row; returns the row node. */
  public addLine(spans: Span[], fs = 23, lineH?: number): Node {
    const lh = lineH ?? fs + 14;
    const row = new Node({ y: this.rowCount * lh, opacity: 0 });
    this.rowCount += 1;
    let cursor = 0;
    for (const span of spans) {
      const t = new Txt({
        text: span.t,
        fill: span.c,
        fontFamily: MONO,
        fontSize: fs,
        x: cursor,
        offsetX: -1,
      });
      cursor += span.t.length * fs * 0.604;
      row.add(t);
    }
    this.lines().add(row);
    return row;
  }
}

/** Quiz header card: amber chip + wrapped question. Content is placed by scenes below. */
export class QuizCard extends Node {
  public readonly chip = createRef<Rect>();

  public constructor(props?: NodeProps & { n: string; question: string; w?: number }) {
    const { n = "", question = "", w = 1240, ...rest } = props ?? {};
    super(rest);
    // wrap by real glyph metrics: question renders at fs 28 (charW ≈ 0.604*fs)
    const qLines = wrapText(question, Math.floor((w - 130) / (28 * 0.604)));
    const qH = qLines.split("\n").length * 36;
    const h = 52 + qH + 40;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.warn} lineWidth={3}>
        <Rect
          ref={this.chip}
          width={320}
          height={52}
          x={-w / 2 + 190}
          y={-h / 2 + 26}
          fill={C.warn}
        >
          <Txt text={`${FA.circleQuestion}  QUIZ #${n}`} fill={C.canvas} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={2} />
        </Rect>
        <Txt
          text={qLines}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={28}
          width={w - 80}
          textAlign="center"
          y={-h / 2 + 52 + qH / 2 + 8}
        />
      </Rect>,
    );
  }

  public height(): number {
    return (this.children()[0] as Rect).height();
  }
}

/** Radial countdown ring — run(n) consumes EXACTLY n seconds. */
export class TimerRing extends Node {
  public readonly ring = createRef<Circle>();
  public readonly num = createRef<Txt>();

  public constructor(props?: NodeProps & { seconds?: number }) {
    const { seconds = 5, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Circle ref={this.ring} width={210} height={210} fill={C.panel} stroke={C.warn} lineWidth={8} endAngle={360} />
        <Txt ref={this.num} text={String(seconds)} fill={C.ink} fontFamily={MONO} fontSize={70} fontWeight={800} />
        <Txt text="SECONDS" fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={4} y={-82} />
      </Node>,
    );
  }

  public *run(seconds = 5) {
    const ring = this.ring();
    const settle = function* (num: Txt): ThreadGenerator {
      yield* waitFor(0.18);
      yield* num.scale(1, 0.12, easeOutCubic);
    };
    for (let i = seconds; i >= 1; i--) {
      this.num().text(String(i));
      const to = (360 * (i - 1)) / seconds;
      // exactly 1s per tick: ring drains while the number pulses and settles
      yield* all(
        ring.endAngle(to, 1, linear),
        this.num().scale(1.18, 0.18, easeOutCubic),
        settle(this.num()),
      );
    }
    this.num().text(FA.bolt);
  }
}

/** Big verdict badge (YES / NO / REJECTED …). Pop it with scale/opacity tweens. */
export function VerdictBadge({
  text,
  color,
  sub = "",
  w = 380,
  ...rest
}: NodeProps & { text: string; color: string; sub?: string; w?: number }) {
  return (
    <Node {...rest}>
      <Rect width={w} height={130} fill={C.panel} stroke={color} lineWidth={6}>
        <Txt text={text} fill={color} fontFamily={MONO} fontSize={60} fontWeight={800} letterSpacing={6} y={sub ? -16 : 0} />
        {sub ? (
          <Txt text={sub} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={700} y={42} letterSpacing={2} />
        ) : null}
      </Rect>
    </Node>
  );
}

/** Numbered checklist row with an empty checkbox (checkOff() fills it green). */
export class ChecklistRow extends Node {
  public readonly check = createRef<Txt>();
  public readonly box = createRef<Rect>();
  public readonly rowRect = createRef<Rect>();

  public constructor(props?: NodeProps & { n: string; title: string; sub: string; w?: number }) {
    const { n, title, sub, w = 1180, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.rowRect} width={w} height={110} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Txt text={n} fill={C.sig} fontFamily={MONO} fontSize={34} fontWeight={800} x={-w / 2 + 56} />
        <Txt text={title} fill={C.ink} fontFamily={MONO} fontSize={27} fontWeight={700} x={-w / 2 + 100} y={-20} offsetX={-1} />
        <Txt text={sub} fill={C.muted} fontFamily={MONO} fontSize={19} x={-w / 2 + 100} y={22} offsetX={-1} />
        <Rect
          ref={this.box}
          width={52}
          height={52}
          x={w / 2 - 56}
          fill={C.canvas}
          stroke={C.rule}
          lineWidth={3}
          layout
          alignItems="center"
          justifyContent="center"
        >
          <Txt ref={this.check} text="" fill={C.valid} fontFamily={MONO} fontSize={34} />
        </Rect>
      </Rect>,
    );
  }

  public *checkOff(d = 0.4) {
    this.box().stroke(C.valid, 0);
    this.check().text(FA.check);
    this.rowRect().stroke(C.valid, 0);
    yield* all(this.check().scale(1.6, d * 0.4, easeOutCubic), this.box().fill(C.raised, 0));
    yield* this.check().scale(1, d * 0.6, easeOutCubic);
  }
}

/** Two-column best-fit comparison table, rows revealed one by one. */
export class CompareTable extends Node {
  public readonly rows: Node[] = [];

  public constructor(props?: NodeProps & { left: string[]; right: string[] }) {
    const { left = [], right = [], ...rest } = props ?? {};
    super(rest);
    const colW = 700;
    const rowH = 108;
    const headH = 64;
    const n = Math.max(left.length, right.length);
    const totalH = headH + n * rowH + 8;
    const shell = new Rect({
      width: colW * 2,
      height: totalH,
      fill: C.panel,
      stroke: C.rule,
      lineWidth: 2.5,
      clip: true,
    });
    shell.add(
      new Rect({
        width: colW,
        height: headH,
        x: -colW / 2,
        y: -totalH / 2 + headH / 2,
        fill: C.raised,
        stroke: C.sig,
        lineWidth: 2,
        children: [
          new Txt({ text: `${FA.key}  JWTS BEST FIT`, fill: C.sig, fontFamily: MONO, fontSize: 23, fontWeight: 700 }),
        ],
      }),
    );
    shell.add(
      new Rect({
        width: colW,
        height: headH,
        x: colW / 2,
        y: -totalH / 2 + headH / 2,
        fill: C.raised,
        stroke: C.valid,
        lineWidth: 2,
        children: [
          new Txt({ text: `${FA.server}  SESSIONS BEST FIT`, fill: C.valid, fontFamily: MONO, fontSize: 23, fontWeight: 700 }),
        ],
      }),
    );
    this.add(shell);
    for (let i = 0; i < n; i++) {
      const row = new Node({ y: -totalH / 2 + headH + rowH * i + rowH / 2 + 4 });
      row.add(
        new Rect({
          width: colW * 2,
          height: rowH - 4,
          fill: i % 2 ? C.canvas : C.panel,
          stroke: C.rule,
          lineWidth: 1,
          opacity: 0.9,
        }),
      );
      if (left[i]) {
        row.add(
          new Node({
            x: -colW / 2,
            children: [
              new Txt({ text: FA.check, fill: C.sig, fontFamily: MONO, fontSize: 22, x: 34 }),
              new Txt({
                text: wrapText(left[i], 40),
                fill: C.ink,
                fontFamily: MONO,
                fontSize: 23,
                x: 92,
                width: colW - 130,
                textAlign: "left",
              }),
            ],
          }),
        );
      }
      if (right[i]) {
        row.add(
          new Node({
            x: colW / 2,
            children: [
              new Txt({ text: FA.check, fill: C.valid, fontFamily: MONO, fontSize: 22, x: 34 }),
              new Txt({
                text: wrapText(right[i], 40),
                fill: C.ink,
                fontFamily: MONO,
                fontSize: 23,
                x: 92,
                width: colW - 130,
                textAlign: "left",
              }),
            ],
          }),
        );
      }
      shell.add(row);
      row.opacity(0);
      this.rows.push(row);
    }
  }

  public *reveal(d = 0.45) {
    for (const row of this.rows) {
      row.opacity(0);
      row.y(row.y() + 24);
      yield* all(row.opacity(1, d, easeOutCubic), row.y(row.y() - 24, d, easeOutCubic));
    }
  }


}

/**
 * The JWT string: three colored base64 segments with two white dots.
 * Real values; seg()/dot()/plate() expose parts for zoom/label beats.
 */
export class TokenBar extends Node {
  public readonly segs: Txt[] = [];
  public readonly dots: Txt[] = [];
  public readonly plates: Rect[] = [];
  public readonly width: number;

  public constructor(props?: NodeProps & { parts: [string, string, string]; fs?: number; gap?: number }) {
    const { parts = ["", "", ""], fs = 26, gap = 14, ...rest } = props ?? {};
    super(rest);
    const colors = [C.header, C.payload, C.sig];
    const node = new Node({});
    let cursor = 0;
    for (let i = 0; i < 3; i++) {
      const segW = parts[i].length * fs * 0.604;
      const plate = new Rect({
        x: cursor + segW / 2,
        y: 0,
        width: segW + 28,
        height: fs + 22,
        fill: C.raised,
        stroke: colors[i],
        lineWidth: 2,
        opacity: 0,
      });
      node.add(plate);
      this.plates.push(plate);
      const t = new Txt({
        text: parts[i],
        fill: C.ink,
        fontFamily: MONO,
        fontSize: fs,
        x: cursor + segW / 2,
      });
      node.add(t);
      this.segs.push(t);
      cursor += segW;
      if (i < 2) {
        const dot = new Txt({
          text: ".",
          fill: C.ink,
          fontFamily: MONO,
          fontSize: fs + 14,
          fontWeight: 800,
          x: cursor + gap / 2,
        });
        node.add(dot);
        this.dots.push(dot);
        cursor += gap;
      }
    }
    this.width = cursor;
    this.add(node);
  }

  public seg(i: number): Txt {
    return this.segs[i];
  }

  public dot(i: number): Txt {
    return this.dots[i];
  }

  public plate(i: number): Rect {
    return this.plates[i];
  }
}

/** Amber attacker marker: silhouette glyph + label chip. */
export function AttackCursor({
  label = "ATTACKER",
  ...rest
}: NodeProps & { label?: string }) {
  return (
    <Node {...rest}>
      <Rect width={200} height={46} fill={C.warn}>
        <Txt text={`${FA.userSecret}  ${label}`} fill={C.canvas} fontFamily={MONO} fontSize={19} fontWeight={800} letterSpacing={2} />
      </Rect>
      <Line points={[[0, 23], [0, 46]]} stroke={C.warn} lineWidth={4} />
      <Line points={[[0, 46], [-12, 64]]} stroke={C.warn} lineWidth={4} />
      <Line points={[[0, 46], [12, 64]]} stroke={C.warn} lineWidth={4} />
    </Node>
  );
}

/** Verdict gate: shield box whose status strip lights green/red. */
export class GateNode extends Node {
  public readonly status = createRef<Txt>();
  public readonly strip = createRef<Rect>();

  public constructor(props?: NodeProps & { w?: number; h?: number; title?: string }) {
    const { w = 420, h = 150, title = "SERVER CHECK", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={w} height={42} y={-h / 2 + 21} fill={C.raised}>
          <Txt text={`${FA.shieldHalved}  ${title}`} fill={C.silver} fontFamily={MONO} fontSize={19} fontWeight={700} x={-w / 2 + 16} offsetX={-1} />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 42} fill={C.rule} />
        <Rect ref={this.strip} width={w - 24} height={54} y={16} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt ref={this.status} text="…waiting" fill={C.muted} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
      </Rect>,
    );
  }

  public *verdict(ok: boolean, msg: string, d = 0.5) {
    const color = ok ? C.valid : C.header;
    this.strip().stroke(color, 0);
    this.status().text(msg);
    this.status().fill(color, 0);
    yield* all(this.strip().lineWidth(4, d * 0.4), this.strip().fill(C.raised, 0));
    yield* this.strip().lineWidth(2, d * 0.6);
  }
}
