// Scene 06 — QUIZ 2 (blind XXE). Same card pattern: 5 s countdown ring, then
// the reveal locks option 2 while the distractors grey out (inputs removed).
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
} from "../components";

const D: Record<string, number> = { "14": 23.9 };

const CAPS: Record<string, string> = {
  "14": "Quick check: your payload resolves an internal test entity, but the external file read returns nothing at all in the response. What should you try next? It's option 2. DTD processing is clearly working — the app is just not showing you the result. That's exactly what blind, out-of-band XXE is for.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ · BLIND XXE" index="06" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const w = createRef<Node>();
  const card = createRef<Node>();
  const opts = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring = createRef<TimerRing>();
  const verdict = createRef<Node>();
  const flash = createRef<Rect>();
  const note = createRef<Node>();
  const checkMark = createRef<Txt>();

  stage().add(
    <Node ref={w} opacity={0}>
      <Node ref={card} y={-370}>
        <QuizCard
          n="2"
          question="Your payload resolves an internal test entity, but the external file read returns nothing at all in the response. What should you try next?"
          w={1240}
        />
      </Node>
      <QuizOption ref={opts[0]} n="1" text="Give up, it's patched" w={1240} x={-40} y={-172} />
      <QuizOption ref={opts[1]} n="2" text="Switch to out-of-band exfiltration" w={1240} x={-40} y={-90} />
      <QuizOption ref={opts[2]} n="3" text="Add more internal entities" w={1240} x={-40} y={-8} />
      <QuizOption ref={opts[3]} n="4" text="Change the HTTP method" w={1240} x={-40} y={74} />
      <Txt ref={checkMark} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={34} x={540} y={-90} opacity={0} />
      <TimerRing ref={ring} seconds={5} x={700} y={-100} />
      <Stamp ref={verdict} text="CORRECT" color={C.mint} size={26} rotate={-8} x={700} y={90} />
      <Node ref={note} y={196} opacity={0}>
        <Chip text={`${FA.towerBroadcast}  DTDs work, the output doesn't come back — that's blind`} color={C.amber} size={20} />
      </Node>
      <Rect ref={flash} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot("14", (function* (): ThreadGenerator {
    const budget = D["14"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w().opacity(1, 0.45, easeOutCubic);
    const cardNode = card();
    cardNode.opacity(0);
    cardNode.position.y(-436);
    yield* all(cardNode.opacity(1, 0.4, easeOutCubic), cardNode.position.y(-370, 0.45, easeOutBack));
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
    opts[2]().highlight(false);
    opts[3]().highlight(false);
    yield* all(
      checkMark().opacity(1, 0.2, easeOutBack),
      flash().opacity(0.16, 0.12),
      flash().opacity(0, 0.25),
      verdict().opacity(1, 0.25, easeOutBack),
      verdict().scale(1.15, 0.25, easeOutBack),
    );
    yield* verdict().scale(1, 0.2, easeOutCubic);
    yield* note().opacity(1, 0.4, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
    yield* all(...opts.map((o) => o().opacity(0, 0.25)));
  })(), w());
});
