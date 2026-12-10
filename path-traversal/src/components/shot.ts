// Per-shot ledger: every shot body consumes exactly (D[id] - 0.6); the wrapper
// adds the two 0.3 s caption fades, so scene duration === sum(D).
// The body reads elapsed time from the shot clock (`T()`), never a manual
// tween ledger — tween durations undercount when all() blocks run longer.
import type { Node } from "@motion-canvas/2d";
import { all, linear, waitFor, type Signal, type ThreadGenerator } from "@motion-canvas/core";
import { captionCues, type CaptionRail } from "./house";

export class ShotRunner {
  private lastWorlds: Node[] = [];

  public constructor(
    private readonly cap: CaptionRail,
    private readonly clock: Signal<number, number, void>,
    private readonly D: Record<string, number>,
    private readonly CAPS: Record<string, string>,
  ) {}

  public *run(id: string, body: ThreadGenerator, world?: Node) {
    const self = this;
    const d = self.D[id];
    if ((globalThis as any).__SHOTLOG) console.warn(`shot ${id} begin`);
    const cues = captionCues(self.CAPS[id] ?? "");
    self.cap.set(cues[0] ?? "");
    self.cap.opacity(0);
    self.clock(0);
    try {
      yield* all(
      self.clock(d, d, linear),
      (function* (): ThreadGenerator {
        try {
          const fades: ThreadGenerator[] = [];
          if (self.CAPS[id]) fades.push(self.cap.opacity(1, 0.3));
          for (const w of self.lastWorlds) {
            if (w !== world) fades.push(w.opacity(0, 0.4));
          }
          self.lastWorlds = world ? [world] : [];
          if (fades.length) yield* all(...fades);
          yield* all(body, self.cueDriver(cues, d));
          const spent = self.clock();
          const remain = d - 0.3 - spent;
          if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
          if (remain > 0.02) yield* waitFor(remain);
          yield* self.cap.opacity(0, 0.3);
          if ((globalThis as any).__SHOTLOG) console.warn(`shot ${id} end spent=${spent} remain=${remain}`);
        } catch (err) {
          // QA hook: a generator throwing mid-shot must name itself loudly
          console.warn(`shot ${id} BODY ERROR ${String((err as Error)?.stack ?? err)}`);
          throw err;
        }
      })(),
      );
    } catch (err) {
      console.warn(`shot ${id} WRAP ERROR ${String((err as Error)?.stack ?? err)}`);
      throw err;
    }
    if ((globalThis as any).__SHOTLOG) console.warn(`shot ${id} all-returned clock=${self.clock()}`);
  }

  /**
   * Swap the rail through the shot's cues, weighted by word count, over the
   * narration span (fade-in end .. caption fade-out start). Polls the shot
   * clock so it can never run past the shot's budget.
   */
  private *cueDriver(cues: string[], d: number): ThreadGenerator {
    if (cues.length < 2) return;
    const self = this;
    const start = self.clock();
    const limit = d - 0.35;
    const span = Math.max(0.1, limit - start);
    const words = cues.map((c) => c.split(/\s+/).length);
    const total = words.reduce((a, b) => a + b, 0) || 1;
    const bounds: number[] = [];
    let acc = 0;
    for (const w of words) {
      acc += w;
      bounds.push(start + (span * acc) / total);
    }
    let idx = 0;
    while (self.clock() < limit - 0.03) {
      if (idx < cues.length - 1 && self.clock() >= bounds[idx]) {
        idx += 1;
        self.cap.set(cues[idx]);
      }
      yield* waitFor(1 / 30);
    }
  }
}

/**
 * Shot-body pacer. budget = D - 1.0 (0.3 caption in + 0.4 world fade +
 * 0.3 caption out); `at(f)` waits until f x budget of the body has elapsed and
 * `end()` fills whatever is left, so bodies never drift past the shot clock.
 */
export function pacer(clock: Signal<number, number, void>, d: number) {
  const budget = d - 1.0;
  const T = () => clock() - 0.3;
  return {
    budget,
    T,
    at: (f: number) => waitFor(Math.max(0, budget * f - T())),
    end: () => waitFor(Math.max(0, budget - T())),
  };
}
