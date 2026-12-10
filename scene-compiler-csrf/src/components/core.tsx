// Core of the v4 component library.
//
// Every stage element is a CLASS (constructed imperatively) because the Stage
// needs named regions for per-beat focus moves AND named reveal gates so a
// beat can *reveal new material* (stamp / wipe / peel / count / type) instead
// of re-highlighting what the previous beat already showed.
//
// Contract:
//   * geometry is drawn once, at construction, from the plan's element data;
//   * every revealable group is registered through `gate()` with a region;
//   * groups already revealed before this beat (the plan's `pre` list) are
//     built at opacity 1, later ones at 0 — a per-beat scene therefore shows
//     the accumulated composition without re-animating history;
//   * `applyReveal(id, kind)` runs the one NEW animation for this beat.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { all, easeInOutCubic, easeOutCubic, waitFor } from "@motion-canvas/core";
import type { ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";

export type RevealKind =
  | "reveal" | "wipe" | "stamp" | "peel" | "count" | "type"
  | "pulse" | "snap" | "sweep" | "slide";

export interface Region { x: number; y: number; w: number; h: number }
export interface Frame { x: number; y: number; w: number; h: number }

export interface ElementSpec {
  id: string;
  type: string;
  frame: Frame;
  data: any;
}

interface Gate { node: Node; kind: RevealKind }

export abstract class StageElement extends Node {
  public readonly regions: Record<string, Region> = {};
  public readonly w: number;
  public readonly h: number;
  protected readonly pre: Set<string>;
  private readonly gates = new Map<string, Gate>();
  private readonly counters = new Map<string, { txt: Txt; from: number; to: number; prefix: string; suffix: string }>();
  private readonly typers = new Map<string, { txt: Txt; full: string }>();

  protected constructor(w: number, h: number, pre: string[] = []) {
    super({});
    this.w = w;
    this.h = h;
    this.pre = new Set(pre);
  }

  // ------------------------------------------------------------- registration

  /** Named focus area (no visuals). */
  protected reg(name: string, x: number, y: number, w: number, h: number) {
    this.regions[name] = { x, y, w, h };
  }

  /** Register a revealable visual group. Caller adds the node to the tree. */
  protected gate(name: string, node: Node, x: number, y: number, w: number, h: number, kind: RevealKind = "reveal") {
    this.regions[name] = { x, y, w, h };
    node.opacity(this.pre.has(name) ? 1 : 0);
    this.gates.set(name, { node, kind });
    // a `type` gate writes its text in; find the Txt it owns (directly or as a
    // single child wrapper) so the typhography happens on the real line
    if (kind === "type") {
      const t = node instanceof Txt
        ? node
        : (node.children().find((c) => c instanceof Txt) as Txt | undefined);
      if (t) this.typers.set(name, { txt: t, full: String(t.text()) });
    }
    return node;
  }

  /** Register a numeric counter gate (text is set to `from`). */
  protected counter(name: string, txt: Txt, from: number, to: number, x: number, y: number, w: number, h: number, suffix = "") {
    this.regions[name] = { x, y, w, h };
    txt.text(`${from}${suffix}`);
    this.counters.set(name, { txt, from, to, prefix: "", suffix });
    return txt;
  }

  /** Register a typewriter gate (text is blanked until revealed). */
  protected typer(name: string, txt: Txt, full: string, x: number, y: number, w: number, h: number, kind: RevealKind = "type") {
    this.regions[name] = { x, y, w, h };
    txt.text("");
    this.gates.set(name, { node: txt, kind });
    this.typers.set(name, { txt, full });
    return txt;
  }

  public hasReveal(name: string): boolean {
    return this.gates.has(name) || this.counters.has(name) || name === "element";
  }

  public revealIds(): string[] {
    return [...this.gates.keys(), ...this.counters.keys()];
  }

  /** Registered animation kind for every gate (catalog + resync use). */
  public revealKinds(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of this.gates) out[k] = v.kind;
    for (const k of this.counters.keys()) out[k] = "count";
    return out;
  }

  /** Catalog mode: show every gate at its final state. */
  public revealAll(): void {
    for (const [, g] of this.gates) g.node.opacity(1);
    for (const [, c] of this.counters) c.txt.text(`${c.to}${c.suffix}`);
    for (const [, t] of this.typers) t.txt.text(t.full);
  }

  /** Final text each counter / typer gate settles on (catalog + audit use). */
  public gatePreview(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of this.counters) out[k] = `${v.to}${v.suffix}`;
    for (const [k, v] of this.typers) out[k] = v.full;
    return out;
  }

  // ------------------------------------------------------------------ reveal

  public *applyReveal(name: string, kind?: RevealKind, budget?: number): ThreadGenerator {
    const c = this.counters.get(name);
    if (c) {
      // A quiz countdown gate (`6s`) must tick ONCE PER SECOND across its whole
      // hold — a 16-step 0.64 s sprint finishes the clock while the options are
      // still being read, and the viewer sees "0s" for five silent seconds.
      // `budget` is the beat's remaining span: the countdown must FINISH inside
      // its own beat (a raw 6 s + flourish overshot the 6.0 s hold beat by
      // 0.32 s, which showed up as +0.5 s seam drift on both quiz scenes).
      const timerGate = c.suffix === "s" && c.from >= 3 && c.to === 0;
      if (timerGate) {
        const flourish = 0.32;
        const total = budget && budget > 1 ? budget : c.from + flourish;
        const tick = Math.max(0.25, (total - flourish) / Math.max(1, c.from));
        for (let i = 0; i <= c.from; i++) {
          c.txt.text(`${c.from - i}s`);
          if (i < c.from) yield* waitFor(tick);
        }
        yield* all(c.txt.scale(1.1, 0.12, easeOutCubic), c.txt.scale(1, 0.2, easeOutCubic));
        return;
      }
      const steps = 16;
      // A plain counter sprints 16 ticks at 0.04 s. Every `waitFor` ceils to the
      // 2.5-frame grid (3 frames = 0.05 s), so one sprint costs ~0.8 s plus the
      // 0.18 s flourish. THREE counters staged in one beat therefore cost ~2.4 s
      // and ran 20 frames (0.33 s) past a 3.6 s beat: the frame-exact top-off in
      // stage.tsx can only EXTEND a beat, never shorten it, so that scene ended
      // at 236 frames instead of 216 and the whole project's player duration
      // drifted +20 frames (31702 vs plan 31682) — the class of drift that
      // silently shifted two earlier masters. Same rule as the countdown above:
      // the count must FINISH inside its beat, so when the beat's remaining span
      // (`budget`) is too small for the natural sprint, compress the tick. A beat
      // with room keeps the natural 0.04 s tick — only the tail reveal that would
      // overrun pays.
      const natural = 0.04;
      const fits = budget && budget > 0 ? (budget - 0.45) / steps : natural;
      const per = Math.min(natural, Math.max(1 / 60, fits));
      for (let i = 1; i <= steps; i++) {
        const v = c.from + (c.to - c.from) * (i / steps);
        c.txt.text(`${Math.round(v)}${c.suffix}`);
        yield* waitFor(per);
      }
      c.txt.text(`${c.to}${c.suffix}`);
      yield* all(c.txt.scale(1.07, 0.12, easeOutCubic), c.txt.scale(1, 0.18, easeOutCubic));
      return;
    }
    const g = this.gates.get(name);
    if (!g) return;
    const k = kind ?? g.kind;
    const n = g.node;
    const ty = this.typers.get(name);

    if (k === "type" && ty) {
      n.opacity(1);
      const full = ty.full;
      ty.txt.text("");
      const per = Math.min(0.03, 0.55 / Math.max(1, full.length));
      for (let i = 1; i <= full.length; i++) {
        ty.txt.text(full.slice(0, i));
        yield* waitFor(per);
      }
      return;
    }
    if (k === "wipe") {
      n.opacity(0.9);
      n.scale.x(0.04);
      yield* all(n.opacity(1, 0.1), n.scale.x(1, 0.34, easeOutCubic));
      return;
    }
    if (k === "stamp") {
      n.opacity(0);
      n.scale(1.28);
      n.rotation(-2.5);
      yield* all(
        n.opacity(1, 0.1),
        n.scale(1, 0.22, easeOutCubic),
        n.rotation(0, 0.24, easeOutCubic),
      );
      yield* n.scale(1.02, 0.06);
      yield* n.scale(1, 0.1);
      return;
    }
    if (k === "peel") {
      n.opacity(0.6);
      n.rotation(1.8);
      n.position.y(n.position.y() + 10);
      yield* all(
        n.opacity(1, 0.26, easeOutCubic),
        n.rotation(0, 0.34, easeOutCubic),
        n.position.y(n.position.y() - 10, 0.34, easeOutCubic),
      );
      return;
    }
    if (k === "snap") {
      n.opacity(0);
      n.scale(1.45);
      yield* all(n.opacity(1, 0.07), n.scale(1, 0.18, easeOutCubic));
      return;
    }
    if (k === "sweep") {
      n.opacity(0.2);
      n.position.x(n.position.x() - 26);
      yield* all(n.opacity(1, 0.24, easeOutCubic), n.position.x(n.position.x() + 26, 0.34, easeOutCubic));
      return;
    }
    if (k === "pulse") {
      n.opacity(0.35);
      yield* n.opacity(1, 0.12);
      yield* n.opacity(0.7, 0.12);
      yield* n.opacity(1, 0.14);
      return;
    }
    if (k === "slide") {
      n.opacity(0);
      n.position.x(n.position.x() + 30);
      yield* all(n.opacity(1, 0.2), n.position.x(n.position.x() - 30, 0.32, easeInOutCubic));
      return;
    }
    // reveal
    n.opacity(0);
    n.position.y(n.position.y() + 7);
    yield* all(n.opacity(1, 0.24, easeOutCubic), n.position.y(n.position.y() - 7, 0.3, easeOutCubic));
  }

  // ------------------------------------------------------------------ chrome

  /** Panel frame with icon+title strip and optional right tag. */
  protected chrome(title: string, icon: string, accent: string = C.mint, tag?: string, stripH = 38) {
    const w = this.w;
    const h = this.h;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
        <Rect width={w} height={stripH} y={-h / 2 + stripH / 2} fill={C.raised}>
          <Rect x={-w / 2 + 3} width={6} height={stripH} fill={accent} />
          <Txt
            text={`${icon}  ${title}`}
            x={-w / 2 + 16}
            y={-h / 2 + stripH / 2}
            offsetX={-1}
            fill={accent}
            fontFamily={MONO}
            fontSize={17}
            fontWeight={700}
            letterSpacing={1.2}
          />
        </Rect>
        <Line points={[[-w / 2, -h / 2 + stripH], [w / 2, -h / 2 + stripH]]} stroke={C.rule} lineWidth={1.5} />
      </Rect>,
    );
    if (tag) {
      this.add(
        <Txt text={tag} x={w / 2 - 14} y={-h / 2 + stripH / 2} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={13} />,
      );
    }
    return {
      top: -h / 2 + stripH + 8,
      bottom: h / 2 - 10,
      left: -w / 2 + 16,
      right: w / 2 - 16,
      innerW: w - 32,
    };
  }

  protected rule(y: number) {
    this.add(<Line points={[[-this.w / 2 + 12, y], [this.w / 2 - 12, y]]} stroke={C.rule} lineWidth={1} />);
  }

  protected chip(text: string, x: number, y: number, color: string, size = 15, w?: number) {
    return (
      <Rect x={x} y={y} width={w ?? Math.max(56, text.length * 9 + 26)} height={26} layout alignItems="center" fill={C.raised} stroke={color} lineWidth={1.4}>
        <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={700} />
      </Rect>
    );
  }
}

// ------------------------------------------------------------------ text help

export const fs = (t: string) => (t.length > 64 ? 16 : t.length > 44 ? 18 : 20);
export const chars = (w: number, size: number) => Math.max(8, Math.floor(w / (size * 0.62)));
export const cut = (t: string, n: number) => (t.length <= n ? t : t.slice(0, Math.max(3, n - 1)).trimEnd() + "…");
export const urlSize = (t: string, barW: number) =>
  t.length > 58 ? Math.max(11, Math.floor((barW - 46) / (t.length * 0.6))) : 19;

export const statusColor = (s: string) =>
  /^(2|ALLOW|OK|TRUE|SEEN|200)/i.test(s) ? C.valid
    : /^(3|REDIR|302)/i.test(s) ? C.amber
      : /^(4|5|BLOCK|FAIL|MISS|401|403)/i.test(s) ? C.coral
        : C.muted;

/** Single-line row of key → value with a leading dot. */
export function kvRow(
  k: string,
  v: string,
  x: number,
  y: number,
  w: number,
  color: string = C.mintSoft,
  size = 16,
) {
  return (
    <Node x={x} y={y}>
      <Txt text={k} x={0} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={size} />
      <Txt text={v} x={w} offsetX={1} fill={color} fontFamily={MONO} fontSize={size} />
    </Node>
  );
}

/** Wrapped body text block. */
export function body(
  text: string,
  x: number,
  y: number,
  w: number,
  size = 17,
  color: string = C.mintSoft,
  lh = 24,
) {
  return (
    <Txt
      text={wrapText(text, chars(w, size))}
      x={x}
      y={y}
      offsetX={-1}
      offsetY={-1}
      fill={color}
      fontFamily={MONO}
      fontSize={size}
      lineHeight={lh}
      width={w}
    />
  );
}

export { FA, wrapText };
