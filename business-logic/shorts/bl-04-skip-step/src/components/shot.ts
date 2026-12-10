// Per-shot ledger with vertical camera work (Shorts template v2).
// Every shot body consumes exactly (D[id] - 0.6); the wrapper adds the two
// 0.3 s caption fades. The camera pans between beats on the crop wrapper.
import type { Node } from "@motion-canvas/2d";
import {
  all,
  easeInOutCubic,
  linear,
  waitFor,
  type Signal,
  type ThreadGenerator,
} from "@motion-canvas/core";
import type { CaptionRail } from "./house";

/** [fraction-of-shot, focus-x, focus-y, scale?] in master scene coords. */
export type PanKey = [number, number, number, number?];
export type PanScript = PanKey[];

const CONTENT_Y = -250; // vertical content band centre

export class ShotRunner {
  private lastWorlds: Node[] = [];

  public constructor(
    private readonly cap: CaptionRail,
    private readonly clock: Signal<number, number, void>,
    private readonly D: Record<string, number>,
    private readonly CAPS: Record<string, string>,
    private readonly cam?: Node,
    private readonly scale = 1,
    private readonly PANS: Record<string, PanScript> = {},
  ) {}

  private *poseTo(x: number, y: number, s: number, dur: number) {
    if (!this.cam) return;
    if (dur <= 0.001) {
      this.cam.scale(s);
      this.cam.position([-s * x, CONTENT_Y - s * y]);
      return;
    }
    yield* all(
      this.cam.scale(s, dur, easeInOutCubic),
      this.cam.position.x(-s * x, dur, easeInOutCubic),
      this.cam.position.y(CONTENT_Y - s * y, dur, easeInOutCubic),
    );
  }

  /** direct children bboxes of the world (full-frame flashes dropped) */
  private worldClusters(world: Node) {
    try {
      const boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
      for (const child of world.children()) {
        if (child.opacity() < 0.02) continue;
        const corners = child.cacheBBox().transformCorners(child.localToParent());
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        for (const p of corners) {
          x0 = Math.min(x0, p.x);
          y0 = Math.min(y0, p.y);
          x1 = Math.max(x1, p.x);
          y1 = Math.max(y1, p.y);
        }
        if (!isFinite(x0) || x1 - x0 < 4 || y1 - y0 < 4) continue;
        if (x1 - x0 > 1700 && y1 - y0 > 900) continue; // full-frame flash
        boxes.push({ x0, y0, x1, y1 });
      }
      boxes.sort((a, b) => a.x0 - b.x0);
      const maxW = 1080 / this.scale;
      const groups: { x0: number; y0: number; x1: number; y1: number }[] = [];
      for (const b of boxes) {
        const last = groups[groups.length - 1];
        const unionW = last
          ? Math.max(last.x1, b.x1) - Math.min(last.x0, b.x0)
          : Infinity;
        if (last && b.x0 - last.x1 < 150 && unionW <= maxW) {
          last.x1 = Math.max(last.x1, b.x1);
          last.x0 = Math.min(last.x0, b.x0);
          last.y0 = Math.min(last.y0, b.y0);
          last.y1 = Math.max(last.y1, b.y1);
        } else {
          groups.push({ ...b });
        }
      }
      return groups;
    } catch {
      return [];
    }
  }

  private autoPan(world: Node | undefined, d: number): PanScript {
    const s = this.scale;
    const groups = world ? this.worldClusters(world) : [];
    if (!groups.length) return [[0, 0, 0]];
    const half = 540 / s;
    const M = 24; // keep edges INSIDE the frame, never on its edge
    const poses: [number, number][] = [];
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi];
      const cy = (g.y0 + g.y1) / 2;
      // keep neighbours out of the frame: window must not cross their edges
      const lo = gi > 0 ? groups[gi - 1].x1 + half + M : -Infinity;
      const hi = gi < groups.length - 1 ? groups[gi + 1].x0 - half - M : Infinity;
      const clamp = (x: number) => (lo > hi ? x : Math.min(Math.max(x, lo), hi));
      if (g.x1 - g.x0 <= 2 * half - 2 * M) {
        poses.push([clamp((g.x0 + g.x1) / 2), cy]);
      } else {
        poses.push([clamp(g.x0 + half - M), cy], [clamp(g.x1 - half + M), cy]);
      }
    }
    const n = poses.length;
    if (n === 1) return [[0, poses[0][0], poses[0][1]]];
    const step = 1 / n;
    const trans = Math.min(0.38 / Math.max(d, 1), step * 0.45);
    const keys: PanScript = [[0, poses[0][0], poses[0][1]]];
    for (let i = 1; i < n; i++) {
      keys.push([i * step - trans, poses[i - 1][0], poses[i - 1][1]]);
      keys.push([i * step, poses[i][0], poses[i][1]]);
    }
    keys.push([1, poses[n - 1][0], poses[n - 1][1]]);
    return keys;
  }

  private *panThread(id: string, d: number, world?: Node) {
    if (!this.cam) return;
    try {
      const gs = world ? this.worldClusters(world) : [];
      if (gs.length) {
        // eslint-disable-next-line no-console
        console.log(
          `SHOTGEO ${id} ` +
            gs.map((g) => `${Math.round(g.x0)}..${Math.round(g.x1)}@y${Math.round((g.y0 + g.y1) / 2)}`).join(" "),
        );
      }
    } catch {
      /* geometry probe only */
    }
    const keys = this.PANS[id] ?? this.autoPan(world, d);
    const span = Math.max(0.4, d - 0.3);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const s = key[3] ?? this.scale;
      if (i === 0) {
        yield* this.poseTo(key[1], key[2], s, 0);
      } else {
        const prev = keys[i - 1];
        const dur = Math.max(0, (key[0] - prev[0]) * span);
        yield* this.poseTo(key[1], key[2], s, dur);
      }
    }
  }

  public *run(id: string, body: ThreadGenerator, world?: Node) {
    const self = this;
    const d = self.D[id];
    self.cap.set(self.CAPS[id] ?? "");
    self.cap.opacity(0);
    self.clock(0);
    yield* all(
      self.clock(d, d, linear),
      self.panThread(id, d, world),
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
    /** wait until `f` x budget of the body has elapsed */
    at: (f: number) => waitFor(Math.max(0, budget * f - T())),
    /** fill any time still left in the body budget */
    end: () => waitFor(Math.max(0, budget - T())),
  };
}
