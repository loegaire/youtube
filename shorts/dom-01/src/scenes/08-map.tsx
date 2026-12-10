// Scene 08 — CLOSING MENTAL MODEL. One summary canvas: the four modules from
// earlier scenes light up in narration order, arrows connect them into a single
// diagram, hold, then cut to black.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  FAX,
  MONO,
  SummaryModule,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "32": 18.566666666666666 };

const CAPS: Record<string, string> = {
  "32": "The DOM lets client-side code change the page directly. Every DOM-based vulnerability is untrusted input reaching a dangerous sink. Read the live tree, check the exact string at the sink, match the context, and validate URLs by origin.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE WHOLE VIDEO IN ONE MAP" index="08" series="DOM EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  let lastWorlds: Node[] = [];
  function* shot(id: string, body: ThreadGenerator, world?: Node) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    clock(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        // caption fade-in and the previous shot's world fade run in parallel
        const fades: ThreadGenerator[] = [];
        if (CAPS[id]) fades.push(cap.opacity(1, 0.3));
        for (const w of lastWorlds) {
          if (w !== world) fades.push(w.opacity(0, 0.4));
        }
        lastWorlds = world ? [world] : [];
        if (fades.length) yield* all(...fades);
        yield* body;
        // body must fit D - 1.0 (0.3 caption in + 0.4 world fade + 0.3 caption out)
        const spent = clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // ---------------- shot 32: the map ------------------------------------------
  const w32 = createRef<Node>();
  const mapTitle = createRef<Txt>();
  const modules = createRef<Node>();
  const arrows = createRef<Node>();
  const black = createRef<Rect>();

  stage().add(
    <Node ref={w32} opacity={0}>
      <Txt
        ref={mapTitle}
        text={"ONE MAP — DOM-BASED VULNERABILITIES"}
        fill={C.ink}
        fontFamily={MONO}
        fontSize={44}
        fontWeight={800}
        y={-330}
        letterSpacing={3}
        opacity={0}
      />
      <Node ref={modules} y={10}>
        <SummaryModule icon={FAX.branch} title={"LIVE DOM TREE"} sub={"why it exists — HTML parsed into objects"} color={C.mint} x={-720} w={380} h={280} />
        <SummaryModule icon={FA.arrowRight} title={"SOURCE · FLOW · SINK"} sub={"how it breaks — untrusted input hits a sink"} color={C.amber} x={-240} w={380} h={280} />
        <SummaryModule icon={FAX.magnifier} title={"LIVE TREE · VALUE · CONTEXT"} sub={"how to test — tree, value, context"} color={C.mintSoft} x={240} w={380} h={280} />
        <SummaryModule icon={FA.shieldHalved} title={"SAFE SINKS · STRICT ORIGIN"} sub={"how to verify — safe sinks, origin checks"} color={C.coral} x={720} w={380} h={280} />
      </Node>
      <Node ref={arrows} y={10} opacity={0}>
        <Line points={[[-520, 0], [-440, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={14} />
        <Line points={[[-40, 0], [40, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={14} />
        <Line points={[[440, 0], [520, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={14} />
      </Node>
      <Rect ref={black} width={1920} height={1080} fill={C.canvas} opacity={0} />
    </Node>,
  );

  const mods = modules().children();
  const arrowLines = arrows().children().filter((n) => n instanceof Line) as Line[];
  for (const m of mods) m.opacity(0.25);

  yield* shot("32", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["32"] - 1.0;
    yield* w32().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* mapTitle().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    // the four modules light up in narration order, each linked to the previous
    const marks = [0.04, 0.28, 0.52, 0.74];
    for (let i = 0; i < mods.length; i++) {
      const wait = budget * marks[i] - t;
      if (wait > 0.02) {
        yield* waitFor(wait);
        t = budget * marks[i];
      }
      yield* all(
        mods[i].opacity(1, 0.4, easeOutCubic),
        mods[i].scale(1.05, 0.4, easeOutBack),
        cameraTravel(stage(), i === 1 ? "push" : "pull", 0.35),
      );
      t += 0.4;
      yield* mods[i].scale(1, 0.2, easeOutCubic);
      t += 0.2;
      if (i > 0) {
        yield* all(arrows().opacity(1, 0.2), arrowLines[i - 1].end(1, 0.35, easeInOutCubic));
        t += 0.35;
      }
    }
    // after the last word the arrows lock into a single connected diagram
    const lockAt = budget * 0.9;
    const waitLock = lockAt - t;
    if (waitLock > 0.02) {
      yield* waitFor(waitLock);
      t = lockAt;
    }
    yield* all(arrows().opacity(1, 0.3), cameraTravel(stage(), "pull", 0.6));
    t += 0.6;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
    // cut to black
    yield* black().opacity(1, 0.35);
  })(), w32());
});
