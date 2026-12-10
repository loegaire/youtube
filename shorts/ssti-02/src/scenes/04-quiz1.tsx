// Scene 04 — QUIZ 1. Question holds alone, four numbered options drop in,
// 6-second radial countdown, then option 3 gets the verdict.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// shot 9 is a TIMER-ONLY countdown (D = ring + 0.9 settle + 0.6 caption fades).
import { Node, makeScene2D } from "@motion-canvas/2d";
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
  QuizCard,
  QuizOption,
  Stamp,
  TimerRing,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio.
// Shot 9 = 6.0 ring + 0.9 settle + 0.6 caption fades (kept fixed by retime).
const D: Record<string, number> = { "7": 3.0, "8": 40.03333333333333, "9": 7.5, "10": 8.266666666666667 };

const CAPS: Record<string, string> = {
  "8": "Quick check before we go further. An app takes your name and renders 'Hello, {{name}}'. You submit {{7*7}} as your name and the page shows 'Hello, 49'. What does that tell you? 1. The app has a typo. 2. The app is vulnerable to SQL injection. 3. Your input is being evaluated as template code, not just inserted as text. 4. The app crashed. Pause it if you want to think.",
  "10": "The answer is 3 — your input is being evaluated as template code, not just inserted as text.",
};

const OPTIONS = [
  "The app has a typo",
  "The app is vulnerable to SQL injection",
  "Your input is being evaluated as template code, not just inserted as text",
  "The app crashed",
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ 1 — WHAT DID YOU JUST SEE" index="04" />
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

  // ---------------- shots 7-10: the quiz --------------------------------------
  const w7 = createRef<Node>();
  const quiz = createRef<QuizCard>();
  const opts = createRef<Node>();
  const timer = createRef<TimerRing>();
  const verdict = createRef<Node>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <QuizCard
        ref={quiz}
        n={"1"}
        question={"THE PAGE SHOWS 'HELLO, 49'. WHAT DOES THAT TELL YOU?"}
        w={1400}
        y={-330}
      />
      <Node ref={opts}>
        {[0, 1, 2, 3].map((i) => (
          <QuizOption
            key={String(i)}
            n={String(i + 1)}
            text={OPTIONS[i]}
            w={1400}
            fs={22}
            y={-160 + i * 88}
            opacity={0}
          />
        ))}
      </Node>
      <TimerRing ref={timer} seconds={6} x={760} y={-310} opacity={0} />
      <Node ref={verdict} y={280} opacity={0}>
        <Stamp text="INPUT IS EVALUATED AS TEMPLATE CODE" color={C.coral} size={22} rotate={-2} />
      </Node>
    </Node>,
  );

  const optNodes = opts().children() as QuizOption[];

  yield* shot("7", (function* (): ThreadGenerator {
    // bare question holds alone so the viewer can think
    yield* w7().opacity(1, 0.4, easeOutCubic);
    yield* all(quiz().opacity(1, 0.4), cameraTravel(stage(), "push", 0.7));
    yield* waitFor(0.6);
  })(), w7());

  yield* shot("8", (function* (): ThreadGenerator {
    const budget = D["8"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    for (const opt of optNodes) {
      yield* all(opt.opacity(1, 0.3, easeOutBack), opt.position.y(opt.position.y() - 14, 0.3, easeOutCubic));
    }
    // countdown ring slides into the corner as the narration says "pause it"
    yield* all(timer().opacity(1, 0.3), cameraTravel(stage(), "pull", 0.6));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w7());

  yield* shot("9", (function* (): ThreadGenerator {
    // pure 6-second radial countdown — silent (ticks are SFX from retime.py)
    yield* timer().run(6);
  })(), w7());

  yield* shot("10", (function* (): ThreadGenerator {
    const budget = D["10"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // the countdown ring leaves with the question
    yield* timer().opacity(0, 0.3);
    // options 1/2/4 dim, option 3 gets the verdict
    for (let i = 0; i < 4; i++) {
      optNodes[i].highlight(i === 2);
    }
    const stamp = verdict().children()[0];
    yield* all(
      optNodes[0].opacity(0.4, 0.4),
      optNodes[1].opacity(0.4, 0.4),
      optNodes[3].opacity(0.4, 0.4),
      verdict().opacity(1, 0.35, easeOutBack),
      stamp.opacity(1, 0.35, easeOutBack),
    );
    yield* all(verdict().scale(1.06, 0.25, easeOutBack));
    yield* verdict().scale(1, 0.2, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w7());
});
