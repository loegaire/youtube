// Prototype-pollution domain primitives: the recurring Lookup Chain
// (Object -> Prototype -> Object.prototype -> null) with its Injected Level
// shelf, plus the empty-object probe chips that ride it. Flat house theme —
// square corners, opaque fills, JetBrainsMono NF everywhere.
//
// Refs note (house trap): `ref` only binds in the JSX runtime, so imperative
// `new Rect({ ref })` never binds — every node below is held directly instead.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, easeOutCubic, waitFor } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA } from "./house";

export type ChainNode = { label: string; sub: string; color: string };

export const CHAIN_NODES: ChainNode[] = [
  { label: "Object", sub: "your own keys", color: C.obj },
  { label: "Prototype", sub: "custom prototype", color: C.proto },
  { label: "Object.prototype", sub: "shared master book", color: C.proto },
  { label: "null", sub: "hard end stop", color: C.muted },
];

/**
 * The Lookup Chain — the video's recurring diagram. Built once per scene on the
 * top rail, then re-highlighted.
 *
 * Geometry (local coords): 4 boxes on y=0, pitch 460, w=270 h=100, so the rail
 * spans -825..825. The Injected Level shelf hangs under Object.prototype.
 */
export class LookupChain extends Node {
  public static readonly PITCH = 460;
  public static readonly BOX_W = 270;
  public static readonly BOX_H = 100;

  public readonly boxes: Rect[] = [];
  public readonly labels: Txt[] = [];
  public readonly subs: Txt[] = [];
  public readonly arrows: Line[] = [];
  public readonly shelfNode: Node;
  public readonly shelfBox: Rect;
  public readonly shelfTxt: Txt;
  public readonly padlockNode: Node;
  public readonly cutNode: Node;

  public constructor(props?: NodeProps & { fs?: number }) {
    const { fs = 30, ...rest } = props ?? {};
    super(rest);
    const W = LookupChain.BOX_W;
    const H = LookupChain.BOX_H;
    const P = LookupChain.PITCH;

    for (let i = 0; i < CHAIN_NODES.length; i++) {
      const node = CHAIN_NODES[i];
      const x = (i - 1.5) * P;
      const box = new Rect({
        x,
        width: W,
        height: H,
        fill: node.color === C.muted ? C.canvas : C.panel,
        stroke: node.color,
        lineWidth: 2.5,
      });
      const label = new Txt({
        text: node.label,
        fill: node.color,
        fontFamily: MONO,
        fontSize: node.label === "Object.prototype" ? fs - 4 : fs,
        fontWeight: 700,
        y: -12,
      });
      const sub = new Txt({
        text: node.sub,
        fill: C.muted,
        fontFamily: MONO,
        fontSize: 16,
        y: 24,
      });
      box.add(label);
      box.add(sub);
      this.add(box);
      this.boxes.push(box);
      this.labels.push(label);
      this.subs.push(sub);
    }

    for (let i = 0; i < 3; i++) {
      const x1 = (i - 1.5) * P + W / 2;
      const x2 = (i - 0.5) * P - W / 2;
      const line = new Line({
        points: [[x1, 0], [x2 - 6, 0]],
        stroke: C.rule,
        lineWidth: 3,
        endArrow: true,
        arrowSize: 14,
      });
      this.add(line);
      this.arrows.push(line);
    }

    // Injected Level shelf, tethered under Object.prototype (x = +P/2)
    const tether = new Line({
      points: [[P / 2, H / 2], [P / 2, H / 2 + 16]],
      stroke: C.injected,
      lineWidth: 2.5,
    });
    this.add(tether);
    this.shelfBox = new Rect({
      width: 430,
      height: 58,
      fill: C.raised,
      stroke: C.injected,
      lineWidth: 3,
    });
    this.shelfTxt = new Txt({
      text: "",
      fill: C.injected,
      fontFamily: MONO,
      fontSize: 21,
      fontWeight: 700,
      width: 400,
      textAlign: "center",
    });
    this.shelfBox.add(this.shelfTxt);
    this.shelfNode = new Node({ x: P / 2, y: H / 2 + 44, opacity: 0 });
    this.shelfNode.add(this.shelfBox);
    this.add(this.shelfNode);

    // padlock (Object.freeze) — hidden until freeze()
    this.padlockNode = new Node({ x: P / 2, y: -H / 2 - 34, opacity: 0 });
    this.padlockNode.add(
      new Rect({ width: 206, height: 48, fill: C.canvas, stroke: C.fix, lineWidth: 3 }).add(
        new Txt({
          text: `${FA.lock}  FROZEN`,
          fill: C.fix,
          fontFamily: MONO,
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: 2,
        }),
      ),
    );
    this.add(this.padlockNode);

    // sever mark (Object.create(null) cuts the chain before Object.prototype)
    this.cutNode = new Node({ x: P / 2 - 30, y: 0, opacity: 0 });
    this.cutNode.add(
      new Line({ points: [[-20, -30], [20, 30]], stroke: C.fix, lineWidth: 6 }),
    );
    this.cutNode.add(
      new Line({ points: [[-20, 30], [20, -30]], stroke: C.fix, lineWidth: 6 }),
    );
    this.add(this.cutNode);
  }

  public boxX(i: number) {
    return (i - 1.5) * LookupChain.PITCH;
  }

  /** Light up one node. */
  public *highlight(i: number, color: string, d = 0.35) {
    const box = this.boxes[i];
    this.labels[i].fill(color);
    this.subs[i].fill(C.ink);
    yield* all(box.stroke(color, d), box.lineWidth(4.5, d));
  }

  public *highlightMany(ids: number[], color: string, d = 0.3) {
    yield* all(...ids.map((i) => this.highlight(i, color, d)));
  }

  public clearHighlights() {
    CHAIN_NODES.forEach((node, i) => {
      this.boxes[i].stroke(node.color);
      this.boxes[i].lineWidth(2.5);
      this.labels[i].fill(node.color);
      this.subs[i].fill(C.muted);
    });
  }

  public *inject(text: string, color: string = C.injected, d = 0.4) {
    this.shelfTxt.text(text);
    this.shelfTxt.fill(color);
    this.shelfBox.stroke(color);
    this.shelfNode.position.y(LookupChain.BOX_H / 2 + 62);
    yield* all(this.shelfNode.position.y(LookupChain.BOX_H / 2 + 44, d, easeOutCubic), this.shelfNode.opacity(1, d, easeOutCubic));
  }

  public *pulseInjected(d = 0.5) {
    yield* this.shelfBox.lineWidth(6, d * 0.5);
    yield* this.shelfBox.lineWidth(3, d * 0.5);
  }

  public *freeze(d = 0.4) {
    this.padlockNode.opacity(0);
    this.padlockNode.scale(1.5);
    yield* all(this.padlockNode.opacity(1, d, easeOutCubic), this.padlockNode.scale(1, d * 1.4));
  }

  public *sever(d = 0.5) {
    yield* this.cutNode.opacity(1, d, easeOutCubic);
    yield* this.cutNode.scale(1.18, d * 0.4);
  }
}

/** A plain empty object chip that probes an inherited key. */
export class ObjChip extends Node {
  public readonly value: Txt;
  public readonly shell: Rect;

  public constructor(props?: NodeProps & { name: string; w?: number; probe?: string }) {
    const { name, w = 250, probe = ".isAdmin", ...rest } = props ?? {};
    super(rest);
    this.shell = new Rect({
      width: w,
      height: 92,
      fill: C.panel,
      stroke: C.obj,
      lineWidth: 2.5,
    });
    this.shell.add(
      new Txt({ text: name, fill: C.ink, fontFamily: MONO, fontSize: 22, y: -20 }),
    );
    this.shell.add(
      new Txt({ text: `${probe} ?`, fill: C.muted, fontFamily: MONO, fontSize: 18, y: 18 }),
    );
    this.value = new Txt({
      text: "",
      fill: C.injected,
      fontFamily: MONO,
      fontSize: 26,
      fontWeight: 800,
      x: w / 2 - 54,
      y: 18,
    });
    this.shell.add(this.value);
    this.add(this.shell);
  }

  public *resolve(text: string, color: string = C.injected) {
    this.value.text(text);
    this.value.fill(color);
    this.shell.stroke(color, 0);
    yield* this.value.scale(1.35, 0.16);
    yield* this.value.scale(1, 0.2);
  }
}

/** Small code snippet card, re-metriced for 1080-wide vertical shorts. */
export function Snippet({
  x = 0,
  y = 0,
  w = 700,
  h = 120,
  lines,
  accent = C.rule,
  title = "",
}: {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  lines: { t: string; c?: string }[];
  accent?: string;
  title?: string;
}) {
  const header = title ? 44 : 0;
  return (
    <Rect x={x} y={y} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2}>
      {title ? (
        <>
          <Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>
            <Txt
              text={title}
              fill={accent}
              fontFamily={MONO}
              fontSize={30}
              fontWeight={700}
              x={-w / 2 + 18}
              offsetX={-1}
              letterSpacing={1}
            />
          </Rect>
          <Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />
        </>
      ) : null}
      {lines.map((l, i) => (
        <Txt
          text={l.t}
          fill={l.c ?? C.code}
          fontFamily={MONO}
          fontSize={34}
          x={-w / 2 + 20}
          offsetX={-1}
          y={-h / 2 + header + 30 + i * 44}
        />
      ))}
    </Rect>
  );
}

/** Two-tone "lookup cursor" dot that rides an arrow. */
export class Probe extends Node {
  public readonly dot: Rect;

  public constructor(props?: NodeProps) {
    super(props ?? {});
    this.dot = new Rect({
      width: 22,
      height: 22,
      fill: C.amber,
      stroke: C.canvas,
      lineWidth: 3,
      rotation: 45,
    });
    this.add(this.dot);
  }

  public *travel(x: number, d = 0.6) {
    yield* this.position.x(x, d, easeOutCubic);
    yield* waitFor(0.02);
  }
}
