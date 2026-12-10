// Scene 08 — PART 4b. Quiz 3 (the fix) and the recap: the Request Pipeline
// returns with a red X stamped over the DTD / entity resolver, camera slowly
// pulls out, closing line holds on the final frame.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  Chip,
  C,
  FA,
  MONO,
  Pipeline,
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "19": 15.166666666666666, "20": 18.333333333333332 };

const CAPS: Record<string, string> = {
  "19": "Quick check: what's the single most effective fix for XXE? Option 2. Filtering keywords like option 3 gets bypassed constantly — the real fix happens at the parser configuration, not in a blocklist.",
  "20": "XXE in one line: XML let documents point outside themselves, nobody disabled that by default, and twenty years later it's still one of the fastest ways into a server that trusts its input. Test for it, disable it, and move on.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE FIX · RECAP" index="08" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 19: quiz 3 — the fix -----------------------------
  const w19 = createRef<Node>();
  const card = createRef<Node>();
  const opts = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring = createRef<TimerRing>();
  const verdict = createRef<Node>();
  const bypass = createRef<Node>();
  const flash = createRef<Rect>();
  const checkMark = createRef<Txt>();

  stage().add(
    <Node ref={w19} opacity={0}>
      <Node ref={card} y={-346}>
        <QuizCard n="3" question="What's the single most effective fix for XXE?" w={1240} />
      </Node>
      <QuizOption ref={opts[0]} n="1" text="Validate the response before sending it" w={1240} x={-40} y={-180} />
      <QuizOption ref={opts[1]} n="2" text="Disable DTD / external entity processing in the parser" w={1240} x={-40} y={-98} />
      <QuizOption ref={opts[2]} n="3" text="Block the word 'SYSTEM' in user input" w={1240} x={-40} y={-16} />
      <QuizOption ref={opts[3]} n="4" text="Use HTTPS instead of HTTP" w={1240} x={-40} y={66} />
      <Txt ref={checkMark} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={34} x={540} y={-98} opacity={0} />
      <TimerRing ref={ring} seconds={5} x={700} y={-100} />
      <Stamp ref={verdict} text="CORRECT" color={C.mint} size={26} rotate={-8} x={700} y={80} />
      <Stamp ref={bypass} text="EASILY BYPASSED" color={C.coral} size={19} rotate={-6} x={250} y={10} />
      <Rect ref={flash} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot("19", (function* (): ThreadGenerator {
    const budget = D["19"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w19().opacity(1, 0.45, easeOutCubic);
    const cardNode = card();
    cardNode.opacity(0);
    cardNode.position.y(-412);
    yield* all(cardNode.opacity(1, 0.4, easeOutCubic), cardNode.position.y(-346, 0.45, easeOutBack));
    for (const o of opts) {
      o().opacity(0);
      o().position.x(-140);
    }
    for (const o of opts) {
      yield* all(o().opacity(1, 0.25, easeOutCubic), o().position.x(-40, 0.3, easeOutBack));
    }
    yield* ring().run(5);
    opts[1]().highlight(true);
    opts[0]().highlight(false);
    opts[3]().highlight(false);
    opts[2]().wrong();
    yield* all(
      checkMark().opacity(1, 0.2, easeOutBack),
      flash().opacity(0.16, 0.12),
      flash().opacity(0, 0.25),
      verdict().opacity(1, 0.25, easeOutBack),
      verdict().scale(1.15, 0.25, easeOutBack),
      bypass().opacity(1, 0.3, easeOutBack),
    );
    yield* verdict().scale(1, 0.2, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
    yield* all(...opts.map((o) => o().opacity(0, 0.25)), bypass().opacity(0, 0.2));
  })(), w19());

  // ---------------- shot 20: recap — pipeline with the resolver X'd --------
  const w20 = createRef<Node>();
  const pipe = createRef<Pipeline>();
  const x1 = createRef<Line>();
  const x2 = createRef<Line>();
  const head = createRef<Node>();
  const closing = createRef<Node>();
  const deadChip = createRef<Node>();
  const axiom = createRef<Txt>();

  stage().add(
    <Node ref={w20} opacity={0}>
      <Node ref={head} y={-392}>
        <Txt text="XXE, IN ONE LINE" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={7} />
      </Node>
      <Node y={-140}>
        <Pipeline ref={pipe} />
      </Node>
      <Line ref={x1} points={[[-130, -58], [130, 58]]} stroke={C.coral} lineWidth={10} />
      <Line ref={x2} points={[[130, -58], [-130, 58]]} stroke={C.coral} lineWidth={10} />
      <Node ref={deadChip} y={-36} opacity={0}>
        <Chip text={`${FA.ban}  DTD + external entity resolution: OFF`} color={C.coral} size={20} />
      </Node>
      <Node ref={closing} y={250} opacity={0}>
        <Chip text={`${FA.check}  test for it`} color={C.mint} size={21} x={-420} />
        <Chip text={`${FA.ban}  disable it`} color={C.amber} size={21} x={0} />
        <Chip text={`${FA.arrowRight}  move on`} color={C.mintSoft} size={21} x={400} />
      </Node>
      <Txt ref={axiom} text="XML let documents point outside themselves — nobody turned that off by default" fill={C.silver} fontFamily={MONO} fontSize={24} y={130} width={1400} textAlign="center" opacity={0} />
    </Node>,
  );
  x1().end(0);
  x2().end(0);

  yield* shot("20", (function* (): ThreadGenerator {
    const budget = D["20"] - 1.0;
    const T = () => clock() - 0.3;
    // start zoomed on the X, then pull out to the whole pipeline
    stage().scale(1.45);
    stage().position([0, -20]);
    yield* w20().opacity(1, 0.5, easeOutCubic);
    yield* head().opacity(1, 0.35, easeOutCubic);
    for (let i = 0; i < 5; i++) if (i !== 2) pipe().dimStage(i);
    pipe().lit(2, C.amber);
    yield* all(x1().end(1, 0.45, easeOutCubic), x2().end(1, 0.45, easeOutCubic));
    pipe().offStage(4, "nothing leaks back");
    yield* deadChip().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "pull", 2.6);
    yield* axiom().opacity(1, 0.5, easeOutCubic);
    yield* closing().opacity(1, 0.5, easeOutCubic);
    yield* cameraTravel(stage(), "push", 2.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w20());
});
