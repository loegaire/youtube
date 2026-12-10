// Scene 04 — QUIZ 1. Empty cache, cacheable page, cookies unkeyed: how often is
// the origin asked? Ring runs AFTER the question speech, aligned from D.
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
  Backdrop,
  C,
  CaptionRail,
  Chip,
  FA,
  MONO,
  QuizCard,
  ShotRunner,
  TimerRing,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "12": 16.666666666666668, "13": 15.233333333333333 };
const RING = 5;

const CAPS: Record<string, string> = {
  "12": "Quick question. The cache is empty, the page is cacheable and cookies are not in the key. How often is the server asked? Take a few seconds.",
  "13": "The answer is option 2, once. The cookie is not in the key, so the second user gets the first user's response. If the page changed with the cookie, the second user now sees the wrong theme.",
};

function ReqCard({
  x,
  y,
  title,
  cookie,
  color,
}: {
  x: number;
  y: number;
  title: string;
  cookie: string;
  color: string;
}) {
  return (
    <Rect x={x} y={y} width={520} height={150} fill={C.panel} stroke={color} lineWidth={2.5}>
      <Rect width={520} height={36} y={-57} fill={C.raised}>
        <Txt text={`${FA.paperPlane}  ${title}`} fill={color} fontFamily={MONO} fontSize={16} fontWeight={700} x={-242} offsetX={-1} />
      </Rect>
      <Rect width={520} height={2} y={-39} fill={C.rule} />
      <Txt text="GET /products?id=5" fill={C.key} fontFamily={MONO} fontSize={19} x={-242} y={-12} offsetX={-1} />
      <Txt text={`Cookie: ${cookie}`} fill={C.unkeyed} fontFamily={MONO} fontSize={19} x={-242} y={24} offsetX={-1} />
    </Rect>
  );
}

function AnswerOption({
  x,
  y,
  n,
  text,
}: {
  x: number;
  y: number;
  n: string;
  text: string;
}) {
  return (
    <Rect x={x} y={y} width={390} height={84} fill={C.panel} stroke={C.rule} lineWidth={2.5} layout alignItems="center" paddingLeft={16} gap={14}>
      <Rect width={52} height={52} fill={C.canvas} stroke={C.muted} lineWidth={2} layout alignItems="center" justifyContent="center">
        <Txt text={n} fill={C.muted} fontFamily={MONO} fontSize={26} fontWeight={800} />
      </Rect>
      <Txt text={text} fill={C.ink} fontFamily={MONO} fontSize={22} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ  ·  WHAT IS IN THE KEY?" index="04" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 12: question + requests + options + ring -------------
  const w12 = createRef<Node>();
  const quiz12 = createRef<QuizCard>();
  const reqA = createRef<Node>();
  const reqB = createRef<Node>();
  const opts = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const ring12 = createRef<TimerRing>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <Txt text="EMPTY CACHE · CACHEABLE PAGE · COOKIES UNKEYED" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={5} y={-392} />
      <QuizCard ref={quiz12} x={0} y={-306} opacity={0} n="1" question="Empty cache, cacheable page, cookies not in the key. How often is the origin asked?" w={1180} />
      <Node ref={reqA} opacity={0} x={-30} y={38}>
        <ReqCard x={-320} y={-128} title="REQUEST 1" cookie="session=alice" color={C.mint} />
      </Node>
      <Node ref={reqB} opacity={0} x={30} y={38}>
        <ReqCard x={320} y={-128} title="REQUEST 2" cookie="session=bob" color={C.mintSoft} />
      </Node>
      {[
        { x: -420, n: "1", t: "The server twice" },
        { x: 0, n: "2", t: "The server once" },
        { x: 420, n: "3", t: "Never cached" },
      ].map((o, i) => (
        <Node ref={opts[i]} key={String(i)} x={o.x} y={78} opacity={0} scale={0.94}>
          <AnswerOption x={0} y={0} n={o.n} text={o.t} />
        </Node>
      ))}
      <TimerRing ref={ring12} x={742} y={-120} opacity={0} seconds={RING} />
    </Node>,
  );

  yield* shot(
    "12",
    (function* (): ThreadGenerator {
      const budget = D["12"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w12().opacity(1, 0.45, easeOutCubic);
      yield* all(
        quiz12().opacity(1, 0.4, easeOutCubic),
        quiz12().y(-306, 0.4, easeOutCubic),
      );
      yield* cameraTravel(stage(), "push", 0.8);
      yield* all(reqA().opacity(1, 0.35, easeOutCubic), reqB().opacity(1, 0.35, easeOutCubic));
      for (let i = 0; i < 3; i++) {
        yield* all(opts[i]().opacity(1, 0.26, easeOutCubic), opts[i]().scale(1, 0.26, easeOutCubic));
      }
      // ring + ticks start exactly when the question speech ends
      const ringAt = D["12"] - RING - 0.9;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      ring12().opacity(1);
      yield* ring12().run(RING);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w12(),
  );

  // ---------------- shot 13: option 2 + unkeyed cookies + verdict -----------
  const w13 = createRef<Node>();
  const pick = createRef<Node>();
  const unkeyed = [createRef<Node>(), createRef<Node>()];
  const verdict = createRef<Node>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <Txt text="THE COOKIE NEVER REACHED THE KEY" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={5} y={-392} />
      <Node x={-30} y={-20}>
        <ReqCard x={-320} y={-128} title="REQUEST 1" cookie="session=alice" color={C.mint} />
      </Node>
      <Node x={30} y={-20}>
        <ReqCard x={320} y={-128} title="REQUEST 2" cookie="session=bob" color={C.mintSoft} />
      </Node>
      <Node ref={unkeyed[0]} x={-320} y={-118} rotation={-4} opacity={0}>
        <Rect height={44} paddingLeft={14} paddingRight={14} fill={C.canvas} stroke={C.unkeyed} lineWidth={3} layout alignItems="center">
          <Txt text="UNKEYED" fill={C.unkeyed} fontFamily={MONO} fontSize={18} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
      <Node ref={unkeyed[1]} x={320} y={-118} rotation={-4} opacity={0}>
        <Rect height={44} paddingLeft={14} paddingRight={14} fill={C.canvas} stroke={C.unkeyed} lineWidth={3} layout alignItems="center">
          <Txt text="UNKEYED" fill={C.unkeyed} fontFamily={MONO} fontSize={18} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
      <Node ref={pick} x={0} y={92}>
        <Rect width={470} height={96} fill={C.raised} stroke={C.mint} lineWidth={5} layout alignItems="center" paddingLeft={18} gap={16}>
          <Rect width={60} height={60} fill={C.canvas} stroke={C.mint} lineWidth={3} layout alignItems="center" justifyContent="center">
            <Txt text="2" fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} />
          </Rect>
          <Txt text="The server once" fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} />
          <Txt text={FA.check} fill={C.mint} fontFamily={MONO} fontSize={30} x={190} />
        </Rect>
      </Node>
      <Node ref={verdict} x={0} y={224} opacity={0}>
        <Rect width={980} height={70} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={22} />
          <Txt text="Second user inherits the first user's response — and possibly the wrong theme." fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "13",
    (function* (): ThreadGenerator {
      const budget = D["13"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w13().opacity(1, 0.45, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      yield* all(unkeyed[0]().opacity(1, 0.3, easeOutCubic), unkeyed[1]().opacity(1, 0.3, easeOutCubic));
      yield* all(pick().scale(1.05, 0.3, easeOutCubic), verdict().opacity(1, 0.4, easeOutCubic));
      yield* pick().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w13(),
  );
});
