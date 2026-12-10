// Scene 02 — WHY THE DOM WAS INVENTED. Timeline strip (Static Web → Live DOM),
// round-trip era browser+server with a requests counter, then the live tree
// built line by line with a JavaScript gear, and the same power marked as the
// attack surface (attacker-controlled token splitting into three paths).
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
  C,
  Chip,
  CodeEditor,
  FA,
  FAX,
  MONO,
  Packet,
  RequestCounter,
  cameraTravel,
  treeEdge,
  treeNode,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "4": 17.066666666666666, "5": 3.2, "6": 20.733333333333334, "7": 15.1 };

const CAPS: Record<string, string> = {
  "4": "Early web pages were static documents. Click a tab, sort a table, or leave a form field blank, and the browser could not update the page by itself. Every interaction was a request to the server and a full page reload.",
  "6": "The Document Object Model fixed that. When HTML arrives, the browser parses it into a tree of objects in memory. JavaScript can read and write that tree: change text, add elements, read the URL, redirect the window. None of it needs the server.",
  "7": "That write access is the attack surface. When a script passes attacker-controlled data into a function that parses HTML, runs code, or navigates the page, the browser treats the data as instructions.",
};

// shared tree geometry (tree-space coords; the tree node sits at 430,-60)
const TREE: { label: string; color: string; w: number; h: number; fs: number; x: number; y: number }[] = [
  { label: "document", color: C.silver, w: 200, h: 48, fs: 21, x: 0, y: -220 },
  { label: "html", color: C.silver, w: 170, h: 48, fs: 21, x: 0, y: -130 },
  { label: "head", color: C.dim, w: 130, h: 44, fs: 19, x: -160, y: -45 },
  { label: "body", color: C.mint, w: 150, h: 48, fs: 21, x: 170, y: -45 },
  { label: "div#status", color: C.mint, w: 190, h: 48, fs: 19, x: 0, y: 55 },
  { label: "input", color: C.mint, w: 130, h: 44, fs: 19, x: 180, y: 55 },
  { label: "p", color: C.mint, w: 110, h: 44, fs: 19, x: 330, y: 55 },
];
const EDGES: [number, number, number, number][] = [
  [0, -196, 0, -154],
  [0, -106, -160, -67],
  [0, -106, 170, -67],
  [170, -21, 0, 31],
  [170, -21, 180, 33],
  [170, -21, 330, 33],
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="WHY THE DOM EXISTS" index="02" series="DOM EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  let lastWorlds: Node[] = [];
  function* shot(id: string, body: ThreadGenerator, world?: Node) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    clock(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        // caption fade-in and the previous shot's world fade run in parallel
        const fades: ThreadGenerator[] = [];
        if (CAPS[id]) fades.push(cap.opacity(1, 0.3));
        for (const w of lastWorlds) {
          if (w !== world) fades.push(w.opacity(0, 0.4));
        }
        lastWorlds = world ? [world] : [];
        if (fades.length) yield* all(...fades);
        yield* body;
        // body must fit D - 1.0 (0.3 caption in + 0.4 world fade + 0.3 caption out)
        const spent = clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // persistent timeline strip across the top (shared by shots 4-7)
  const strip = createRef<Node>();
  const marker = createRef<Node>();
  stage().add(
    <Node ref={strip} y={-430}>
      <Line points={[[-420, 0], [420, 0]]} stroke={C.rule} lineWidth={3} />
      {[-420, 420].map((x, i) => (
        <Rect key={String(i)} width={10} height={10} x={x} y={0} fill={C.mint} />
      ))}
      <Txt text={"STATIC WEB"} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={800} x={-420} y={-40} letterSpacing={2} />
      <Txt text={"LIVE DOM"} fill={C.dim} fontFamily={MONO} fontSize={20} fontWeight={800} x={420} y={-40} letterSpacing={2} />
      <Node ref={marker} x={-420}>
        <Rect width={40} height={16} y={0} fill={C.mint} />
      </Node>
    </Node>,
  );

  // ---------------- shot 4: every click is a round trip ----------------------
  const w4 = createRef<Node>();
  const tab2 = createRef<Rect>();
  const tab2Label = createRef<Txt>();
  const formErr = createRef<Txt>();
  const sweep = createRef<Rect>();
  const counter = createRef<RequestCounter>();
  const pktGo = createRef<Node>();
  const pktBack = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      {/* early-style browser: three tabs + form */}
      <Rect width={760} height={480} x={-480} y={-40} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={760} height={54} y={-213} fill={C.raised}>
          {["TAB 1", "TAB 2", "TAB 3"].map((t, i) => (
            <Rect
              key={String(i)}
              ref={i === 1 ? tab2 : undefined}
              width={180}
              height={44}
              x={-270 + i * 200}
              fill={C.canvas}
              stroke={i === 0 ? C.mint : C.rule}
              lineWidth={2}
            >
              <Txt ref={i === 1 ? tab2Label : undefined} text={t} fill={i === 0 ? C.mint : C.muted} fontFamily={MONO} fontSize={18} fontWeight={700} />
            </Rect>
          ))}
        </Rect>
        <Rect width={756} height={420} y={37} fill={C.canvas} clip>
          <Txt text={"News of the day"} fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} y={-140} />
          <Rect width={620} height={10} y={-100} fill={C.rule} />
          <Rect width={560} height={10} x={-30} y={-76} fill={C.rule} />
          <Rect width={420} height={52} y={-10} fill={C.panel} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14}>
            <Txt text={"required field *"} fill={C.muted} fontFamily={MONO} fontSize={19} />
          </Rect>
          <Rect width={150} height={44} y={60} fill={C.raised} stroke={C.mint} lineWidth={2}>
            <Txt text={"SUBMIT"} fill={C.mint} fontFamily={MONO} fontSize={18} fontWeight={800} />
          </Rect>
          <Txt ref={formErr} text={"error: field is required — page reloaded"} fill={C.coral} fontFamily={MONO} fontSize={18} y={140} opacity={0} />
        </Rect>
        {/* redraw sweep */}
        <Rect ref={sweep} width={756} height={420} y={37} fill={C.mintSoft} opacity={0} />
      </Rect>
      {/* server */}
      <Rect width={520} height={260} x={560} y={-80} fill={C.panel} stroke={C.silver} lineWidth={2.5}>
        <Rect width={520} height={44} y={-108} fill={C.raised}>
          <Txt text={`${FA.server}  WEB SERVER`} fill={C.silver} fontFamily={MONO} fontSize={20} fontWeight={700} x={-240} offsetX={-1} />
        </Rect>
        <Txt text={"builds a brand-new HTML document"} fill={C.mintSoft} fontFamily={MONO} fontSize={19} y={-30} />
        <Txt text={"for every single request"} fill={C.mintSoft} fontFamily={MONO} fontSize={19} y={2} />
        <RequestCounter ref={counter} x={0} y={72} w={380} />
      </Rect>
      {/* round-trip packets */}
      <Node ref={pktGo} x={-160} y={-160} opacity={0}>
        <Packet label={"REQUEST"} sub={"GET /tab2"} color={C.mintSoft} w={330} />
      </Node>
      <Node ref={pktBack} x={340} y={-160} opacity={0}>
        <Packet label={"RESPONSE"} sub={"full page HTML"} color={C.amber} w={330} />
      </Node>
    </Node>,
  );

  yield* shot("4", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["4"] - 1.0;
    yield* w4().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // round trip 1: click tab 2 → full reload
    tab2().stroke(C.mint, 0);
    tab2Label().fill(C.mint, 0);
    t += 0.1;
    yield* pktGo().opacity(1, 0.2, easeOutCubic);
    yield* all(pktGo().position.x(330, 0.7, easeInOutCubic), cameraTravel(stage(), "track-right", 0.7));
    t += 0.9;
    yield* pktGo().opacity(0, 0.15);
    t += 0.15;
    yield* waitFor(0.5); // server builds the document
    t += 0.5;
    yield* pktBack().opacity(1, 0.2, easeOutCubic);
    yield* all(pktBack().position.x(-160, 0.7, easeInOutCubic), cameraTravel(stage(), "track-left", 0.7));
    t += 0.9;
    yield* pktBack().opacity(0, 0.15);
    t += 0.15;
    // viewport flashes and redraws top to bottom
    yield* all(sweep().opacity(0.3, 0.15), sweep().height(0, 0.001));
    yield* sweep().height(420, 0.5, easeInCubic);
    t += 0.65;
    counter().set(1);
    yield* sweep().opacity(0, 0.3);
    t += 0.3;
    // round trip 2: submit the empty form — faster, with an error line
    pktGo().position.y(-230);
    pktBack().position.y(-230);
    yield* pktGo().opacity(1, 0.15);
    yield* pktGo().position.x(330, 0.5, easeInOutCubic);
    t += 0.65;
    yield* pktGo().opacity(0, 0.1);
    t += 0.1;
    yield* waitFor(0.3);
    t += 0.3;
    yield* pktBack().opacity(1, 0.15);
    yield* pktBack().position.x(-160, 0.5, easeInOutCubic);
    t += 0.65;
    yield* pktBack().opacity(0, 0.1);
    t += 0.1;
    yield* all(sweep().opacity(0.3, 0.12), sweep().height(0, 0.001));
    yield* sweep().height(420, 0.35, easeInCubic);
    t += 0.47;
    counter().set(2);
    yield* all(sweep().opacity(0, 0.25), formErr().opacity(1, 0.3));
    t += 0.3;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w4());

  // ---------------- shot 5: transition to the live DOM ------------------------
  const w5 = createRef<Node>();
  stage().add(<Node ref={w5} opacity={0} />);

  yield* shot("5", (function* (): ThreadGenerator {
    yield* w5().opacity(1, 0.3);
    // marker slides from Static Web to Live DOM
    yield* all(
      marker().position.x(420, 1.4, easeInOutCubic),
      cameraTravel(stage(), "push", 1.0),
    );
    yield* waitFor(0.6);
  })(), w5());

  // ---------------- shot 6: HTML becomes a live tree --------------------------
  const w6 = createRef<Node>();
  const html = createRef<CodeEditor>();
  const tree = createRef<Node>();
  const gear = createRef<Node>();
  const gearArrow1 = createRef<Line>();
  const gearArrow2 = createRef<Line>();
  const powers = createRef<Node>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <CodeEditor
        ref={html}
        x={-560}
        y={-20}
        w={620}
        h={380}
        title={"index.html"}
        accent={C.mintSoft}
        fs={23}
      />
      <Node ref={tree} x={430} y={-60} />
      {/* JS gear */}
      <Node ref={gear} x={-560} y={230} opacity={0}>
        <Rect width={250} height={70} fill={C.panel} stroke={C.amber} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FAX.gear} fill={C.amber} fontFamily={MONO} fontSize={30} />
          <Txt text={"JavaScript"} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={800} />
        </Rect>
      </Node>
      <Line
        ref={gearArrow1}
        points={[[-320, 220], [-120, 120], [-10, 30]]}
        stroke={C.amber}
        lineWidth={4}
        endArrow
        arrowSize={14}
      />
      <Line
        ref={gearArrow2}
        points={[[-320, 250], [-40, 330], [180, 260]]}
        stroke={C.amber}
        lineWidth={4}
        endArrow
        arrowSize={14}
      />
      <Node ref={powers} x={0} y={0} opacity={0} />
    </Node>,
  );

  html().setLines([
    [{ t: "<body>", c: C.mintSoft }],
    [{ t: '  <div id="status">', c: C.mintSoft }, { t: "Loading...", c: C.amber }, { t: "</div>", c: C.mintSoft }],
    [{ t: '  <input id="name">', c: C.mintSoft }],
    [{ t: "  <p></p>", c: C.mintSoft }],
    [{ t: "</body>", c: C.mintSoft }],
  ]);

  // tree nodes + edges, built imperatively (refs in JSX maps are null)
  for (const e of EDGES) tree().add(treeEdge(e[0], e[1], e[2], e[3]));
  const nodes = TREE.map((spec) => {
    const n = treeNode(spec.label, spec.color, spec.w, spec.h, spec.fs);
    n.position([spec.x, spec.y]);
    n.opacity(0);
    tree().add(n);
    return n;
  });
  const [doc, htmlN, headN, bodyN, divN, inN, pN] = nodes;
  const statusT = new Txt({
    text: "Loading...",
    fill: C.amber,
    fontFamily: MONO,
    fontSize: 16,
    fontWeight: 700,
    y: 100,
  });
  divN.add(statusT);

  // power labels in one clean row below everything (appear as spoken)
  const powerLabels = [
    `${FAX.magnifier}  read the URL`,
    `${FA.pen}  read user input`,
    `${FA.code}  change text`,
    `${FA.boxes}  add elements`,
    `${FA.arrowRight}  redirect the window`,
  ];
  const powerChips: Node[] = [];
  for (let i = 0; i < powerLabels.length; i++) {
    const chip = new Node({ x: -400 + i * 200, y: 310, opacity: 0 });
    chip.add(<Chip text={powerLabels[i]} color={C.amber} size={16} />);
    powers().add(chip);
    powerChips.push(chip);
  }

  yield* shot("6", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["6"] - 1.0;
    yield* w6().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    counter().setLabel("requests since page load: 0");
    yield* cameraTravel(stage(), "push", 0.6);
    t += 0.6;
    // parser converts code lines into tree nodes, top to bottom
    yield* html().revealLines(1.4);
    t += 1.4;
    for (const n of [doc, htmlN, headN, bodyN]) {
      yield* all(n.opacity(1, 0.25, easeOutBack), n.scale(1.12, 0.25, easeOutBack));
      yield* n.scale(1, 0.2, easeOutCubic);
      t += 0.45;
    }
    for (const n of [divN, inN, pN]) {
      yield* all(n.opacity(1, 0.22, easeOutBack), n.scale(1.12, 0.22, easeOutBack));
      yield* n.scale(1, 0.18, easeOutCubic);
      t += 0.4;
    }
    // the JS gear lights up; arrow 1 changes text instantly, arrow 2 adds a node
    yield* gear().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* gearArrow1().end(1, 0.5, easeInOutCubic);
    t += 0.5;
    statusT.text("Ready");
    statusT.fill(C.mint);
    t += 0.3;
    yield* waitFor(0.3);
    yield* gearArrow2().end(1, 0.5, easeInOutCubic);
    t += 0.5;
    const newChild = treeNode("span", C.mint, 120, 42, 18);
    newChild.position([460, 55]);
    newChild.opacity(0);
    tree().add(newChild);
    yield* all(newChild.opacity(1, 0.3, easeOutBack), newChild.scale(1.15, 0.3, easeOutBack));
    t += 0.3;
    yield* newChild.scale(1, 0.2, easeOutCubic);
    t += 0.2;
    // counter still reads 0 — none of this touched the server
    yield* powers().opacity(1, 0.3);
    t += 0.3;
    for (const chip of powerChips) {
      yield* chip.opacity(1, 0.22, easeOutCubic);
      t += 0.22;
    }
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w6());

  // ---------------- shot 7: the same power is the risk -------------------------
  const w7 = createRef<Node>();
  const warnTri = createRef<Node>();
  const taint = createRef<Node>();
  const paths = createRef<Node>();
  const untrusted = createRef<Node>();

  stage().add(
    <Node ref={w7} opacity={0}>
      {/* static copy of the live tree (built from shared geometry) */}
      <Node x={430} y={-60} opacity={0.85}>
        {EDGES.map((e, i) => (
          <Line key={String(i)} points={[[e[0], e[1]], [(e[0] + e[2]) / 2, e[3]], [e[2], e[3]]]} stroke={C.rule} lineWidth={3} />
        ))}
        {TREE.map((spec, i) => (
          <Node key={String(i)} x={spec.x} y={spec.y}>
            {treeNode(spec.label, spec.color, spec.w, spec.h, spec.fs)}
          </Node>
        ))}
      </Node>
      {/* the gear→tree arrow */}
      <Line points={[[-320, 250], [-120, 120], [-10, 30]]} stroke={C.amber} lineWidth={5} endArrow arrowSize={14} />
      <Node x={-560} y={260}>
        <Rect width={250} height={70} fill={C.panel} stroke={C.amber} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FAX.gear} fill={C.amber} fontFamily={MONO} fontSize={30} />
          <Txt text={"JavaScript"} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={800} />
        </Rect>
      </Node>
      {/* warning triangle on the arrow */}
      <Node ref={warnTri} x={-120} y={140} opacity={0}>
        <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={54} />
      </Node>
      {/* attacker-controlled token sliding along the arrow */}
      <Node ref={taint} x={-430} y={240} opacity={0}>
        <Packet label={"attacker-controlled"} sub={"untrusted data"} color={C.coral} w={430} />
      </Node>
      {/* three split paths */}
      <Node ref={paths} x={330} y={-40} opacity={0}>
        <Line points={[[0, 0], [140, -110], [240, -150]]} stroke={C.coral} lineWidth={4} endArrow arrowSize={13} />
        <Line points={[[0, 0], [180, 0], [260, 0]]} stroke={C.coral} lineWidth={4} endArrow arrowSize={13} />
        <Line points={[[0, 0], [140, 110], [240, 150]]} stroke={C.coral} lineWidth={4} endArrow arrowSize={13} />
        <Node x={330} y={-150}>
          <Chip text={`${FA.code}  HTML parser`} color={C.coral} size={18} />
        </Node>
        <Node x={340} y={0}>
          <Chip text={`${FA.bolt}  code runner`} color={C.coral} size={18} />
        </Node>
        <Node x={330} y={150}>
          <Chip text={`${FA.arrowRight}  navigation`} color={C.coral} size={18} />
        </Node>
      </Node>
      <Node ref={untrusted} x={-60} y={310} opacity={0}>
        <Chip text={"untrusted data — the browser treats it as instructions"} color={C.coral} size={20} />
      </Node>
    </Node>,
  );

  yield* shot("7", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["7"] - 1.0;
    yield* w7().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    // zoom toward the gear→tree arrow; warning triangle attaches
    yield* all(warnTri().opacity(1, 0.35, easeOutBack), cameraTravel(stage(), "push", 0.9));
    t += 0.9;
    // the token slides along the arrow
    yield* taint().opacity(1, 0.25, easeOutCubic);
    yield* all(
      taint().position.x(-120, 1.0, easeInOutCubic),
      taint().position.y(140, 1.0, easeInOutCubic),
      cameraTravel(stage(), "track-right", 1.0),
    );
    t += 1.25;
    yield* taint().opacity(0, 0.2);
    t += 0.2;
    // it splits into three paths with an icon at the end of each
    yield* paths().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    for (const line of paths().children().filter((n) => n instanceof Line) as Line[]) {
      yield* line.end(1, 0.4, easeInOutCubic);
      t += 0.4;
    }
    yield* all(untrusted().opacity(1, 0.3, easeOutCubic), cameraTravel(stage(), "pull", 0.8));
    t += 0.8;
    // hold the warning triangle for the remaining narration
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w7());
});
