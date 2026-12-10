// House kit primitives: browser window, app-server chassis, code editor w/
// span highlighting, terminal, quiz card + timer ring, verdict badges,
// checklist. All flat house theme — square corners, opaque fills.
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
  public readonly caret = createRef<Rect>();

  public constructor(props?: NodeProps & { url?: string; w?: number; h?: number }) {
    const { url = "http://announce.example/", w = 1140, h = 620, ...rest } = props ?? {};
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
            <Txt ref={this.id} text={id} fill={C.mintSoft} fontFamily={MONO} fontSize={23} />
            <Rect ref={this.caret} width={3} height={26} fill={C.ink} opacity={0} marginLeft={4} />
            <Txt ref={this.suf} text="" fill={C.silver} fontFamily={MONO} fontSize={23} />
          </Rect>
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 58} fill={C.rule} />
        {/* viewport */}
        <Rect ref={this.viewport} width={w - 4} height={h - 60} y={30} fill={C.canvas} clip />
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
        height: 58,
        y: -h / 2 + 29,
        fill: C.raised,
        children: [
          new Txt({
            text: `${icon}  ${title}`,
            fill: accent,
            fontFamily: MONO,
            fontSize: 30,
            fontWeight: 700,
            x: -w / 2 + 20,
            offsetX: -1,
          }),
        ],
      }),
    );
    shell.add(new Rect({ width: w, height: 2, y: -h / 2 + 58, fill: C.rule }));
    this.add(shell);
    for (let i = 0; i < slots.length; i++) {
      const row = new Rect({
        width: w - 28,
        height: slotH,
        y: -h / 2 + 58 + 14 + slotH / 2 + i * (slotH + 10),
        x: 0,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
        layout: true,
        alignItems: "center",
        paddingLeft: 12,
        gap: 10,
      });
      row.add(new Txt({ text: FA.bolt, fill: C.dim, fontFamily: MONO, fontSize: 22 }));
      const label = new Txt({ text: slots[i], fill: C.silver, fontFamily: MONO, fontSize: 24 });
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

/**
 * Code panel: token-colored spans, mac dots, highlight bars over
 * [line, from, to) ranges, mutable spans. Coordinates are body-relative.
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
        <Rect width={w} height={56} y={-h / 2 + 28} fill={C.raised}>
          {dots ? (
            <Node x={-w / 2 + 18} y={-h / 2 + 28}>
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
              fontSize={28}
              fontWeight={700}
              x={dots ? -w / 2 + 80 : -w / 2 + 20}
              offsetX={-1}
              letterSpacing={1}
            />
          ) : null}
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 56} fill={C.rule} />
        <Node ref={this.body} x={-w / 2 + 30} y={-h / 2 + 96} />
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

  /** Types ONE line character-by-character, spans stay glued as they grow. */
  public *typeLine(line: number, cps = 34) {
    const row = this.lineRefs[line];
    const fin = row.map((t) => t.text());
    for (const t of row) {
      t.text("");
      t.x(0);
    }
    const per = 1 / cps;
    let x = 0;
    for (let si = 0; si < row.length; si++) {
      const t = row[si];
      t.x(x);
      for (let k = 1; k <= fin[si].length; k++) {
        t.text(fin[si].slice(0, k));
        yield* waitFor(per);
      }
      x += fin[si].length * this.charW();
    }
  }

  /** Types every line character-by-character (payload typings). Consumes
   *  totalChars/cps + linePause per line. Spans stay glued as they grow. */
  public *typeAll(cps = 34, linePause = 0.06) {
    const finals = this.lineRefs.map((row) => row.map((t) => t.text()));
    for (const row of this.lineRefs) {
      for (const t of row) {
        t.text("");
        t.x(0);
      }
    }
    const per = 1 / cps;
    for (let li = 0; li < this.lineRefs.length; li++) {
      const row = this.lineRefs[li];
      const fin = finals[li];
      let x = 0;
      for (let si = 0; si < row.length; si++) {
        const t = row[si];
        t.x(x);
        const target = fin[si];
        for (let k = 1; k <= target.length; k++) {
          t.text(target.slice(0, k));
          yield* waitFor(per);
        }
        x += target.length * this.charW();
      }
      if (linePause > 0) yield* waitFor(linePause);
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

/** Quiz header card: amber chip + wrapped question. */
export class QuizCard extends Node {
  public readonly chip = createRef<Rect>();

  public constructor(props?: NodeProps & { n: string; question: string; w?: number }) {
    const { n = "", question = "", w = 1240, ...rest } = props ?? {};
    super(rest);
    const qLines = wrapText(question, Math.floor((w - 130) / (40 * 0.604)));
    const qH = qLines.split("\n").length * 54;
    const h = 62 + qH + 52;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.warn} lineWidth={3}>
        <Rect
          ref={this.chip}
          width={390}
          height={64}
          x={-w / 2 + 215}
          y={-h / 2 + 32}
          fill={C.warn}
        >
          <Txt text={`${FA.circleQuestion}  QUIZ #${n}`} fill={C.canvas} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={2} />
        </Rect>
        <Txt
          text={qLines}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={40}
          width={w - 90}
          textAlign="center"
          y={-h / 2 + 62 + qH / 2 + 12}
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
        <Circle ref={this.ring} width={250} height={250} fill={C.panel} stroke={C.warn} lineWidth={8} endAngle={360} />
        <Txt ref={this.num} text={String(seconds)} fill={C.ink} fontFamily={MONO} fontSize={92} fontWeight={800} />
        <Txt text="SECONDS" fill={C.muted} fontFamily={MONO} fontSize={22} letterSpacing={4} y={-100} />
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
    this.num().text("!");
  }
}

/** Big verdict badge (YES / NO / RCE …). Pop it with scale/opacity tweens. */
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
          <Txt text={sub} fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} y={46} letterSpacing={2} />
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

/** Flat strike-through line for stripped payload fragments. */
export function strikeLine(x1: number, y1: number, x2: number, y2: number, color = C.coral): Line {
  const line = new Line({
    points: [[x1, y1], [x2, y2]],
    stroke: color,
    lineWidth: 3.5,
  }) as Line;
  line.end(0);
  return line;
}
