// SHORT 03 — JSON.PARSE WILL NOT SAVE YOU (quiz 1).
// Vertical re-stage of master scene 02 / shot 6 (span 280.967 + 31.900 s).
// TEMPLATE v2: 960-wide quiz card + options at 34px, 260px countdown ring.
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
  C,
  CaptionRail,
  Chip,
  MONO,
  QuizCard,
  QuizOption,
  ShortBackdrop,
  ShotRunner,
  TimerRing,
  VerdictBadge,
} from "../components";

const D: Record<string, number> = { "0": 31.9 };

const CAPS: Record<string, string> = {
  "0": "Quick check. A route parses JSON containing __proto__ with role admin, and runs no merge or copy helper afterward. On the next line, what does role evaluate to on a fresh empty object? Take six seconds. The answer is option two. JSON.parse stores __proto__ as an own key on input. Pollution waits until a merge walks target[__proto__].",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const w0 = createRef<Node>();
  const card0 = createRef<Node>();
  const opts = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring0 = createRef<TimerRing>();
  const verdict0 = createRef<Node>();
  const note0 = createRef<Node>();
  const flash0 = createRef<Rect>();

  view.add(
    <>
      <ShortBackdrop tag="The JSON cheat" index="03 / 05" />
      <Node ref={w0} opacity={0}>
        <Node ref={card0} y={-560}>
          <QuizCard
            n="1"
            question={
              'A route parses JSON containing "__proto__" with role admin, and runs no merge or copy helper afterward. On the next line, what does role evaluate to on a fresh empty object?'
            }
            w={960}
          />
        </Node>
        <QuizOption ref={opts[0]} n="1" text="admin — JSON.parse writes the key straight onto Object.prototype" w={960} x={0} y={-250} />
        <QuizOption
          ref={opts[1]}
          n="2"
          text="undefined — JSON.parse keeps __proto__ as an own key; pollution needs a merge to walk target[__proto__]"
          w={960}
          x={0}
          y={-105}
        />
        <QuizOption ref={opts[2]} n="3" text="admin, but only inside the request that sent the JSON" w={960} x={0} y={40} />
        <TimerRing ref={ring0} seconds={6} x={350} y={330} />
        <Node ref={verdict0} x={-210} y={330} opacity={0}>
          <VerdictBadge text="CORRECT" color={C.mint} w={420} />
        </Node>
        <Node ref={note0} y={540} opacity={0}>
          <Chip text="own key on input · pollution needs a merge" color={C.amber} size={30} />
        </Node>
        <Rect ref={flash0} width={1080} height={1920} fill={C.amber} opacity={0} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const budget = D["0"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w0().opacity(1, 0.45, easeOutCubic);
      card0().opacity(0);
      card0().position.y(-600);
      for (const o of opts) {
        o().opacity(0);
        o().position.x(-60);
      }
      verdict0().opacity(0);
      note0().opacity(0);

      yield* all(card0().opacity(1, 0.4, easeOutCubic), card0().position.y(-560, 0.45, easeOutBack));
      for (const o of opts) {
        yield* all(o().opacity(1, 0.25, easeOutCubic), o().position.x(0, 0.3, easeOutBack));
      }

      const ringAt = budget * 0.2;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      yield* ring0().run(6);
      opts[1]().highlight(true);
      opts[0]().highlight(false);
      opts[2]().highlight(false);
      yield* all(
        flash0().opacity(0.16, 0.12),
        flash0().opacity(0, 0.25),
        verdict0().opacity(1, 0.25, easeOutBack),
      );
      yield* note0().opacity(1, 0.4, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w0(),
  );
});
