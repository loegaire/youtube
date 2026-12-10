// Scene 07 — VARIANT 3 · TE.TE. Both servers speak chunked, so the attacker
// must disguise the header: a wrong value one server still accepts, or an
// extra space before the colon. The ignoring side falls back to CL — desync.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  C,
  FA,
  MONO,
  ParserBox,
  ShotRunner,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "24": 8.433333333333334, "25": 20.633333333333333 };

const CAPS: Record<string, string> = {
  "24": "In TE.TE, both servers support chunked encoding. So at first it looks like they will always agree.",
  "25": "The attacker disguises the header, for example with a wrong value or an extra space before the colon. If one server still accepts it and the other ignores it, the ignoring server falls back to Content-Length. Then we are back to CL.TE or TE.CL.",
};

function Inspector({ label, accent, x, y }: { label: string; accent: string; x: number; y: number }) {
  return (
    <Node x={x} y={y}>
      <ParserBox title={label} icon={FA.server} accent={accent} w={420} h={120} />
      <Node y={116}>
        <Rect width={420} height={72} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text="Transfer-Encoding: chunked" fill={C.mintSoft} fontFamily={MONO} fontSize={19} />
        </Rect>
      </Node>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="VARIANT 3 · TE.TE" index="07" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 24: both agree (for now) -----------------------------
  const w24 = createRef<Node>();
  const feInsp = createRef<Node>();
  const beInsp = createRef<Node>();
  const checkA = createRef<Txt>();
  const checkB = createRef<Txt>();

  stage().add(
    <Node ref={w24} opacity={0}>
      <Txt text="BOTH SERVERS SPEAK CHUNKED" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-330} />
      <Inspector label="FRONT-END" accent={C.fe} x={-400} y={-60} />
      <Inspector label="BACK-END" accent={C.be} x={400} y={-60} />
      <Txt ref={checkA} text={FA.check} fill={C.mint} fontFamily={MONO} fontSize={40} x={-400} y={110} opacity={0} />
      <Txt ref={checkB} text={FA.check} fill={C.mint} fontFamily={MONO} fontSize={40} x={400} y={110} opacity={0} />
      <Txt text="…so it looks like they will always agree" fill={C.silver} fontFamily={MONO} fontSize={20} y={220} opacity={0} />
    </Node>,
  );

  yield* shot("24", (function* (): ThreadGenerator {
    const budget = D["24"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w24().opacity(1, 0.45, easeOutCubic);
    yield* checkA().opacity(1, 0.3, easeOutBack);
    yield* checkB().opacity(1, 0.3, easeOutBack);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w24());

  // ---------------- shot 25: disguise the header ------------------------------
  const w25 = createRef<Node>();
  const dis1 = createRef<Node>();
  const dis2 = createRef<Node>();
  const verdictA = createRef<Node>();
  const verdictB = createRef<Node>();
  const fallback = createRef<Node>();

  stage().add(
    <Node ref={w25} opacity={0}>
      <Txt text="DISGUISE THE HEADER" fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing={6} y={-350} />
      <Inspector label="FRONT-END" accent={C.fe} x={-400} y={-140} />
      <Inspector label="BACK-END" accent={C.be} x={400} y={-140} />
      <Node ref={dis1} x={0} y={40} opacity={0}>
        <Rect width={900} height={58} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text="1" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} />
          <Txt text="Transfer-Encoding: xchunked" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} />
          <Txt text="wrong value — one server still accepts it" fill={C.silver} fontFamily={MONO} fontSize={17} />
        </Rect>
      </Node>
      <Node ref={dis2} x={0} y={120} opacity={0}>
        <Rect width={900} height={58} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text="2" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} />
          <Txt text="Transfer-Encoding : chunked" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} />
          <Txt text="extra space before the colon" fill={C.silver} fontFamily={MONO} fontSize={17} />
        </Rect>
      </Node>
      <Node ref={verdictA} x={-400} y={-140} opacity={0}>
        <Rect y={92} width={420} height={44} fill={C.canvas} stroke={C.mint} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text={`${FA.check}  ACCEPTS IT`} fill={C.mint} fontFamily={MONO} fontSize={18} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={verdictB} x={400} y={-140} opacity={0}>
        <Rect y={92} width={420} height={44} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text={`${FA.xmark}  IGNORES IT → falls back to Content-Length`} fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={fallback} y={250} opacity={0}>
        <Rect width={820} height={64} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text="→ we are back to CL.TE or TE.CL" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("25", (function* (): ThreadGenerator {
    const budget = D["25"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w25().opacity(1, 0.45, easeOutCubic);
    // disguise 1
    yield* dis1().opacity(1, 0.35, easeOutCubic);
    yield* dis1().x(0, 0.1);
    yield* dis1().scale(1.03, 0.25, easeOutBack);
    const untilV1 = budget * 0.34;
    if (T() < untilV1) yield* waitFor(untilV1 - T());
    yield* all(verdictA().opacity(1, 0.3, easeOutCubic), verdictB().opacity(1, 0.3, easeOutCubic));
    // disguise 2
    const untilD2 = budget * 0.5;
    if (T() < untilD2) yield* waitFor(untilD2 - T());
    yield* dis2().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const untilFb = budget * 0.74;
    if (T() < untilFb) yield* waitFor(untilFb - T());
    yield* fallback().opacity(1, 0.4, easeOutCubic);
    yield* fallback().scale(1.04, 0.3, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w25());
});
