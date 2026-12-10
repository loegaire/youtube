// Scene 07 — QUIZ 2. Question holds alone, three numbered options, 5-second
// countdown, then option 2 gets the verdict: identify before you exploit.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// shot 19 is a TIMER-ONLY countdown (D = ring + 0.9 settle + 0.6 caption fades).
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
// Shot 19 = 5.0 ring + 0.9 settle + 0.6 caption fades (kept fixed by retime).
const D: Record<string, number> = { "17": 3.0, "18": 28.433333333333334, "19": 6.5, "20": 4.566666666666666 };

const CAPS: Record<string, string> = {
  "18": "Second check. You confirm injection with {{7*7}} returning 49. Before writing an exploit payload, what should you do next? 1. Immediately try to read /etc/passwd. 2. Figure out which template engine is running, since Jinja2 and Twig payloads aren't interchangeable. 3. Give up, it's probably patched.",
  "20": "The answer is 2 — identify before you exploit.",
};

const OPTIONS = [
  "Immediately try to read /etc/passwd",
  "Figure out which template engine is running — Jinja2 and Twig payloads aren't interchangeable",
  "Give up, it's probably patched",
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ 2 — WHAT COMES FIRST" index="07" />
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

  // ---------------- shots 17-20: the quiz --------------------------------------
  const w17 = createRef<Node>();
  const quiz = createRef<QuizCard>();
  const opts = createRef<Node>();
  const timer = createRef<TimerRing>();
  const verdict = createRef<Node>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <QuizCard
        ref={quiz}
        n={"2"}
        question={"INJECTION IS CONFIRMED. WHAT COMES BEFORE THE EXPLOIT PAYLOAD?"}
        w={1400}
        y={-330}
      />
      <Node ref={opts}>
        {[0, 1, 2].map((i) => (
          <QuizOption
            key={String(i)}
            n={String(i + 1)}
            text={OPTIONS[i]}
            w={1400}
            fs={22}
            y={-150 + i * 96}
            opacity={0}
          />
        ))}
      </Node>
      <TimerRing ref={timer} seconds={5} x={760} y={-310} opacity={0} />
      <Node ref={verdict} y={280} opacity={0}>
        <Stamp text="IDENTIFY BEFORE YOU EXPLOIT" color={C.amber} size={22} rotate={-2} />
      </Node>
    </Node>,
  );

  const optNodes = opts().children() as QuizOption[];

  yield* shot("17", (function* (): ThreadGenerator {
    yield* w17().opacity(1, 0.4, easeOutCubic);
    yield* all(quiz().opacity(1, 0.4), cameraTravel(stage(), "push", 0.7));
    yield* waitFor(0.6);
  })(), w17());

  yield* shot("18", (function* (): ThreadGenerator {
    const budget = D["18"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    for (const opt of optNodes) {
      yield* all(opt.opacity(1, 0.3, easeOutBack), opt.position.y(opt.position.y() - 14, 0.3, easeOutCubic));
    }
    yield* all(timer().opacity(1, 0.3), cameraTravel(stage(), "pull", 0.6));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w17());

  yield* shot("19", (function* (): ThreadGenerator {
    // pure 5-second radial countdown — silent (ticks are SFX from retime.py)
    yield* timer().run(5);
  })(), w17());

  yield* shot("20", (function* (): ThreadGenerator {
    const budget = D["20"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* timer().opacity(0, 0.3);
    for (let i = 0; i < 3; i++) {
      optNodes[i].highlight(i === 1);
    }
    yield* all(
      optNodes[0].opacity(0.4, 0.4),
      optNodes[2].opacity(0.4, 0.4),
      verdict().opacity(1, 0.35, easeOutBack),
    );
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w17());
});
