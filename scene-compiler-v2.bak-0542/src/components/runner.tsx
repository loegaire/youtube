// Beat runner v2 — beats are highlight moves over a persistent stage.
//
// Each generated `shot(id, (ctx) => { ctx.focus(el, target, trans); })` call
// names WHICH region of the staged material the beat looks at; the runner
// drives the focus cue there and holds for exactly D[id]. Nothing is mounted
// or unmounted per beat, so the block's material stays on stage the whole time.
import { all, waitFor, type ThreadGenerator } from "@motion-canvas/core";
import type { CaptionRail } from "./house";
import type { FocusTransition, Stage } from "./stage";

export interface BeatCtx {
  focus(el: string, target: string, trans?: FocusTransition, act?: string | null): void;
}

export interface FocusMove {
  el: string;
  target: string;
  trans: FocusTransition;
  act?: string | null;
}

export class BeatRunner {
  public constructor(
    private readonly stage: Stage,
    private readonly cap: CaptionRail,
    private readonly D: Record<string, number>,
    private readonly CAPS: Record<string, string>,
  ) {}

  public *shot(id: string, body: (ctx: BeatCtx) => void): ThreadGenerator {
    const d = this.D[id] ?? 2.2;
    let move: FocusMove | undefined;
    body({
      focus: (el, target, trans, act) => {
        move = { el, target, trans: trans ?? "glide", act: act ?? null };
      },
    });
    const mv = move;
    this.cap.set(this.CAPS[id] ?? "");
    this.cap.opacity(1);
    yield* all(
      waitFor(d),
      mv ? this.stage.focus(mv.el, mv.target, mv.trans, mv.act) : this.stage.reveal(0.4),
    );
  }
}
