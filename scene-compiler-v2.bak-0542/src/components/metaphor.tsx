// MetaphorScene — one dedicated kinetic composition per script concept.
//
// The stage plan names a layout, a set of actors (tokens, keys, gates, padlocks,
// envelopes, cards, counters, stamps, probes…) and links between them. Each
// actor is a real object on a 1700x610 bench; beats move the highlight onto an
// actor and optionally fire a small eased action (`act`): a token travels, a
// gate lifts, a padlock snaps, a stamp lands, an envelope slides, a check is
// punched.
//
// Stage text is ONLY the actor labels/lines, which the authoring layer takes
// verbatim from the script's VISUAL line. No narration is rendered here.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { all, easeInOutCubic, easeOutCubic, waitFor } from "@motion-canvas/core";
import type { ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";
import { StageElement } from "./elements";

const TONE: Record<string, string> = {
  mint: C.mint, amber: C.amber, coral: C.coral, muted: C.muted,
  ink: C.ink, soft: C.mintSoft, dim: C.dim,
};

const toneOf = (a: any) => TONE[a.tone] ?? C.mint;

/** chars that fit in `w` px at `size` px, conservative for JetBrains Mono. */
const chars = (w: number, size: number) => Math.max(6, Math.floor(w / (size * 0.64)));

interface Built {
  node: Node;
  data: any;
  label?: Txt;
  alt?: string;
  check?: Txt;
  bar?: Rect;
  flash?: Rect;
  home: [number, number];
  travelled?: boolean;
}

export class MetaphorSceneEl extends StageElement {
  public readonly kind = "MetaphorScene" as const;
  private readonly built = new Map<string, Built>();

  public constructor(data: any, w: number, h: number) {
    super(w, h);
    this.add(this.linkLayer(data));
    for (const a of data.actors ?? []) {
      const b = this.buildActor(a);
      b.node.position([a.x, a.y]);
      b.node.opacity(0);
      this.built.set(a.id, b);
      this.add(b.node);
      this.region(`actor.${a.id}`, a.x, a.y, a.w, a.h);
    }
    this.region("scene", 0, 0, w - 12, h - 12);
  }

  // ------------------------------------------------------------------ links
  private linkLayer(data: any): Node {
    const layer = new Node({});
    const byId = new Map<string, any>();
    for (const a of data.actors ?? []) byId.set(a.id, a);
    for (const l of data.links ?? []) {
      const a = byId.get(l.from);
      const b = byId.get(l.to);
      if (!a || !b) continue;
      const color = TONE[l.tone] ?? C.muted;
      layer.add(
        <Line
          points={[[a.x, a.y], [b.x, b.y]]}
          stroke={color}
          lineWidth={2}
          opacity={0.5}
          endArrow
          arrowSize={12}
          lineDash={l.dashed ? [10, 8] : undefined}
        />,
      );
      if (l.label) {
        layer.add(
          <Txt
            text={String(l.label)}
            x={(a.x + b.x) / 2}
            y={(a.y + b.y) / 2 - 14}
            fill={color}
            fontFamily={MONO}
            fontSize={14}
            opacity={0.9}
          />,
        );
      }
    }
    return layer;
  }

  // ----------------------------------------------------------------- actors
  private buildActor(a: any): Built {
    const n = new Node({});
    const color = toneOf(a);
    const w = a.w;
    const h = a.h;
    const b: Built = { node: n, data: a, home: [a.x, a.y] };

    switch (a.kind) {
      case "card":
      case "badge": {
        n.add(<Rect width={w} height={h} fill={C.panel} stroke={color} lineWidth={2} clip />);
        n.add(<Rect x={-w / 2 + 4} width={7} height={h - 8} fill={color} />);
        let y = -h / 2 + 16;
        if (a.title) {
          const s = wrapText(String(a.title), chars(w - 42, 20));
          const t = (
            <Txt
              text={s}
              x={-w / 2 + 20}
              y={y}
              offsetX={-1}
              offsetY={-1}
              fill={C.ink}
              fontFamily={MONO}
              fontSize={20}
              fontWeight={800}
              lineHeight={25}
              width={w - 42}
            />
          );
          n.add(t);
          if (!b.label) b.label = t as Txt;
          y += s.split("\n").length * 25 + 8;
        }
        for (const ln of a.lines ?? []) {
          n.add(
            <Txt
              text={wrapText(String(ln), chars(w - 42, 16))}
              x={-w / 2 + 20}
              y={y}
              offsetX={-1}
              offsetY={-1}
              fill={color}
              fontFamily={MONO}
              fontSize={16}
              lineHeight={21}
              width={w - 42}
            />,
          );
          y += wrapText(String(ln), chars(w - 42, 16)).split("\n").length * 21 + 4;
        }
        if (a.kind === "badge") {
          n.add(<Circle x={w / 2 - 30} y={-h / 2 + 30} size={17} stroke={color} lineWidth={2} />);
          n.add(<Txt text={FA.check} x={w / 2 - 30} y={-h / 2 + 30} fill={color} fontFamily={MONO} fontSize={14} />);
        }
        break;
      }
      case "browser": {
        n.add(<Rect width={w} height={h} fill={C.panel} stroke={color} lineWidth={2} clip />);
        n.add(<Rect width={w} height={36} y={-h / 2 + 18} fill={C.raised} />);
        n.add(<Circle x={-w / 2 + 18} y={-h / 2 + 18} size={5} fill={C.coral} />);
        n.add(<Circle x={-w / 2 + 34} y={-h / 2 + 18} size={5} fill={C.amber} />);
        n.add(<Circle x={-w / 2 + 50} y={-h / 2 + 18} size={5} fill={C.mint} />);
        n.add(
          <Rect x={8} y={-h / 2 + 18} width={w - 90} height={24} fill={C.canvas} stroke={C.rule} lineWidth={1.2}>
            <Txt text={a.url ?? ""} x={-(w - 90) / 2 + 10} offsetX={-1} fill={C.ink}
                 fontFamily={MONO} fontSize={Math.min(18, Math.max(12, h / 16))} />
          </Rect>,
        );
        let y = -h / 2 + 48;
        if (a.title) {
          const s = wrapText(String(a.title), chars(w - 30, 19));
          n.add(
            <Txt text={s} x={-w / 2 + 16} y={y} offsetX={-1} offsetY={-1}
                 fill={color} fontFamily={MONO} fontSize={19} fontWeight={800}
                 lineHeight={24} width={w - 30} />,
          );
          y += s.split("\n").length * 24 + 8;
        }
        for (const ln of a.lines ?? []) {
          n.add(
            <Txt text={String(ln)} x={-w / 2 + 18} y={y} offsetX={-1} offsetY={-1}
                 fill={C.mintSoft} fontFamily={MONO} fontSize={16} lineHeight={21}
                 width={w - 32} />,
          );
          y += 22;
        }
        break;
      }
      case "token": {
        n.add(<Rect width={w} height={h} fill={C.raised} stroke={color} lineWidth={3} radius={4} />);
        n.add(<Rect x={-w / 2 + 6} width={12} height={h - 10} fill={color} />);
        if (a.clamp) {
          n.add(<Rect x={w / 2 - 20} width={10} height={h - 6} fill={C.dim} />);
          n.add(<Rect x={w / 2 - 20} y={-h / 2 + 26} width={26} height={10} fill={C.dim} />);
        }
        const lt = (
          <Txt text={String(a.label ?? "")} x={-w / 2 + 28} y={a.sub ? -12 : 0}
               offsetX={-1} fill={C.ink} fontFamily={MONO}
               fontSize={Math.min(24, Math.max(14, w / 14))} fontWeight={800} width={w - 64} />
        );
        n.add(lt);
        b.label = lt as Txt;
        if (a.alt) b.alt = String(a.alt);
        if (a.sub) {
          n.add(<Txt text={wrapText(String(a.sub), chars(w - 64, 14))}
                     x={-w / 2 + 28} y={10} offsetX={-1} offsetY={-1}
                     fill={color} fontFamily={MONO} fontSize={14} lineHeight={17}
                     width={w - 64} />);
        }
        b.flash = new Rect({ width: w, height: h, fill: C.coral, opacity: 0 }) as Rect;
        n.add(b.flash);
        break;
      }
      case "gate": {
        n.add(<Rect x={-w / 2 + 10} y={0} width={10} height={h} fill={C.rule} />);
        n.add(<Rect x={w / 2 - 10} y={0} width={10} height={h} fill={C.rule} />);
        b.bar = new Rect({
          width: w - 22, height: 12, y: -h / 2 + 18,
          fill: color, opacity: 0.9,
        }) as Rect;
        n.add(b.bar);
        n.add(
          <Txt text={wrapText(String(a.label ?? ""), chars(w - 26, 16))}
               x={-w / 2 + 18} y={-4} offsetX={-1} offsetY={-1}
               fill={C.ink} fontFamily={MONO} fontSize={16} fontWeight={700}
               lineHeight={20} width={w - 30} />,
        );
        if (a.sub) {
          n.add(<Txt text={wrapText(String(a.sub), chars(w - 26, 13))}
                     x={-w / 2 + 18} y={h / 2 - 30} offsetX={-1} offsetY={-1}
                     fill={color} fontFamily={MONO} fontSize={13} width={w - 30} />);
        }
        break;
      }
      case "lock": {
        n.add(<Txt text={FA.lock} y={-10} fill={color} fontFamily={MONO} fontSize={Math.min(48, h * 0.5)} />);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 10, 14))} y={h / 2 - 18}
                   offsetY={1} fill={C.ink} fontFamily={MONO} fontSize={14}
                   fontWeight={700} width={w} lineHeight={17} />);
        if (a.sub) {
          n.add(<Txt text={String(a.sub)} y={h / 2 + 1} offsetY={1} fill={color}
                     fontFamily={MONO} fontSize={12} />);
        }
        break;
      }
      case "envelope": {
        n.add(<Rect width={w} height={h} fill={C.panel} stroke={color} lineWidth={2.4} />);
        n.add(<Line points={[[-w / 2, -h / 2], [0, 6], [w / 2, -h / 2]]} stroke={color} lineWidth={2} />);
        n.add(<Rect x={w / 2 - 30} y={-h / 2 + 22} width={40} height={30} fill={C.canvas} stroke={color} lineWidth={1.6} />);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 20, 14))} y={h / 2 - 20}
                   offsetY={1} fill={C.ink} fontFamily={MONO} fontSize={14} width={w - 16} />);
        break;
      }
      case "key": {
        n.add(<Txt text={FA.key} x={-w / 2 + 30} fill={color} fontFamily={MONO} fontSize={Math.min(70, h * 0.55)} />);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 90, 20))} x={-w / 2 + 80}
                   y={a.sub ? -14 : 0} offsetX={-1} offsetY={-1} fill={C.ink}
                   fontFamily={MONO} fontSize={20} fontWeight={800} width={w - 96} />);
        if (a.sub) {
          n.add(<Txt text={String(a.sub)} x={-w / 2 + 80} y={16} offsetX={-1} offsetY={-1}
                     fill={color} fontFamily={MONO} fontSize={15} width={w - 96} />);
        }
        break;
      }
      case "node": {
        n.add(<Rect width={w} height={h} fill={C.raised} stroke={color} lineWidth={2} radius={3} />);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 20, 16))}
                   x={-w / 2 + 12} y={a.sub ? -8 : 0} offsetX={-1} offsetY={-1}
                   fill={C.ink} fontFamily={MONO} fontSize={16} fontWeight={700} width={w - 24} />);
        if (a.sub) {
          n.add(<Txt text={String(a.sub)} x={-w / 2 + 12} y={14} offsetX={-1} offsetY={-1}
                     fill={color} fontFamily={MONO} fontSize={12} width={w - 24} />);
        }
        break;
      }
      case "counter": {
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 10, 21))} fill={color}
                   fontFamily={MONO} fontSize={21} fontWeight={800} width={w} lineHeight={25} />);
        break;
      }
      case "stamp": {
        n.add(<Rect width={w} height={h} fill="none" stroke={color} lineWidth={3} rotation={(a.rotate ?? -5)} />);
        n.add(<Txt text={String(a.label ?? "")} rotation={(a.rotate ?? -5)} fill={color}
                   fontFamily={MONO} fontSize={Math.min(24, Math.max(13, h * 0.42))}
                   fontWeight={800} letterSpacing={1.2} />);
        break;
      }
      case "tag": {
        n.add(<Rect width={w} height={h} fill={C.raised} stroke={color} lineWidth={1.6} radius={3} />);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 14, 14))} fill={color}
                   fontFamily={MONO} fontSize={14} fontWeight={700} width={w - 14} />);
        break;
      }
      case "check": {
        n.add(<Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={1.6} />);
        n.add(<Rect x={-w / 2 + 26} width={34} height={34} fill={C.canvas} stroke={color} lineWidth={2} />);
        b.check = new Txt({
          text: FA.check, x: -w / 2 + 26, fill: color, fontFamily: MONO,
          fontSize: 20, fontWeight: 800, opacity: a.state === "done" ? 1 : 0,
        }) as Txt;
        n.add(b.check);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 100, 18))}
                   x={-w / 2 + 62} offsetX={-1} offsetY={-1} fill={C.ink}
                   fontFamily={MONO} fontSize={18} lineHeight={24} width={w - 84} />);
        break;
      }
      case "probe": {
        n.add(<Txt text={FA.magnifier} x={-w / 2 + 18} fill={color} fontFamily={MONO} fontSize={26} />);
        n.add(<Txt text={String(a.label ?? "")} x={-w / 2 + 42} offsetX={-1} fill={color}
                   fontFamily={MONO} fontSize={15} fontWeight={700} />);
        break;
      }
      case "cloud": {
        n.add(<Rect width={w} height={h} fill={C.panel} stroke={color} lineWidth={2} radius={10} />);
        n.add(<Txt text={FA.cloud} y={-10} fill={color} fontFamily={MONO} fontSize={Math.min(42, h * 0.4)} />);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 16, 14))} y={h / 2 - 16}
                   offsetY={1} fill={C.ink} fontFamily={MONO} fontSize={14}
                   fontWeight={700} width={w - 12} />);
        break;
      }
      case "log": {
        n.add(<Rect width={w} height={h} fill={C.canvas} stroke={color} lineWidth={1.8} />);
        n.add(<Txt text={String(a.title ?? "")} x={-w / 2 + 12} y={-h / 2 + 10} offsetX={-1}
                   offsetY={-1} fill={color} fontFamily={MONO} fontSize={15} fontWeight={800} />);
        let y = -h / 2 + 34;
        for (const ln of a.lines ?? []) {
          n.add(<Txt text={String(ln)} x={-w / 2 + 12} y={y} offsetX={-1} offsetY={-1}
                     fill={C.mintSoft} fontFamily={MONO} fontSize={14} width={w - 20} />);
          y += 19;
        }
        break;
      }
      case "banner": {
        n.add(<Rect width={w} height={h} fill="#151A12" stroke={color} lineWidth={2} />);
        n.add(<Rect x={-w / 2 + 3} width={7} height={h} fill={color} />);
        n.add(<Txt text={wrapText(String(a.label ?? ""), chars(w - 40, 16))}
                   x={-w / 2 + 22} offsetX={-1} offsetY={-1} fill={C.ink}
                   fontFamily={MONO} fontSize={16} lineHeight={20} width={w - 34} />);
        break;
      }
      default: {
        n.add(<Rect width={w} height={h} fill={C.panel} stroke={color} lineWidth={2} />);
        n.add(<Txt text={String(a.label ?? "")} fill={C.ink} fontFamily={MONO} fontSize={16} />);
      }
    }
    return b;
  }

  // --------------------------------------------------------------- entrance
  public *enterAll(dur = 0.4): ThreadGenerator {
    const gens: ThreadGenerator[] = [];
    let i = 0;
    for (const b of this.built.values()) {
      const delay = i * 0.045;
      const y0 = b.home[1] + 16;
      b.node.position([b.home[0], y0]);
      gens.push((function* () {
        yield* waitFor(delay);
        yield* all(
          b.node.opacity(1, dur * 0.8, easeOutCubic),
          b.node.position([b.home[0], b.home[1]], dur, easeOutCubic),
        );
      })());
      i += 1;
    }
    yield* all(...gens);
  }

  // ----------------------------------------------------------------- actions
  /** Small eased action fired by a beat. `target` is the actor id. */
  public *play(act: string, target?: string): ThreadGenerator {
    const b = target ? this.built.get(target) : undefined;
    if (!b) return;
    const n = b.node;
    const a = b.data;
    switch (act) {
      case "slide": {
        n.position([a.x - 70, a.y]);
        n.opacity(0.35);
        yield* all(n.position([a.x, a.y], 0.5, easeOutCubic), n.opacity(1, 0.35));
        return;
      }
      case "pulse": {
        yield* n.scale(1.06, 0.18, easeOutCubic);
        yield* n.scale(1, 0.3, easeOutCubic);
        return;
      }
      case "swap": {
        if (!b.alt || !b.label) {
          yield* n.scale(1.05, 0.16, easeOutCubic);
          yield* n.scale(1, 0.26, easeOutCubic);
          return;
        }
        yield* n.scale.x(0.02, 0.18, easeInOutCubic);
        b.label.text(b.alt);
        yield* n.scale.x(1, 0.26, easeOutCubic);
        return;
      }
      case "clamp": {
        for (let k = 0; k < 3; k++) {
          yield* n.rotation(k % 2 ? 1.6 : -1.6, 0.07);
        }
        yield* n.rotation(0, 0.12);
        if (b.flash) {
          yield* b.flash.opacity(0.28, 0.08);
          yield* b.flash.opacity(0, 0.3);
        }
        return;
      }
      case "reject": {
        for (let k = 0; k < 4; k++) {
          yield* n.rotation(k % 2 ? 2.4 : -2.4, 0.06);
        }
        yield* n.rotation(0, 0.14);
        if (b.bar) yield* b.bar.opacity(0.35, 0.2);
        return;
      }
      case "stamp": {
        const rot = a.rotate ?? 0;
        n.opacity(0);
        n.scale(1.6);
        n.rotation(rot - 8);
        yield* all(
          n.opacity(1, 0.16),
          n.scale(1, 0.34, easeOutCubic),
          n.rotation(rot, 0.34, easeOutCubic),
        );
        return;
      }
      case "snap": {
        n.scale(1.35);
        yield* n.scale(1, 0.3, easeOutCubic);
        if (b.flash) {
          yield* b.flash.opacity(0.22, 0.06);
          yield* b.flash.opacity(0, 0.26);
        }
        return;
      }
      case "open": {
        if (!b.bar) return;
        yield* all(
          b.bar.position.y(-a.h / 2 - 26, 0.4, easeOutCubic),
          b.bar.opacity(0.45, 0.4),
        );
        return;
      }
      case "travel": {
        const dx = 120;
        const tx = b.travelled ? a.x : a.x + dx;
        b.travelled = !b.travelled;
        yield* n.position([tx, a.y], 0.6, easeInOutCubic);
        return;
      }
      case "count": {
        n.scale(1.14);
        yield* n.scale(1, 0.34, easeOutCubic);
        yield* n.scale(1.08, 0.16, easeOutCubic);
        yield* n.scale(1, 0.26, easeOutCubic);
        return;
      }
      case "check": {
        if (b.check) {
          yield* b.check.opacity(1, 0.18);
          yield* b.check.scale(1.18, 0.12, easeOutCubic);
          yield* b.check.scale(1, 0.2, easeOutCubic);
        }
        yield* n.scale(1.01, 0.16);
        yield* n.scale(1, 0.2);
        return;
      }
      default:
        return;
    }
  }
}
