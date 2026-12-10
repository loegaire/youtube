// Scene 03 — QUIZ 1 (classic in-band payload). One shot: card + four options
// fly in, a 5 s countdown ring ticks, then the reveal (option 3 locks in,
// the distractors grey out). Option labels are DIGITS everywhere — screen,
// captions and VO all say option 3.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
} from "../components";

const D: Record<string, number> = { "7": 16.233333333333334 };

const CAPS: Record<string, string> = {
  "7": "Quick check: which part of this payload tells the parser to go fetch an outside file? Pause if you want to think it over... It's option 3 — the SYSTEM keyword is what tells the parser this entity's value lives outside the document.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ · CLASSIC XXE" index="03" />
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
      <Node ref={card} y={-352}>
        <QuizCard n="1" question="Which part of this payload tells the parser to go fetch an outside file?" w={1240} />
      </Node>
      <QuizOption ref={opts[0]} n="1" text={'<?xml version="1.0"?>'} w={1240} x={-40} y={-186} />
      <QuizOption ref={opts[1]} n="2" text={"<!DOCTYPE foo ["} w={1240} x={-40} y={-104} />
      <QuizOption ref={opts[2]} n="3" text={'SYSTEM "file:///etc/passwd"'} w={1240} x={-40} y={-22} />
      <QuizOption ref={opts[3]} n="4" text={"<data><id>"} w={1240} x={-40} y={60} />
      <Txt ref={checkMark} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={34} x={540} y={-22} opacity={0} />
      <TimerRing ref={ring} seconds={5} x={700} y={-20} />
      <Stamp ref={verdict} text="CORRECT" color={C.mint} size={26} rotate={-8} x={700} y={150} />
      <Node ref={note} y={186} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  SYSTEM means: this entity's value lives outside the document`} color={C.amber} size={20} />
      </Node>
      <Rect ref={flash} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot("7", (function* (): ThreadGenerator {
    const budget = D["7"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w().opacity(1, 0.45, easeOutCubic);
    const cardNode = card();
    cardNode.opacity(0);
    cardNode.position.y(-420);
    yield* all(cardNode.opacity(1, 0.4, easeOutCubic), cardNode.position.y(-352, 0.45, easeOutBack));
    for (const o of opts) {
      o().opacity(0);
      o().position.x(-140);
    }
    for (const o of opts) {
      yield* all(o().opacity(1, 0.25, easeOutCubic), o().position.x(-40, 0.3, easeOutBack));
    }
    // 5 s countdown (ticks are absolute-time SFX in retime.py)
    yield* ring().run(5);
    // reveal: option 3 locks in, the rest grey out (inputs are removed, not dimmed)
    opts[2]().highlight(true);
    opts[0]().highlight(false);
    opts[1]().highlight(false);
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
