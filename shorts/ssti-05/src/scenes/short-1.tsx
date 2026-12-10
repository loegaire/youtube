// Scene 04 — QUIZ 1. Question holds alone, four numbered options drop in,
// 6-second radial countdown, then option 3 gets the verdict.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// shot 9 is a TIMER-ONLY countdown (D = ring + 0.9 settle + 0.6 caption fades).
import { makeScene2D, Node, Rect } from "@motion-canvas/2d";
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
const D: Record<string, number> = { "0": 3.0, "1": 40.03333333333333, "2": 7.5, "3": 8.266666666666667 };

const CAPS: Record<string, string> = {
  "1": "Quick check before we go further. An app takes your name and renders 'Hello, {{name}}'. You submit {{7*7}} as your name and the page shows 'Hello, 49'. What does that tell you? 1. The app has a typo. 2. The app is vulnerable to SQL injection. 3. Your input is being evaluated as template code, not just inserted as text. 4. The app crashed. Pause it if you want to think.",
  "3": "The answer is 3 \u2014 your input is being evaluated as template code, not just inserted as text.",
};

const OPTIONS = [
  "The app has a typo",
  "The app is vulnerable to SQL injection",
  "Your input is being evaluated as template code, not just inserted as text",
  "The app crashed",
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail({ y: 490 });
  // Shorts caption treatment (from shorts/ssti-01): full-width translucent panel
  // under the content band; per-caption text size so no line clips the panel.
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(330).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(52).lineHeight(66);
  railTxt.opacity(0.95);
  const capLineCount = (text: string) => {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      if ((line + " " + w).trim().length > 30) {
        lines.push(line.trim());
        line = w;
      } else {
        line += " " + w;
      }
    }
    if (line.trim()) lines.push(line.trim());
    return Math.max(1, lines.length);
  };
  const fitCap = (text: string) => {
    const n = capLineCount(text);
    const lh = Math.min(66, Math.floor(820 / n));
    railTxt.fontSize(Math.min(52, Math.round(lh / 1.27))).lineHeight(lh);
    const h = Math.max(330, n * lh + 36);
    railPanel.height(h);
    cap.y(910 - h / 2);
  };
  const stage = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
          <Backdrop tag="QUIZ 1 — WHAT DID YOU JUST SEE" index="04" />
          <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  let lastWorlds: Node[] = [];
  function* shot(id: string, body: ThreadGenerator, world?: Node) {
    const d = D[id];
    const capText = CAPS[id] ?? "";
    fitCap(capText);
    cap.set(capText);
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

  yield* shot("0", (function* (): ThreadGenerator {
    // bare question holds alone so the viewer can think
    yield* w7().opacity(1, 0.4, easeOutCubic);
    yield* all(quiz().opacity(1, 0.4), cameraTravel(stage(), "push", 0.7));
    yield* waitFor(0.6);
  })(), w7());

  yield* shot("1", (function* (): ThreadGenerator {
    const budget = D["1"] - 1.0;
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

  yield* shot("2", (function* (): ThreadGenerator {
    // pure 6-second radial countdown — silent (ticks are SFX from retime.py)
    yield* timer().run(6);
  })(), w7());

  yield* shot("3", (function* (): ThreadGenerator {
    const budget = D["3"] - 1.0;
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
