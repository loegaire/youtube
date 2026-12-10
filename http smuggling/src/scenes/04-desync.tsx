// Scene 04 — THE DESYNC. One byte strip; front-end and back-end markers land
// in different places; the leftover detaches and becomes the next request;
// the three classic variant labels appear.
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
  ByteStrip,
  CaptionRail,
  C,
  EndMarker,
  FA,
  MONO,
  Packet,
  ShotRunner,
  cameraTravel,
  type StripCell,
} from "../components";

const D: Record<string, number> = { "12": 13.7, "13": 16.033333333333335 };

const CAPS: Record<string, string> = {
  "12": "Request smuggling is when the front-end and back-end disagree about where a request ends. The front-end thinks it forwarded one complete request. The back-end thinks that request finished earlier.",
  "13": "The leftover bytes stay in the connection and become the start of the next request. This is called a desync. It comes in three classic forms, named after which header each server follows, front-end first.",
};

const stripCells: StripCell[] = [
  ...("POST /login" /* the visible request head */).split("").map((t) => ({ t, n: 1, c: C.user })),
  { t: "\\r\\n\\r\\n", n: 2, c: C.amber },
  ...("GET /admin" /* body the parsers argue over */).split("").map((t) => ({ t, n: 1, c: C.mintSoft })),
  { t: "\\r\\n\\r\\n", n: 2, c: C.amber },
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE DESYNC" index="04" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 12: two markers, two truths --------------------------
  const w12 = createRef<Node>();
  const stripWrap = createRef<Node>();
  const strip = createRef<ByteStrip>();
  const feMark = createRef<Node>();
  const beMark = createRef<Node>();
  const feSay = createRef<Node>();
  const beSay = createRef<Node>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <Txt text="ONE STREAM · TWO PARSERS" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-360} />
      <Node ref={stripWrap} y={-60}>
        <ByteStrip ref={strip} cells={stripCells} cellW={40} h={64} fs={22} />
      </Node>
      <Node ref={feMark} y={-160} opacity={0}>
        <EndMarker label="FRONT-END: END" color={C.fe} from="above" />
      </Node>
      <Node ref={beMark} y={40} opacity={0}>
        <EndMarker label="BACK-END: END" color={C.be} from="below" />
      </Node>
      <Node ref={feSay} x={-480} y={-280} opacity={0}>
        <Rect width={520} height={72} fill={C.panel} stroke={C.fe} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text="“I forwarded one complete request.”" fill={C.fe} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={beSay} x={-480} y={190} opacity={0}>
        <Rect width={520} height={72} fill={C.panel} stroke={C.be} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text="“This request finished earlier.”" fill={C.be} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  // marker x positions: right end of the strip vs middle
  const CW = 40;
  const total = stripCells.reduce((a, c) => a + c.n * CW + 5, -5);
  const feX = total / 2 - 10; // right edge
  const beX = 40; // middle-ish cell

  yield* shot("12", (function* (): ThreadGenerator {
    const budget = D["12"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w12().opacity(1, 0.45, easeOutCubic);
    for (const c of strip().cells) c.opacity(0);
    for (const c of strip().cells) {
      yield* c.opacity(1, 0.1, easeOutCubic);
    }
    // front-end marker lands at the right edge
    yield* all(feMark().opacity(1, 0.3, easeOutCubic), feMark().x(feX, 0.7, easeInOutCubic));
    const untilBe = budget * 0.38;
    if (T() < untilBe) yield* waitFor(untilBe - T());
    // back-end marker lands in the middle — the disagreement
    yield* all(beMark().opacity(1, 0.3, easeOutCubic), beMark().x(beX, 0.7, easeInOutCubic));
    const untilFeSay = budget * 0.55;
    if (T() < untilFeSay) yield* waitFor(untilFeSay - T());
    yield* feSay().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "track-right", 0.9);
    const untilBeSay = budget * 0.74;
    if (T() < untilBeSay) yield* waitFor(untilBeSay - T());
    yield* beSay().opacity(1, 0.35, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w12());

  // ---------------- shot 13: leftover becomes the next request -----------------
  const w13 = createRef<Node>();
  const leftCells = createRef<Node>();
  const nextEnv = createRef<Node>();
  const desyncTag = createRef<Node>();
  const variants = createRef<Node>();
  const vChips: Node[] = [];

  stage().add(
    <Node ref={w13} opacity={0}>
      <Txt text="DESYNC" fill={C.coral} fontFamily={MONO} fontSize={44} fontWeight={800} letterSpacing={10} y={-330} opacity={0} />
      <Node ref={stripWrap} y={-150}>
        <ByteStrip ref={strip} cells={stripCells} cellW={40} h={64} fs={22} />
      </Node>
      <Node ref={leftCells} y={-40} opacity={0}>
        {/* the leftover copy that detaches downward */}
        <Rect width={430} height={54} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text="leftover bytes" fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text="wait in the connection" fill={C.silver} fontFamily={MONO} fontSize={17} />
        </Rect>
      </Node>
      <Node ref={nextEnv} x={-560} y={110} opacity={0}>
        <Packet label="NEXT REQUEST" sub="from another user" color={C.user} w={320} />
      </Node>
      <Line points={[[-380, 110], [-160, -20]]} stroke={C.user} lineWidth={3} lineDash={[10, 8]} endArrow arrowSize={14} />
      <Node ref={desyncTag} x={280} y={110} opacity={0}>
        <Txt text="they glue together → the next request starts with smuggled bytes" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={700} />
      </Node>
      <Node ref={variants} y={250} opacity={0}>
        <Txt text="three classic forms — named for the header each server follows (front-end first)" fill={C.muted} fontFamily={MONO} fontSize={17} y={-40} />
        <Node>
          <Rect x={-480} width={280} height={58} fill={C.panel} stroke={C.cl} lineWidth={2.5} layout alignItems="center" justifyContent="center">
            <Txt text="CL.TE" fill={C.cl} fontFamily={MONO} fontSize={26} fontWeight={800} />
          </Rect>
          <Rect x={0} width={280} height={58} fill={C.panel} stroke={C.te} lineWidth={2.5} layout alignItems="center" justifyContent="center">
            <Txt text="TE.CL" fill={C.te} fontFamily={MONO} fontSize={26} fontWeight={800} />
          </Rect>
          <Rect x={480} width={280} height={58} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center">
            <Txt text="TE.TE" fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} />
          </Rect>
        </Node>
      </Node>
    </Node>,
  );

  // highlight the leftover cells (after the back-end's cut: after "POST /login"
  // and its \r\n\r\n terminator)
  const leftoverStart = "POST /login".length + 1;
  for (let i = leftoverStart; i < strip().cells.length; i++) {
    strip().cells[i].stroke(C.coral, 0);
  }

  yield* shot("13", (function* (): ThreadGenerator {
    const budget = D["13"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w13().opacity(1, 0.45, easeOutCubic);
    yield* leftCells().opacity(1, 0.4, easeOutCubic);
    const untilNext = budget * 0.3;
    if (T() < untilNext) yield* waitFor(untilNext - T());
    // next request arrives and attaches behind the leftover
    yield* all(nextEnv().opacity(1, 0.3, easeOutCubic), nextEnv().x(-240, 0.9, easeInOutCubic));
    yield* desyncTag().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const untilTag = budget * 0.55;
    if (T() < untilTag) yield* waitFor(untilTag - T());
    yield* w13().children()[0].opacity(1, 0.4, easeOutBack); // DESYNC headline
    const untilVariants = budget * 0.66;
    if (T() < untilVariants) yield* waitFor(untilVariants - T());
    yield* variants().opacity(1, 0.4, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w13());
});
