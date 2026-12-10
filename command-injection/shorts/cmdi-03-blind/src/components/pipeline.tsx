// Command-injection domain primitive: The Shell Pipeline, the video's recurring
// diagram — Input -> [App builds command] -> [Shell parses metacharacters] ->
// [OS executes] -> Output / OOB. Flat house theme, square corners, opaque fills.
//
// Refs note (house trap): `ref` only binds in the JSX runtime, so imperative
// `new Rect({ ref })` never binds — every node below is held directly instead.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, easeOutCubic, type ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";

export type Stage = { label: string; sub: string; color: string };

export const STAGES: Stage[] = [
  { label: "Input", sub: "user-controlled", color: C.source },
  { label: "App builds", sub: "one command string", color: C.obj },
  { label: "Shell parses", sub: "metacharacters", color: C.shell },
  { label: "OS executes", sub: "/bin/sh fork", color: C.mint },
  { label: "Output / OOB", sub: "echo · delay · DNS", color: C.coral },
];

// CLI_SRC_MARKER
export class ShellPipeline extends Node {
  public static readonly PITCH = 140;
  public static readonly BOX_W = 900;
  public static readonly BOX_H = 104;

  public readonly boxes: Rect[] = [];
  public readonly labels: Txt[] = [];
  public readonly subs: Txt[] = [];
  public readonly arrows: Line[] = [];
  public readonly title: Txt;
  public readonly bridge: Node;
  public readonly cut: Node;

  public constructor(props?: NodeProps & { fs?: number }) {
    const { fs = 40, ...rest } = props ?? {};
    super(rest);
    const W = ShellPipeline.BOX_W;
    const H = ShellPipeline.BOX_H;
    const P = ShellPipeline.PITCH;

    for (let i = 0; i < STAGES.length; i++) {
      const stage = STAGES[i];
      const y = (i - 2) * P;
      const box = new Rect({
        y,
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
        x: -W / 2 + 24,
        offsetX: -1,
        y: -14,
      });
      const sub = new Txt({
        text: stage.sub,
        fill: C.muted,
        fontFamily: MONO,
        fontSize: 30,
        x: -W / 2 + 24,
        offsetX: -1,
        y: 28,
      });
      box.add(label);
      box.add(sub);
      this.add(box);
      this.boxes.push(box);
      this.labels.push(label);
      this.subs.push(sub);

      if (i < STAGES.length - 1) {
        const arrow = new Line({
          points: [
            [0, y + H / 2 + 4],
            [0, y + P - H / 2 - 4],
          ],
          stroke: C.rule,
          lineWidth: 3,
          endArrow: true,
          arrowSize: 12,
          end: 0,
        });
        this.add(arrow);
        this.arrows.push(arrow);
      }
    }

    // the direct-channel bridge that skips the shell stage (the fix):
    // a dashed vertical rail down the right edge + its label under the stack
    this.bridge = new Node({ opacity: 0 });
    const bridgeLine = new Line({
      points: [
        [W / 2 + 20, -2 * P],
        [W / 2 + 20, 2 * P],
      ],
      stroke: C.fix,
      lineWidth: 3,
      endArrow: true,
      arrowSize: 14,
      lineDash: [12, 8],
    });
    this.bridge.add(bridgeLine);
    this.bridge.add(
      <Txt
        text="no shell · argv[]"
        fill={C.fix}
        fontFamily={MONO}
        fontSize={30}
        x={W / 2 + 55}
        rotation={-90}
      />,
    );
    this.add(this.bridge);

    // the sever mark drawn across the shell stage (stage index 2 => y = 0)
    this.cut = new Node({ x: 0, y: 0, opacity: 0 });
    this.cut.add(
      new Line({ points: [[-56, -56], [56, 56]], stroke: C.coral, lineWidth: 7 }),
    );
    this.cut.add(
      new Line({ points: [[56, -56], [-56, 56]], stroke: C.coral, lineWidth: 7 }),
    );
    this.add(this.cut);

    this.title = new Txt({
      text: "THE SHELL PIPELINE",
      fill: C.muted,
      fontFamily: MONO,
      fontSize: 24,
      letterSpacing: 4,
      y: -2 * P - 72,
      opacity: 0,
    });
    this.add(this.title);
  }

  public boxX(i: number): number {
    return 0;
  }

  /** Dim every stage, then let the caller light the ones that matter. */
  public dimAll(opacity = 0.4) {
    this.boxes.forEach((b) => b.opacity(opacity));
  }

  public *build(d = 0.3): ThreadGenerator {
    for (const a of this.arrows) a.end(0);
    for (const b of this.boxes) {
      b.opacity(0);
      b.position.x(18);
    }
    for (let i = 0; i < this.boxes.length; i++) {
      yield* all(
        this.boxes[i].opacity(1, d, easeOutCubic),
        this.boxes[i].position.x(0, d, easeOutCubic),
      );
      if (i < this.arrows.length) yield* this.arrows[i].end(1, d * 0.7);
    }
  }

  public *highlight(i: number, color: string, d = 0.35): ThreadGenerator {
    const box = this.boxes[i];
    yield* all(box.stroke(color, d), box.lineWidth(4, d), box.fill(C.panel, d));
  }

  public *highlightMany(ids: number[], color: string, d = 0.3): ThreadGenerator {
    yield* all(
      ...ids.flatMap((i) => [
        this.boxes[i].stroke(color, d),
        this.boxes[i].lineWidth(4, d),
        this.boxes[i].fill(C.panel, d),
      ]),
    );
  }

  public clearHighlights() {
    this.boxes.forEach((b, i) => {
      b.stroke(STAGES[i].color, 0);
      b.lineWidth(2.5, 0);
      b.fill(C.canvas, 0);
    });
  }

  /** Cut stage 3 out of the pipeline: the root fix. */
  public *sever(d = 0.5): ThreadGenerator {
    yield* all(
      this.cut.opacity(1, d * 0.6, easeOutCubic),
      this.boxes[2].opacity(0.35, d),
      this.labels[2].fill(C.dim, d),
    );
  }

  /** Route the direct native-API channel over the severed shell stage. */
  public *bridgeIn(d = 0.5): ThreadGenerator {
    yield* this.bridge.opacity(1, d, easeOutCubic);
  }

  /** Pulse one stage to mark a beat without changing its colour. */
  public *pulse(i: number, d = 0.4): ThreadGenerator {
    yield* this.boxes[i].scale(1.06, d * 0.4, easeOutCubic);
    yield* this.boxes[i].scale(1, d * 0.6, easeOutCubic);
  }

  /** A packet dot that rides the rail — used for the echo/OOB beats. */
  public static packet(label: string, color: string) {
    return (
      <Rect width={190} height={38} fill={C.canvas} stroke={color} lineWidth={2.5}>
        <Txt text={label} fill={color} fontFamily={MONO} fontSize={17} />
      </Rect>
    );
  }
}
