// Scene 06 — HOW TO DETECT IT PROPERLY. Kettle's Detect / Identify / Exploit
// methodology (PortSwigger, 2015): polyglot payload, engine side-by-side,
// engine-specific chain placeholder.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
  Chip,
  EngineCard,
  FA,
  MONO,
  NumberBadge,
  Packet,
  Stamp,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "14": 35.1, "15": 15.9, "16": 12.866666666666667 };

const CAPS: Record<string, string> = {
  "14": "There's an actual methodology for this, published by James Kettle at PortSwigger back in 2015, and it's still the one people use. Step one, detect: throw in a short polyglot payload that means something in several template languages at once — something like {{7*7}} or ${7*7}. If any part gets evaluated instead of reflected, you likely have injection.",
  "15": "Step two, identify: figure out which engine you're talking to, because Jinja2 syntax doesn't work on Twig, and Twig payloads don't work on FreeMarker. Different engines, different attack surface entirely.",
  "16": "Step three, exploit: once you know the engine, you look up or build the specific chain of objects or functions that engine exposes to get code execution.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="DETECT · IDENTIFY · EXPLOIT" index="06" />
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
        const fades: ThreadGenerator[] = [];
        if (CAPS[id]) fades.push(cap.opacity(1, 0.3));
        for (const w of lastWorlds) {
          if (w !== world) fades.push(w.opacity(0, 0.4));
        }
        lastWorlds = world ? [world] : [];
        if (fades.length) yield* all(...fades);
        yield* body;
        const spent = clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // ---------------- shots 14-16: the methodology (one accumulating world) -----
  const w14 = createRef<Node>();
  const title = createRef<Node>();
  const step1 = createRef<Node>();
  const poly = createRef<Node>();
  const result = createRef<Node>();
  const step2 = createRef<Node>();
  const cards = createRef<Node>();
  const step3 = createRef<Node>();
  const chainChip = createRef<Node>();
  const rce = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <Node ref={title}>
        <Txt text="A FIELD METHODOLOGY" fill={C.ink} fontFamily={MONO} fontSize={42} fontWeight={800} y={-412} letterSpacing={3} />
        <Txt text={`${FA.book}  Methodology: James Kettle, PortSwigger, 2015`} fill={C.muted} fontFamily={MONO} fontSize={20} y={-366} />
      </Node>
      <Node ref={step1} x={-620} y={-290}>
        <NumberBadge n={"1"} color={C.mint} />
        <Txt text="DETECT" fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} x={66} offsetX={-1} y={-2} />
      </Node>
      <Node ref={poly} y={-200} opacity={0}>
        <Packet label="{{7*7}}     ${7*7}" sub="polyglot — means something in several engines" color={C.coral} w={880} />
      </Node>
      <Node ref={result} y={-110} opacity={0}>
        <Chip text="reflected?  →  keep looking" color={C.muted} size={19} x={-300} />
        <Chip text="evaluated?  →  injection likely" color={C.coral} size={19} x={300} />
      </Node>
      <Node ref={step2} x={-620} y={-30}>
        <NumberBadge n={"2"} color={C.amber} />
        <Txt text="IDENTIFY" fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={800} x={66} offsetX={-1} y={-2} />
      </Node>
      <Node ref={cards} y={100} opacity={0}>
        <EngineCard name="Jinja2" sample="{{7*'7'}}   →   7777777" note="string repeat — Jinja2 only" w={560} color={C.mint} x={-300} />
        <EngineCard name="Twig" sample="{{7*'7'}}   →   49" note="numeric multiply — not Jinja2" w={560} color={C.mintSoft} x={300} />
      </Node>
      <Node ref={step3} x={-620} y={220}>
        <NumberBadge n={"3"} color={C.coral} />
        <Txt text="EXPLOIT" fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={800} x={66} offsetX={-1} y={-2} />
      </Node>
      <Node ref={chainChip} y={300} opacity={0}>
        <Chip text="engine-specific object chain   →   code execution" color={C.coral} size={20} x={-60} />
      </Node>
      <Node ref={rce} x={640} y={300} opacity={0}>
        <Stamp text="RCE" color={C.coral} size={26} rotate={-6} />
      </Node>
    </Node>,
  );

  yield* shot("14", (function* (): ThreadGenerator {
    const budget = D["14"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w14().opacity(1, 0.4, easeOutCubic);
    yield* title().opacity(1, 0.4, easeOutCubic);
    // step 1 + polyglot payload + the reflected/evaluated fork
    yield* poly().opacity(1, 0.35, easeOutBack);
    const wait = budget * 0.62 - T();
    if (wait > 0.02) {
      yield* waitFor(wait);
    }
    yield* all(result().opacity(1, 0.4), cameraTravel(stage(), "push", 0.7));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w14());

  yield* shot("15", (function* (): ThreadGenerator {
    const budget = D["15"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // step 1 dims to context; step 2 + engine cards come forward
    yield* all(
      poly().opacity(0.25, 0.4),
      result().opacity(0.25, 0.4),
      step1().opacity(0.4, 0.4),
    );
    yield* all(
      step2().opacity(1, 0.35, easeOutBack),
      step2().scale(1.08, 0.35, easeOutBack),
      cameraTravel(stage(), "track-right", 0.6),
    );
    yield* step2().scale(1, 0.2, easeOutCubic);
    yield* all(cards().opacity(1, 0.45), cameraTravel(stage(), "pull", 0.6));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w14());

  yield* shot("16", (function* (): ThreadGenerator {
    const budget = D["16"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // step 2 dims to context; step 3 + chain placeholder + RCE stamp
    yield* all(
      cards().opacity(0.25, 0.4),
      poly().opacity(0.15, 0.4),
      result().opacity(0.15, 0.4),
      step1().opacity(0.3, 0.4),
      step2().opacity(0.4, 0.4),
    );
    yield* all(
      step3().opacity(1, 0.35, easeOutBack),
      step3().scale(1.08, 0.35, easeOutBack),
      cameraTravel(stage(), "track-left", 0.6),
    );
    yield* step3().scale(1, 0.2, easeOutCubic);
    const rceStamp = rce().children()[0];
    yield* all(
      chainChip().opacity(1, 0.35, easeOutBack),
      rce().opacity(1, 0.4, easeOutBack),
      rceStamp.opacity(1, 0.4, easeOutBack),
    );
    yield* cameraTravel(stage(), "pull", 0.6);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w14());
});
