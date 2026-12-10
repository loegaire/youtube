// Beat runner — one generated shot per beat. The body callback mounts a
// BeatStage synchronously and names its transition; the runner owns crossfades,
// caption cues and exact D[id] pacing so scene duration === sum(D).
//
// The outgoing beat stays fully visible until the incoming beat has faded in
// (then it fades out behind it), so a seek to a beat boundary never lands on a
// blank canvas. Control flow uses explicit waitFor budgets, never the animated
// clock signal, so Motion Canvas can resolve scene duration without signals.
import { Node } from "@motion-canvas/2d";
import {
  all,
  easeOutCubic,
  linear,
  waitFor,
  type Signal,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { captionCues, type CaptionRail } from "./house";
import type { TransitionName } from "./templates";

export interface BeatCtx {
  /** Mount the beat's visual into the shot's world node. */
  mount(node: any): void;
  /** Name the transition the runner should play on entry. */
  transition(name: TransitionName): void;
}

export class BeatRunner {
  private prevWorld?: Node;

  public constructor(
    private readonly stage: Node,
    private readonly cap: CaptionRail,
    private readonly clock: Signal<number, number, void>,
    private readonly D: Record<string, number>,
    private readonly CAPS: Record<string, string>,
  ) {}

  public *shot(id: string, body: (ctx: BeatCtx) => void): ThreadGenerator {
    const d = this.D[id] ?? 2.4;
    const cues = captionCues(this.CAPS[id] ?? "");
    this.cap.set(cues[0] ?? "");
    this.cap.opacity(0);
    this.clock(0);

    const old = this.prevWorld;
    const world = new Node({ opacity: 0 });
    this.stage.add(world);
    this.prevWorld = world;

    const cfg = { tx: "swap" as TransitionName };
    body({ mount: (node: any) => world.add(node), transition: (t) => (cfg.tx = t) });

    const tx: TransitionName = cfg.tx;
    const self = this;
    const entryDur = tx === "swap" ? 0.14 : 0.3;
    const capIn = this.CAPS[id] ? 0.2 : 0;
    const oldOut = old ? 0.18 : 0;
    const cueBudget = Math.max(0.05, d - entryDur - capIn - oldOut - 0.18);

    yield* all(
      self.clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (tx === "slide") {
          world.position.x(80);
        } else if (tx === "zoom") {
          world.scale(0.94);
        } else if (tx === "typewriter") {
          world.position.y(14);
        } else if (tx === "emphasize") {
          world.scale(1.018);
        }
        yield* all(
          world.opacity(1, entryDur, easeOutCubic),
          world.position.x(0, entryDur, easeOutCubic),
          world.position.y(0, entryDur, easeOutCubic),
          world.scale(1, entryDur, easeOutCubic),
        );
        if (self.CAPS[id]) {
          yield* self.cap.opacity(1, capIn);
        }
        if (old) {
          yield* old.opacity(0, oldOut);
        }
        yield* self.cueDriver(cues, cueBudget);
        yield* self.cap.opacity(0, 0.16);
      })(),
    );
  }

  /** Swap the caption rail through the shot's cues over a fixed budget. */
  private *cueDriver(cues: string[], budget: number): ThreadGenerator {
    if (cues.length > 1) {
      const words = cues.map((c) => c.split(/\s+/).length);
      const total = words.reduce((a, b) => a + b, 0) || 1;
      const bounds: number[] = [];
      let acc = 0;
      for (const w of words) {
        acc += w;
        bounds.push((budget * acc) / total);
      }
      let idx = 0;
      const step = 1 / 30;
      for (let t = 0; t < budget; t += step) {
        if (idx < cues.length - 1 && t >= bounds[idx]) {
          idx += 1;
          this.cap.set(cues[idx]);
        }
        yield* waitFor(step);
      }
      return;
    }
    yield* waitFor(budget);
  }
}
