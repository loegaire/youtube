// Stage v4 — the per-beat scene engine.
//
// One scene file per BEAT. A scene restages its block's material with every
// reveal up to (but not including) this beat already applied, frames it with a
// distinct camera shot, performs exactly ONE new reveal (stamp / wipe / peel /
// count / type / snap / sweep / slide) and lands the focus frame on it.
// Nothing is re-shown: each beat adds information to the composition.
import { Rect } from "@motion-canvas/2d";
import { makeScene2D } from "@motion-canvas/2d";
import { all, easeOutCubic, useTime, waitFor } from "@motion-canvas/core";
import { Node } from "@motion-canvas/2d";
import { C } from "../theme";
import { StageElement, type ElementSpec, type RevealKind } from "./core";
import { BrowserExchangeEl, BrowserPageEl, CookieJarEl, FragmentViewerEl, HeaderInspectorEl, HttpHistoryEl, ProbeTableEl, ProxyTimelineEl, RedirectChainEl, RequestEditorEl, ResponsePanelEl, StatusTableEl, UrlInspectorEl } from "./http";
import { ClaimTableEl, ConsentSheetEl, GateSimulatorEl, JwtInspectorEl, ScopeMatrixEl, SessionTableEl, TokenCardEl, TokenJourneyEl } from "./identity";
import { ArticleCardEl, LabCardEl, ResearchQuoteEl, SourceRailEl, TimelineBandEl, VendorNoticeEl } from "./disclosure";
import { AnnotationLayerEl, AttackCardEl, CounterBoardEl, CsrfFrameEl, DiffPanelEl, DnsZoneEl, EvidenceTableEl, ImpactMeterEl, KillChainEl, PayloadEditorEl, PeelCardEl, StampCardEl, VerdictCardEl } from "./attack";
import { ChecklistEl, CodePanelEl, QuizCardEl, RuleBannerEl, StepLadderEl, TerminalPanelEl } from "./editorial";
import { ActorGraphEl, DanceBandEl, FlowLanesEl, GateSceneEl, KeyringSceneEl, LockBenchEl, RouteSceneEl, SignoffBoardEl } from "./diagram";
import { DualLaneEl, CartStoreEl, RepeaterTabsEl, PacketRaceEl, LedgerBoardEl, SubstateTimelineEl, AtomicBenchEl, TurnstileEl, KioskPairEl, SqlTraceEl } from "./race";
import { Backdrop, CaptionRail } from "./house";

export type Shot = "wide" | "push-l" | "push-r" | "macro" | "top" | "bottom" | "drift";

export interface BeatSpec {
  id: string;
  t0: number;
  t1: number;
  cap: string;
  el: string;
  reveal: string;
  focus: string;
  trans: "glide" | "sweep" | "pulse" | "push" | "cut";
  kind: RevealKind;
  shot: Shot;
  visible?: string[];
  /** Element that owns the focus gate when the words name another visible
   *  element's material (defaults to `el`). */
  focusEl?: string;
  /** Every gate this beat stages, in order (staggered ~0.34 s apart). The
   *  first one is the primary reveal (`reveal`) the cue normally frames. */
  reveals?: [string, RevealKind][];
  /** Further objects shown on this beat (PACE allows 2-3 visible elements). */
  extra?: { el: string; reveals: [string, RevealKind][] }[];
}

export interface BlockSpec {
  idx: number;
  part: number;
  zone: string;
  name: string;
  layout: string;
  context?: string;
  elements: ElementSpec[];
  beats: BeatSpec[];
}

export function makeElement(spec: ElementSpec, pre: string[]): StageElement {
  const { w, h } = spec.frame;
  const d = spec.data ?? {};
  try {
  switch (spec.type) {
    case "BrowserPage": return new BrowserPageEl(d, w, h, pre);
    case "BrowserExchange": return new BrowserExchangeEl(d, w, h, pre);
    case "RequestEditor": return new RequestEditorEl(d, w, h, pre);
    case "ResponsePanel": return new ResponsePanelEl(d, w, h, pre);
    case "HttpHistory": return new HttpHistoryEl(d, w, h, pre);
    case "ProxyTimeline": return new ProxyTimelineEl(d, w, h, pre);
    case "HeaderInspector": return new HeaderInspectorEl(d, w, h, pre);
    case "RedirectChain": return new RedirectChainEl(d, w, h, pre);
    case "UrlInspector": return new UrlInspectorEl(d, w, h, pre);
    case "FragmentViewer": return new FragmentViewerEl(d, w, h, pre);
    case "CookieJar": return new CookieJarEl(d, w, h, pre);
    case "StatusTable": return new StatusTableEl(d, w, h, pre);
    case "ProbeTable": return new ProbeTableEl(d, w, h, pre);
    case "TokenCard": return new TokenCardEl(d, w, h, pre);
    case "TokenJourney": return new TokenJourneyEl(d, w, h, pre);
    case "JwtInspector": return new JwtInspectorEl(d, w, h, pre);
    case "ClaimTable": return new ClaimTableEl(d, w, h, pre);
    case "ScopeMatrix": return new ScopeMatrixEl(d, w, h, pre);
    case "ConsentSheet": return new ConsentSheetEl(d, w, h, pre);
    case "SessionTable": return new SessionTableEl(d, w, h, pre);
    case "GateSimulator": return new GateSimulatorEl(d, w, h, pre);
    case "ArticleCard": return new ArticleCardEl(d, w, h, pre);
    case "LabCard": return new LabCardEl(d, w, h, pre);
       case "ResearchQuote": return new ResearchQuoteEl(d, w, h, pre);
    case "TimelineBand": return new TimelineBandEl(d, w, h, pre);
    case "SourceRail": return new SourceRailEl(d, w, h, pre);
    case "VendorNotice": return new VendorNoticeEl(d, w, h, pre);
          case "AttackCard": return new AttackCardEl(d, w, h, pre);
    case "KillChain": return new KillChainEl(d, w, h, pre);
    case "DiffPanel": return new DiffPanelEl(d, w, h, pre);
    case "PayloadEditor": return new PayloadEditorEl(d, w, h, pre);
    case "EvidenceTable": return new EvidenceTableEl(d, w, h, pre);
    case "DnsZone": return new DnsZoneEl(d, w, h, pre);
    case "CsrfFrame": return new CsrfFrameEl(d, w, h, pre);
    case "ImpactMeter": return new ImpactMeterEl(d, w, h, pre);
    case "AnnotationLayer": return new AnnotationLayerEl(d, w, h, pre);
    case "CounterBoard": return new CounterBoardEl(d, w, h, pre);
    case "StampCard": return new StampCardEl(d, w, h, pre);
    case "PeelCard": return new PeelCardEl(d, w, h, pre);
    case "VerdictCard": return new VerdictCardEl(d, w, h, pre);
    case "Checklist": return new ChecklistEl(d, w, h, pre);
    case "QuizCard": return new QuizCardEl(d, w, h, pre);
    case "RuleBanner": return new RuleBannerEl(d, w, h, pre);
    case "CodePanel": return new CodePanelEl(d, w, h, pre);
    case "TerminalPanel": return new TerminalPanelEl(d, w, h, pre);
       case "StepLadder": return new StepLadderEl(d, w, h, pre);
    case "DanceBand": return new DanceBandEl(d, w, h, pre);
    case "FlowLanes": return new FlowLanesEl(d, w, h, pre);
    case "KeyringScene": return new KeyringSceneEl(d, w, h, pre);
    case "GateScene": return new GateSceneEl(d, w, h, pre);
    case "RouteScene": return new RouteSceneEl(d, w, h, pre);
    case "LockBench": return new LockBenchEl(d, w, h, pre);
    case "SignoffBoard": return new SignoffBoardEl(d, w, h, pre);
    case "ActorGraph": return new ActorGraphEl(d, w, h, pre);
    case "DualLane": return new DualLaneEl(d, w, h, pre);
    case "CartStore": return new CartStoreEl(d, w, h, pre);
    case "RepeaterTabs": return new RepeaterTabsEl(d, w, h, pre);
    case "PacketRace": return new PacketRaceEl(d, w, h, pre);
    case "LedgerBoard": return new LedgerBoardEl(d, w, h, pre);
    case "SubstateTimeline": return new SubstateTimelineEl(d, w, h, pre);
    case "AtomicBench": return new AtomicBenchEl(d, w, h, pre);
    case "Turnstile": return new TurnstileEl(d, w, h, pre);
    case "KioskPair": return new KioskPairEl(d, w, h, pre);
    case "SqlTrace": return new SqlTraceEl(d, w, h, pre);
    default: throw new Error(`unknown element type ${spec.type}`);
  }
  } catch (err) {
    console.error("makeElement failed", spec.type, err);
    throw err;
  }
}

/** PACE MANDATE: unfocused staged objects are dimmed context, not competitors. */
export const CONTEXT_INK = 0.55;

const SHOTS: Record<Shot, { scale: number; dx: number; dy: number }> = {
  wide: { scale: 1.0, dx: 0, dy: 0 },
  "push-l": { scale: 1.045, dx: -26, dy: 4 },
  "push-r": { scale: 1.045, dx: 26, dy: 4 },
  macro: { scale: 1.07, dx: 0, dy: 8 },
  top: { scale: 1.03, dx: 0, dy: -22 },
  bottom: { scale: 1.03, dx: 0, dy: 26 },
  drift: { scale: 1.025, dx: 14, dy: -8 },
};

function spec_positionX(els: Map<string, StageElement>, id: string): number {
  return els.get(id)?.position.x() ?? 0;
}
function spec_positionY(els: Map<string, StageElement>, id: string): number {
  return els.get(id)?.position.y() ?? 0;
}

/** Build one beat-scene generator from a block + beat index. */
export function makeBeatScene(block: BlockSpec, k: number, total: number, series: string) {
  return makeScene2D(function* (view) {
    const catalog = k < 0;
    const beat: BeatSpec = catalog
      ? {
          id: "cat", t0: 0, t1: 1, cap: "", el: block.elements[0].id,
          reveal: "element", focus: "element", trans: "glide",
          kind: "reveal", shot: "wide",
        }
      : block.beats[k];
    const cam = new Node({ scale: 1 });
    const cap = new CaptionRail();
    const visible = new Set(beat.visible && beat.visible.length ? beat.visible : block.elements.map((e) => e.id));
    visible.add(beat.el);
    for (const ex of beat.extra ?? []) visible.add(ex.el);
    // gate plan per element: the gates this beat animates (primary + extras)
    const planFor = new Map<string, [string, RevealKind][]>();
    planFor.set(beat.el, (beat.reveals && beat.reveals.length
      ? beat.reveals
      : [[beat.reveal, beat.kind]]) as [string, RevealKind][]);
    for (const ex of beat.extra ?? []) planFor.set(ex.el, ex.reveals);
    const already = new Set<string>();
    if (!catalog) for (let i = 0; i < k; i++) {
      for (const pg of block.beats[i].reveals ?? [[block.beats[i].reveal, block.beats[i].kind as RevealKind]]) {
        already.add(`${block.beats[i].el}:${pg[0]}`);
      }
      for (const ex of block.beats[i].extra ?? []) {
        for (const pg of ex.reveals) already.add(`${ex.el}:${pg[0]}`);
      }
    }

    const els = new Map<string, StageElement>();
    for (const spec of block.elements) {
      // Per-element pre-reveal set: gate names are only unique WITHIN a panel,
      // so a global list would pre-show element B's "title" because element A
      // revealed its own "title" earlier — every panel must restore only the
      // gates IT has already shown.
      const ownPre: string[] = [];
      if (!catalog) {
        for (let i = 0; i < k; i++) {
          const pb0 = block.beats[i];
          if (pb0.el === spec.id) {
            for (const pg of pb0.reveals ?? [[pb0.reveal, pb0.kind as RevealKind]]) ownPre.push(pg[0]);
          }
          for (const ex of pb0.extra ?? []) {
            if (ex.el === spec.id) for (const pg of ex.reveals) ownPre.push(pg[0]);
          }
        }
      }
      const el = makeElement(spec, ownPre);
      el.position([spec.frame.x, spec.frame.y]);
      // a macro shot punches in 1.16x onto ONE panel; siblings left at 0.6
      // were dragged past the frame edge ("MARCH 2023" cut at x=0), so the
      // hard-zoom follows the house rule and clears them for the zoom.
      const isMacro = beat.shot === "macro";
      // PACE: ONE focus object at full ink; the other staged objects sit at 55 %
      // context ink (dimmed) so they read as context, never as competitors.
      el.opacity(
        visible.has(spec.id)
          ? spec.id === beat.el || spec.id === (beat.focusEl ?? beat.el)
            ? 1
            : isMacro
              ? 0
              : CONTEXT_INK
          : 0,
      );
      els.set(spec.id, el);
      cam.add(el);
      if (catalog) el.revealAll();
    }

    const el = els.get(beat.el) ?? [...els.values()][0];
    // The cue may frame material on a DIFFERENT visible element when the words
    // spoken in this beat name it (focusEl, assigned from word timestamps): the
    // reveal keeps adding new material on `el`, the highlight follows the
    // sentence. Without focusEl the cue frames the beat's own reveal/focus.
    const cueEl = beat.focusEl ? els.get(beat.focusEl) ?? el : el;
    const reg = cueEl.regions[beat.focus] ?? cueEl.regions[beat.reveal] ?? { x: 0, y: 0, w: cueEl.w - 20, h: cueEl.h - 20 };
    const wx = cueEl.position.x() + reg.x;
    const wy = cueEl.position.y() + reg.y;

    const cue = new Node({ opacity: 0, position: [wx, wy] });
    // Inflate the cue clear of the glyphs: drawn on the measured text rect the
    // border stroke sits on the first/last character (the TYPO3 title's T was
    // half-covered, which also broke OCR of the focused line).
    const cueW = reg.w + 20;
    const cueH = reg.h + 16;
    const glow = new Rect({ width: cueW, height: cueH, fill: C.highlight, opacity: 0.055 });
    const border = new Rect({ width: cueW, height: cueH, stroke: C.highlight, lineWidth: 2.4 });
    cue.add(glow);
    cue.add(border);
    // The cue lives INSIDE the camera so it tracks the element through every
    // push/drift/macro pose. Parented to the view (pre-2026-12-08 build) it
    // stayed at rest coordinates while the camera scaled/panned the content,
    // so the highlight box drifted off the thing it was meant to frame.
    cam.add(cue);

    const shot = SHOTS[beat.shot] ?? SHOTS.wide;
    // macro shots punch in and drift toward the focused panel so a 420px
    // column still reads at phone scale; other panels are hidden anyway.
    const macro = beat.shot === "macro";
    let scale = macro ? 1.16 : shot.scale;
    // pull the focused panel halfway to centre (screen = e*scale + pos)
    const px0 = macro
      ? Math.max(-320, Math.min(320, -spec_positionX(els, beat.el) * scale * 0.45))
      : shot.dx;
    const py0 = macro
      ? Math.max(-200, Math.min(200, -spec_positionY(els, beat.el) * scale * 0.45))
      : shot.dy;
    // CLAMP THE CAMERA TO THE FRAME. A push/drift pose shifts the whole
    // composition by dx/dy; on a full-width block (elements reaching x=±870)
    // that pushed the left column past the frame edge — QA frames showed
    // "MARCH 2023" and "OAuth provider" cut at x=0. Clamp the pose so every
    // VISIBLE element stays inside 1920x1080 with a margin and above the
    // caption rail (y≈346).
    let { x: px, y: py } = { x: px0, y: py0 };
    if (!macro) {
      const MARGIN_X = 120;
      const TOP = -520;
      const BOTTOM = 330;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const spec of block.elements) {
        if (!visible.has(spec.id)) continue;
        minX = Math.min(minX, spec.frame.x - spec.frame.w / 2);
        maxX = Math.max(maxX, spec.frame.x + spec.frame.w / 2);
        minY = Math.min(minY, spec.frame.y - spec.frame.h / 2);
        maxY = Math.max(maxY, spec.frame.y + spec.frame.h / 2);
      }
      if (Number.isFinite(minX)) {
        // edge labels are centred on their node, so a card flush with the frame
        // edge spills ~60 px of glyph (the "OAuth provider" cut at x=4 on a
        // 1740 px route band). Fit the content to the safe area first, then
        // clamp the pose.
        const avail = 1920 - 2 * MARGIN_X;
        if ((maxX - minX) * scale > avail) scale = avail / (maxX - minX);
        const loX = -960 + MARGIN_X - minX * scale;
        const hiX = 960 - MARGIN_X - maxX * scale;
        px = loX <= hiX ? Math.max(loX, Math.min(hiX, px)) : (loX + hiX) / 2;
        const loY = TOP - minY * scale;
        const hiY = BOTTOM - maxY * scale;
        py = loY <= hiY ? Math.max(loY, Math.min(hiY, py)) : (loY + hiY) / 2;
      }
    }
    cam.scale(scale);
    cam.position([px, py]);
    cam.opacity(0.4);

    // Focus-sync audit hook: when the probe page sets __FOCUS_PROBE__, record
    // the exact stage-space rect of this beat's cue plus the camera pose that
    // maps it to the 1920x1080 frame. Zero cost on the render path.
    if (typeof window !== "undefined" && (window as any).__FOCUS_PROBE__) {
      const elems = ((window as any).__FOCUS_ELEMS__ ??= {});
      for (const spec of block.elements) {
        const key = `${block.idx}:${spec.id}`;
        if (elems[key]) continue;
        const node = els.get(spec.id);
        elems[key] = node
          ? { regions: node.regions, frame: spec.frame, type: spec.type,
              preview: node.gatePreview(), gates: node.revealIds(), kinds: node.revealKinds() }
          : null;
      }
      const rects = ((window as any).__FOCUS_RECTS__ ??= {});
      rects[`${block.idx}:${k}`] = {
        el: beat.el, focus: beat.focus, reveal: beat.reveal,
        reg, elPos: [spec_positionX(els, beat.el), spec_positionY(els, beat.el)],
        scale, cam: [px, py], shot: beat.shot,
      };
    }

    cap.set(beat.cap);
    cap.opacity(0);

    view.add(
      <>
        <Backdrop
          tag={`PART ${block.part} · ${block.zone}`}
          index={`${String(k + 1).padStart(2, "0")}/${block.beats.length}  ·  BLOCK ${String(block.idx).padStart(2, "0")}/${total}`}
          series={series}
          context={block.context ?? ""}
        />
        {cam}
        {cap}
      </>,
    );

    yield* all(cam.opacity(1, 0.2, easeOutCubic), cap.opacity(1, 0.22, easeOutCubic), waitFor(0.16));

    const cueIn = catalog ? (function* () {})() : (function* () {
      if (beat.trans === "sweep") {
        border.width(8);
        glow.width(8);
        yield* all(
          cue.opacity(1, 0.08),
          border.width(reg.w, 0.3, easeOutCubic),
          glow.width(reg.w, 0.3, easeOutCubic),
        );
        return;
      }
      if (beat.trans === "pulse") {
        cue.scale(1.035);
        yield* all(cue.opacity(1, 0.1), cue.scale(1, 0.24, easeOutCubic));
        return;
      }
      cue.scale(1.012);
      yield* all(cue.opacity(1, 0.12), cue.scale(1, 0.22, easeOutCubic), border.lineWidth(3.6, 0.08));
      yield* border.lineWidth(2.4, 0.18);
    })();

    // FRAME-EXACT PACING. Every yield inside the generator ceils to the frame
    // grid, so a scene built from `waitFor(span - 0.16)` lands a few frames
    // past its beat span — 3.1 frames per scene measured over 224 scenes, i.e.
    // 11.6 s of cumulative drift against a continuous narration track by
    // minute nine. The scene therefore tops itself off against its own thread
    // clock at a whole-frame target: span is quantized to 1/60 s, and the
    // trailing wait is `target - useTime()`, which is itself a whole number of
    // frames, so the scene ends exactly on its boundary.
    const spanFrames = Math.max(24, Math.round((beat.t1 - beat.t0) * 60));
    const span = spanFrames / 60;
    // PACE: a beat's reveals run as a SEQUENTIAL stagger (one object settles,
    // then the next starts ~0.34 s later), never a parallel burst; the beat's
    // remaining time is an animation-finish HOLD where nothing moves — that is
    // the "reveal completes and HOLDS" rule, not a gap in the narration.
    const staged: [string, RevealKind][] = [];
    const stagedGateNode = new Map<number, StageElement>();
    // the cue may frame a context element (focusEl): reveal THAT element's
    // gates first so the highlight has its material on screen early in the
    // beat, even when the beat's own object is still typing in.
    const order: [string, [string, RevealKind][]][] = [];
    if (beat.focusEl && beat.focusEl !== beat.el && planFor.has(beat.focusEl)) {
      order.push([beat.focusEl, planFor.get(beat.focusEl)!]);
    }
    for (const entry of planFor) {
      if (!order.some(([eid]) => eid === entry[0])) order.push(entry);
    }
    for (const [eid, gates] of order) {
      const node = els.get(eid);
      if (!node) continue;
      for (const [g, kd] of gates) {
        if (already.has(`${eid}:${g}`)) continue;
        staged.push([g, kd]);
        stagedGateNode.set(staged.length - 1, node);
      }
    }
    const stagger = (function* () {
      // The FIRST reveal starts at the beat's first frame (only the amber cue
      // animates in parallel) — waiting for cueIn first pushed every reveal
      // ~0.3 s late and let 4-gate beats overrun their span.
      let t0 = useTime();
      for (let i = 0; i < staged.length; i++) {
        const node = stagedGateNode.get(i)!;
        if (i > 0) {
          const next = Math.min(t0 + 0.34, span - 0.5);
          if (next - useTime() >= 1 / 60) yield* waitFor(next - useTime());
        }
        // never let a long reveal (a 6 s countdown, a long typewriter) run the
        // beat past its own span: clamp the reveal start, not the beat.
        if (useTime() > span - 0.35) break;
        // give a counter (quiz countdown) the beat's remaining span so it
        // finishes INSIDE the hold instead of overrunning it
        yield* node.applyReveal(staged[i][0], staged[i][1], Math.max(0.5, span - useTime()));
        t0 = useTime();
      }
    })();
    // aim 2 frames SHORT of the target: every child of the all() below ceils its
    // own end to the frame grid, so landing exactly on the target overshoots by
    // 1-2 frames per scene. The top-off after the block fills the rest exactly.
    const remain = Math.max(1 / 60, (spanFrames - 2 - Math.round(useTime() * 60)) / 60);
    yield* all(cueIn, stagger, waitFor(remain));
    // FRAME-EXACT TOP-OFF: snap to the whole-frame target; a beat that ALREADY
    // overran is left alone (shortening is impossible), keeping the error bounded.
    const left = (spanFrames - Math.round(useTime() * 60)) / 60;
    if (left >= 1 / 60) yield* waitFor(left);
  });
}
