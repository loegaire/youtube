// Per-shot ledger: every shot body consumes exactly (D[id] - 0.6); the wrapper
// adds the two 0.3 s caption fades, so scene duration === sum(D).
// The body reads elapsed time from the shot clock (`T()`), never a manual
// tween ledger — tween durations undercount when all() blocks run longer.
import type { Node } from "@motion-canvas/2d";
import { all, linear, waitFor, type Signal, type ThreadGenerator } from "@motion-canvas/core";
import type { CaptionRail } from "./house";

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
    self.cap.set(self.CAPS[id] ?? "");
    self.cap.opacity(0);
    self.clock(0);
    yield* all(
      self.clock(d, d, linear),
      (function* (): ThreadGenerator {
        const fades: ThreadGenerator[] = [];
        if (self.CAPS[id]) fades.push(self.cap.opacity(1, 0.3));
        for (const w of self.lastWorlds) {
          if (w !== world) fades.push(w.opacity(0, 0.4));
        }
        self.lastWorlds = world ? [world] : [];
        if (fades.length) yield* all(...fades);
        yield* body;
        const spent = self.clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* self.cap.opacity(0, 0.3);
      })(),
    );
  }
}

/**
 * Shot pacing helper. Bodies read elapsed time from the shot clock and place
 * beats at FRACTIONS of the body budget, so a retime never desyncs a beat from
 * the narration it underlines.
 */
export function pacer(clock: Signal<number, number, void>, d: number) {
  const budget = d - 1.0; // 0.3 caption in + 0.4 world fade + 0.3 caption out
  const T = () => clock() - 0.3;
  return {
    budget,
    T,
    /** wait until `f` × budget of the body has elapsed */
    at: (f: number) => waitFor(Math.max(0, budget * f - T())),
    /** fill any time still left in the body budget */
    end: () => waitFor(Math.max(0, budget - T())),
  };
}
