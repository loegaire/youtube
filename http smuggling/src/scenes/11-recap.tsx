// Scene 11 — RECAP. Three quick quiz cards with countdowns, then the summary
// strip (two parsers → one disagreement → leftover bytes) and the end card.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  MONO,
  QuizCard,
  ShotRunner,
  TimerRing,
  VerdictBadge,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "37": 6.4, "38": 6.4, "39": 5.8, "40": 10.833333333333334 };

const CAPS: Record<string, string> = {
  "37": "Last round. In TE.CL, who reads Content-Length? The back-end.",
  "38": "Where do smuggled bytes go? To the start of the next request.",
  "39": "Is HTTP/2 at the front enough? No.",
  "40": "Smuggling needs two servers reading the same bytes differently. Make them agree, or remove the ambiguity, and the leftover has nowhere to hide.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="RECAP" index="11" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 37: quiz card 1 ---------------------------------------
  const w37 = createRef<Node>();
  const card1 = createRef<QuizCard>();
  const ring1Wrap = createRef<Node>();
  const ring1 = createRef<TimerRing>();
  const verdict1 = createRef<Node>();

  stage().add(
    <Node ref={w37} opacity={0}>
      <QuizCard ref={card1} n="4" question="In TE.CL, which server reads Content-Length?" w={1240} y={-160} />
      <Node ref={ring1Wrap} y={90} opacity={0}>
        <TimerRing ref={ring1} seconds={3} />
      </Node>
      <Node ref={verdict1} y={90} opacity={0}>
        <VerdictBadge text="THE BACK-END" color={C.be} w={620} />
      </Node>
    </Node>,
  );

  yield* shot("37", (function* (): ThreadGenerator {
    const budget = D["37"] - 1.0;
    const T = () => clock() - 0.3;
    yield* all(w37().opacity(1, 0.4, easeOutCubic), card1().scale(1, 0.45, easeOutBack));
    yield* ring1Wrap().opacity(1, 0.25, easeOutCubic);
    yield* ring1().run(3);
    yield* ring1Wrap().opacity(0, 0.2);
    yield* verdict1().opacity(1, 0.35, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w37());

  // ---------------- shot 38: quiz card 2 ---------------------------------------
  const w38 = createRef<Node>();
  const card2 = createRef<QuizCard>();
  const ring2Wrap = createRef<Node>();
  const ring2 = createRef<TimerRing>();
  const verdict2 = createRef<Node>();

  stage().add(
    <Node ref={w38} opacity={0}>
      <QuizCard ref={card2} n="5" question="Where do smuggled bytes end up?" w={1240} y={-160} />
      <Node ref={ring2Wrap} y={90} opacity={0}>
        <TimerRing ref={ring2} seconds={3} />
      </Node>
      <Node ref={verdict2} y={90} opacity={0}>
        <VerdictBadge text="START OF THE NEXT REQUEST" color={C.coral} w={980} />
      </Node>
    </Node>,
  );

  yield* shot("38", (function* (): ThreadGenerator {
    const budget = D["38"] - 1.0;
    const T = () => clock() - 0.3;
    yield* all(w38().opacity(1, 0.4, easeOutCubic), card2().scale(1, 0.45, easeOutBack));
    yield* ring2Wrap().opacity(1, 0.25, easeOutCubic);
    yield* ring2().run(3);
    yield* ring2Wrap().opacity(0, 0.2);
    yield* verdict2().opacity(1, 0.35, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w38());

  // ---------------- shot 39: quiz card 3 ---------------------------------------
  const w39 = createRef<Node>();
  const card3 = createRef<QuizCard>();
  const ring3Wrap = createRef<Node>();
  const ring3 = createRef<TimerRing>();
  const verdict3 = createRef<Node>();

  stage().add(
    <Node ref={w39} opacity={0}>
      <QuizCard ref={card3} n="6" question="Does HTTP/2 at the front alone make you safe?" w={1240} y={-160} />
      <Node ref={ring3Wrap} y={90} opacity={0}>
        <TimerRing ref={ring3} seconds={3} />
      </Node>
      <Node ref={verdict3} y={90} opacity={0}>
        <VerdictBadge text="NO — DOWNGRADING REINTRODUCES IT" color={C.coral} w={1150} />
      </Node>
    </Node>,
  );

  yield* shot("39", (function* (): ThreadGenerator {
    const budget = D["39"] - 1.0;
    const T = () => clock() - 0.3;
    yield* all(w39().opacity(1, 0.4, easeOutCubic), card3().scale(1, 0.45, easeOutBack));
    yield* ring3Wrap().opacity(1, 0.25, easeOutCubic);
    yield* ring3().run(3);
    yield* ring3Wrap().opacity(0, 0.2);
    yield* verdict3().opacity(1, 0.35, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w39());

  // ---------------- shot 40: summary strip + end card ---------------------------
  const w40 = createRef<Node>();
  const steps = createRef<Node>();
  const stepNodes: Node[] = [];
  const endCard = createRef<Node>();
  const arrows: Line[] = [];

  stage().add(
    <Node ref={w40} opacity={0}>
      <Node ref={steps} y={-120}>
        <Rect x={-560} width={340} height={120} fill={C.panel} stroke={C.fe} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text={`${FA.server}  x2`} fill={C.fe} fontFamily={MONO} fontSize={30} fontWeight={800} />
          <Txt text="TWO PARSERS" fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
        <Rect x={0} width={340} height={120} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text={FA.bolt} fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={800} />
          <Txt text="ONE DISAGREEMENT" fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
        <Rect x={560} width={340} height={120} fill={C.panel} stroke={C.be} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text={FA.envelope} fill={C.be} fontFamily={MONO} fontSize={30} fontWeight={800} />
          <Txt text="LEFTOVER BYTES" fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={endCard} opacity={0}>
        <Txt text="MAKE THEM AGREE," fill={C.ink} fontFamily={MONO} fontSize={64} fontWeight={800} y={-50} letterSpacing={4} />
        <Txt text="OR REMOVE THE AMBIGUITY" fill={C.mint} fontFamily={MONO} fontSize={64} fontWeight={800} y={40} letterSpacing={4} />
        <Txt text="and the leftover has nowhere to hide" fill={C.muted} fontFamily={MONO} fontSize={24} y={130} />
      </Node>
    </Node>,
  );
  stepNodes.push(...(steps().children() as Node[]));
  for (const s of stepNodes) s.opacity(0);

  yield* shot("40", (function* (): ThreadGenerator {
    const budget = D["40"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w40().opacity(1, 0.45, easeOutCubic);
    // summary strip builds left to right
    for (const s of stepNodes) {
      yield* all(s.opacity(1, 0.35, easeOutCubic), s.scale(1.05, 0.35, easeOutBack));
      yield* waitFor(0.3);
    }
    yield* cameraTravel(stage(), "push", 1.0);
    const untilCard = budget * 0.5;
    if (T() < untilCard) yield* waitFor(untilCard - T());
    yield* all(steps().opacity(0.12, 0.5, easeInCubic), endCard().opacity(1, 0.6, easeOutCubic));
    yield* endCard().scale(1.03, 0.6, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w40());
});
