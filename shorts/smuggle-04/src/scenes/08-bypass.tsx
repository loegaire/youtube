// Scene 08 — GETTING PAST AN ACCESS RULE. The front-end blocks /admin; the
// CL.TE smuggled GET slips past it; the second request's first line is
// swallowed by X-Ignore; four impact labels light up.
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
  ShotRunner,
  Stamp,
  UserFigure,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "26": 10.866666666666667, "27": 11.3, "28": 13.233333333333333, "29": 10.666666666666666 };

const CAPS: Record<string, string> = {
  "26": "Here is why this matters. Say the front-end blocks everyone from the admin page, and the back-end trusts whatever the front-end lets through.",
  "27": "The attacker uses CL.TE. The front-end sees a normal POST to the home page and allows it. The admin request is hidden in the body.",
  "28": "The back-end splits it off. The attacker then sends a second request. Its first line is swallowed by the X-Ignore header, and its remaining headers complete the hidden admin request.",
  "29": "The attacker receives the admin page. The same trick can be used to capture other users' requests, poison caches, or take over their sessions.",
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
      <Backdrop tag="BYPASSING ACCESS RULES" index="08" />
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 26: the rule + the bounce -----------------------------
  const w26 = createRef<Node>();
  const rule = createRef<Node>();
  const getReq = createRef<Node>();
  const bounce = createRef<Node>();
  const adminPanel = createRef<Node>();
  const attacker = createRef<Node>();

  stage().add(
    <Node ref={w26} opacity={0}>
      <Txt text="FRONT-END BLOCKS /ADMIN" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-350} />
      <Node ref={attacker} x={-700} y={-80} opacity={0}>
        <UserFigure label="ATTACKER" color={C.attacker} icon={FA.userSecret} />
      </Node>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-40} y={-80} w={340} h={170} />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={620} y={-80} w={340} h={170} />
      <Line points={[[130, -80], [445, -80]]} stroke={C.pipe} lineWidth={5} />
      <Node ref={rule} x={-40} y={-210} opacity={0}>
        <Rect width={340} height={54} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={FA.ban} fill={C.coral} fontFamily={MONO} fontSize={22} />
          <Txt text="BLOCK /admin" fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={getReq} x={-560} y={-80} opacity={0}>
        <Packet label="GET /admin" sub="direct, no trick" color={C.attacker} w={300} />
      </Node>
      <Node ref={bounce} x={-40} y={120} opacity={0}>
        <Packet label="403 FORBIDDEN" sub="blocked at the door" color={C.coral} w={340} />
      </Node>
      <Node ref={adminPanel} x={620} y={160} opacity={0}>
        <Rect width={340} height={110} fill={C.panel} stroke={C.be} lineWidth={2} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text={`${FA.lock}  ADMIN PANEL`} fill={C.be} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text="lives on the back-end" fill={C.silver} fontFamily={MONO} fontSize={16} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("26", (function* (): ThreadGenerator {
    const budget = D["26"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w26().opacity(1, 0.45, easeOutCubic);
    yield* all(rule().opacity(1, 0.35, easeOutCubic), rule().position.y(-196, 0.35, easeOutBack));
    yield* attacker().opacity(1, 0.3, easeOutCubic);
    // direct GET /admin hits the rule and bounces back
    yield* all(getReq().opacity(1, 0.3, easeOutCubic), getReq().x(-260, 0.8, easeInOutCubic));
    const untilBounce = budget * 0.5;
    if (T() < untilBounce) yield* waitFor(untilBounce - T());
    yield* all(getReq().opacity(0, 0.25, easeInCubic), bounce().opacity(1, 0.3, easeOutCubic));
    yield* all(bounce().x(-560, 0.8, easeInOutCubic), cameraTravel(stage(), "track-left", 0.9));
    yield* adminPanel().opacity(1, 0.35, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w26());

  // ---------------- shot 27: the CL.TE wrapper passes --------------------------
  const w27 = createRef<Node>();
  const code27 = createRef<CodeEditor>();
  const ruleOk = createRef<Node>();
  let hidden: Rect;

  stage().add(
    <Node ref={w27} opacity={0}>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-700} y={-250} w={320} h={120} />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={700} y={-250} w={320} h={120} />
      <Line points={[[-540, -250], [540, -250]]} stroke={C.pipe} lineWidth={5} />
      <CodeEditor ref={code27} x={-330} y={70} w={720} h={460} title="ATTACKER → REQUEST" accent={C.attacker} fs={22} />
      <Node ref={ruleOk} x={-330} y={-330} opacity={0}>
        <Rect width={720} height={50} fill={C.panel} stroke={C.mint} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={`${FA.check}  rule sees: POST / — allowed`} fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  code27().setLines(
    [
      [{ t: "POST / ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "37", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
      [{ t: "GET /admin ", c: C.coral }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "X-Ignore: ", c: C.coral }, { t: "x", c: C.mintSoft }],
    ],
    44,
  );
  hidden = code27().highlight(7, 0, 11, C.coral);

  yield* shot("27", (function* (): ThreadGenerator {
    const budget = D["27"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w27().opacity(1, 0.45, easeOutCubic);
    yield* code27().typeAll(34, 0.1);
    const untilOk = budget * 0.5;
    if (T() < untilOk) yield* waitFor(untilOk - T());
    yield* ruleOk().opacity(1, 0.35, easeOutCubic);
    // the hidden second request glows in the body
    yield* hidden.opacity(0.22, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w27());

  // ---------------- shot 28: X-Ignore swallows the first line ------------------
  const w28 = createRef<Node>();
  const code28 = createRef<CodeEditor>();
  const second = createRef<Node>();
  let swallowHi: Rect;
  const done = createRef<Node>();

  stage().add(
    <Node ref={w28} opacity={0}>
      <CodeEditor ref={code28} x={-330} y={-20} w={760} h={480} title="AT THE BACK-END" accent={C.be} fs={22} />
      <Node ref={second} x={560} y={-160} opacity={0}>
        <Packet label="POST /search" sub="attacker's 2nd request" color={C.attacker} w={330} />
      </Node>
      <Node ref={done} x={560} y={120} opacity={0}>
        <Rect width={360} height={110} fill={C.panel} stroke={C.mint} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text={`${FA.circleCheck}  REQUEST COMPLETE`} fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={800} />
          <Txt text="GET /admin reaches the app" fill={C.silver} fontFamily={MONO} fontSize={16} />
        </Rect>
      </Node>
    </Node>,
  );

  code28().setLines(
    [
      [{ t: "# smuggled out of the body:", c: C.dim }],
      [{ t: "GET /admin ", c: C.coral }, { t: "HTTP/1.1", c: C.dim }, { t: "\\r\\n", c: C.dim }],
      [{ t: "X-Ignore: ", c: C.coral }, { t: "x", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "", c: C.dim }],
      [{ t: "# next request arrives:", c: C.dim }],
      [{ t: "POST /search ", c: C.attacker }, { t: "HTTP/1.1", c: C.dim }, { t: "  ← swallowed", c: C.coral }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }, { t: "  ← completes it", c: C.mint }],
    ],
    52,
  );
  swallowHi = code28().highlight(5, 0, 12, C.coral);

  yield* shot("28", (function* (): ThreadGenerator {
    const budget = D["28"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w28().opacity(1, 0.45, easeOutCubic);
    yield* code28().revealLines(1.2);
    // second request flies in
    yield* second().opacity(1, 0.3, easeOutCubic);
    yield* second().x(460, 0.7, easeInOutCubic);
    const untilSwallow = budget * 0.45;
    if (T() < untilSwallow) yield* waitFor(untilSwallow - T());
    // its first line is swallowed by X-Ignore
    yield* swallowHi.opacity(0.28, 0.4, easeOutCubic);
    const untilDone = budget * 0.68;
    if (T() < untilDone) yield* waitFor(untilDone - T());
    yield* done().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w28());

  // ---------------- shot 29: the page + the impact labels ----------------------
  const w29 = createRef<Node>();
  const page = createRef<Node>();
  const impacts = createRef<Node>();
  const stamps: Node[] = [];

  stage().add(
    <Node ref={w29} opacity={0}>
      <Txt text="IMPACT" fill={C.coral} fontFamily={MONO} fontSize={34} fontWeight={800} letterSpacing={10} y={-340} opacity={0} />
      <Node ref={page} x={-560} y={-120} opacity={0}>
        <Rect width={380} height={220} fill={C.panel} stroke={C.be} lineWidth={2.5}>
          <Rect width={380} height={44} y={-88} fill={C.raised}>
            <Txt text={`${FA.lock}  ADMIN PANEL`} fill={C.be} fontFamily={MONO} fontSize={19} fontWeight={800} />
          </Rect>
          <Txt text="200 OK" fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={800} y={-30} />
          <Txt text="→ delivered to the attacker" fill={C.silver} fontFamily={MONO} fontSize={16} y={40} />
        </Rect>
      </Node>
      <Node ref={impacts} x={160} y={-20} opacity={0}>
        <Stamp text="bypass access controls" color={C.coral} y={-90} x={-40} rotate={-3} />
        <Stamp text="capture other users' requests" color={C.coral} y={-15} x={60} rotate={2} />
        <Stamp text="poison caches" color={C.coral} y={60} x={-70} rotate={-2} />
        <Stamp text="hijack sessions" color={C.coral} y={135} x={30} rotate={3} />
      </Node>
    </Node>,
  );
  for (const s of impacts().children()) stamps.push(s);
  for (const s of stamps) s.opacity(0);

  yield* shot("29", (function* (): ThreadGenerator {
    const budget = D["29"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w29().opacity(1, 0.45, easeOutCubic);
    yield* page().opacity(1, 0.4, easeOutCubic);
    const untilStamps = budget * 0.35;
    if (T() < untilStamps) yield* waitFor(untilStamps - T());
    // four impact stamps, one by one
    for (const s of stamps) {
      yield* s.opacity(1, 0.3, easeOutBack);
      yield* waitFor(0.25);
    }
    yield* w29().children()[0].opacity(1, 0.4, easeOutBack);
    yield* cameraTravel(stage(), "pull", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w29());
});
