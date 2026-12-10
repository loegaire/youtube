// XXE domain primitives: the recurring Request Pipeline, XML tree, entity /
// payload cards, quiz option rows, checklist, chips and stamps.
// All flat house theme — square corners, opaque fills, JetBrainsMono NF.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, createRef, easeOutBack, easeOutCubic, waitFor } from "@motion-canvas/core";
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
        <Txt text={`${icon}  ${title}`} fill={accent} fontFamily={MONO} fontSize={19} fontWeight={700} x={-w / 2 + 16} offsetX={-1} letterSpacing={1} />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 42} fill={C.rule} />
      {children}
    </Rect>
  );
}

/** Quiz answer row (digits 1-4 everywhere — labels, captions and VO agree). */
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

/** The five-stage Request Pipeline — built once, re-highlighted across parts. */
export const PIPE_STAGES = [
  { n: "1", title: "CLIENT", sub: "sends the XML" },
  { n: "2", title: "XML PARSER", sub: "reads the document" },
  { n: "3", title: "DTD / ENTITY RESOLVER", sub: "resolves &xxe;" },
  { n: "4", title: "APP LOGIC", sub: "handler runs" },
  { n: "5", title: "RESPONSE", sub: "echoes data back" },
];

export class Pipeline extends Node {
  public readonly shells: Rect[] = [];
  public readonly subs: Txt[] = [];
  public readonly heads: Txt[] = [];
  public readonly links: Line[] = [];
  public readonly step: number;

  public constructor(props?: NodeProps & { w?: number; h?: number; gap?: number; fs?: number }) {
    const { w = 292, h = 128, gap = 60, fs = 19, ...rest } = props ?? {};
    super(rest);
    const step = w + gap;
    this.step = step;
    const x0 = -2 * step;
    for (let i = 0; i < PIPE_STAGES.length; i++) {
      const s = PIPE_STAGES[i];
      const x = x0 + i * step;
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
      this.subs.push(sub);
      this.heads.push(head);
      if (i < PIPE_STAGES.length - 1) {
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

  /** Dead / out-of-band stage: hollow, dimmed. */
  public offStage(i: number, note?: string) {
    this.shells[i].stroke(C.dim, 0);
    this.shells[i].lineWidth(2, 0);
    this.shells[i].fill(C.canvas, 0);
    this.heads[i].fill(C.dim, 0);
    this.subs[i].fill(C.dim, 0);
    if (note) this.subs[i].text(note);
  }

  public litLinks(color: string = C.mint) {
    for (const l of this.links) l.stroke(color);
  }
}

/** Root -> children tree diagram matching an XML document. */
export class XmlTree extends Node {
  public readonly boxes: Rect[] = [];
  public readonly labels: Txt[][] = [];
  public readonly links: Line[] = [];

  public constructor(props?: NodeProps & { w?: number }) {
    const { w = 300, ...rest } = props ?? {};
    super(rest as NodeProps);
    void w;
    const mk = (x: number, y: number, rows: [string, string][], bw: number, bh: number) => {
      const box = new Rect({ x, y, width: bw, height: bh, fill: C.panel, stroke: C.rule, lineWidth: 2.5, opacity: 0, scale: 0.92 });
      const texts: Txt[] = [];
      rows.forEach(([t, c], i) => {
        const txt = new Txt({
          text: t,
          fill: c,
          fontFamily: MONO,
          fontSize: rows.length > 1 ? 20 : 23,
          y: rows.length > 1 ? -15 + i * 28 : 0,
        });
        box.add(txt);
        texts.push(txt);
      });
      this.add(box);
      this.boxes.push(box);
      this.labels.push(texts);
      return box;
    };
    // root + two children
    mk(0, -170, [["<user>", C.mint]], 240, 66);
    mk(-190, 40, [["<name>", C.mint], ["Thinh", C.mintSoft]], 280, 96);
    mk(190, 40, [["<role>", C.mint], ["student", C.mintSoft]], 280, 96);
    // connectors: root down, bus, two drops
    const l1 = new Line({ points: [[0, -137], [0, -60]], stroke: C.rule, lineWidth: 2.5 });
    const bus = new Line({ points: [[-190, -60], [190, -60]], stroke: C.rule, lineWidth: 2.5 });
    const l2 = new Line({ points: [[-190, -60], [-190, -8]], stroke: C.rule, lineWidth: 2.5 });
    const l3 = new Line({ points: [[190, -60], [190, -8]], stroke: C.rule, lineWidth: 2.5 });
    for (const l of [l1, bus, l2, l3]) {
      this.add(l);
      this.links.push(l);
    }
    void w;
  }

  public *reveal(stagger = 0.42) {
    for (const l of this.links) l.end(0);
    this.boxes[0].stroke(C.mint);
    yield* all(this.boxes[0].opacity(1, 0.3, easeOutCubic), this.boxes[0].scale(1, 0.3, easeOutBack));
    yield* all(...this.links.slice(0, 2).map((l) => l.end(1, 0.3)));
    yield* this.links[2].end(1, 0.18);
    yield* all(this.boxes[1].opacity(1, 0.25), this.boxes[1].scale(1, 0.25, easeOutBack));
    yield* waitFor(stagger * 0.4);
    yield* this.links[3].end(1, 0.18);
    yield* all(this.boxes[2].opacity(1, 0.25), this.boxes[2].scale(1, 0.25, easeOutBack));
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
    const { n = "", title = "", sub = "", w = 600, h = 108, fs = 25, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.shell} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Txt text={n} fill={C.amber} fontFamily={MONO} fontSize={32} fontWeight={800} x={-w / 2 + 44} y={-12} />
        <Txt ref={this.title} text={title} fill={C.ink} fontFamily={MONO} fontSize={fs} fontWeight={700} x={-w / 2 + 84} y={-16} offsetX={-1} />
        <Txt ref={this.sub} text={sub} fill={C.muted} fontFamily={MONO} fontSize={17} x={-w / 2 + 84} y={22} offsetX={-1} />
        <Rect
          ref={this.box}
          width={46}
          height={46}
          x={w / 2 - 42}
          fill={C.canvas}
          stroke={C.rule}
          lineWidth={3}
          layout
          alignItems="center"
          justifyContent="center"
        >
          <Txt ref={this.check} text="" fill={C.valid} fontFamily={MONO} fontSize={30} />
        </Rect>
      </Rect>,
    );
  }

  public *tick(d = 0.36) {
    this.box().stroke(C.valid, 0);
    this.shell().stroke(C.valid, 0);
    this.check().text(FA.check);
    yield* all(this.check().scale(1.7, d * 0.4, easeOutCubic), this.box().fill(C.raised, 0), this.box().fill(C.raised, 0));
    yield* this.check().scale(1, d * 0.6, easeOutCubic);
  }

  public focus(on: boolean) {
    this.shell().stroke(on ? C.amber : C.rule, 0);
    this.shell().lineWidth(on ? 4 : 2, 0);
    if (!on) this.title().fill(C.muted, 0);
  }
}

/** Six-item board (2 x 3) — Part 3 section header. */
export class ChecklistBoard extends Node {
  public readonly items: CheckItem[] = [];
  public constructor(props?: NodeProps & { rows: { n: string; title: string; sub: string }[] }) {
    const { rows, ...rest } = props ?? {};
    super(rest);
    rows?.forEach((r, i) => {
      const item = new CheckItem({
        n: r.n,
        title: r.title,
        sub: r.sub,
        w: 790,
        h: 120,
        fs: 27,
        x: i % 2 === 0 ? -415 : 415,
        y: -180 + Math.floor(i / 2) * 150,
        opacity: 0,
      });
      this.add(item);
      this.items.push(item);
    });
  }
}

/** Big focus card for one checklist item (left column of boxes 1-4 shots). */
export class FocusCard extends Node {
  public readonly shell = createRef<Rect>();
  public readonly pips: Rect[] = [];
  public constructor(props?: NodeProps & { n: string; title: string; sub: string; active?: number; total?: number; w?: number }) {
    const { n = "", title = "", sub = "", active = 0, total = 6, w = 620, ...rest } = props ?? {};
    super(rest);
    const t = wrapText(title, Math.floor((w - 60) / (30 * 0.604)));
    const st = wrapText(sub, Math.floor((w - 60) / (18 * 0.604)));
    this.add(
      <Node>
        <Rect ref={this.shell} width={w} height={330} fill={C.panel} stroke={C.amber} lineWidth={3.5}>
          <Rect width={w} height={54} y={-138} fill={C.raised}>
            <Txt text={`${FA.listCheck}  CHECKLIST ITEM ${n} / ${String(total)}`} fill={C.amber} fontFamily={MONO} fontSize={19} fontWeight={800} letterSpacing={2} x={-w / 2 + 18} offsetX={-1} />
          </Rect>
          <Txt text={t} fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} width={w - 60} textAlign="left" x={-w / 2 + 30 + (w - 60) / 2} y={-56} />
          <Txt text={st} fill={C.muted} fontFamily={MONO} fontSize={18} width={w - 60} textAlign="left" x={-w / 2 + 30 + (w - 60) / 2} y={72} />
        </Rect>
        <Node y={196}>
          {Array.from({ length: total }).map((_, i) => {
            const pip = new Rect({
              x: (i - (total - 1) / 2) * 54,
              width: 40,
              height: 12,
              fill: i < active ? C.mint : i === active ? C.amber : C.rule,
            });
            this.pips.push(pip);
            return pip as unknown as Node;
          })}
        </Node>
      </Node>,
    );
  }
  public setActive(i: number) {
    this.pips.forEach((p, k) => p.fill(k < i ? C.mint : k === i ? C.amber : C.rule, 0));
  }
}
