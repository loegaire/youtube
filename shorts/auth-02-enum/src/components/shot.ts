// Per-shot ledger: every shot body consumes exactly (D[id] - 0.6); the wrapper
// adds the two 0.3 s caption fades, so scene duration === sum(D).
// The body reads elapsed time from the shot clock (`T()`), never a manual
// tween ledger — tween durations undercount when all() blocks run longer.
import type { Node } from "@motion-canvas/2d";
import { all, linear, waitFor, type Signal, type ThreadGenerator } from "@motion-canvas/core";
import { cueSplit, type CaptionRail } from "./house";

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
    self.cap.setCue("");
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
        yield* all(body, self.captionTrack(id, d));
        const spent = self.clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* self.cap.opacity(0, 0.3);
      })(),
    );
  }

  /**
   * Advance the caption rail one 4-8 word cue at a time across the shot's VO
   * span, in parallel with the body, aligned to the shot clock so body overruns
   * do not desynchronise narration and captions.
   */
  private *captionTrack(id: string, d: number): ThreadGenerator {
    const text = this.CAPS[id] ?? "";
    if (!text.trim()) return;
    const cues = cueSplit(text);
    const totalWords = cues.reduce((n, c) => n + c.split(" ").length, 0) || 1;
    const span = Math.max(d - 0.9, 0.6);
    let at = 0.3;
    for (const cue of cues) {
      const words = Math.max(1, cue.split(" ").length);
      const dur = Math.max(0.45, (span * words) / totalWords);
      const now = this.clock();
      if (at > now) yield* waitFor(at - now);
      this.cap.setCue(cue);
      at += dur;
      yield* waitFor(dur);
    }
  }
}
