// Stage — the persistent set for one script block.
//
// The Stage builds every element of the block ONCE from the stage plan,
// positions it in a named slot, and registers the element's focusable regions.
// Beats then call `focus(element, region, transition)`, which:
//   * dims the sibling elements slightly (never below legibility),
//   * scales the focused element a hair,
//   * glides a single amber focus rect onto the target region.
// Material never unmounts between beats: the highlight moves over it.
import { Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { createRef } from "@motion-canvas/core";
import { all, easeInOutCubic, easeOutCubic, linear, waitFor } from "@motion-canvas/core";
import type { ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import {
  ArticleCardEl,
  BrowserScreenEl,
  ChatCardEl,
  ChecklistEl,
  CodePanelEl,
  DanceBandEl,
  ElementType,
  FieldTableEl,
  GraphPanelEl,
  MailCardEl,
  QuizCardEl,
  QuoteBannerEl,
  RuleBannerEl,
  StageElement,
  StatusTableEl,
  TerminalPanelEl,
  TimelineBandEl,
} from "./elements";
import { MetaphorSceneEl } from "./metaphor";

export type Slot =
  | "full" | "wide" | "center" | "left" | "right"
  | "lefttop" | "leftbottom" | "righttop" | "rightbottom"
  | "topband" | "bottomrow"
  | "trio0" | "trio1" | "trio2" | "rail" | "banner"
  | "bannerleft" | "bannerright" | "bottom" | "topline"
  // dense facsimile grids — tile the 1700x610 stage exactly
  | "e00" | "e01" | "e02" | "e03" | "e04" | "e05"
  | "f00" | "f01" | "f02" | "f10" | "f11" | "f12";

const SLOTS: Record<Slot, { x: number; y: number; w: number; h: number }> = {
  full: { x: 0, y: -40, w: 1700, h: 610 },
  wide: { x: 0, y: -50, w: 1700, h: 560 },
  center: { x: 0, y: -40, w: 1240, h: 610 },
  left: { x: -440, y: -30, w: 820, h: 620 },
  right: { x: 440, y: -30, w: 820, h: 620 },
  topband: { x: 0, y: -200, w: 1700, h: 300 },
  bottomrow: { x: 0, y: 118, w: 1700, h: 252 },
  lefttop: { x: -440, y: -195, w: 820, h: 300 },
  leftbottom: { x: -440, y: 140, w: 820, h: 320 },
  righttop: { x: 440, y: -195, w: 820, h: 300 },
  rightbottom: { x: 440, y: 140, w: 820, h: 320 },
  trio0: { x: -570, y: -30, w: 540, h: 620 },
  trio1: { x: 0, y: -30, w: 540, h: 620 },
  trio2: { x: 570, y: -30, w: 540, h: 620 },
  rail: { x: 0, y: -258, w: 1700, h: 180 },
  banner: { x: 0, y: 284, w: 1700, h: 76 },
  bannerleft: { x: -280, y: 284, w: 1120, h: 76 },
  bannerright: { x: 280, y: 284, w: 1120, h: 76 },
  bottom: { x: 0, y: 150, w: 1700, h: 300 },
  topline: { x: 0, y: -318, w: 1700, h: 66 },
  // 2 cards (830x290) over 4 dense panels (830x145)
  e00: { x: -425, y: -175, w: 830, h: 290 },
  e01: { x: 425, y: -175, w: 830, h: 290 },
  e02: { x: -425, y: 48, w: 830, h: 140 },
  e03: { x: 425, y: 48, w: 830, h: 140 },
  e04: { x: -425, y: 194, w: 830, h: 140 },
  e05: { x: 425, y: 194, w: 830, h: 140 },
  // 3 disclosure columns: article card (380) + chain panel (190)
  f00: { x: -560, y: -125, w: 543, h: 380 },
  f01: { x: 0, y: -125, w: 543, h: 380 },
  f02: { x: 560, y: -125, w: 543, h: 380 },
  f10: { x: -560, y: 170, w: 543, h: 190 },
  f11: { x: 0, y: 170, w: 543, h: 190 },
  f12: { x: 560, y: 170, w: 543, h: 190 },
};

export interface ElementSpec {
  id: string;
  type: ElementType;
  slot: Slot;
  data: any;
}

export interface StageSpec {
  elements: ElementSpec[];
}

export type FocusTransition = "glide" | "sweep" | "pulse" | "push" | "cut";

function make(spec: ElementSpec): StageElement {
  const { w, h } = SLOTS[spec.slot];
  const d = spec.data ?? {};
  switch (spec.type) {
    case "MetaphorScene": return new MetaphorSceneEl(d, w, h);
    case "BrowserScreen": return new BrowserScreenEl(d, w, h);
    case "StatusTable": return new StatusTableEl(d, w, h);
    case "TerminalPanel": return new TerminalPanelEl(d, w, h);
    case "ArticleCard": return new ArticleCardEl(d, w, h);
    case "TimelineBand": return new TimelineBandEl(d, w, h);
    case "CodePanel": return new CodePanelEl(d, w, h);
    case "FieldTable": return new FieldTableEl(d, w, h);
    case "ChatCard": return new ChatCardEl(d, w, h);
    case "MailCard": return new MailCardEl(d, w, h);
    case "GraphPanel": return new GraphPanelEl(d, w, h);
    case "QuoteBanner": return new QuoteBannerEl(d, w, h);
    case "DanceBand": return new DanceBandEl(d, w, h);
    case "Checklist": return new ChecklistEl(d, w, h);
    case "QuizCard": return new QuizCardEl(d, w, h);
    case "RuleBanner": return new RuleBannerEl(d, w, h);
    default: throw new Error(`unknown element type ${(spec as any).type}`);
  }
}

class FocusCue extends Node {
  public readonly glow = createRef<Rect>();
  public readonly border = createRef<Rect>();

  public constructor() {
    super({ opacity: 0 });
    this.add(
      <>
        <Rect ref={this.glow} width={100} height={40} fill={C.highlight} opacity={0.055} />
        <Rect ref={this.border} width={100} height={40} stroke={C.highlight} lineWidth={2.2} />
      </>,
    );
  }

  public *glideTo(
    x: number,
    y: number,
    w: number,
    h: number,
    trans: FocusTransition,
    dur = 0.4,
  ): ThreadGenerator {
    const glow = this.glow();
    const border = this.border();
    if (trans === "cut") {
      this.position([x, y]);
      glow.width(w, 0.01);
      glow.height(h, 0.01);
      border.width(w, 0.01);
      border.height(h, 0.01);
      yield* all(this.opacity(1, 0.06), border.lineWidth(3.6, 0.06));
      yield* border.lineWidth(2.2, 0.22);
      return;
    }
    if (trans === "sweep") {
      this.position([x - w / 2 + 6, y]);
      border.width(6, 0.01);
      glow.width(6, 0.01);
      glow.height(h, 0.01);
      border.height(h, 0.01);
      yield* all(
        this.opacity(1, 0.08),
        border.width(w, dur, easeOutCubic),
        glow.width(w, dur, easeOutCubic),
        this.position.x(x, dur, easeOutCubic),
      );
      return;
    }
    if (trans === "pulse") {
      this.position([x, y]);
      glow.width(w, 0.2, easeOutCubic);
      glow.height(h, 0.2, easeOutCubic);
      border.width(w, 0.2, easeOutCubic);
      border.height(h, 0.2, easeOutCubic);
      this.scale(1.03);
      yield* all(
        this.opacity(1, 0.1),
        this.scale(1, 0.34, easeOutCubic),
        border.lineWidth(3.4, 0.1),
      );
      return;
    }
    if (trans === "push") {
      yield* all(
        this.opacity(1, 0.1),
        this.position([x, y], dur, easeInOutCubic),
        glow.width(w, dur, easeInOutCubic),
        glow.height(h, dur, easeInOutCubic),
        border.width(w, dur, easeInOutCubic),
        border.height(h, dur, easeInOutCubic),
      );
      return;
    }
    // glide
    yield* all(
      this.opacity(1, 0.12),
      this.position([x, y], dur, easeInOutCubic),
      glow.width(w, dur, easeInOutCubic),
      glow.height(h, dur, easeInOutCubic),
      border.width(w, dur, easeInOutCubic),
      border.height(h, dur, easeInOutCubic),
      border.lineWidth(2.2, dur * 0.5),
    );
  }
}

export class Stage extends Node {
  public readonly els = new Map<string, StageElement>();
  public readonly cue = new FocusCue();
  public readonly trail = new Node({});
  private trailCount = 0;
  private entered = false;
  private current?: StageElement;
  public missing: string[] = [];

  public constructor(spec: StageSpec) {
    super({});
    for (const es of spec.elements) {
      try {
        const el = make(es);
        const s = SLOTS[es.slot];
        el.position([s.x, s.y]);
        el.opacity(0);
        this.els.set(es.id, el);
        this.add(el);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("STAGE_ELEMENT_FAIL", es.id, es.type, e);
      }
    }
    this.add(this.trail);
    this.add(this.cue);
  }

  /** A beat leaves a numbered tag behind: annotations accumulate, they don't fade. */
  private markTrail(x: number, y: number, w: number, h: number) {
    const n = ++this.trailCount;
    const tag = new Node({ opacity: 0 });
    tag.add(
      <>
        <Rect x={x - w / 2 + 2} y={y - h / 2 + 2} width={20} height={15} fill={C.highlight} opacity={0.14} />
        <Txt
          text={String(n).padStart(2, "0")}
          x={x - w / 2 + 12}
          y={y - h / 2 + 9}
          fill={C.highlight}
          fontFamily={MONO}
          fontSize={9}
          opacity={0.85}
        />
        <Line
          points={[[x - w / 2, y - h / 2 + 18], [x - w / 2, y - h / 2 + 34]]}
          stroke={C.highlight}
          lineWidth={1.4}
          opacity={0.45}
        />
      </>,
    );
    this.trail.add(tag);
    tag.opacity(0.62, 0.28);
  }

  /** Every text string currently in the stage subtree (captions excluded). */
  public dumpText(): string[] {
    const out: string[] = [];
    const walk = (n: any) => {
      if (typeof n.text === "function") out.push(String(n.text()));
      for (const c of n.children()) walk(c);
    };
    walk(this);
    return out;
  }

  public debug(): any {
    const first: any = [...this.els.values()][0];
    return {
      stageChildren: this.children().length,
      elements: this.els.size,
      firstKids: first ? first.children().length : 0,
      firstKidKinds: first ? first.children().map((c: any) => c.constructor.name) : [],
      dupTexts: (() => {
        const arr = this.dumpText();
        return { total: arr.length, unique: new Set(arr).size };
      })(),
    };
  }

  public has(id: string): boolean {
    return this.els.has(id);
  }

  /** Regions known for an element (used by the emitter's schema check). */
  public regionsOf(id: string): string[] {
    const el = this.els.get(id);
    return el ? Object.keys(el.regions) : [];
  }

  public *reveal(dur = 0.4): ThreadGenerator {
    if (this.entered) return;
    this.entered = true;
    const fades: ThreadGenerator[] = [];
    let i = 0;
    for (const el of this.els.values()) {
      if (typeof (el as any).enterAll === "function") {
        fades.push((el as any).enterAll(dur));
      } else {
        fades.push(el.opacity(1, dur, easeOutCubic));
        el.position.y(el.position.y() + 14);
        fades.push(el.position.y(el.position.y() - 14, dur + i * 0.02, easeOutCubic));
      }
      i += 1;
    }
    yield* all(...fades);
  }

  /**
   * Move the highlight to `target` inside element `id`. Elements persist;
   * only opacity/emphasis and the single focus cue change.
   */
  public *focus(
    id: string,
    target: string,
    trans: FocusTransition = "glide",
    act?: string | null,
  ): ThreadGenerator {
    const el = this.els.get(id) ?? [...this.els.values()][0];
    if (!el) return;
    if (!this.entered) {
      yield* this.reveal(0.4);
    }
    const reg = el.regions[target];
    if (!reg && target !== "element") {
      this.missing.push(`${id}:${target}`);
    }
    const r = reg ?? { x: 0, y: 0, w: el.w - 12, h: el.h - 12 };
    const x = el.position.x() + r.x;
    const y = el.position.y() + r.y;
    const others = [...this.els.values()].filter((e) => e !== el);

    const dims: ThreadGenerator[] = [];
    if (others.length) {
      for (const other of others) {
        dims.push(other.opacity(0.82, 0.3));
        dims.push(other.scale(1, 0.3));
      }
      dims.push(el.opacity(1, 0.2));
      dims.push(el.scale(1.006, 0.3, easeOutCubic));
    }
    if (trans === "push") {
      const dir = r.x >= 0 ? -1 : 1;
      const nudge = (function* (): ThreadGenerator {
        const x0 = el.position.x();
        yield* el.position.x(x0 + dir * 10, 0.18, easeOutCubic);
        yield* el.position.x(x0, 0.34, easeOutCubic);
      })();
      dims.push(nudge);
    }
    const action = act && typeof (el as any).play === "function"
      ? (el as any).play(act, target.startsWith("actor.") ? target.slice(6) : undefined)
      : null;
    this.current = el;
    this.markTrail(x, y, r.w, r.h);
    yield* all(
      this.cue.glideTo(x, y, r.w, r.h, trans),
      ...dims,
      ...(action ? [action] : []),
    );
  }
}
