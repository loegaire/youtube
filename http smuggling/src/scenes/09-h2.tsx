// Scene 09 — HTTP/2 DOWNGRADING. Binary frames carry their own length, but a
// front-end that rewrites HTTP/2 into HTTP/1.1 can inject a false
// content-length: the H2.CL variant.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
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
  Packet,
  ParserBox,
  ShotRunner,
  Stamp,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "30": 10.833333333333334, "31": 10.833333333333334, "32": 11.433333333333334 };

const CAPS: Record<string, string> = {
  "30": "You might think HTTP/2 fixes this. HTTP/2 sends data in frames that carry their own length, so there is little room to disagree.",
  "31": "But many front-ends accept HTTP/2 and then rewrite it as HTTP/1.1 for the back-end. This is called downgrading.",
  "32": "If a false content-length survives the rewrite, the back-end believes it, and the rest of the body is smuggled. This variant is called H2.CL.",
};

function H2Frame({ n, len, x, color, opacity = 0 }: { n: string; len: string; x: number; color: string; opacity?: number }) {
  return (
    <Node x={x} opacity={opacity}>
      <Rect width={190} height={64} fill={C.panel} stroke={color} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
        <Txt text={n} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={800} />
        <Rect width={64} height={30} fill={C.canvas} stroke={C.mint} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text={`len ${len}`} fill={C.mint} fontFamily={MONO} fontSize={13} fontWeight={700} />
        </Rect>
      </Rect>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="HTTP/2 DOWNGRADING" index="09" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 30: frames with their own lengths ---------------------
  const w30 = createRef<Node>();
  const framesWrap = createRef<Node>();
  const bottomNote = createRef<Txt>();
  const h2Wire = createRef<Line>();
  const fe30 = createRef<Node>();

  stage().add(
    <Node ref={w30} opacity={0}>
      <Txt text="HTTP/2 · BINARY FRAMES" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-340} />
      <ParserBox title="CLIENT" icon={FA.laptop} accent={C.user} x={-660} y={-120} w={300} h={110} />
      <ParserBox ref={fe30} title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={120} y={-120} w={300} h={110} />
      <Line ref={h2Wire} points={[[-505, -120], [-35, -120]]} stroke={C.mint} lineWidth={5} />
      <Txt text="H2 · each frame carries its length" fill={C.dim} fontFamily={MONO} fontSize={15} x={-270} y={-88} />
      <Node ref={framesWrap} y={40}>
        <H2Frame n="HEADERS" len="37" x={-560} color={C.user} />
        <H2Frame n="DATA" len="120" x={-330} color={C.mintSoft} />
        <H2Frame n="DATA" len="0" x={-100} color={C.mintSoft} />
      </Node>
      <Txt
        ref={bottomNote}
        text="little room to disagree — the length is in the protocol"
        fill={C.silver}
        fontFamily={MONO}
        fontSize={19}
        y={170}
        opacity={0}
      />
    </Node>,
  );
  h2Wire().end(0);

  yield* shot("30", (function* (): ThreadGenerator {
    const budget = D["30"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w30().opacity(1, 0.45, easeOutCubic);
    yield* h2Wire().end(1, 0.8, easeInOutCubic);
    // frames ride the wire
    for (const f of framesWrap().children()) {
      yield* all(f.opacity(1, 0.25, easeOutCubic), f.x(f.x() + 40, 0.25, easeOutCubic));
      yield* waitFor(0.15);
    }
    yield* cameraTravel(stage(), "track-right", 1.0);
    yield* bottomNote().opacity(1, 0.4, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w30());

  // ---------------- shot 31: downgrade to HTTP/1.1 ----------------------------
  const w31 = createRef<Node>();
  const h1Text = createRef<Node>();
  const clLine = createRef<Txt>();
  const downgradeTag = createRef<Node>();

  stage().add(
    <Node ref={w31} opacity={0}>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-620} y={-140} w={320} h={120} reads="H2 IN" />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={640} y={-140} w={320} h={120} reads="H1.1 ONLY" />
      <Line points={[[-460, -140], [480, -140]]} stroke={C.pipe} lineWidth={5} />
      <Node ref={h1Text} x={10} y={90} opacity={0}>
        <Rect width={780} height={250} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Rect width={780} height={44} y={-103} fill={C.raised}>
            <Txt text="REBUILT AS HTTP/1.1 TEXT" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} />
          </Rect>
          <Txt text={"POST / HTTP/1.1\\r\\n"} fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={-350} offsetX={-1} y={-58} />
          <Txt text="…" fill={C.dim} fontFamily={MONO} fontSize={20} x={-350} offsetX={-1} y={-24} />
          <Txt
            ref={clLine}
            text={"content-length: 0\\r\\n   ← survives the rewrite?"}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={700}
            x={-350}
            offsetX={-1}
            y={10}
            opacity={0}
          />
        </Rect>
      </Node>
      <Node ref={downgradeTag} x={-620} y={140} opacity={0}>
        <Stamp text="DOWNGRADING" color={C.coral} size={22} rotate={-4} />
      </Node>
    </Node>,
  );

  yield* shot("31", (function* (): ThreadGenerator {
    const budget = D["31"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w31().opacity(1, 0.45, easeOutCubic);
    yield* h1Text().opacity(1, 0.5, easeOutCubic);
    const untilCl = budget * 0.5;
    if (T() < untilCl) yield* waitFor(untilCl - T());
    yield* clLine().opacity(1, 0.4, easeOutBack);
    yield* cameraTravel(stage(), "push", 0.9);
    const untilTag = budget * 0.74;
    if (T() < untilTag) yield* waitFor(untilTag - T());
    yield* downgradeTag().opacity(1, 0.4, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w31());

  // ---------------- shot 32: H2.CL --------------------------------------------
  const w32 = createRef<Node>();
  const be32 = createRef<Node>();
  const rest = createRef<Node>();
  const h2cl = createRef<Node>();

  stage().add(
    <Node ref={w32} opacity={0}>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-620} y={-200} w={320} h={110} />
      <ParserBox ref={be32} title="BACK-END" icon={FA.code} accent={C.be} x={640} y={-200} w={320} h={110} reads="content-length: 0" />
      <Line points={[[-460, -200], [480, -200]]} stroke={C.pipe} lineWidth={5} />
      <Node ref={rest} y={60} opacity={0}>
        <Rect width={720} height={130} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={6}>
          <Txt text="BODY AFTER 0 BYTES" fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text="detaches → smuggled" fill={C.silver} fontFamily={MONO} fontSize={17} />
        </Rect>
      </Node>
      <Node ref={h2cl} y={230} opacity={0}>
        <Rect width={420} height={70} fill={C.panel} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center">
          <Txt text="H2.CL" fill={C.coral} fontFamily={MONO} fontSize={34} fontWeight={800} letterSpacing={6} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("32", (function* (): ThreadGenerator {
    const budget = D["32"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w32().opacity(1, 0.45, easeOutCubic);
    yield* rest().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const untilTag = budget * 0.55;
    if (T() < untilTag) yield* waitFor(untilTag - T());
    yield* h2cl().opacity(1, 0.4, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w32());
});
