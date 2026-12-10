// Scene 01 — PART 1. Cold open (login form submitting XML), what XML is
// (document <-> tree), entities as copy-paste (five strings compress into
// &hust;), the external entity (SYSTEM -> file / URL), and the title card
// that names XXE + first shows the Request Pipeline strip.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// the wrapper adds two 0.3 s caption fades, so scene duration === sum(D).
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInBack,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  Chip,
  CodeEditor,
  C,
  FA,
  MONO,
  Pipeline,
  Stamp,
  TerminalWindow,
  XmlTree,
  cameraTravel,
  ShotRunner,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 14.033333333333333, "1": 22.5, "2": 15.466666666666667, "3": 18.733333333333334, "4": 6.5 };

const CAPS: Record<string, string> = {
  "0": "This is a login form. Somewhere behind it, a parser is about to read a file it was never supposed to touch. By the end of this video you'll know how, and how to catch it before it ships.",
  "1": "XML is just structured text. Tags wrap data, data nests inside other data, and almost every enterprise system from banking to healthcare to office software still passes it around under the hood — SOAP APIs, SVG images, DOCX files, SAML logins.",
  "2": "XML lets you define a shortcut called an entity. Define it once in a DTD — a Document Type Definition — reference it anywhere with an ampersand, and the parser swaps it back in. That's it. That's the whole feature.",
  "3": "The spec didn't stop at text shortcuts. An entity can also point SYSTEM at an external resource — a file path, or a URL. When the parser resolves that entity, it fetches whatever's at the other end and drops it straight into the document.",
  "4": "That one design decision is the entire vulnerability. Let's see why it was ever allowed.",
};

/** Types single-color terminal lines (addLine + per-char growth). */
function* termType(term: TerminalWindow, lines: { t: string; c: string }[], cps = 70, fs = 21) {
  for (const ln of lines) {
    const row = term.addLine([{ t: "", c: ln.c }], fs);
    row.opacity(1);
    const txt = row.children()[0] as Txt;
    const per = 1 / cps;
    for (let i = 1; i <= ln.t.length; i++) {
      txt.text(ln.t.slice(0, i));
      yield* waitFor(per);
    }
    yield* waitFor(0.06);
  }
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="XML EXTERNAL ENTITY" index="01" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 0: cold open, login form submitting XML ------------
  const w0 = createRef<Node>();
  const term = createRef<TerminalWindow>();
  const bodyRing = createRef<Rect>();
  const callout = createRef<Node>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <TerminalWindow ref={term} x={0} y={-10} w={1260} h={620} title="thinh@vault:~ — ssh" />
      <Rect ref={bodyRing} y={-104} width={1190} height={236} fill={"#00000000"} stroke={C.amber} lineWidth={3} opacity={0} />
      <Node ref={callout} y={-392} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  this one tag can read your server's private keys`} color={C.coral} size={22} />
      </Node>
    </Node>,
  );

  yield* shot("0", (function* (): ThreadGenerator {
    const budget = D["0"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w0().opacity(1, 0.45, easeOutCubic);
    yield* termType(term(), [
      { t: "$ cat login.xml", c: C.mint },
      { t: '<?xml version="1.0"?>', c: C.code },
      { t: "<login>", c: C.xml },
      { t: "  <user>thinh</user>", c: C.code },
      { t: "  <password>hunter2</password>", c: C.code },
      { t: "  <remember>true</remember>", c: C.code },
      { t: "</login>", c: C.xml },
    ], 72, 22);
    yield* waitFor(0.25);
    yield* termType(term(), [
      { t: "$ curl -s https://vault.example/login \\", c: C.mint },
      { t: '    -H "Content-Type: text/xml" --data-binary @login.xml', c: C.mint },
      { t: "POST /login HTTP/1.1", c: C.dim },
    ], 80, 22);
    // punch-in on the submitted XML body
    yield* all(
      bodyRing().opacity(1, 0.4, easeOutCubic),
      term().scale(1.09, 0.9, easeInOutCubic),
      cameraTravel(stage(), "push", 0.9),
    );
    yield* callout().opacity(1, 0.45, easeOutCubic);
    yield* callout().position.y(-378, 0.4, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
    yield* all(bodyRing().opacity(0, 0.3), callout().opacity(0, 0.3));
  })(), w0());

  // ---------------- shot 1: what XML actually is ----------------------------
  const w1 = createRef<Node>();
  const doc = createRef<CodeEditor>();
  const tree = createRef<XmlTree>();
  const nestChip = createRef<Node>();
  const fmt = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w1} opacity={0}>
      <CodeEditor ref={doc} x={-450} y={-40} w={800} h={430} title="profile.xml" fs={26} dots={false} accent={C.rule} />
      <XmlTree ref={tree} x={440} y={-20} />
      <Node ref={nestChip} y={228} opacity={0}>
        <Chip text="data nests inside data" color={C.mintSoft} size={21} />
      </Node>
      <Node x={-330} y={292} opacity={0} ref={fmt[0]}>
        <Chip text={`${FA.plug}  S.O.A.P. APIs`} color={C.amber} size={18} />
      </Node>
      <Node x={-20} y={292} opacity={0} ref={fmt[1]}>
        <Chip text={`${FA.file}  S.V.G. images`} color={C.amber} size={18} />
      </Node>
      <Node x={290} y={292} opacity={0} ref={fmt[2]}>
        <Chip text={`${FA.fileLines}  D.O.C.X. files`} color={C.amber} size={18} />
      </Node>
      <Node x={600} y={292} opacity={0} ref={fmt[3]}>
        <Chip text={`${FA.key}  S.A.M.L. logins`} color={C.amber} size={18} />
      </Node>
    </Node>,
  );

  const docLines = [
    [{ t: '<?xml version="1.0"?>', c: C.dim }],
    [{ t: "<", c: C.xml }, { t: "user", c: C.amber }, { t: ">", c: C.xml }],
    [{ t: "  <", c: C.xml }, { t: "name", c: C.amber }, { t: ">", c: C.xml }, { t: "Thinh", c: C.mintSoft }, { t: "</", c: C.xml }, { t: "name", c: C.amber }, { t: ">", c: C.xml }],
    [{ t: "  <", c: C.xml }, { t: "role", c: C.amber }, { t: ">", c: C.xml }, { t: "student", c: C.mintSoft }, { t: "</", c: C.xml }, { t: "role", c: C.amber }, { t: ">", c: C.xml }],
    [{ t: "</", c: C.xml }, { t: "user", c: C.amber }, { t: ">", c: C.xml }],
  ];

  yield* shot("1", (function* (): ThreadGenerator {
    const budget = D["1"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w1().opacity(1, 0.45, easeOutCubic);
    doc().setLines(docLines, 48);
    yield* doc().typeLine(0, 40);
    yield* doc().typeLine(1, 34);
    yield* tree().reveal(0.4);
    yield* doc().typeLine(2, 40);
    yield* doc().typeLine(3, 40);
    yield* doc().typeLine(4, 34);
    yield* all(nestChip().opacity(1, 0.35, easeOutCubic), cameraTravel(stage(), "tilt-right", 1.1));
    // hold while the VO explains what XML is for, then name the formats
    const untilFormats = budget * 0.58;
    if (T() < untilFormats) yield* waitFor(untilFormats - T());
    for (const f of fmt) {
      yield* f().opacity(1, 0.28, easeOutBack);
      yield* waitFor(0.22);
    }
    yield* cameraTravel(stage(), "pull", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w1());

  // ---------------- shot 2: entities are copy-paste ------------------------
  const w2 = createRef<Node>();
  const def = createRef<CodeEditor>();
  const rows: { node: Node; long: Txt; short: Txt }[] = [];
  const copiesTag = createRef<Txt>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <CodeEditor ref={def} x={0} y={-330} w={1120} h={104} title="DTD — document type definition" fs={23} dots={false} accent={C.amber} />
      <Txt ref={copiesTag} text="5 copies" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={4} x={0} y={-238} />
    </Node>,
  );
  for (let i = 0; i < 5; i++) {
    const node = new Node({ y: -160 + i * 88, x: -80 });
    const tag = new Txt({ text: "<school>", fill: C.xml, fontFamily: MONO, fontSize: 22, x: -540, offsetX: -1 });
    const long = new Txt({
      text: "Hanoi University of Science and Technology",
      fill: C.mintSoft,
      fontFamily: MONO,
      fontSize: 22,
      x: -380,
      offsetX: -1,
    });
    const short = new Txt({ text: "&hust;", fill: C.amber, fontFamily: MONO, fontSize: 22, x: -380, offsetX: -1, opacity: 0 });
    const close = new Txt({ text: "</school>", fill: C.xml, fontFamily: MONO, fontSize: 22, x: 260, offsetX: -1 });
    node.add(tag);
    node.add(long);
    node.add(short);
    node.add(close);
    node.opacity(0);
    w2().add(node);
    rows.push({ node, long, short });
  }

  yield* shot("2", (function* (): ThreadGenerator {
    const budget = D["2"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w2().opacity(1, 0.45, easeOutCubic);
    def().setLines([[{ t: '<!ENTITY ', c: C.mint }, { t: "hust", c: C.amber }, { t: ' "', c: C.mint }, { t: "Hanoi University of Science and Technology", c: C.mintSoft }, { t: '">', c: C.mint }]], 42);
    yield* all(def().opacity(1, 0.4), def().typeLine(0, 44));
    for (const r of rows) {
      yield* r.node.opacity(1, 0.22, easeOutCubic);
      yield* waitFor(0.14);
    }
    yield* cameraTravel(stage(), "push", 1.0);
    // the five long strings compress into the entity reference
    const untilCollapse = budget * 0.52;
    if (T() < untilCollapse) yield* waitFor(untilCollapse - T());
    yield* all(
      ...rows.flatMap((r) => [r.long.scale.x(0.04, 0.4, easeInCubic), r.long.opacity(0.15, 0.4), r.short.opacity(1, 0.3, easeOutBack), r.short.scale(1.25, 0.3, easeOutBack)]),
      copiesTag().text("1 definition · 5 references", 0.25),
    );
    yield* waitFor(0.35);
    yield* cameraTravel(stage(), "tilt-left", 0.9);
    // on the beat, one reference expands back like a spring
    const untilExpand = budget * 0.8;
    if (T() < untilExpand) yield* waitFor(untilExpand - T());
    const r0 = rows[0];
    yield* all(r0.short.opacity(0, 0.12), r0.long.opacity(1, 0.12), r0.long.scale.x(1, 0.55, easeOutBack));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w2());

  // ---------------- shot 3: the external entity ---------------------------
  const w3 = createRef<Node>();
  const leftCard = createRef<CodeEditor>();
  const rightCard = createRef<CodeEditor>();
  const sysHi = createRef<Rect>();
  const arrowFile = createRef<Line>();
  const arrowUrl = createRef<Line>();
  const fileBadge = createRef<Node>();
  const urlBadge = createRef<Node>();
  const intStamp = createRef<Node>();
  const extStamp = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <CodeEditor ref={leftCard} x={-455} y={-60} w={700} h={200} title="DTD · internal" fs={21} dots={false} accent={C.mint} />
      <CodeEditor ref={rightCard} x={315} y={-60} w={640} h={200} title="DTD · external" fs={21} dots={false} accent={C.coral} />
      <Rect ref={sysHi} x={228} y={-74} width={92} height={36} fill={C.amber} opacity={0} />
      <Line ref={arrowFile} points={[[180, 44], [178, 120]]} stroke={C.coral} lineWidth={3} endArrow arrowSize={15} />
      <Line ref={arrowUrl} points={[[520, 44], [525, 120]]} stroke={C.amber} lineWidth={3} endArrow arrowSize={15} />
      <Node ref={fileBadge} x={170} y={148} opacity={0}>
        <Chip text={`${FA.file}  file:///etc/passwd`} color={C.coral} size={19} />
      </Node>
      <Node ref={urlBadge} x={530} y={148} opacity={0}>
        <Chip text={`${FA.globe}  http://attacker.example`} color={C.amber} size={19} />
      </Node>
      <Stamp ref={intStamp} text="INTERNAL" color={C.mint} size={19} x={-160} y={-134} />
      <Stamp ref={extStamp} text="EXTERNAL" color={C.coral} size={19} x={580} y={-134} />
    </Node>,
  );

  yield* shot("3", (function* (): ThreadGenerator {
    const budget = D["3"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w3().opacity(1, 0.45, easeOutCubic);
    leftCard().setLines([[{ t: '<!ENTITY ', c: C.mint }, { t: "hust", c: C.amber }, { t: ' "', c: C.mint }, { t: "Hanoi University", c: C.mintSoft }, { t: '">', c: C.mint }]], 42);
    rightCard().setLines([[{ t: '<!ENTITY ', c: C.mint }, { t: "xxe", c: C.amber }, { t: " ", c: C.mint }, { t: "SYSTEM", c: C.coral }, { t: ' "', c: C.mint }, { t: "file:///etc/passwd", c: C.mintSoft }, { t: '">', c: C.mint }]], 42);
    yield* all(leftCard().opacity(1, 0.35), leftCard().typeLine(0, 46));
    yield* intStamp().opacity(1, 0.3, easeOutBack);
    yield* waitFor(0.2);
    yield* all(rightCard().opacity(1, 0.35), rightCard().typeLine(0, 40));
    yield* extStamp().opacity(1, 0.3, easeOutBack);
    // SYSTEM pulses, then the arrow draws out to the file (and later the URL)
    yield* all(sysHi().opacity(0.3, 0.25), sysHi().opacity(0.18, 0.25), sysHi().opacity(0.34, 0.25));
    const untilArrow = budget * 0.55;
    if (T() < untilArrow) yield* waitFor(untilArrow - T());
    yield* cameraTravel(stage(), "track-right", 0.9);
    yield* all(arrowFile().end(1, 0.45, easeOutCubic), fileBadge().opacity(1, 0.4, easeOutCubic), arrowFile().opacity(1, 0));
    yield* waitFor(0.4);
    const untilUrl = budget * 0.72;
    if (T() < untilUrl) yield* waitFor(untilUrl - T());
    yield* all(arrowUrl().end(1, 0.45, easeOutCubic), urlBadge().opacity(1, 0.4, easeOutCubic), sysHi().opacity(0.5, 0.3));
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w3());

  // ---------------- shot 4: title card — that decision is XXE --------------
  const w4 = createRef<Node>();
  const pipe = createRef<Pipeline>();
  const t1 = createRef<Txt>();
  const t2 = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <Txt ref={t1} text="That one design decision is" fill={C.silver} fontFamily={MONO} fontSize={40} fontWeight={700} y={-300} />
      <Node ref={t2} y={-130}>
        <Txt text="XXE" fill={C.ink} fontFamily={MONO} fontSize={210} fontWeight={800} letterSpacing={12} />
        <Txt text="XML EXTERNAL ENTITY INJECTION — EXPLAINED" fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={700} letterSpacing={5} y={140} />
      </Node>
      <Node y={278} scale={0.92}>
        <Pipeline ref={pipe} h={104} fs={17} />
      </Node>
    </Node>,
  );

  yield* shot("4", (function* (): ThreadGenerator {
    const budget = D["4"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w4().opacity(1, 0.4, easeOutCubic);
    yield* t1().opacity(1, 0.3, easeOutCubic);
    yield* t2().opacity(1, 0.5, easeOutCubic);
    yield* all(...pipe().shells.map((s) => s.opacity(0.55, 0.4)), ...pipe().heads.map((h) => h.opacity(0.6, 0.4)));
    pipe().lit(2, C.coral);
    pipe().offStage(4, "nothing comes back");
    yield* cameraTravel(stage(), "push", 1.4);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w4());
});
