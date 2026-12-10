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
import { AllowlistCardEl, DecodeStackEl, DepthProbeEl, DirTreeEl, EncodeTableEl, FilterGateEl, JailCardEl, JoinBoxEl, MarkerCardEl, NormalizerEl, PasswdFileEl, PathWalkEl, PrefixCheckEl, SandboxMapEl, UploadFormEl } from "./traversal";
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
  layout: string;
  context?: string;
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
    case "PathWalk": return new PathWalkEl(d, w, h, pre);
    case "DirTree": return new DirTreeEl(d, w, h, pre);
    case "JoinBox": return new JoinBoxEl(d, w, h, pre);
    case "DecodeStack": return new DecodeStackEl(d, w, h, pre);
    case "Normalizer": return new NormalizerEl(d, w, h, pre);
    case "PrefixCheck": return new PrefixCheckEl(d, w, h, pre);
    case "UploadForm": return new UploadFormEl(d, w, h, pre);
    case "SandboxMap": return new SandboxMapEl(d, w, h, pre);
    case "DepthProbe": return new DepthProbeEl(d, w, h, pre);
    case "MarkerCard": return new MarkerCardEl(d, w, h, pre);
    case "EncodeTable": return new EncodeTableEl(d, w, h, pre);
    case "AllowlistCard": return new AllowlistCardEl(d, w, h, pre);
    case "JailCard": return new JailCardEl(d, w, h, pre);
    case "PasswdFile": return new PasswdFileEl(d, w, h, pre);
    case "FilterGate": return new FilterGateEl(d, w, h, pre);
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
    // reveals already performed, per element: a beat only advances the element
    // it names, so gate names shared across panels (row.N, line.N) cannot leak
    // material onto another panel early.
    const preFor = (id: string) =>
      block.beats.slice(0, k).filter((b) => b.el === id).map((b) => b.reveal);

    const cam = new Node({ scale: 1 });
    const cap = new CaptionRail();
    const visible = new Set(beat.visible && beat.visible.length ? beat.visible : block.elements.map((e) => e.id));
    visible.add(beat.el);

    const isMacro = beat.shot === "macro";
    const els = new Map<string, StageElement>();
    for (const spec of block.elements) {
      const el = makeElement(spec, preFor(spec.id));
      el.position([spec.frame.x, spec.frame.y]);
      el.opacity(
        visible.has(spec.id)
          ? spec.id === beat.el
            ? 1
            : isMacro
              ? 0
              : 0.6
          : 0,
      );
      els.set(spec.id, el);
      cam.add(el);
    }

    const el = els.get(beat.el) ?? [...els.values()][0];
    const reg = el.regions[beat.focus] ?? el.regions[beat.reveal] ?? { x: 0, y: 0, w: el.w - 20, h: el.h - 20 };
    const wx = el.position.x() + reg.x;
    const wy = el.position.y() + reg.y;

    const cue = new Node({ opacity: 0, position: [wx, wy] });
    const glow = new Rect({ width: reg.w, height: reg.h, fill: C.highlight, opacity: 0.055 });
    const border = new Rect({ width: reg.w, height: reg.h, stroke: C.highlight, lineWidth: 2.4 });
    cue.add(glow);
    cue.add(border);

    const shot = SHOTS[beat.shot] ?? SHOTS.wide;
    // macro shots punch in and drift toward the focused panel so a 420px
    // column still reads at phone scale; other panels are cleared (opacity 0)
    // because a sibling dragged past the frame edge reads as a cut label.
    const macro = isMacro;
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
    // that pushed the left column past the frame edge and QA frames read the
    // cut-off label as a fragment at x=0. Clamp the pose so every VISIBLE
    // element stays inside 1920x1080 with a margin and above the caption rail
    // (y≈346).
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
        // edge spills ~60 px of glyph. Fit the content to the safe area first,
        // then clamp the pose.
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

    cap.set(beat.cap);
    cap.opacity(0);

    // The focus cue MUST live inside the camera node: the elements are children
    // of `cam`, so a cue added to the view sits in stage coordinates while the
    // material is scaled/translated by the shot pose — on a 1.16x macro that
    // slid the highlight off its row by 100+ px (user QA: "highlights don't
    // match the words, it's off by a lot"). Same transform, same frame.
    cam.add(cue);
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

    const cueIn = (function* () {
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
    // ~13 s of cumulative drift against a continuous narration track by the
    // end of a 261-scene build. The scene therefore tops itself off against its
    // own thread clock at a whole-frame target: span is quantized to 1/60 s,
    // and the trailing wait is `target - useTime()`, itself a whole number of
    // frames, so the scene ends exactly on its boundary.
    const spanFrames = Math.max(24, Math.round((beat.t1 - beat.t0) * 60));
    const remain = (spanFrames - Math.round(useTime() * 60)) / 60;
    yield* all(
      cueIn,
      el.applyReveal(beat.reveal, beat.kind),
      waitFor(Math.max(1 / 60, remain)),
    );
  });
}
