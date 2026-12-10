// Scene 05 — VARIANT 1 · CL.TE. The attacker's dual-header request; the
// front-end counts 6 bytes and forwards everything; the back-end stops at the
// zero chunk and leaves the G in the pipe; quiz 2; GPOST + the error reply.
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
  ByteStrip,
  CaptionRail,
  C,
  CodeEditor,
  ConnectionPipe,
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
  type Span,
} from "../components";

const D: Record<string, number> = { "14": 11.266666666666667, "15": 9.366666666666667, "16": 11.266666666666667, "17": 9.6, "18": 15.633333333333333 };

const CAPS: Record<string, string> = {
  "14": "First, CL.TE. The front-end reads Content-Length. The back-end reads Transfer-Encoding. The attacker sends one request that contains both.",
  "15": "The front-end counts 6 bytes: the zero, two line breaks of two bytes each, and the letter G. That matches, so it forwards everything.",
  "16": "The back-end reads chunks instead. It sees a chunk of size zero and decides the request is over. The G has not been read. It sits there waiting.",
  "17": "Your turn. The next user sends a POST request. What method does the back-end see?",
  "18": "It sees GPOST. The G is attached to the front of their request. The server does not know that method, so this innocent user gets an error. One letter is harmless, but the attacker can leave much more than one letter.",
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
      <Backdrop tag="VARIANT 1 · CL.TE" index="05" />
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 14: the dual-header request --------------------------
  const w14 = createRef<Node>();
  const code = createRef<CodeEditor>();
  const feBox = createRef<Node>();
  const beBox = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <ParserBox
        ref={feBox}
        title="FRONT-END"
        icon={FA.shuffle}
        accent={C.fe}
        x={-620}
        y={-260}
        w={300}
        h={130}
      />
      <ParserBox
        ref={beBox}
        title="BACK-END"
        icon={FA.code}
        accent={C.be}
        x={620}
        y={-260}
        w={300}
        h={130}
      />
      <Line points={[[-470, -260], [470, -260]]} stroke={C.pipe} lineWidth={5} />
      <CodeEditor ref={code} x={0} y={120} w={900} h={470} title="ATTACKER → REQUEST" accent={C.attacker} fs={25} />
    </Node>,
  );

  code().setLines(
    [
      [{ t: "POST / ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "6", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "G", c: C.coral }],
    ],
    52,
  );

  yield* shot("14", (function* (): ThreadGenerator {
    const budget = D["14"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w14().opacity(1, 0.45, easeOutCubic);
    // tags: who reads what
    feBox().add(
      <Rect y={92} width={260} height={40} fill={C.canvas} stroke={C.cl} lineWidth={2} layout alignItems="center" justifyContent="center">
        <Txt text="reads CONTENT-LENGTH" fill={C.cl} fontFamily={MONO} fontSize={16} fontWeight={800} />
      </Rect>,
    );
    beBox().add(
      <Rect y={92} width={260} height={40} fill={C.canvas} stroke={C.te} lineWidth={2} layout alignItems="center" justifyContent="center">
        <Txt text="reads TRANSFER-ENCODING" fill={C.te} fontFamily={MONO} fontSize={16} fontWeight={800} />
      </Rect>,
    );
    yield* code().typeAll(30, 0.14);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w14());

  // ---------------- shot 15: the front-end counts 6 ---------------------------
  const w15 = createRef<Node>();
  const feReads = createRef<Node>();
  const countLbl = createRef<Txt>();
  const fwdPkt = createRef<Node>();

  stage().add(
    <Node ref={w15} opacity={0}>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-700} y={-230} w={320} h={130} reads="CONTENT-LENGTH: 6" />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={700} y={-230} w={320} h={130} reads="TRANSFER-ENCODING" />
      <Line points={[[-540, -230], [540, -230]]} stroke={C.pipe} lineWidth={5} />
      <CodeEditor ref={code} x={-330} y={110} w={720} h={430} title="ATTACKER → REQUEST" accent={C.attacker} fs={24} />
      <Node ref={feReads} x={520} y={-60} opacity={0}>
        <Txt text="front-end body count" fill={C.dim} fontFamily={MONO} fontSize={15} letterSpacing={2} y={-46} />
        <Rect width={330} height={120} fill={C.panel} stroke={C.cl} lineWidth={2} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt ref={countLbl} text="0 / 6" fill={C.cl} fontFamily={MONO} fontSize={56} fontWeight={800} />
          <Txt text="matches the header → FORWARD" fill={C.mint} fontFamily={MONO} fontSize={15} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={fwdPkt} y={-230} opacity={0}>
        <Packet label="FORWARD ALL 6 BYTES" color={C.fe} w={330} />
      </Node>
    </Node>,
  );

  // bracket replaced by per-piece highlights + the live counter
  code().setLines(
    [
      [{ t: "POST / ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "6", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "G", c: C.coral }],
    ],
    42,
  );

  yield* shot("15", (function* (): ThreadGenerator {
    const budget = D["15"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w15().opacity(1, 0.45, easeOutCubic);
    yield* code().revealLines(1.0);
    yield* feReads().opacity(1, 0.35, easeOutCubic);
    // the count ticks 0 -> 6 over the body pieces:
    // "0" (line 5), its \r\n (line 5), the bare \r\n (line 6), the G (line 7)
    const marks: [number, number, number][] = [[5, 0, 1], [5, 1, 3], [6, 0, 2], [7, 0, 1]];
    let acc = 0;
    for (const [ln, from, to] of marks) {
      acc += to - from === 3 ? 2 : to - from;
      countLbl().text(`${acc} / 6`);
      yield* code().highlight(ln, from, to, C.cl).opacity(0.25, 0.2, easeOutCubic);
      yield* waitFor(0.42);
    }
    // whole request travels to the back-end
    const untilFwd = budget * 0.62;
    if (T() < untilFwd) yield* waitFor(untilFwd - T());
    yield* all(fwdPkt().opacity(1, 0.3, easeOutCubic), fwdPkt().x(-80, 0.9, easeInOutCubic));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w15());

  // ---------------- shot 16: the back-end stops at the zero chunk -------------
  const w16 = createRef<Node>();
  const beSays = createRef<Node>();
  const gLeft = createRef<Node>();

  stage().add(
    <Node ref={w16} opacity={0}>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-700} y={-250} w={320} h={120} reads="CONTENT-LENGTH: 6" />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={700} y={-250} w={320} h={120} reads="TRANSFER-ENCODING" />
      <Line points={[[-540, -250], [540, -250]]} stroke={C.pipe} lineWidth={5} />
      <CodeEditor ref={code} x={-330} y={60} w={720} h={430} title="WHAT THE BACK-END READS" accent={C.be} fs={24} />
      <Node ref={beSays} x={560} y={-110} opacity={0}>
        <Rect width={330} height={110} fill={C.panel} stroke={C.be} lineWidth={2} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text="chunk of size 0" fill={C.be} fontFamily={MONO} fontSize={21} fontWeight={800} />
          <Txt text="→ request OVER here" fill={C.silver} fontFamily={MONO} fontSize={17} />
        </Rect>
      </Node>
      <Node ref={gLeft} x={560} y={110} opacity={0}>
        <Rect width={330} height={96} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={2}>
          <Txt text="G — unread, waiting" fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={800} />
          <Txt text="still in the connection" fill={C.silver} fontFamily={MONO} fontSize={16} />
        </Rect>
      </Node>
    </Node>,
  );

  code().setLines(
    [
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }, { t: "   ← size 0", c: C.be }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "G", c: C.coral }, { t: "   ← not a chunk size", c: C.coral }],
    ],
    60,
  );
  const zeroHi = code().highlight(2, 0, 1, C.be);
  zeroHi.opacity(0.22);
  const gHi = code().highlight(4, 0, 1, C.coral);
  gHi.opacity(0);

  yield* shot("16", (function* (): ThreadGenerator {
    const budget = D["16"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w16().opacity(1, 0.45, easeOutCubic);
    yield* beSays().opacity(1, 0.35, easeOutCubic);
    const untilG = budget * 0.52;
    if (T() < untilG) yield* waitFor(untilG - T());
    yield* gHi.opacity(0.25, 0.3, easeOutCubic);
    yield* gLeft().opacity(1, 0.4, easeOutCubic);
    yield* gLeft().scale(1.06, 0.3, easeOutBack);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w16());

  // ---------------- shot 17: quiz 2 -------------------------------------------
  const w17 = createRef<Node>();
  const quiz2 = createRef<QuizCard>();
  const ring2Wrap = createRef<Node>();
  const ring2 = createRef<TimerRing>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <QuizCard
        ref={quiz2}
        n="2"
        question="The next user sends POST /search. What method does the back-end see?"
        w={1300}
        y={-120}
      />
      <Node ref={ring2Wrap} x={640} y={140} opacity={0}>
        <TimerRing ref={ring2} seconds={5} />
      </Node>
    </Node>,
  );

  yield* shot("17", (function* (): ThreadGenerator {
    const budget = D["17"] - 1.0;
    const T = () => clock() - 0.3;
    yield* all(w17().opacity(1, 0.4, easeOutCubic), quiz2().scale(1, 0.5, easeOutBack));
    const untilRing = budget * 0.3;
    if (T() < untilRing) yield* waitFor(untilRing - T());
    yield* ring2Wrap().opacity(1, 0.25, easeOutCubic);
    yield* ring2().run(5);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w17());

  // ---------------- shot 18: GPOST + the innocent error ------------------------
  const w18 = createRef<Node>();
  const gCell = createRef<Node>();
  const nextReq = createRef<Node>();
  const gpost = createRef<Node>();
  const errPkt = createRef<Node>();
  const userB = createRef<Node>();
  const moreNote = createRef<Node>();

  stage().add(
    <Node ref={w18} opacity={0}>
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={620} y={-240} w={340} h={130} reads="NEXT BYTES" />
      <Node ref={gCell} x={-80} y={-240} opacity={0}>
        <Rect width={72} height={72} fill={C.panel} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center">
          <Txt text="G" fill={C.coral} fontFamily={MONO} fontSize={40} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={nextReq} x={-560} y={-240} opacity={0}>
        <Packet label="POST /search" sub="user B · innocent" color={C.user} w={330} />
      </Node>
      <Line points={[[-390, -240], [440, -240]]} stroke={C.pipe} lineWidth={5} />
      <Node ref={gpost} y={-60} opacity={0}>
        <Rect width={700} height={110} fill={C.panel} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text="G" fill={C.coral} fontFamily={MONO} fontSize={54} fontWeight={800} />
          <Txt text="POST /search" fill={C.ink} fontFamily={MONO} fontSize={54} fontWeight={800} />
        </Rect>
        <Txt text="← the smuggled G glues onto their request" fill={C.coral} fontFamily={MONO} fontSize={18} y={82} />
      </Node>
      <Node ref={errPkt} y={110} opacity={0}>
        <Packet label="400 BAD REQUEST" sub="unknown method GPOST" color={C.coral} w={430} />
      </Node>
      <Node ref={userB} x={-700} y={110} opacity={0}>
        <UserFigure label="USER B" color={C.user} />
      </Node>
      <Node ref={moreNote} y={270} opacity={0}>
        <Txt
          text="one letter is harmless — the attacker can leave a whole second request behind"
          fill={C.coral}
          fontFamily={MONO}
          fontSize={20}
          fontWeight={700}
        />
      </Node>
    </Node>,
  );

  yield* shot("18", (function* (): ThreadGenerator {
    const budget = D["18"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w18().opacity(1, 0.45, easeOutCubic);
    // user B's request slides up to the waiting G; the G glues to its front
    yield* nextReq().opacity(1, 0.3, easeOutCubic);
    yield* all(nextReq().x(-390, 0.8, easeInOutCubic), gCell().opacity(1, 0.3, easeOutCubic));
    const untilMerge = budget * 0.28;
    if (T() < untilMerge) yield* waitFor(untilMerge - T());
    // the G rides the front edge of the packet, then the merged badge pops
    yield* all(
      gCell().x(-560, 0.4, easeInOutCubic),
      nextReq().x(-370, 0.4, easeInOutCubic),
    );
    yield* all(gCell().opacity(0, 0.2, easeInCubic), nextReq().opacity(0, 0.2, easeInCubic), gpost().opacity(1, 0.5, easeOutBack));
    const untilErr = budget * 0.5;
    if (T() < untilErr) yield* waitFor(untilErr - T());
    // the error travels back to user B
    yield* all(errPkt().opacity(1, 0.3, easeOutCubic), userB().opacity(1, 0.3, easeOutCubic), errPkt().x(-430, 0.9, easeInOutCubic));
    yield* cameraTravel(stage(), "push", 0.9);
    const untilNote = budget * 0.8;
    if (T() < untilNote) yield* waitFor(untilNote - T());
    yield* moreNote().opacity(1, 0.4, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w18());
});
