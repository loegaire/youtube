// Vertical Shorts kit (TEMPLATE v2): the master's landscape primitives
// re-flowed for a 1080x1920 canvas. Type is authored at its FINAL size
// (no uniform 0.5625 fit — that whole-scene pillarbox is banned), so the
// smallest text here is >= 30 px on the canvas and nothing is scaled down.
//
// Ref note (house trap): refs only bind in the JSX runtime, so every node
// below that a scene must touch is held directly on `this`.
import { Circle, Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, easeOutCubic, linear, waitFor, type ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { wrapText } from "./house";

/** The recurring dance, re-flowed as a 6-row vertical sequence. */
export const DANCE_V = [
  { t: "User", c: C.ink },
  { t: "Client app", c: C.client, sub: "relying party" },
  { t: "OAuth provider", c: C.provider, sub: "authorization server" },
  { t: "Consent", c: C.mint, sub: "scoped permission" },
  { t: "Token", c: C.token, sub: "code or access token" },
  { t: "Client uses token", c: C.valet, sub: "reads approved data" },
];

export class DanceVertical extends Node {
  public static readonly PITCH = 168;
  public static readonly BOX_W = 880;
  public static readonly BOX_H = 138;

  public readonly boxes: Rect[] = [];
  public readonly labels: Txt[] = [];
  public readonly subs: Txt[] = [];
  public readonly arrows: Line[] = [];

  public constructor(props?: NodeProps) {
    super(props ?? {});
    const P = DanceVertical.PITCH;
    const W = DanceVertical.BOX_W;
    const H = DanceVertical.BOX_H;
    for (let i = 0; i < DANCE_V.length; i++) {
      const hop = DANCE_V[i];
      const y = (i - (DANCE_V.length - 1) / 2) * P;
      const box = new Rect({ y, width: W, height: H, fill: C.panel, stroke: C.rule, lineWidth: 2 });
      const label = new Txt({
        text: hop.t,
        fill: hop.c,
        fontFamily: MONO,
        fontSize: 37,
        fontWeight: 800,
        y: hop.sub ? -16 : 0,
      });
      box.add(label);
      if (hop.sub) {
        const sub = new Txt({ text: hop.sub, fill: C.muted, fontFamily: MONO, fontSize: 30, y: 30 });
        box.add(sub);
        this.subs.push(sub);
      }
      this.add(box);
      this.boxes.push(box);
      this.labels.push(label);

      if (i < DANCE_V.length - 1) {
        const arrow = new Line({
          points: [[0, y + H / 2 + 6], [0, y + P - H / 2 - 6]],
          stroke: C.rule,
          lineWidth: 4,
          endArrow: true,
          arrowSize: 18,
          end: 0,
        });
        this.add(arrow);
        this.arrows.push(arrow);
      }
    }
  }

  /** Draw the sequence in, row by row. */
  public *build(d = 0.6): ThreadGenerator {
    for (let i = 0; i < this.boxes.length; i++) {
      yield* all(this.boxes[i].opacity(1, d * 0.45, easeOutCubic));
      if (this.arrows[i]) yield* this.arrows[i].end(1, d * 0.3, easeOutCubic);
    }
  }

  public highlight(i: number, color: string) {
    const box = this.boxes[i];
    box.stroke(color);
    box.lineWidth(4);
    this.labels[i].fill(color);
  }

  public clearHighlights() {
    for (let i = 0; i < this.boxes.length; i++) {
      this.boxes[i].stroke(C.rule);
      this.boxes[i].lineWidth(2);
      this.labels[i].fill(DANCE_V[i].c);
    }
  }
}

/** Big vertical card: title strip + body lines, authored at final size. */
export function VCard({
  x = 0,
  y = 0,
  w = 920,
  h = 170,
  title = "",
  tone = C.mint,
  lines,
  fs = 34,
  titleFs = 26,
  ...rest
}: NodeProps & {
  w?: number;
  h?: number;
  title?: string;
  tone?: string;
  lines: { t: string; c?: string }[];
  fs?: number;
  titleFs?: number;
}) {
  const top = title ? 54 : 0;
  return (
    <Node x={x} y={y} {...rest}>
      <Rect width={w} height={h} fill={C.panel} stroke={tone} lineWidth={2}>
        <Rect x={-w / 2 + 6} width={12} height={h} fill={tone} />
        {title ? (
          <Txt
            text={title}
            fill={tone}
            fontFamily={MONO}
            fontSize={titleFs}
            fontWeight={800}
            letterSpacing={2}
            x={-w / 2 + 38}
            offsetX={-1}
            y={-h / 2 + 28}
          />
        ) : null}
        {lines.map((l, i) => (
          <Txt
            text={l.t}
            fill={l.c ?? C.ink}
            fontFamily={MONO}
            fontSize={fs}
            x={-w / 2 + 38}
            offsetX={-1}
            y={-h / 2 + top + 26 + i * (fs + 14)}
          />
        ))}
      </Rect>
    </Node>
  );
}

/** Shorts header: topic tag + rule (the 1920 masthead never survives scaling). */
export function ShortHeader({ text, y = -838 }: { text: string; y?: number }) {
  return (
    <Node y={y}>
      <Txt text={text} fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
      <Rect y={46} width={940} height={2} fill={C.rule} />
    </Node>
  );
}

/** Down arrow between stacked cards. */
export function FlowArrow({ y = 0, color = C.rule }: { y?: number; color?: string }) {
  return (
    <Line
      points={[[0, -44], [0, 44]]}
      stroke={color}
      lineWidth={4}
      endArrow
      arrowSize={18}
      y={y}
    />
  );
}

/** Question panel for the vertical quiz — every glyph >= 30 px. */
export function QuizPanelV({
  y = 0,
  w = 960,
  n = "1",
  question,
}: {
  y?: number;
  w?: number;
  n?: string;
  question: string;
}) {
  const q = wrapText(question, Math.floor((w - 80) / (31 * 0.604)));
  const qh = q.split("\n").length * 40;
  const h = 96 + qh;
  return (
    <Node y={y}>
      <Rect width={w} height={h} fill={C.panel} stroke={C.warn} lineWidth={3}>
        <Rect width={250} height={44} x={-w / 2 + 146} y={-h / 2 + 30} fill={C.warn}>
          <Txt text={`QUIZ #${n}`} fill={C.canvas} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={2} />
        </Rect>
        <Txt
          text={q}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={31}
          lineHeight={40}
          width={w - 60}
          y={-h / 2 + 56 + qh / 2 + 8}
        />
      </Rect>
    </Node>
  );
}

/** One numbered option row for the vertical quiz. */
export class QuizOptV extends Node {
  public readonly shell: Rect;
  public readonly num: Txt;
  public readonly body: Txt;

  public constructor(props?: NodeProps & { n: string; text: string; w?: number }) {
    const { n = "", text = "", w = 940, ...rest } = props ?? {};
    super(rest);
    const lines = wrapText(text, Math.floor((w - 150) / (31 * 0.604)));
    const h = Math.max(96, lines.split("\n").length * 40 + 34);
    this.shell = new Rect({ width: w, height: h, fill: C.panel, stroke: C.rule, lineWidth: 2 });
    this.num = new Txt({
      text: n,
      fill: C.muted,
      fontFamily: MONO,
      fontSize: 40,
      fontWeight: 800,
      x: -w / 2 + 46,
    });
    this.body = new Txt({
      text: lines,
      fill: C.ink,
      fontFamily: MONO,
      fontSize: 31,
      lineHeight: 40,
      width: w - 150,
      textAlign: "left",
      x: -w / 2 + 96,
      offsetX: -1,
    });
    this.shell.add(this.num);
    this.shell.add(this.body);
    this.add(this.shell);
  }

  public highlight(ok: boolean) {
    this.shell.stroke(ok ? C.safe : C.dim);
    this.shell.lineWidth(ok ? 5 : 2);
    this.body.fill(ok ? C.safe : C.dim);
    this.num.fill(ok ? C.safe : C.dim);
  }
}

/** Radial countdown, run(n) consumes exactly n seconds. */
export class RingV extends Node {
  public readonly ring: Circle;
  public readonly num: Txt;

  public constructor(props?: NodeProps & { seconds?: number }) {
    const { seconds = 6, ...rest } = props ?? {};
    super(rest);
    this.ring = new Circle({ width: 210, height: 210, fill: C.panel, stroke: C.warn, lineWidth: 10, endAngle: 360 });
    this.num = new Txt({ text: String(seconds), fill: C.ink, fontFamily: MONO, fontSize: 96, fontWeight: 800 });
    this.add(this.ring);
    this.add(this.num);
  }

  public *run(seconds = 6) {
    for (let i = seconds; i >= 1; i--) {
      this.num.text(String(i));
      yield* all(
        this.ring.endAngle((360 * (i - 1)) / seconds, 1, linear),
        this.num.scale(1.16, 0.16, easeOutCubic),
        (function* (n: Txt) {
          yield* waitFor(0.8);
          yield* n.scale(1, 0.12, easeOutCubic);
        })(this.num),
      );
    }
    this.num.text("!");
  }
}

/** Reveal helper: fade a node in and settle it, for staggered beats. */
export function* pop(node: Node, d = 0.28): ThreadGenerator {
  yield* all(node.opacity(1, d, easeOutCubic), node.scale(1.03, d * 0.6, easeOutCubic));
  yield* node.scale(1, d * 0.4, easeOutCubic);
}

export { waitFor };
