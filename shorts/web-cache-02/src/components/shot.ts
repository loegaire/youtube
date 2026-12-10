// Per-shot ledger: every shot body consumes exactly (D[id] - 0.6); the wrapper
// adds the two 0.3 s caption fades, so scene duration === sum(D).
// The body reads elapsed time from the shot clock (`T()`), never a manual
// tween ledger — tween durations undercount when all() blocks run longer.
import type { Node } from "@motion-canvas/2d";
import { all, easeInOutCubic, linear, waitFor, type Signal, type ThreadGenerator } from "@motion-canvas/core";
import type { CaptionRail } from "./house";

export class ShotRunner {
  private lastWorlds: Node[] = [];

  public constructor(
    private readonly cap: CaptionRail,
    private readonly clock: Signal<number, number, void>,
    private readonly D: Record<string, number>,
    private readonly CAPS: Record<string, string>,
    private readonly cam?: Node,
    private readonly scale = 1,
    private readonly FOCUS: Record<string, [number, number]> = {},
  ) {}

  public *run(id: string, body: ThreadGenerator, world?: Node) {
    const self = this;
    const d = self.D[id];
    self.cap.set(self.CAPS[id] ?? "");
    self.cap.opacity(0);
    self.clock(0);
    const focus = self.FOCUS[id] ?? [0, 0];
    const pan = self.cam
      ? all(
          self.cam.position.x(-self.scale * focus[0], 0.45, easeInOutCubic),
          self.cam.position.y(-250 - self.scale * focus[1], 0.45, easeInOutCubic),
        )
      : undefined;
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
        if (pan) yield* all(pan, body);
        else yield* body;
        const spent = self.clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* self.cap.opacity(0, 0.3);
      })(),
    );
  }
}
