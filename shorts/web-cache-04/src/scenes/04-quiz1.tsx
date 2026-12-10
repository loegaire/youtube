// SHORT 04 — QUIZ (master scene 04, span 130.700-162.600 s).
// Question, two requests, three answers stacked vertically; 5 s ring; then the
// verdict. TEMPLATE v2 wrapper, S=0.85.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  C,
  CaptionRail,
  FA,
  MONO,
  QuizCard,
  ShotRunner,
  ShortBackdrop,
  TimerRing,
} from "../components";

const D: Record<string, number> = { "12": 16.666666666666668, "13": 15.233333333333333 };
const RING = 5;

const CAPS: Record<string, string> = {
  "12": "Empty cache, cacheable page, cookies not in the key. How often is the origin asked?",
  "13": "The answer is 2: once. The cookie is not in the key, so user two gets user one's response.",
};

const S = 0.85;
const FOCUS: Record<string, [number, number]> = {
  "12": [0, 10],
  "13": [0, 20],
};

function ReqCard({ x = 0, y = 0, title, cookie, color }: { x?: number; y?: number; title: string; cookie: string; color: string }) {
  return (
    <Rect x={x} y={y} width={480} height={176} fill={C.panel} stroke={color} lineWidth={2.5}>
      <Rect width={480} height={52} y={-62} fill={C.raised}>
        <Txt text={`${FA.paperPlane}  ${title}`} fill={color} fontFamily={MONO} fontSize={26} fontWeight={700} x={-222} offsetX={-1} />
      </Rect>
      <Rect width={480} height={2} y={-36} fill={C.rule} />
      <Txt text="GET /products?id=5" fill={C.key} fontFamily={MONO} fontSize={28} x={-222} y={-2} offsetX={-1} />
      <Txt text={`Cookie: ${cookie}`} fill={C.unkeyed} fontFamily={MONO} fontSize={28} x={-222} y={42} offsetX={-1} />
    </Rect>
  );
}

function AnswerOption({ n, text }: { n: string; text: string }) {
  return (
    <Rect width={760} height={96} fill={C.panel} stroke={C.rule} lineWidth={2.5} layout alignItems="center" paddingLeft={20} gap={18}>
      <Rect width={58} height={58} fill={C.canvas} stroke={C.muted} lineWidth={2} layout alignItems="center" justifyContent="center">
        <Txt text={n} fill={C.muted} fontFamily={MONO} fontSize={32} fontWeight={800} />
      </Rect>
      <Txt text={text} fill={C.ink} fontFamily={MONO} fontSize={38} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const cam = createRef<Node>();

  view.add(
    <>
      <ShortBackdrop tag="QUIZ · WHAT IS IN THE KEY?" index="04" />
      <Node ref={cam} scale={S} x={-S * FOCUS["12"][0]} y={-250 - S * FOCUS["12"][1]}>
        <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS, cam(), S, FOCUS);

  // ---------------- shot 12: question + requests + options + ring ---------
  const w12 = createRef<Node>();
  const quiz12 = createRef<QuizCard>();
  const reqA = createRef<Node>();
  const reqB = createRef<Node>();
  const opts = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const ring12 = createRef<TimerRing>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <Txt text="EMPTY CACHE · CACHEABLE PAGE · COOKIES UNKEYED" fill={C.muted} fontFamily={MONO} fontSize={30} letterSpacing={3} y={-530} />
      <QuizCard ref={quiz12} x={0} y={-320} opacity={0} n="1" question="Empty cache, cacheable page, cookies not in the key. How often is the origin asked?" w={1000} />
      <Node ref={reqA} opacity={0}>
        <ReqCard x={-250} y={-40} title="REQUEST 1" cookie="session=alice" color={C.mint} />
      </Node>
      <Node ref={reqB} opacity={0}>
        <ReqCard x={250} y={-40} title="REQUEST 2" cookie="session=bob" color={C.mintSoft} />
      </Node>
      {[
        { y: 150, n: "1", t: "The server twice" },
        { y: 262, n: "2", t: "The server once" },
        { y: 374, n: "3", t: "Never cached" },
      ].map((o, i) => (
        <Node ref={opts[i]} key={String(i)} x={-90} y={o.y} opacity={0} scale={0.94}>
          <AnswerOption n={o.n} text={o.t} />
        </Node>
      ))}
      <TimerRing ref={ring12} x={430} y={262} opacity={0} seconds={RING} />
    </Node>,
  );

  yield* shots.run(
    "12",
    (function* (): ThreadGenerator {
      const budget = D["12"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w12().opacity(1, 0.45, easeOutCubic);
      yield* all(quiz12().opacity(1, 0.4, easeOutCubic), quiz12().y(-320, 0.4, easeOutCubic));
      stage().scale(1.015, 0.8, easeOutCubic);
      yield* all(reqA().opacity(1, 0.35, easeOutCubic), reqB().opacity(1, 0.35, easeOutCubic));
      for (let i = 0; i < 3; i++) {
        yield* all(opts[i]().opacity(1, 0.26, easeOutCubic), opts[i]().scale(1, 0.26, easeOutCubic));
      }
      const ringAt = D["12"] - RING - 0.9;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      ring12().opacity(1);
      yield* ring12().run(RING);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w12(),
  );

  // ---------------- shot 13: answer + unkeyed cookie + verdict ------------
  const w13 = createRef<Node>();
  const pick = createRef<Node>();
  const unkeyed = [createRef<Node>(), createRef<Node>()];
  const verdict = createRef<Node>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <Txt text="THE COOKIE NEVER REACHED THE KEY" fill={C.muted} fontFamily={MONO} fontSize={32} letterSpacing={4} y={-392} />
      <Node x={-250} y={-230}>
        <ReqCard title="REQUEST 1" cookie="session=alice" color={C.mint} />
      </Node>
      <Node x={250} y={-230}>
        <ReqCard title="REQUEST 2" cookie="session=bob" color={C.mintSoft} />
      </Node>
      <Node ref={unkeyed[0]} x={-250} y={-112} rotation={-4} opacity={0}>
        <Rect height={60} paddingLeft={18} paddingRight={18} fill={C.canvas} stroke={C.unkeyed} lineWidth={3} layout alignItems="center">
          <Txt text="UNKEYED" fill={C.unkeyed} fontFamily={MONO} fontSize={28} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
      <Node ref={unkeyed[1]} x={250} y={-112} rotation={-4} opacity={0}>
        <Rect height={60} paddingLeft={18} paddingRight={18} fill={C.canvas} stroke={C.unkeyed} lineWidth={3} layout alignItems="center">
          <Txt text="UNKEYED" fill={C.unkeyed} fontFamily={MONO} fontSize={28} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
      <Node ref={pick} x={0} y={10}>
        <Rect width={720} height={110} fill={C.raised} stroke={C.mint} lineWidth={5} layout alignItems="center" paddingLeft={22} gap={18}>
          <Rect width={66} height={66} fill={C.canvas} stroke={C.mint} lineWidth={3} layout alignItems="center" justifyContent="center">
            <Txt text="2" fill={C.mint} fontFamily={MONO} fontSize={36} fontWeight={800} />
          </Rect>
          <Txt text="The server once" fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={700} />
          <Txt text={FA.check} fill={C.mint} fontFamily={MONO} fontSize={36} x={270} />
        </Rect>
      </Node>
      <Node ref={verdict} x={0} y={190} opacity={0}>
        <Rect width={1000} height={130} fill={C.canvas} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={14} paddingLeft={20} paddingRight={20}>
          <Txt text={`${FA.triangleExclamation}  user two inherits user one's response`} fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shots.run(
    "13",
    (function* (): ThreadGenerator {
      const budget = D["13"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w13().opacity(1, 0.45, easeOutCubic);
      stage().scale(1.015, 0.9, easeOutCubic);
      yield* all(unkeyed[0]().opacity(1, 0.3, easeOutCubic), unkeyed[1]().opacity(1, 0.3, easeOutCubic));
      yield* all(pick().scale(1.05, 0.3, easeOutCubic), verdict().opacity(1, 0.4, easeOutCubic));
      yield* pick().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w13(),
  );
});
