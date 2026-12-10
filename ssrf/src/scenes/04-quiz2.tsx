// Scene 04 — Quiz #2: the CORS misconfiguration trap.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via the `t` ledger.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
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
  CodePanel,
  FA,
  MONO,
  QuizTimer,
  Stamp,
  cameraTravel,
  type Span,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "8": 42.47 };

const CAPS: Record<string, string> = {
  "8": "Which config lets an attacker steal logged-in data? Config B — browsers reject wildcard * with credentials as a safety net, so the dangerous one is middleware that blindly reflects the incoming Origin header. Origin: null with credentials is the same hole.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="CROSS-ORIGIN" index="04" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  function* shot(id: string, body: ThreadGenerator) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        yield* body;
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // --- shot 8: config A vs config B -------------------------------------------
  const quiz = createRef<Node>();
  const qChip = createRef<Rect>();
  const timer = createRef<QuizTimer>();
  const cfgA = createRef<CodePanel>();
  const cfgB = createRef<CodePanel>();
  const stampB = createRef<Node>();
  const safeChip = createRef<Rect>();
  const reflectChip = createRef<Rect>();
  const nullChip = createRef<Rect>();
  const vsLine = createRef<Line>();

  stage().add(
    <Node ref={quiz} opacity={0}>
      <Rect ref={qChip} width={1300} height={96} y={-360} fill={C.panel} stroke={C.amber} lineWidth={3}>
        <Txt text={`${FA.circleQuestion}  QUICK CHECK #2 — WHICH CONFIG STEALS LOGGED-IN DATA?`} fill={C.amber} fontFamily={MONO} fontSize={24} fontWeight={700} />
      </Rect>
      <Node x={0} y={-270} scale={0.78}>
        <QuizTimer ref={timer} />
      </Node>
      <Line ref={vsLine} points={[[0, -180], [0, 330]]} stroke={C.rule} lineWidth={3} lineDash={[12, 10]} />
      {/* CONFIG A */}
      <Node x={-480} y={80}>
        <CodePanel
          ref={cfgA}
          title="CONFIG A — WILDCARD"
          accent={C.mint}
          w={620}
          h={330}
          fs={21}
        />
        <Rect ref={safeChip} width={520} height={54} y={210} fill={C.canvas} stroke={C.mint} lineWidth={2} layout alignItems="center" gap={12} opacity={0}>
          <Txt text={FA.shieldHalved} fill={C.mint} fontFamily={MONO} fontSize={20} />
          <Txt text="BROWSER REJECTS * + CREDENTIALS" fill={C.mint} fontFamily={MONO} fontSize={18} fontWeight={700} />
        </Rect>
      </Node>
      {/* CONFIG B */}
      <Node x={480} y={80}>
        <CodePanel
          ref={cfgB}
          title="CONFIG B — REFLECTED ORIGIN"
          accent={C.coral}
          w={620}
          h={330}
          fs={21}
        />
        <Rect ref={reflectChip} width={560} height={54} y={210} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" gap={12} opacity={0}>
          <Txt text={FA.arrowsRotate} fill={C.coral} fontFamily={MONO} fontSize={20} />
          <Txt text="MIDDLEWARE COPIES ANY REQUEST ORIGIN" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
        </Rect>
        <Stamp ref={stampB} text="THE HOLE" color={C.coral} w={340} x={130} y={-110} opacity={0} />
      </Node>
      <Rect ref={nullChip} width={640} height={54} y={388} fill={C.panel} stroke={C.amber} lineWidth={2} layout alignItems="center" gap={14} opacity={0}>
        <Txt text={FA.triangleExclamation} fill={C.amber} fontFamily={MONO} fontSize={22} />
        <Txt text="Origin: null + credentials = SAME HOLE" fill={C.amber} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Rect>
    </Node>,
  );

  const linesA: Span[][] = [
    [{ t: "Access-Control-Allow-Origin: *", c: C.mint }],
    [{ t: "Access-Control-Allow-Credentials: true", c: C.mintSoft }],
    [{ t: "", c: C.mintSoft }],
    [{ t: "// browser: rejected as", c: C.muted }, { t: " unsafe", c: C.coral }],
  ];
  const linesB: Span[][] = [
    [{ t: "Access-Control-Allow-Origin:", c: C.mintSoft }],
    [{ t: "  $request.origin", c: C.coral }, { t: "   // reflected!", c: C.muted }],
    [{ t: "Access-Control-Allow-Credentials: true", c: C.mintSoft }],
    [{ t: "// free-prizes.evil → allowed", c: C.coral }],
  ];
  cfgA().setLines(linesA);
  cfgB().setLines(linesB);

  // @shot 8 — quiz #2
  yield* shot("8", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["8"] - 0.6;

    yield* quiz().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(qChip().scale(1.05, 0.4, easeOutBack), qChip().scale(1, 0.2, easeOutCubic));
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;

    // configs type in quickly, then the countdown runs (visible tick capped at 6s)
    const remain = budget - t - 5.4;
    const countdown = Math.max(3, Math.round(remain));
    yield* all(
      (function* (): ThreadGenerator {
        yield* cfgA().revealLines(1.4);
      })(),
      (function* (): ThreadGenerator {
        yield* cfgB().revealLines(1.4);
      })(),
    );
    t += 1.4;
    const tRun = Math.min(6, countdown);
    yield* timer().run(tRun);
    t += tRun;
    yield* waitFor(Math.max(0.02, countdown - tRun));
    t += countdown - tRun;

    // verdict: B is the hole, A is protected by the browser safety net
    yield* all(stampB().opacity(1, 0.25, easeInCubic), stampB().scale(1.6, 0.25, easeInCubic));
    t += 0.25;
    yield* stampB().scale(1, 0.25, easeOutBack);
    t += 0.25;
    yield* reflectChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* safeChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* nullChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;

    let idle = budget - t;
    while (idle > 1.2) {
      yield* all(stampB().rotation(-2, 0.6, easeInOutCubic), reflectChip().y(206, 0.6, easeInOutCubic));
      yield* all(stampB().rotation(0, 0.6, easeInOutCubic), reflectChip().y(210, 0.6, easeInOutCubic));
      idle -= 1.2;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());
});
