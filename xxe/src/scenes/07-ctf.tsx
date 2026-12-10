// Scene 07 — PART 4. picoCTF "SOAP": challenge page, the Details button firing
// an XML request (checklist item 1), the in-band payload leaking /etc/passwd
// and the flag, then the fix (disable DTD + external entities in the parser).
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
  Browser,
  CaptionRail,
  CheckItem,
  Chip,
  CodeEditor,
  C,
  FA,
  MONO,
  ShotRunner,
  Stamp,
  Win,
  cameraTravel,
  wrapText,
} from "../components";

const D: Record<string, number> = { "15": 14.833333333333334, "16": 10.933333333333334, "17": 21.533333333333335, "18": 23.266666666666666 };

const CAPS: Record<string, string> = {
  "15": "Let's pull all of this together on a real challenge — picoCTF's 'SOAP'. The brief is blunt: the site is rushed, and the goal is to read /etc/passwd.",
  "16": "Clicking 'Details' fires an XML request behind the scenes — that's checklist item one satisfied: XML is genuinely being parsed here.",
  "17": "Same structure as before: declare the entity pointing at the file, reference it inside a field the app already echoes back. The response comes straight back in-band — no need for blind techniques on this one — and the flag sits in the last line, under a user named for the challenge itself.",
  "18": "The fix is almost always the same one line: turn off DTD and external entity resolution in the parser configuration. Nearly every XML library has this switch — most just don't turn it on by default, which is exactly how this bug keeps showing up twenty-plus years after it was first reported.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="picoCTF · SOAP" index="07" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 15: picoCTF challenge page -------------------------
  const w15 = createRef<Node>();
  const br = createRef<Browser>();
  const page = new Node({});
  const promptBox = createRef<Rect>();

  stage().add(
    <Node ref={w15} opacity={0}>
      <Browser ref={br} x={0} y={-40} w={1280} h={640} url="http://saturn.picoctf.net:52684/" />
    </Node>,
  );
  br().viewport().add(page);
  page.add(
    <Node>
      <Rect width={1268} height={46} y={-266} fill={C.raised}>
        <Txt text="picoCTF" fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={800} x={-608} offsetX={-1} />
        <Txt text="2023" fill={C.amber} fontFamily={MONO} fontSize={21} fontWeight={700} x={-490} offsetX={-1} />
        <Txt text="WEB EXPLOITATION" fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={3} x={608} offsetX={1} />
      </Rect>
      <Txt text="SOAP" fill={C.ink} fontFamily={MONO} fontSize={68} fontWeight={800} letterSpacing={6} x={-608} offsetX={-1} y={-176} />
      <Chip text={`${FA.puzzle}  200 points`} color={C.amber} size={19} x={-520} y={-104} />
      <Chip text="MEDIUM" color={C.coral} size={17} x={-300} y={-104} />
      <Txt text="author: picoCTF" fill={C.muted} fontFamily={MONO} fontSize={17} x={-608} offsetX={-1} y={-58} />
      <Rect ref={promptBox} width={1180} height={180} y={42} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Txt
          text={wrapText("The web project was rushed and no security assessment was done. Can you read the /etc/passwd file?", 68)}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={27}
          width={1100}
          textAlign="left"
          x={-548}
          offsetX={-1}
        />
      </Rect>
      <Rect width={290} height={58} x={-460} y={196} fill={C.mint}>
        <Txt text="Launch Instance" fill={C.canvas} fontFamily={MONO} fontSize={22} fontWeight={800} />
      </Rect>
      <Txt text={`${FA.triangleExclamation}  no security assessment was done`} fill={C.coral} fontFamily={MONO} fontSize={18} x={-120} offsetX={-1} y={232} />
    </Node> as unknown as Node,
  );

  yield* shot("15", (function* (): ThreadGenerator {
    const budget = D["15"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w15().opacity(1, 0.45, easeOutCubic);
    yield* cameraTravel(stage(), "push", 1.0);
    const untilZoom = budget * 0.6;
    if (T() < untilZoom) yield* waitFor(untilZoom - T());
    // slow push-in on the prompt text
    yield* all(page.scale(1.22, 2.4, easeInOutCubic), page.position([-40, -18], 2.4, easeInOutCubic));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w15());

  // ---------------- shot 16: finding the entry point ----------------------
  const w16 = createRef<Node>();
  const site = createRef<Browser>();
  const sitePage = new Node({});
  const detailsBtn = createRef<Rect>();
  const reload = createRef<Rect>();
  const net = createRef<Node>();
  const netRow = createRef<Rect>();
  const ctRow = createRef<Rect>();
  const bodyHi = createRef<Rect>();

  stage().add(
    <Node ref={w16} opacity={0}>
      <Browser ref={site} x={-450} y={-10} w={750} h={530} url="http://saturn.picoctf.net:52684/" />
      <Node ref={net}>
        <Win w={780} h={540} x={520} y={-10} title="devtools — network" icon={FA.magnifier} accent={C.rule}>
          <Txt text="data      POST      200" fill={C.ink} fontFamily={MONO} fontSize={18} x={-362} offsetX={-1} y={-208} />
          <Rect ref={netRow} x={-20} y={-208} width={740} height={36} fill={C.mint} opacity={0} />
          <Txt text="REQUEST HEADERS" fill={C.amber} fontFamily={MONO} fontSize={16} letterSpacing={3} x={-362} offsetX={-1} y={-160} />
          <Txt text="Content-Type: text/xml" fill={C.code} fontFamily={MONO} fontSize={17} x={-350} offsetX={-1} y={-122} />
          <Txt text="Content-Length: 96" fill={C.muted} fontFamily={MONO} fontSize={17} x={-350} offsetX={-1} y={-90} />
          <Rect ref={ctRow} x={-230} y={-122} width={320} height={28} fill={C.amber} opacity={0} />
          <Txt text="REQUEST BODY" fill={C.amber} fontFamily={MONO} fontSize={16} letterSpacing={3} x={-362} offsetX={-1} y={-44} />
          <Txt text={"<data><ID>1</ID></data>"} fill={C.coral} fontFamily={MONO} fontSize={17} x={-350} offsetX={-1} y={-8} />
          <Rect ref={bodyHi} x={-200} y={-8} width={280} height={28} fill={C.coral} opacity={0} />
          <Txt text="XML body, not a form post" fill={C.muted} fontFamily={MONO} fontSize={15} x={-350} offsetX={-1} y={40} />
        </Win>
      </Node>
      <Node y={286}>
        <Chip text={`${FA.check}  checklist 1: XML is really being parsed`} color={C.mint} size={19} x={0} />
      </Node>
    </Node>,
  );
  site().viewport().add(sitePage);
  const rows = ["Item #1", "Item #2", "Item #3", "Item #4"];
  sitePage.add(
    <Node>
      <Txt text="SOAP — items" fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} x={-340} offsetX={-1} y={-196} />
      {rows.map((r, i) => (
        <Rect key={String(i)} width={670} height={66} x={0} y={-120 + i * 78} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt text={r} fill={C.ink} fontFamily={MONO} fontSize={20} x={-320} offsetX={-1} />
          <Rect
            ref={i === 2 ? detailsBtn : undefined}
            x={250}
            width={130}
            height={42}
            fill={C.raised}
            stroke={i === 2 ? C.mint : C.rule}
            lineWidth={2}
          >
            <Txt text="Details" fill={i === 2 ? C.mint : C.muted} fontFamily={MONO} fontSize={18} />
          </Rect>
        </Rect>
      ))}
      <Rect ref={reload} width={750} height={470} fill={C.ink} opacity={0} />
    </Node> as unknown as Node,
  );

  yield* shot("16", (function* (): ThreadGenerator {
    const budget = D["16"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w16().opacity(1, 0.45, easeOutCubic);
    yield* net().opacity(0, 0);
    yield* net().opacity(1, 0.001);
    const untilClick = budget * 0.28;
    if (T() < untilClick) yield* waitFor(untilClick - T());
    // click Details
    yield* detailsBtn().scale(0.93, 0.1);
    yield* detailsBtn().scale(1, 0.12);
    yield* all(reload().opacity(0.22, 0.1), reload().opacity(0, 0.25));
    // the matching network request lights up
    yield* all(netRow().opacity(0.16, 0.3), ctRow().opacity(0.24, 0.3));
    yield* bodyHi().opacity(0.16, 0.3);
    yield* cameraTravel(stage(), "track-left", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w16());

  // ---------------- shot 17: the payload + the flag ------------------------
  const w17 = createRef<Node>();
  const req = createRef<CodeEditor>();
  const resp = createRef<Node>();
  const respRows: Txt[] = [];
  const flagHi = createRef<Rect>();
  const flagChip = createRef<Node>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <CodeEditor ref={req} x={-460} y={-40} w={760} h={420} title="request body" fs={20} dots={false} accent={C.coral} />
      <Node ref={resp}>
        <Win w={790} h={540} x={470} y={-20} title="RESPONSE  ·  200 OK" icon={FA.paperPlane} accent={C.mint} />
      </Node>
      <Rect ref={flagHi} x={520} y={186} width={700} height={34} fill={C.coral} opacity={0} />
      <Node ref={flagChip} y={268} opacity={0}>
        <Chip text={`${FA.key}  the flag sits in the last line, under user "pico"`} color={C.amber} size={19} />
      </Node>
    </Node>,
  );

  const respBody = new Node({ x: -370, y: -196 });
  (resp().children()[0] as Node).add(respBody);
  const respLines = [
    { t: "HTTP/1.1 200 OK", c: C.muted },
    { t: "Content-Type: text/xml", c: C.dim },
    { t: "", c: C.dim },
    { t: "<data><ID>root:x:0:0:root:/root:/bin/bash", c: C.file },
    { t: "daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin", c: C.file },
    { t: "bin:x:2:2:bin:/bin:/usr/sbin/nologin", c: C.file },
    { t: "sys:x:3:3:sys:/dev:/usr/sbin/nologin", c: C.file },
    { t: "sync:x:4:65534:sync:/bin:/bin/sync", c: C.file },
    { t: "pico:x:1000:1000:picoCTF{xXe_15_4_th1ng}:/home/pico:/bin/bash", c: C.amber },
    { t: "</ID></data>", c: C.file },
  ];
  for (let i = 0; i < respLines.length; i++) {
    const t = new Txt({
      text: respLines[i].t,
      fill: respLines[i].c,
      fontFamily: MONO,
      fontSize: 16,
      x: 0,
      y: i * 30,
      offsetX: -1,
      opacity: 0,
    });
    respBody.add(t);
    respRows.push(t);
  }

  yield* shot("17", (function* (): ThreadGenerator {
    const budget = D["17"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w17().opacity(1, 0.45, easeOutCubic);
    req().setLines(
      [
        [{ t: '<?xml version="1.0" encoding="UTF-8"?>', c: C.dim }],
        [{ t: "<!DOCTYPE ", c: C.xml }, { t: "foo", c: C.amber }, { t: " [", c: C.xml }],
        [{ t: "<!ENTITY ", c: C.xml }, { t: "xxe", c: C.amber }, { t: " ", c: C.xml }, { t: "SYSTEM", c: C.coral }, { t: ' "', c: C.xml }, { t: "file:///etc/passwd", c: C.mintSoft }, { t: '">', c: C.xml }],
        [{ t: "]>", c: C.xml }],
        [{ t: "<data><", c: C.xml }, { t: "ID", c: C.amber }, { t: ">", c: C.xml }, { t: "&xxe;", c: C.amber }, { t: "</", c: C.xml }, { t: "ID", c: C.amber }, { t: "></", c: C.xml }, { t: "data", c: C.amber }, { t: ">", c: C.xml }],
      ],
      62,
    );
    yield* req().typeAll(50, 0.2);
    const untilResp = budget * 0.42;
    if (T() < untilResp) yield* waitFor(untilResp - T());
    yield* cameraTravel(stage(), "track-right", 0.9);
    for (const t of respRows) {
      yield* t.opacity(1, 0.1);
      yield* waitFor(0.05);
    }
    yield* all(flagHi().opacity(0.18, 0.3), cameraTravel(stage(), "drop", 0.9));
    yield* flagChip().opacity(1, 0.4, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w17());

  // ---------------- shot 18: the fix --------------------------------------
  const w18 = createRef<Node>();
  const fix1 = createRef<CheckItem>();
  const fix2 = createRef<CheckItem>();
  const fix3 = createRef<CheckItem>();
  const diff = createRef<Node>();
  const before1 = createRef<Node>();
  const before2 = createRef<Node>();
  const after1 = createRef<Node>();
  const after2 = createRef<Node>();
  const after3 = createRef<Node>();
  const after4 = createRef<Node>();
  const oneLine = createRef<Node>();
  const strike1 = createRef<Line>();
  const strike2 = createRef<Line>();

  stage().add(
    <Node ref={w18} opacity={0}>
      <CheckItem ref={fix1} n="1" title="Disable DTD processing" sub="no DOCTYPE, no entity resolution" w={700} h={118} x={-450} y={-190} />
      <CheckItem ref={fix2} n="2" title="Non-validating, entity-free config" sub="set the features explicitly" w={700} h={118} x={-450} y={-50} />
      <CheckItem ref={fix3} n="3" title="Never hand-parse untrusted XML" sub="the defaults are the vulnerability" w={700} h={118} x={-450} y={90} />
      <Node ref={diff}>
        <Win w={840} h={540} x={520} y={-20} title="parser config — DocumentBuilderFactory" icon={FA.sliders} accent={C.rule}>
          <Txt text="BEFORE" fill={C.coral} fontFamily={MONO} fontSize={16} letterSpacing={4} x={-390} offsetX={-1} y={-212} />
          <Node ref={before1} opacity={0}>
            <Rect x={0} y={-172} width={800} height={32} fill={C.coral} opacity={0.13} />
            <Txt text="- DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();" fill={C.coral} fontFamily={MONO} fontSize={16} x={-386} offsetX={-1} y={-172} />
          </Node>
          <Node ref={before2} opacity={0}>
            <Rect x={0} y={-140} width={800} height={32} fill={C.coral} opacity={0.13} />
            <Txt text="- Document doc = dbf.newDocumentBuilder().parse(input);" fill={C.coral} fontFamily={MONO} fontSize={16} x={-386} offsetX={-1} y={-140} />
          </Node>
          <Line ref={strike1} points={[[-386, -172], [6, -172]]} stroke={C.coral} lineWidth={2.5} />
          <Line ref={strike2} points={[[-386, -140], [-88, -140]]} stroke={C.coral} lineWidth={2.5} />
          <Txt text="AFTER" fill={C.mint} fontFamily={MONO} fontSize={16} letterSpacing={4} x={-390} offsetX={-1} y={-104} />
          <Node ref={after1} opacity={0}>
            <Rect x={0} y={-72} width={800} height={32} fill={C.mint} opacity={0.12} />
            <Txt text="+ dbf.setFeature(DISALLOW_DOCTYPE_DECL, true);" fill={C.mint} fontFamily={MONO} fontSize={16} x={-386} offsetX={-1} y={-72} />
          </Node>
          <Node ref={after2} opacity={0}>
            <Rect x={0} y={-40} width={800} height={32} fill={C.mint} opacity={0.12} />
            <Txt text="+ dbf.setFeature(EXTERNAL_GENERAL_ENTITIES, false);" fill={C.mint} fontFamily={MONO} fontSize={16} x={-386} offsetX={-1} y={-40} />
          </Node>
          <Node ref={after3} opacity={0}>
            <Rect x={0} y={-8} width={800} height={32} fill={C.mint} opacity={0.12} />
            <Txt text="+ dbf.setFeature(EXTERNAL_PARAMETER_ENTITIES, false);" fill={C.mint} fontFamily={MONO} fontSize={16} x={-386} offsetX={-1} y={-8} />
          </Node>
          <Node ref={after4} opacity={0}>
            <Txt text="+ dbf.setXIncludeAware(false);" fill={C.mint} fontFamily={MONO} fontSize={16} x={-386} offsetX={-1} y={24} />
          </Node>
          <Txt text="  Document doc = dbf.newDocumentBuilder().parse(input);" fill={C.dim} fontFamily={MONO} fontSize={16} x={-386} offsetX={-1} y={80} />
          <Txt text="one config change — the parser stops fetching anything" fill={C.muted} fontFamily={MONO} fontSize={15} x={-386} offsetX={-1} y={132} />
        </Win>
      </Node>
      <Node ref={oneLine} y={286} opacity={0}>
        <Chip text={`${FA.ban}  DTDs off, external entities off, XInclude off`} color={C.mint} size={19} />
      </Node>
    </Node>,
  );
  strike1().end(0);
  strike2().end(0);

  yield* shot("18", (function* (): ThreadGenerator {
    const budget = D["18"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w18().opacity(1, 0.45, easeOutCubic);
    yield* diff().opacity(0, 0);
    yield* diff().opacity(1, 0.4);
    yield* all(before1().opacity(1, 0.3), before2().opacity(1, 0.3));
    yield* all(strike1().end(1, 0.3), strike2().end(1, 0.3));
    const untilFix = budget * 0.34;
    if (T() < untilFix) yield* waitFor(untilFix - T());
    yield* after1().opacity(1, 0.3, easeOutBack);
    yield* fix1().tick(0.3);
    yield* after2().opacity(1, 0.3, easeOutBack);
    yield* after3().opacity(1, 0.3, easeOutBack);
    yield* fix2().tick(0.3);
    yield* after4().opacity(1, 0.3, easeOutBack);
    yield* fix3().tick(0.3);
    yield* oneLine().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w18());
});
