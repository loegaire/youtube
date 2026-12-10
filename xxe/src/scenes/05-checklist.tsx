// Scene 05 — PART 3. The XXE verification checklist: section header with six
// boxes, then the four probe shots (parse? DOCTYPE? in-band or blind? what
// else resolves?) each with a focus card on the left and real-tooling on the
// right. Every box ticks as its narration lands.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  CheckItem,
  ChecklistBoard,
  Chip,
  CodeEditor,
  C,
  FA,
  FocusCard,
  MONO,
  ShotRunner,
  Stamp,
  Win,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "9": 10.033333333333333, "10": 13.966666666666667, "11": 11.766666666666667, "12": 8.933333333333334, "13": 17.533333333333335 };

const CAPS: Record<string, string> = {
  "9": "When you hit an XXE challenge or a pentest target, don't just throw the classic payload and hope. Work through this list.",
  "10": "Check the Content-Type header and the request body. SOAP endpoints, file uploads that accept SVG or DOCX, and 'import from XML' features are the classic entry points.",
  "11": "Send a harmless internal entity first. If it resolves, the parser processes DTDs — meaning external entities are worth trying next.",
  "12": "If nothing comes back, you're not stuck — you're just blind. Move to out-of-band or error-based techniques instead of giving up.",
  "13": "Some parsers strip DOCTYPE declarations but still process XInclude, or accept XML-based files like SVG avatars. If the direct DOCTYPE route is blocked, try those paths before concluding it's safe.",
};

const ITEMS = [
  { n: "1", title: "Does it even parse XML?", sub: "the input is parsed, not just XML-shaped text" },
  { n: "2", title: "Is a DOCTYPE accepted?", sub: "test with a harmless internal entity" },
  { n: "3", title: "In-band or blind?", sub: "does entity output reach the response?" },
  { n: "4", title: "What else resolves?", sub: "XInclude, SVG avatars, file uploads" },
  { n: "5", title: "Out-of-band channel ready?", sub: "a DNS / HTTP listener you control" },
  { n: "6", title: "Parser hardened on your side?", sub: "DTD + external entities disabled" },
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="VERIFICATION CHECKLIST" index="05" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 9: checklist header, six boxes --------------------
  const w9 = createRef<Node>();
  const board = createRef<ChecklistBoard>();
  const head = createRef<Node>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <Node ref={head} y={-372}>
        <Txt text="XXE VERIFICATION CHECKLIST" fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} letterSpacing={4} />
        <Txt text="six probes — in order" fill={C.amber} fontFamily={MONO} fontSize={19} letterSpacing={4} y={44} />
        <Rect width={620} height={6} y={72} fill={C.amber} />
      </Node>
      <ChecklistBoard ref={board} rows={ITEMS} />
    </Node>,
  );

  yield* shot("9", (function* (): ThreadGenerator {
    const budget = D["9"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w9().opacity(1, 0.4, easeOutCubic);
    yield* all(head().opacity(1, 0.35, easeOutCubic), head().position.y(-372, 0.4, easeOutBack));
    yield* cameraTravel(stage(), "push", 0.8);
    for (const item of board().items) {
      yield* all(item.opacity(1, 0.22, easeOutCubic), item.scale(1, 0.22, easeOutBack));
      yield* waitFor(0.1);
    }
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w9());

  // ---------------- shot 10: item 1 — is it parsed as XML? ------------------
  const w10 = createRef<Node>();
  const dev = createRef<Node>();
  const ctHi = createRef<Rect>();
  const bodyHi = createRef<Rect>();
  const cursor = createRef<Txt>();
  const item1 = createRef<FocusCard>();

  stage().add(
    <Node ref={w10} opacity={0}>
      <FocusCard
        ref={item1}
        n={ITEMS[0].n}
        title={ITEMS[0].title}
        sub={ITEMS[0].sub}
        active={0}
        w={620}
        x={-450}
        y={-40}
      />
      <Node ref={dev}>
        <Win w={800} h={540} x={530} y={-30} title="devtools — network" icon={FA.magnifier} accent={C.rule}>
          {/* tabs */}
          <Txt text="Elements    Console    NETWORK" fill={C.muted} fontFamily={MONO} fontSize={19} x={-376} offsetX={-1} y={-206} />
          <Rect width={800} height={2} y={-182} fill={C.rule} />
          {/* request row */}
          <Rect width={760} height={46} x={-20} y={-150} fill={C.raised} stroke={C.mint} lineWidth={2}>
            <Txt text="POST   /soap/user" fill={C.ink} fontFamily={MONO} fontSize={19} x={-360} offsetX={-1} />
            <Txt text="200" fill={C.mint} fontFamily={MONO} fontSize={19} x={180} />
            <Txt text="application/xml" fill={C.mintSoft} fontFamily={MONO} fontSize={17} x={260} offsetX={-1} />
          </Rect>
          <Txt text="REQUEST HEADERS" fill={C.amber} fontFamily={MONO} fontSize={16} letterSpacing={3} x={-376} offsetX={-1} y={-100} />
          <Txt text="Content-Type: application/xml" fill={C.code} fontFamily={MONO} fontSize={18} x={-360} offsetX={-1} y={-66} />
          <Txt text="Content-Length: 212" fill={C.muted} fontFamily={MONO} fontSize={18} x={-360} offsetX={-1} y={-32} />
          <Txt text='SOAPAction: "urn:getUser"' fill={C.muted} fontFamily={MONO} fontSize={18} x={-360} offsetX={-1} y={2} />
          <Txt text="REQUEST PAYLOAD" fill={C.amber} fontFamily={MONO} fontSize={16} letterSpacing={3} x={-376} offsetX={-1} y={44} />
          <Txt text='<?xml version="1.0"?>' fill={C.code} fontFamily={MONO} fontSize={16} x={-360} offsetX={-1} y={80} />
          <Txt text='<soap:Envelope xmlns:soap="schemas.xmlsoap.org/soap">' fill={C.code} fontFamily={MONO} fontSize={16} x={-360} offsetX={-1} y={110} />
          <Txt text="  <soap:Body><getUser><id>1</id></getUser></soap:Body>" fill={C.code} fontFamily={MONO} fontSize={16} x={-360} offsetX={-1} y={140} />
          <Txt text="</soap:Envelope>" fill={C.code} fontFamily={MONO} fontSize={16} x={-360} offsetX={-1} y={170} />
          <Rect ref={ctHi} x={-208} y={-66} width={344} height={30} fill={C.amber} opacity={0} />
          <Rect ref={bodyHi} x={-90} y={125} width={540} height={110} fill={C.amber} opacity={0} />
          <Txt ref={cursor} text={FA.arrowRight} fill={C.coral} fontFamily={MONO} fontSize={24} x={-388} y={-66} opacity={0} />
        </Win>
      </Node>
      <Node y={250}>
        <Chip text={`${FA.plug}  SOAP endpoint`} color={C.mint} size={18} x={-90} />
        <Chip text={`${FA.file}  SVG / DOCX upload`} color={C.amber} size={18} x={280} />
        <Chip text={`${FA.fileCode}  "import from XML"`} color={C.mintSoft} size={18} x={700} />
      </Node>
    </Node>,
  );

  yield* shot("10", (function* (): ThreadGenerator {
    const budget = D["10"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w10().opacity(1, 0.45, easeOutCubic);
    item1().opacity(0);
    item1().position.x(-520);
    yield* all(item1().opacity(1, 0.35, easeOutCubic), item1().position.x(-450, 0.4, easeOutBack));
    yield* dev().opacity(1, 0.4, easeOutCubic);
    yield* all(cursor().opacity(1, 0.2), cursor().position.y(-66, 0.3, easeOutBack));
    yield* ctHi().opacity(0.24, 0.25);
    yield* waitFor(0.25);
    yield* all(cursor().position.y(125, 0.35, easeOutBack), bodyHi().opacity(0.12, 0.3));
    yield* cameraTravel(stage(), "track-right", 1.0);
    const untilChips = budget * 0.72;
    if (T() < untilChips) yield* waitFor(untilChips - T());
    yield* cameraTravel(stage(), "pull", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w10());

  // ---------------- shot 11: item 2 — DOCTYPE accepted? --------------------
  const w11 = createRef<Node>();
  const item2 = createRef<FocusCard>();
  const probe = createRef<CodeEditor>();
  const resp2 = createRef<Node>();
  const echo = createRef<Rect>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <FocusCard ref={item2} n={ITEMS[1].n} title={ITEMS[1].title} sub={ITEMS[1].sub} active={1} w={620} x={-450} y={-40} />
      <CodeEditor ref={probe} x={520} y={-180} w={800} h={250} title="probe.xml" fs={20} dots={false} accent={C.mint} />
      <Node ref={resp2}>
        <Win w={800} h={190} x={520} y={110} title="RESPONSE  ·  200 OK" icon={FA.paperPlane} accent={C.rule}>
          <Txt text='<?xml version="1.0"?>' fill={C.code} fontFamily={MONO} fontSize={19} x={-376} offsetX={-1} y={-42} />
          <Txt text="<foo>" fill={C.code} fontFamily={MONO} fontSize={19} x={-376} offsetX={-1} y={-8} />
          <Txt text="  xxetest" fill={C.amber} fontFamily={MONO} fontSize={19} x={-376} offsetX={-1} y={26} />
          <Txt text="</foo>" fill={C.code} fontFamily={MONO} fontSize={19} x={-376} offsetX={-1} y={60} />
          <Rect ref={echo} x={-290} y={26} width={120} height={30} fill={C.amber} opacity={0} />
        </Win>
      </Node>
      <Node y={262}>
        <Chip text={`${FA.check}  entity resolved → DTDs are processed`} color={C.mint} size={19} x={520} />
      </Node>
    </Node>,
  );

  yield* shot("11", (function* (): ThreadGenerator {
    const budget = D["11"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w11().opacity(1, 0.45, easeOutCubic);
    item2().opacity(0);
    item2().position.x(-520);
    yield* all(item2().opacity(1, 0.35, easeOutCubic), item2().position.x(-450, 0.4, easeOutBack));
    probe().setLines(
      [
        [{ t: "<!DOCTYPE ", c: C.xml }, { t: "foo", c: C.amber }, { t: " [", c: C.xml }],
        [{ t: "  <!ENTITY ", c: C.xml }, { t: "test", c: C.amber }, { t: ' "', c: C.xml }, { t: "xxetest", c: C.mintSoft }, { t: '">', c: C.xml }],
        [{ t: "]>", c: C.xml }],
        [{ t: "<", c: C.xml }, { t: "foo", c: C.amber }, { t: ">", c: C.xml }, { t: "&test;", c: C.amber }, { t: "</", c: C.xml }, { t: "foo", c: C.amber }, { t: ">", c: C.xml }],
      ],
      44,
    );
    yield* probe().typeAll(55, 0.2);
    const untilSend = budget * 0.5;
    if (T() < untilSend) yield* waitFor(untilSend - T());
    resp2().opacity(0);
    yield* resp2().opacity(1, 0.35, easeOutCubic);
    yield* all(echo().opacity(0.24, 0.3), cameraTravel(stage(), "push", 0.9));
    yield* probe().span(3, 3).fill(C.amber, 0.3);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w11());

  // ---------------- shot 12: item 3 — in-band or blind? --------------------
  const w12 = createRef<Node>();
  const item3 = createRef<FocusCard>();
  const inbandTile = createRef<Node>();
  const blindTile = createRef<Node>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <FocusCard ref={item3} n={ITEMS[2].n} title={ITEMS[2].title} sub={ITEMS[2].sub} active={2} w={620} x={-450} y={-40} />
      <Node ref={inbandTile} x={330} y={-60}>
        <Win w={390} h={400} title="IN-BAND" icon={FA.eye} accent={C.mint}>
          <Txt text="200 OK" fill={C.muted} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-150} />
          <Txt text="<data><id>" fill={C.code} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-110} />
          <Txt text="root:x:0:0:root:/root" fill={C.file} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-80} />
          <Txt text="daemon:x:1:1:daemon" fill={C.file} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-50} />
          <Txt text="bin:x:2:2:bin:/bin" fill={C.file} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-20} />
          <Txt text="sys:x:3:3:sys:/dev" fill={C.file} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={10} />
          <Txt text="</id></data>" fill={C.code} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={40} />
          <Rect x={-40} y={-35} width={250} height={170} fill={C.coral} opacity={0.12} />
          <Chip text="file right here" color={C.mint} size={16} x={0} y={140} />
        </Win>
      </Node>
      <Node ref={blindTile} x={750} y={-60}>
        <Win w={390} h={400} title="BLIND" icon={FA.ban} accent={C.coral}>
          <Txt text="200 OK" fill={C.muted} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-150} />
          <Txt text='{"status":"ok"}' fill={C.mintSoft} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-110} />
          <Txt text="no entity output" fill={C.dim} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-80} />
          <Txt text="nothing leaked." fill={C.dim} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-50} />
          <Chip text="nothing leaked" color={C.coral} size={16} x={0} y={140} />
        </Win>
      </Node>
      <Node y={262}>
        <Chip text={`${FA.arrowsRotate}  blind? go out-of-band or error-based`} color={C.amber} size={19} x={540} />
      </Node>
    </Node>,
  );

  yield* shot("12", (function* (): ThreadGenerator {
    const budget = D["12"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w12().opacity(1, 0.45, easeOutCubic);
    item3().opacity(0);
    item3().position.x(-520);
    yield* all(item3().opacity(1, 0.35, easeOutCubic), item3().position.x(-450, 0.4, easeOutBack));
    inbandTile().opacity(0);
    blindTile().opacity(0);
    yield* all(inbandTile().opacity(1, 0.35, easeOutCubic), inbandTile().position.y(-60, 0.35, easeOutBack));
    const untilBlind = budget * 0.48;
    if (T() < untilBlind) yield* waitFor(untilBlind - T());
    yield* all(blindTile().opacity(1, 0.35, easeOutCubic), blindTile().position.y(-60, 0.35, easeOutBack));
    yield* cameraTravel(stage(), "track-left", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w12());

  // ---------------- shot 13: item 4 — what else resolves -------------------
  const w13 = createRef<Node>();
  const item4 = createRef<FocusCard>();
  const svgTile = createRef<Node>();
  const xiTile = createRef<Node>();
  const svgPulse = createRef<Rect>();
  const xiPulse = createRef<Rect>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <FocusCard ref={item4} n={ITEMS[3].n} title={ITEMS[3].title} sub={ITEMS[3].sub} active={3} w={620} x={-450} y={-40} />
      <Node ref={svgTile} x={330} y={-180}>
        <Win w={390} h={210} title="upload" icon={FA.file} accent={C.mint}>
          <Txt text={FA.file} fill={C.mintSoft} fontFamily={MONO} fontSize={54} x={-120} y={-20} />
          <Txt text="avatar.svg" fill={C.ink} fontFamily={MONO} fontSize={22} x={-40} offsetX={-1} y={-32} />
          <Txt text="parsed as XML" fill={C.muted} fontFamily={MONO} fontSize={16} x={-40} offsetX={-1} y={4} />
          <Rect ref={svgPulse} width={380} height={200} fill={C.mint} opacity={0} />
        </Win>
      </Node>
      <Node ref={xiTile} x={740} y={-180}>
        <Win w={390} h={210} title="xinclude" icon={FA.fileCode} accent={C.amber}>
          <Txt text={"<xi:include"} fill={C.code} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-48} />
          <Txt text='  href="file:///etc/passwd"' fill={C.code} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={-18} />
          <Txt text='  parse="text"/>' fill={C.code} fontFamily={MONO} fontSize={16} x={-166} offsetX={-1} y={12} />
          <Txt text="DOCTYPE stripped? this still runs" fill={C.muted} fontFamily={MONO} fontSize={15} x={-166} offsetX={-1} y={54} />
          <Rect ref={xiPulse} width={380} height={200} fill={C.amber} opacity={0} />
        </Win>
      </Node>
      <Node y={70}>
        <Chip text={`${FA.filter}  blocked the DOCTYPE? test these before calling it safe`} color={C.coral} size={19} x={520} />
      </Node>
    </Node>,
  );

  yield* shot("13", (function* (): ThreadGenerator {
    const budget = D["13"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w13().opacity(1, 0.45, easeOutCubic);
    item4().opacity(0);
    item4().position.x(-520);
    yield* all(item4().opacity(1, 0.35, easeOutCubic), item4().position.x(-450, 0.4, easeOutBack));
    svgTile().opacity(0);
    xiTile().opacity(0);
    yield* all(svgTile().opacity(1, 0.35, easeOutCubic), xiTile().opacity(1, 0.35, easeOutCubic));
    yield* svgPulse().opacity(0.14, 0.3);
    yield* svgPulse().opacity(0, 0.4);
    yield* waitFor(Math.max(0.2, budget * 0.45 - T()));
    yield* xiPulse().opacity(0.14, 0.3);
    yield* xiPulse().opacity(0, 0.4);
    yield* cameraTravel(stage(), "tilt-left", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w13());
});
