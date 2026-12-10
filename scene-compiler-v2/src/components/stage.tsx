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
import { ChecklistEl, CodePanelEl, PremiseCardEl, QuizCardEl, RuleBannerEl, StepLadderEl, TerminalPanelEl, TitleCardEl } from "./editorial";
import { ActorGraphEl, DanceBandEl, FlowLanesEl, GateSceneEl, KeyringSceneEl, LockBenchEl, RouteSceneEl, SignoffBoardEl } from "./diagram";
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
}

export interface BlockSpec {
  idx: number;
  part: number;
  zone: string;
  name: string;
  chapter: string;
  context?: string;
  layout: string;
  elements: ElementSpec[];
  beats: BeatSpec[];
}

export function makeElement(spec: ElementSpec, pre: string[]): StageElement {
  const { w, h } = spec.frame;
  const d = spec.data ?? {};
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
    case "TitleCard": return new TitleCardEl(d, w, h, pre);
    case "PremiseCard": return new PremiseCardEl(d, w, h, pre);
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
    default: throw new Error(`unknown element type ${spec.type}`);
  }
}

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
    const beat = block.beats[k];
    const pre: string[] = [];
    for (let i = 0; i < k; i++) pre.push(block.beats[i].reveal);

    const cam = new Node({ scale: 1 });
    const cap = new CaptionRail();
    const visible = new Set(beat.visible && beat.visible.length ? beat.visible : block.elements.map((e) => e.id));
    visible.add(beat.el);
    // A quiz is ONE board (PACE: one focus at a time): only the quiz card is on
    // screen while the question/timer/answer run; other panels join afterwards.
    const quizIds = block.elements.filter((e) => e.type === "QuizCard").map((e) => e.id);
    if (quizIds.length) {
      if (quizIds.includes(beat.el)) {
        visible.clear();
        visible.add(beat.el);
      } else {
        for (const id of [...visible]) if (!quizIds.includes(id)) visible.delete(id);
        visible.add(beat.el);
      }
    }

    // A8/A9 render-time assertion. A visible QuizCard must render ALL options at
    // the question beat; only the `answer` gate (revealed after the 6 s timer)
    // may mark the correct row. Force every option into the pre-list, then prove
    // the constructed element registered each of them.
    for (const spec of block.elements) {
      if (spec.type !== "QuizCard" || !visible.has(spec.id)) continue;
      const opts: string[] = (spec.data?.options ?? []).map((_: string, i: number) => `option.${i}`);
      for (const o of opts) if (!pre.includes(o)) pre.push(o);
      if (k === 0) {
        const seq = block.beats.map((b) => (b.el === spec.id ? b.reveal : null));
        const at = (gate: string) => seq.indexOf(gate);
        if (at("answer") >= 0 && at("timer") >= 0 && at("timer") > at("answer")) {
          throw new Error(`QuizCard ${spec.id}: correct answer reveals before the timer`);
        }
      }
    }

    const els = new Map<string, StageElement>();
    for (const spec of block.elements) {
      const el = makeElement(spec, pre);
      if (spec.type === "QuizCard" && visible.has(spec.id)) {
        const opts: string[] = (spec.data?.options ?? []).map((_: string, i: number) => `option.${i}`);
        const missing = opts.filter((o) => !el.revealIds().includes(o));
        if (missing.length) throw new Error(`QuizCard ${spec.id}: options not registered: ${missing.join(",")}`);
      }
      el.position([spec.frame.x, spec.frame.y]);
      // PACE: one focus object at a time — the focused panel is primary, the
      // context panels sit at 45% ink. B3: an element whose first gate has not
      // been revealed yet is NOT drawn at all — no empty-panel flashes at block
      // open, just the one filled element the beaten plan holds.
      const isMacro = beat.shot === "macro";
      const hasInk = spec.id === beat.el || el.revealIds().some((g) => pre.includes(g));
      el.opacity(
        visible.has(spec.id)
          ? spec.id === beat.el
            ? 1
            : isMacro || !hasInk
              ? 0
              : 0.45
          : 0,
      );
      els.set(spec.id, el);
      cam.add(el);
    }

    const el = els.get(beat.el) ?? [...els.values()][0];
    // Regions are hand-registered per component; gateBox() is unusable at
    // construction time (text layout is not measured yet), so keep the
    // registered region — the focus audit reports which boxes miss.
    const reg = el.regions[beat.focus] ?? el.regions[beat.reveal]
      ?? { x: 0, y: 0, w: el.w - 20, h: el.h - 20 };
    // DEBUG (region audit): publish where the cue lands and what the gate node
    // itself measures, so the geometry pass can be checked against real layout.
    try {
      const gb = el.gateBox(beat.focus ?? beat.reveal ?? "");
      (globalThis as any).__focus = {
        el: beat.el, gate: beat.focus, reveal: beat.reveal, reg,
        gateBox: gb, pos: [el.position.x(), el.position.y()], size: [el.w, el.h],
      };
    } catch { /* debug only */ }
    const wx = el.position.x() + reg.x;
    const wy = el.position.y() + reg.y;
    const rw = reg.w;
    const rh = reg.h;

    const cue = new Node({ opacity: 0, position: [wx, wy] });
    const glow = new Rect({ width: rw, height: rh, fill: C.highlight, opacity: 0.055 });
    const border = new Rect({ width: rw, height: rh, stroke: C.highlight, lineWidth: 2.4 });
    cue.add(glow);
    cue.add(border);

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

    // The focus frame lives in view space while `cam` transforms the staged
    // elements: place it where the element's region ACTUALLY lands on screen
    // (scale/position applied) and size it to the transformed region, or every
    // push/macro beat highlights empty space next to the thing it means.
    const cueScale = scale;
    glow.width(rw * cueScale);
    glow.height(rh * cueScale);
    border.width(rw * cueScale);
    border.height(rh * cueScale);
    cue.position([wx * cueScale + px, wy * cueScale + py]);

    cap.set(beat.cap || "");
    cap.opacity(0);

    view.add(
      <>
        <Backdrop
          chapter={block.chapter}
          context={block.context ?? ""}
          blockNo={block.idx}
          totalBlocks={total}
          series={series}
        />
        {cam}
        {cue}
        {cap}
      </>,
    );

    yield* all(cam.opacity(1, 0.2, easeOutCubic), beat.cap ? cap.opacity(1, 0.22, easeOutCubic) : waitFor(0.01), waitFor(0.16));

    const cueIn = (function* () {
      if (beat.trans === "sweep") {
        border.width(8);
        glow.width(8);
        yield* all(
          cue.opacity(1, 0.08),
          border.width(rw * cueScale, 0.3, easeOutCubic),
          glow.width(rw * cueScale, 0.3, easeOutCubic),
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
    const remain = (spanFrames - Math.round(useTime() * 60)) / 60;
    yield* all(
      cueIn,
      el.applyReveal(beat.reveal, beat.kind),
      waitFor(Math.max(1 / 60, remain)),
    );
  });
}
