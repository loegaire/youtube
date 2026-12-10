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
    // a counter already revealed by an earlier beat renders at its END value:
    // parking it at `from` in every later scene showed "6s" next to a revealed
    // answer (and "0M" beside "300M").
    txt.text(this.pre.has(name) ? `${to}${suffix}` : `${from}${suffix}`);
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

  /** On-screen box of a revealed group, in element-local coordinates.
   *  Components register their `regions` by hand and several pass a left edge
   *  where a centre is expected, so the focus frame drifts off the content.
   *  Deriving the box from the gate node's own cached bbox hugs the pixels. */
  public gateBox(name: string): { x: number; y: number; w: number; h: number } | null {
    const node = this.gates.get(name)?.node ?? this.counters.get(name)?.txt;
    if (!node) return null;
    const b = node.cacheBBox();
    const w = Math.abs(b.width);
    const h = Math.abs(b.height);
    if (!(w > 1) || !(h > 1)) return null;
    return {
      x: node.position.x() + b.x + b.width / 2,
      y: node.position.y() + b.y + b.height / 2,
      w,
      h,
    };
  }

  public revealIds(): string[] {
    return [...this.gates.keys(), ...this.counters.keys()];
  }

  // ------------------------------------------------------------------ reveal

  public *applyReveal(name: string, kind?: RevealKind): ThreadGenerator {
    const c = this.counters.get(name);
    if (c) {
      const steps = 16;
      for (let i = 1; i <= steps; i++) {
        const v = c.from + (c.to - c.from) * (i / steps);
        c.txt.text(`${Math.round(v)}${c.suffix}`);
        yield* waitFor(0.04);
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
  protected chrome(title: string, icon: string, accent: string = C.mint, tag?: string, stripH = 38, titleSize = 22) {
    const w = this.w;
    const h = this.h;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
        <Rect width={w} height={stripH} y={-h / 2 + stripH / 2} fill={C.raised}>
          <Rect x={-w / 2 + 3} width={6} height={stripH} fill={accent} />
          <Txt
            text={`${icon}  ${title}`}
            x={-w / 2 + 16}
            offsetX={-1}
            fill={accent}
            fontFamily={MONO}
            fontSize={titleSize}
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
