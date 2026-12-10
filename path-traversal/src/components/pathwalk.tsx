// Path-traversal domain primitive: The Path Walk, the video's recurring
// diagram — Input -> App joins path -> Filesystem root -> File read/write,
// with the ../ parent hops arcing BACK toward Input across the rail.
// Built once in Part 1, re-highlighted in Parts 2-6. Flat house theme.
//
// Refs note (house trap): `ref` only binds in the JSX runtime, so imperative
// `new Rect({ ref })` never binds — every node below is held directly instead.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, easeOutCubic, type ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";

export type WalkStage = { label: string; sub: string; color: string };

export const WALK_STAGES: WalkStage[] = [
  { label: "Input", sub: "?filename=24.jpg", color: C.input },
  { label: "App joins path", sub: 'base + "/" + name', color: C.app },
  { label: "Filesystem root", sub: '"/"  ·  "C:\\"', color: C.root },
  { label: "File read", sub: "bytes returned", color: C.file },
];

/** Quadratic-bezier polyline, bulging `bulge` px toward -y between two points. */
function arc(x1: number, y1: number, x2: number, y2: number, bulge: number, n = 30) {
  const pts: [number, number][] = [];
  const cx = (x1 + x2) / 2;
  const cy = Math.min(y1, y2) - bulge * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]);
  }
  return pts;
}

export class PathWalk extends Node {
  public static readonly PITCH = 356;
  public static readonly BOX_W = 300;
  public static readonly BOX_H = 106;

  public readonly boxes: Rect[] = [];
  public readonly labels: Txt[] = [];
  public readonly subs: Txt[] = [];
  public readonly arrows: Line[] = [];
  public readonly hops: Line[] = [];
  public readonly hopTags: Txt[] = [];
  public readonly title: Txt;
  public readonly gate: Node;
  public readonly barrier: Node;
  private lastIndex = 3;

  public constructor(props?: NodeProps & { fs?: number }) {
    const { fs = 26, ...rest } = props ?? {};
    super(rest);
    const W = PathWalk.BOX_W;
    const H = PathWalk.BOX_H;
    const P = PathWalk.PITCH;

    for (let i = 0; i < WALK_STAGES.length; i++) {
      const stage = WALK_STAGES[i];
      const x = (i - 1.5) * P;
      const box = new Rect({
        x,
        width: W,
        height: H,
        fill: C.canvas,
        stroke: stage.color,
        lineWidth: 2.5,
      });
      const label = new Txt({
        text: stage.label,
        fill: stage.color,
        fontFamily: MONO,
        fontSize: fs,
        fontWeight: 700,
        y: -15,
      });
      const sub = new Txt({
        text: stage.sub,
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

      if (i < WALK_STAGES.length - 1) {
        const arrow = new Line({
          points: [
            [x + W / 2 + 8, 0],
            [x + P - W / 2 - 8, 0],
          ],
          stroke: C.rule,
          lineWidth: 3,
          endArrow: true,
          arrowSize: 14,
          end: 0,
        });
        this.add(arrow);
        this.arrows.push(arrow);
      }
    }

    // The three ../ hops: each arcs backward (right -> left) over the rail,
    // nested one above the other, so a 3-hop escape reads at a glance.
    // Drawn one at a time via hop(i).
    const hopY = -58;
    for (let i = 0; i < 3; i++) {
      const from = 296 - i * 20;
      const to = -520 + i * 16;
      const bulge = 54 + i * 24;
      const line = new Line({
        points: arc(from, hopY, to, hopY, bulge),
        stroke: C.hop,
        lineWidth: 4,
        endArrow: true,
        arrowSize: 16,
        end: 0,
      });
      const tag = new Txt({
        text: "../",
        fill: C.hop,
        fontFamily: MONO,
        fontSize: 24,
        fontWeight: 800,
        x: (from + to) / 2,
        y: hopY - bulge - 12,
        opacity: 0,
      });
      this.add(line);
      this.add(tag);
      this.hops.push(line);
      this.hopTags.push(tag);
    }

    // A filter / decode gate that stands between Input and the join (Part 2).
    this.gate = new Node({ x: -356, y: 150, opacity: 0 });
    this.gate.add(
      new Rect({ width: 300, height: 74, fill: C.panel, stroke: C.gate, lineWidth: 2.5 }),
    );
    this.gate.add(
      new Txt({
        text: "FILTER GATE",
        fill: C.gate,
        fontFamily: MONO,
        fontSize: 19,
        fontWeight: 700,
        y: -12,
        letterSpacing: 2,
      }),
    );
    this.gate.add(
      new Txt({
        text: "validate  ·  strip  ·  decode",
        fill: C.muted,
        fontFamily: MONO,
        fontSize: 15,
        y: 18,
      }),
    );
    this.add(this.gate);

    // The locked barrier that crosses the hops (Part 6 recap / Part 5 fix).
    this.barrier = new Node({ y: -26, opacity: 0 });
    this.barrier.add(
      new Rect({ width: 620, height: 44, fill: C.panel, stroke: C.fix, lineWidth: 3 }),
    );
    this.barrier.add(
      new Txt({
        text: "UUID MAP + CANONICALIZE + JAIL",
        fill: C.fix,
        fontFamily: MONO,
        fontSize: 19,
        fontWeight: 800,
        letterSpacing: 2,
      }),
    );
    this.add(this.barrier);

    this.title = new Txt({
      text: "THE PATH WALK",
      fill: C.muted,
      fontFamily: MONO,
      fontSize: 18,
      letterSpacing: 4,
      y: -214,
    });
    this.add(this.title);
  }

  public boxX(i: number): number {
    return (i - 1.5) * PathWalk.PITCH;
  }

  /** Dim every stage, then let the caller light the ones that matter. */
  public dimAll(opacity = 0.4) {
    this.boxes.forEach((b) => b.opacity(opacity));
  }

  public *build(d = 0.3): ThreadGenerator {
    for (const a of this.arrows) a.end(0);
    for (const b of this.boxes) {
      b.opacity(0);
      b.position.y(16);
    }
    for (let i = 0; i < this.boxes.length; i++) {
      yield* all(
        this.boxes[i].opacity(1, d, easeOutCubic),
        this.boxes[i].position.y(0, d, easeOutCubic),
      );
      if (i < this.arrows.length) yield* this.arrows[i].end(1, d * 0.7);
    }
  }

  public *highlight(i: number, color: string, d = 0.35): ThreadGenerator {
    yield* all(
      this.boxes[i].stroke(color, d),
      this.boxes[i].lineWidth(4.5, d),
      this.boxes[i].fill(C.panel, d),
    );
  }

  public *highlightMany(ids: number[], color: string, d = 0.3): ThreadGenerator {
    yield* all(
      ...ids.flatMap((i) => [
        this.boxes[i].stroke(color, d),
        this.boxes[i].lineWidth(4.5, d),
        this.boxes[i].fill(C.panel, d),
      ]),
    );
  }

  public clearHighlights() {
    this.boxes.forEach((b, i) => {
      b.stroke(WALK_STAGES[i].color, 0);
      b.lineWidth(2.5, 0);
      b.fill(C.canvas, 0);
    });
  }

  /** Swap the final stage between File read and File write (Part 3). */
  public setLast(label: string, sub: string, color: string = C.file) {
    this.lastIndex = 3;
    this.labels[this.lastIndex].text(label);
    this.subs[this.lastIndex].text(sub);
    this.labels[this.lastIndex].fill(color, 0);
    this.boxes[this.lastIndex].stroke(color, 0);
  }

  /** Draw hop arc i (0 = nearest the app join) and its ../ tag. */
  public *hop(i: number, d = 0.34): ThreadGenerator {
    yield* all(this.hops[i].end(1, d), this.hopTags[i].opacity(1, d * 0.8));
  }

  public *hopAll(d = 0.28): ThreadGenerator {
    for (let i = 0; i < this.hops.length; i++) yield* this.hop(i, d);
  }

  public clearHops() {
    for (const h of this.hops) h.end(0);
    for (const t of this.hopTags) t.opacity(0);
  }

  /** Pulse one stage to mark a beat without changing its colour. */
  public *pulse(i: number, d = 0.4): ThreadGenerator {
    yield* this.boxes[i].scale(1.06, d * 0.4, easeOutCubic);
    yield* this.boxes[i].scale(1, d * 0.6, easeOutCubic);
  }

  public *gateIn(d = 0.4): ThreadGenerator {
    this.gate.position.y(180);
    yield* all(this.gate.opacity(1, d, easeOutCubic), this.gate.position.y(150, d, easeOutCubic));
  }

  public *barrierIn(d = 0.5): ThreadGenerator {
    this.barrier.scale(0.9);
    yield* all(
      this.barrier.opacity(1, d, easeOutCubic),
      this.barrier.scale(1, d, easeOutCubic),
    );
  }
}
