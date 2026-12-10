// Scene 10 — QUIZ 3 (true/false) + CLOSING CARD. Clean cut to a plain card with
// the one-sentence recap as the only text, held through the final words, then
// cut to black.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// shot 30 is a TIMER-ONLY countdown (D = ring + 0.9 settle + 0.6 caption fades).
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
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
  MONO,
  QuizCard,
  QuizOption,
  TimerRing,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio.
// Shot 30 = 5.0 ring + 0.9 settle + 0.6 caption fades (kept fixed by retime).
const D: Record<string, number> = { "28": 2.5, "29": 9.1, "30": 6.5, "31": 12.9, "32": 15.633333333333333 };

const CAPS: Record<string, string> = {
  "29": "Last one. True or false: if a template engine escapes HTML automatically, that means it's safe from SSTI.",
  "31": "False — HTML escaping stops cross-site scripting, it does nothing to stop your input from being parsed as template code in the first place. Those are two separate problems.",
  "32": "So, in one sentence: SSTI happens when user input gets treated as template source instead of template data — and it was always possible the moment template engines became powerful enough to run real expressions, not just fill in blanks.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ 3 — TRUE OR FALSE" index="10" />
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

  // ---------------- shots 28-31: the true/false quiz ---------------------------
  const w28 = createRef<Node>();
  const quiz = createRef<QuizCard>();
  const opts = createRef<Node>();
  const timer = createRef<TimerRing>();
  const verdict = createRef<Node>();

  stage().add(
    <Node ref={w28} opacity={0}>
      <QuizCard
        ref={quiz}
        n={"3"}
        question={"AUTOMATIC HTML ESCAPING MAKES AN APP SAFE FROM SSTI."}
        w={1400}
        y={-330}
      />
      <Node ref={opts}>
        <QuizOption key={"0"} n={"T"} text="True — escaping neutralizes injected markup" w={1400} fs={22} y={-140} opacity={0} />
        <QuizOption key={"1"} n={"F"} text="False — escaping is for XSS, not for template parsing" w={1400} fs={22} y={-40} opacity={0} />
      </Node>
      <TimerRing ref={timer} seconds={5} x={760} y={-310} opacity={0} />
      <Node ref={verdict} y={220} opacity={0}>
        <Rect height={64} width={760} fill={C.panel} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={`${FA.xmark}  FALSE`} fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={800} />
          <Txt text="two separate problems: XSS ≠ SSTI" fill={C.muted} fontFamily={MONO} fontSize={20} />
        </Rect>
      </Node>
    </Node>,
  );

  const optNodes = opts().children() as QuizOption[];

  yield* shot("28", (function* (): ThreadGenerator {
    yield* w28().opacity(1, 0.4, easeOutCubic);
    yield* all(quiz().opacity(1, 0.4), cameraTravel(stage(), "push", 0.7));
    yield* waitFor(0.4);
  })(), w28());

  yield* shot("29", (function* (): ThreadGenerator {
    const budget = D["29"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    for (const opt of optNodes) {
      yield* all(opt.opacity(1, 0.3, easeOutBack), opt.position.y(opt.position.y() - 14, 0.3, easeOutCubic));
    }
    yield* all(timer().opacity(1, 0.3), cameraTravel(stage(), "pull", 0.6));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w28());

  yield* shot("30", (function* (): ThreadGenerator {
    // pure 5-second radial countdown — silent (ticks are SFX from retime.py)
    yield* timer().run(5);
  })(), w28());

  yield* shot("31", (function* (): ThreadGenerator {
    const budget = D["31"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* timer().opacity(0, 0.3);
    optNodes[0].highlight(false);
    optNodes[1].highlight(true);
    yield* all(
      optNodes[0].opacity(0.4, 0.4),
      verdict().opacity(1, 0.4, easeOutBack),
      verdict().scale(1.06, 0.4, easeOutBack),
    );
    yield* verdict().scale(1, 0.25, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w28());

  // ---------------- shot 32: the one-sentence closing card ---------------------
  const w32 = createRef<Node>();
  const closing = createRef<Node>();
  const black = createRef<Rect>();

  stage().add(
    <Node ref={w32} opacity={0}>
      <Node ref={closing}>
        <Txt
          text={"SSTI happens when user input gets treated\nas template source instead of template data."}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={52}
          fontWeight={800}
          textAlign="center"
          lineHeight={68}
        />
        <Txt
          text={"it was always possible the moment template engines\ncould run real expressions — not just fill in blanks"}
          fill={C.muted}
          fontFamily={MONO}
          fontSize={24}
          textAlign="center"
          lineHeight={34}
          y={140}
        />
      </Node>
      <Rect ref={black} width={1920} height={1080} fill={C.canvas} opacity={0} />
    </Node>,
  );

  yield* shot("32", (function* (): ThreadGenerator {
    const budget = D["32"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // clean cut: the quiz world fades fast, the recap line fades in whole
    yield* w32().opacity(1, 0.25, easeOutCubic);
    yield* all(w28().opacity(0, 0.25, easeInCubic), closing().opacity(1, 0.5, easeOutCubic));
    yield* (closing().children()[1] as Txt).opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.8);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
    // hold a beat after the dialogue, then cut to black
    yield* black().opacity(1, 0.4);
  })(), w32());
});
