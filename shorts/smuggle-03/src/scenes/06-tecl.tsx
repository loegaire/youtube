// Scene 06 — VARIANT 2 · TE.CL. The reverse: front-end reads chunks, back-end
// trusts Content-Length: 4; the 92-byte "body" is really a whole request;
// quiz 3 (options 1/2/3) and the five stolen bytes.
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
  CodeEditor,
  FA,
  MONO,
  Packet,
  ParserBox,
  QuizCard,
  QuizOption,
  ShotRunner,
  TimerRing,
  UserFigure,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "19": 8.433333333333334, "20": 17.1, "21": 16.266666666666666, "22": 9.6, "23": 8.266666666666667 };

const CAPS: Record<string, string> = {
  "19": "TE.CL is the reverse. Now the front-end reads chunks, and the back-end reads Content-Length.",
  "20": "The front-end sees a chunk of size 5c in hexadecimal, which is 92 bytes. Those 92 bytes look like a whole second request, but to the front-end they are only data. Then comes the zero chunk, so it forwards everything.",
  "21": "The back-end trusts Content-Length, which says 4. Four bytes covers just \"5c\" and its line break. The request ends there. Everything after it, starting with GPOST, is treated as a new request.",
  "22": "The hidden request claims 15 bytes of body, but only 10 are there. What does the back-end do?",
  "23": "The answer is option 2. It waits, then takes the missing 5 bytes from whoever sends the next request.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail({ y: 660 });
  // bigger subtitle treatment for Shorts: re-style the rail's panel + text
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(330).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(52).lineHeight(66);
  railTxt.opacity(0.95);
  const stage = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
      <Backdrop tag="VARIANT 2 · TE.CL" index="06" />
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 19: tags swap ----------------------------------------
  const w19 = createRef<Node>();
  const code = createRef<CodeEditor>();
  const swapA = createRef<Rect>();
  const swapB = createRef<Rect>();

  stage().add(
    <Node ref={w19} opacity={0}>
      <Node x={-620} y={-300}>
        <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} w={300} h={110} />
        <Rect ref={swapA} y={92} width={260} height={40} fill={C.canvas} stroke={C.cl} lineWidth={2} layout alignItems="center" justifyContent="center" opacity={0}>
          <Txt text="reads CONTENT-LENGTH" fill={C.cl} fontFamily={MONO} fontSize={16} fontWeight={800} />
        </Rect>
      </Node>
      <Node x={620} y={-300}>
        <ParserBox title="BACK-END" icon={FA.code} accent={C.be} w={300} h={110} />
        <Rect ref={swapB} y={92} width={260} height={40} fill={C.canvas} stroke={C.te} lineWidth={2} layout alignItems="center" justifyContent="center" opacity={0}>
          <Txt text="reads TRANSFER-ENCODING" fill={C.te} fontFamily={MONO} fontSize={16} fontWeight={800} />
        </Rect>
      </Node>
      <Line points={[[-470, -300], [470, -300]]} stroke={C.pipe} lineWidth={5} />
      <CodeEditor ref={code} x={0} y={120} w={900} h={470} title="ATTACKER → REQUEST" accent={C.attacker} fs={22} />
    </Node>,
  );

  code().setLines(
    [
      [{ t: "POST / ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "4", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "5c", c: C.coral }, { t: "\\r\\n", c: C.dim }],
      [{ t: "GPOST / ", c: C.coral }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Type: ", c: C.dim }, { t: "application/x-www-form-urlencoded", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "15", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "x=1", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
    ],
    28,
  );

  yield* shot("19", (function* (): ThreadGenerator {
    const budget = D["19"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w19().opacity(1, 0.45, easeOutCubic);
    yield* code().typeAll(46, 0.05);
    const untilSwap = budget * 0.62;
    if (T() < untilSwap) yield* waitFor(untilSwap - T());
    // the tags swap places
    yield* all(swapA().opacity(1, 0.35, easeOutCubic), swapB().opacity(1, 0.35, easeOutCubic));
    yield* cameraTravel(stage(), "push", 0.8);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w19());

  // ---------------- shot 20: the front-end reads 0x5c = 92 --------------------
  const w20 = createRef<Node>();
  let bigHi: Rect;
  const feTag = createRef<Node>();
  const zeroTag = createRef<Node>();

  stage().add(
    <Node ref={w20} opacity={0}>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-640} y={-280} w={320} h={120} reads="TRANSFER-ENCODING" />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={640} y={-280} w={320} h={120} reads="CONTENT-LENGTH: 4" />
      <Line points={[[-480, -280], [480, -280]]} stroke={C.pipe} lineWidth={5} />
      <CodeEditor ref={code} x={-330} y={90} w={720} h={470} title="FRONT-END READING" accent={C.fe} fs={21} />
      <Node ref={feTag} x={560} y={-120} opacity={0}>
        <Rect width={360} height={120} fill={C.panel} stroke={C.fe} lineWidth={2} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text="chunk 0x5c = 92 bytes" fill={C.fe} fontFamily={MONO} fontSize={22} fontWeight={800} />
          <Txt text="looks like a request — it's DATA to me" fill={C.silver} fontFamily={MONO} fontSize={16} />
        </Rect>
      </Node>
      <Node ref={zeroTag} x={560} y={110} opacity={0}>
        <Rect width={360} height={96} fill={C.panel} stroke={C.fe} lineWidth={2} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text="zero chunk → done" fill={C.fe} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text="forward EVERYTHING" fill={C.mint} fontFamily={MONO} fontSize={17} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  code().setLines(
    [
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "5c", c: C.coral }, { t: "\\r\\n", c: C.dim }, { t: "  ← 0x5c = 92 bytes", c: C.coral }],
      [{ t: "GPOST / ", c: C.coral }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Type: ", c: C.dim }, { t: "application/x-www-form-urlencoded", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "15", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "x=1", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }, { t: "  ← zero chunk", c: C.fe }],
      [{ t: "\\r\\n", c: C.dim }],
    ],
    40,
  );
  bigHi = code().highlight(2, 0, 9, C.fe);

  yield* shot("20", (function* (): ThreadGenerator {
    const budget = D["20"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w20().opacity(1, 0.45, easeOutCubic);
    yield* code().revealLines(1.4);
    // the 92-byte bracket
    yield* bigHi.opacity(0.2, 0.5, easeOutCubic);
    yield* feTag().opacity(1, 0.4, easeOutCubic);
    const untilZero = budget * 0.62;
    if (T() < untilZero) yield* waitFor(untilZero - T());
    yield* zeroTag().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w20());

  // ---------------- shot 21: the back-end trusts CL: 4 ------------------------
  const w21 = createRef<Node>();
  const beCode = createRef<CodeEditor>();
  let clHi: Rect;
  const detached = createRef<Node>();

  stage().add(
    <Node ref={w21} opacity={0}>
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={640} y={-280} w={320} h={120} reads="CONTENT-LENGTH: 4" />
      <CodeEditor ref={beCode} x={-330} y={40} w={720} h={470} title="BACK-END READING" accent={C.be} fs={21} />
      <Node ref={detached} x={560} y={40} opacity={0}>
        <Rect width={360} height={200} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={8}>
          <Txt text="EVERYTHING AFTER" fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text="starts with GPOST" fill={C.silver} fontFamily={MONO} fontSize={17} />
          <Txt text="= a NEW request" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  beCode().setLines(
    [
      [{ t: "POST / ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "4", c: C.ink }, { t: "  ← trusts this", c: C.be }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "5c", c: C.coral }, { t: "\\r\\n", c: C.dim }, { t: "  ← 4 bytes: 5c + \\r\\n", c: C.be }],
      [{ t: "GPOST / ", c: C.coral }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Type: …", c: C.dim }],
      [{ t: "Content-Length: 15", c: C.cl }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "x=1", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
    ],
    36,
  );
  clHi = beCode().highlight(5, 0, 2, C.be);

  yield* shot("21", (function* (): ThreadGenerator {
    const budget = D["21"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w21().opacity(1, 0.45, easeOutCubic);
    yield* beCode().revealLines(1.6);
    yield* clHi.opacity(0.25, 0.4, easeOutCubic);
    const untilDet = budget * 0.55;
    if (T() < untilDet) yield* waitFor(untilDet - T());
    yield* detached().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w21());

  // ---------------- shot 22: quiz 3 -------------------------------------------
  const w22 = createRef<Node>();
  const quiz3 = createRef<QuizCard>();
  const qo1 = createRef<Node>();
  const qo2 = createRef<Node>();
  const qo3 = createRef<Node>();
  const ring3Wrap = createRef<Node>();
  const ring3 = createRef<TimerRing>();

  stage().add(
    <Node ref={w22} opacity={0}>
      <QuizCard
        ref={quiz3}
        n="3"
        question="The smuggled request says Content-Length: 15, but fewer body bytes follow. What happens?"
        w={1360}
        y={-230}
      />
      <QuizOption ref={qo1} n="1" text="Error at once" x={-330} y={40} accent={C.silver} w={560} />
      <QuizOption ref={qo2} n="2" text="Back-end takes bytes from the next request" x={330} y={40} accent={C.silver} w={620} />
      <QuizOption ref={qo3} n="3" text="Nothing" x={0} y={130} accent={C.silver} w={560} />
      <Node ref={ring3Wrap} x={740} y={-190} opacity={0}>
        <TimerRing ref={ring3} seconds={5} />
      </Node>
    </Node>,
  );

  yield* shot("22", (function* (): ThreadGenerator {
    const budget = D["22"] - 1.0;
    const T = () => clock() - 0.3;
    yield* all(w22().opacity(1, 0.4, easeOutCubic), quiz3().scale(1, 0.5, easeOutBack));
    yield* all(qo1().opacity(1, 0.3, easeOutCubic), qo1().position.y(50, 0.3, easeOutCubic));
    yield* all(qo2().opacity(1, 0.3, easeOutCubic), qo2().position.y(50, 0.3, easeOutCubic));
    yield* all(qo3().opacity(1, 0.3, easeOutCubic), qo3().position.y(140, 0.3, easeOutCubic));
    const untilRing = budget * 0.3;
    if (T() < untilRing) yield* waitFor(untilRing - T());
    yield* ring3Wrap().opacity(1, 0.25, easeOutCubic);
    yield* ring3().run(5);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w22());

  // ---------------- shot 23: option 2 — the five stolen bytes ------------------
  const w23 = createRef<Node>();
  const lose1 = createRef<Node>();
  const lose2 = createRef<Node>();
  const winOpt = createRef<Node>();
  const smuggleBody = createRef<CodeEditor>();
  const stolen = createRef<Node>();
  const victim = createRef<Node>();

  stage().add(
    <Node ref={w23} opacity={0}>
      <QuizCard n="3" question="CL says 15, fewer bytes follow. What does the back-end do?" w={1300} y={-300} />
      <Node ref={lose1} x={-330} y={-120} opacity={0.25}>
        <QuizOption n="1" text="Error at once" accent={C.silver} w={560} />
      </Node>
      <Node ref={winOpt} x={330} y={-120}>
        <Rect width={620} height={62} fill={C.raised} stroke={C.mint} lineWidth={4} layout alignItems="center" paddingLeft={18} gap={14}>
          <Rect width={44} height={44} fill={C.mint} layout alignItems="center" justifyContent="center">
            <Txt text="2" fill={C.canvas} fontFamily={MONO} fontSize={24} fontWeight={800} />
          </Rect>
          <Txt text="waits — takes bytes from the NEXT request" fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={lose2} x={0} y={-30} opacity={0.25}>
        <QuizOption n="3" text="Nothing" accent={C.silver} w={560} />
      </Node>
      <CodeEditor ref={smuggleBody} x={330} y={190} w={620} h={220} title="SMUGGLED REQUEST" accent={C.coral} fs={20} />
      <Node ref={stolen} x={-300} y={120} opacity={0}>
        <Packet label="5 BODY BYTES" sub="taken from user B" color={C.coral} w={320} />
      </Node>
      <Node ref={victim} x={-300} y={230} opacity={0}>
        <UserFigure label="USER B" color={C.user} scale={0.7} />
      </Node>
    </Node>,
  );

  smuggleBody().setLines(
    [
      [{ t: "POST / HTTP/1.1", c: C.coral }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "15", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "x=1&pas", c: C.coral }, { t: "sword=…", c: C.dim }],
    ],
    40,
  );

  yield* shot("23", (function* (): ThreadGenerator {
    const budget = D["23"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w23().opacity(1, 0.4, easeOutCubic);
    yield* winOpt().scale(1.05, 0.35, easeOutBack);
    const untilSteal = budget * 0.4;
    if (T() < untilSteal) yield* waitFor(untilSteal - T());
    // the five bytes fly from user B's request into the smuggled body
    yield* all(victim().opacity(1, 0.3, easeOutCubic), stolen().opacity(1, 0.3, easeOutCubic));
    yield* all(stolen().x(60, 1.0, easeInOutCubic), stolen().y(190, 1.0, easeInOutCubic));
    yield* all(stolen().opacity(0, 0.3, easeInCubic), smuggleBody().highlight(3, 0, 7, C.coral).opacity(0.25, 0.3, easeOutCubic));
    yield* cameraTravel(stage(), "push", 0.8);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w23());
});
