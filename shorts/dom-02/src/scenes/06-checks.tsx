// Scene 06 — FIVE CHECKS + QUIZ 3. A simulated DevTools window switches
// between Elements / Sources / Console / Network while a numbered checklist
// (1-5) is pinned down the left margin, one checkmark per beat. Check 4
// carries the payload-context mini quiz with a 6s countdown.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
  DevTools,
  FA,
  FAX,
  MONO,
  QuizCard,
  QuizOption,
  TimerRing,
  cameraTravel,
  type Span,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "21": 3.6333333333333333, "22": 13.433333333333334, "23": 19.166666666666668, "24": 11.466666666666667, "25": 10.066666666666666, "26": 7.5, "27": 22.566666666666666, "28": 18.533333333333335 };

const CAPS: Record<string, string> = {
  "21": "Before guessing payloads, run five checks.",
  "22": "One. Read the live DOM in DevTools Elements, not View Source. View Source shows the original server response. Anything JavaScript adds later appears only in Elements.",
  "23": "Two. Trace the path from source to sink. Search the scripts for sinks like innerHTML, or set a breakpoint on the sink line and read the call stack. Check every condition on the way, because many sinks only run for a specific flag or state.",
  "24": "Three. Pause at the sink and read the exact string in the Scope panel. Splitting, decoding, and replace calls change your input before it arrives.",
  "25": "Four. Match the payload to the context. This input's value attribute is built with innerHTML. Which payload runs?",
  "27": "B. It closes the attribute and the tag, then adds an image with onerror. A stays inside the attribute as text. C is not a URL sink. Body contexts need a tag, attributes need a quote breakout, script strings need syntax closure, and URL sinks need a javascript: scheme.",
  "28": "Five. Check defenses and verify the fix. Watch the Console for Content Security Policy errors. Submit a string with quotes and angle brackets, then confirm Elements shows it as a single text node with no new elements or attributes.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="FIVE CHECKS" index="06" series="DOM EXPLAINED" />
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

  // persistent checklist pinned down the left margin (built imperatively —
  // refs pushed inside JSX maps are null at construction time)
  const checklist = createRef<Node>();
  const checkMarks: Txt[] = [];
  const checkRows: Rect[] = [];
  const checkTitles = ["LIVE DOM", "SOURCE → SINK", "EXACT STRING", "CONTEXT", "DEFENSES"];
  const checklistNode = new Node({ x: -700, y: -150, opacity: 0 });
  stage().add(checklistNode);
  checklist(checklistNode);
  for (let i = 0; i < checkTitles.length; i++) {
    const row = new Rect({
      width: 330,
      height: 84,
      y: i * 92,
      fill: C.panel,
      stroke: C.rule,
      lineWidth: 2,
    });
    row.add(
      new Txt({ text: String(i + 1), fill: C.amber, fontFamily: MONO, fontSize: 28, fontWeight: 800, x: -128 }),
    );
    row.add(
      new Txt({ text: checkTitles[i], fill: C.ink, fontFamily: MONO, fontSize: 18, fontWeight: 700, x: -84, offsetX: -1 }),
    );
    const box = new Rect({
      width: 40,
      height: 40,
      x: 126,
      fill: C.canvas,
      stroke: C.rule,
      lineWidth: 2.5,
      layout: true,
      alignItems: "center",
      justifyContent: "center",
    });
    const mark = new Txt({ text: "", fill: C.mint, fontFamily: MONO, fontSize: 24 });
    box.add(mark);
    row.add(box);
    row.opacity(0.35);
    checklistNode.add(row);
    checkRows.push(row);
    checkMarks.push(mark);
  }

  const ticks = (i: number) => {
    checkRows[i].stroke(C.mint, 0);
    checkRows[i].opacity(1);
    checkMarks[i].text(FA.check);
  };

  // the DevTools window, shared by checks 1-3 and 5
  const tools = createRef<DevTools>();
  stage().add(
    <DevTools
      ref={tools}
      x={230}
      y={-20}
      w={1160}
      h={620}
      host={"site.example"}
      opacity={0}
    />,
  );

  // ---------------- shot 21: intro ---------------------------------------------
  const w21 = createRef<Node>();
  stage().add(<Node ref={w21} opacity={0} />);

  yield* shot("21", (function* (): ThreadGenerator {
    yield* all(w21().opacity(1, 0.3), checklist().opacity(1, 0.4, easeOutCubic));
    // the DevTools frame slides in; the five checklist slots appear empty
    yield* tools().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.4);
    const rows = checklist().children();
    yield* all(...rows.map((r) => r.opacity(0.35, 0.3)));
    yield* cameraTravel(stage(), "pull", 0.3);
  })(), w21());

  // content builders for the DevTools body
  const CONTENT_W = 1160 - 190;
  const CONTENT_H = 620 - 44;

  function contentPanel(title: string, accent: string, x: number, w: number): { host: Node; head: Txt } {
    const host = new Node({ x, y: 0 });
    host.add(
      <Rect width={w} height={CONTENT_H - 24} fill={C.canvas} stroke={accent} lineWidth={2} clip>
        <Rect width={w} height={40} y={-(CONTENT_H - 24) / 2 + 20} fill={C.raised}>
          <Txt text={title} fill={accent} fontFamily={MONO} fontSize={17} fontWeight={800} x={-w / 2 + 14} offsetX={-1} />
        </Rect>
      </Rect>,
    );
    const head = (host.children()[0].children()[0] as Node).children()[0] as Txt;
    return { host, head };
  }

  function codeBlock(spans: Span[][], x: number, y: number, fs: number): Node {
    const node = new Node({ x, y });
    spans.forEach((row, i) => {
      const line = new Node({ y: i * (fs + 12) });
      let cursor = 0;
      for (const span of row) {
        const t = new Txt({ text: span.t, fill: span.c, fontFamily: MONO, fontSize: fs, x: cursor, offsetX: -1 });
        cursor += span.t.length * fs * 0.604;
        line.add(t);
      }
      node.add(line);
    });
    return node;
  }

  // ---------------- shot 22: check 1 — live DOM, not view source ----------------
  const w22 = createRef<Node>();
  const verdict22 = createRef<Node>();

  stage().add(<Node ref={w22} opacity={0} />);

  // left pane: view source (empty app div); right pane: Elements (populated)
  const vsPane = contentPanel("VIEW SOURCE (CTRL+U)", C.silver, -(CONTENT_W / 4) - 12, CONTENT_W / 2 - 12);
  const elPane = contentPanel("DEVTOOLS: ELEMENTS", C.mint, CONTENT_W / 4 + 12, CONTENT_W / 2 - 12);
  vsPane.host.add(
    codeBlock(
      [[{ t: "<div id=\"app\"></div>", c: C.mintSoft }], [{ t: "<script src=\"/app.js\"></script>", c: C.dim }]],
      -190,
      -20,
      20,
    ),
  );
  elPane.host.add(
    codeBlock(
      [
        [{ t: "<div id=\"app\">", c: C.mintSoft }],
        [{ t: "  <h2>Welcome", c: C.coral }, { t: "</h2>", c: C.mintSoft }],
        [{ t: "  <img src=x onerror=…>", c: C.coral }],
        [{ t: "</div>", c: C.mintSoft }],
      ],
      -170,
      -30,
      19,
    ),
  );
  w22().add(vsPane.host);
  w22().add(elPane.host);
  // Network tab: the raw document response (no payload inside)
  const netPane = new Node({ x: 0, y: 0, opacity: 0 });
  netPane.add(
    <Rect width={CONTENT_W - 40} height={220} fill={C.panel} stroke={C.silver} lineWidth={2} clip>
      <Rect width={CONTENT_W - 40} height={38} y={-91} fill={C.raised}>
        <Txt text={"NETWORK — document response (raw)"} fill={C.silver} fontFamily={MONO} fontSize={16} fontWeight={800} x={-(CONTENT_W / 2) + 26} offsetX={-1} />
      </Rect>
      <Txt text={"HTTP/1.1 200 OK"} fill={C.mintSoft} fontFamily={MONO} fontSize={18} y={-30} x={-(CONTENT_W / 2) + 60} offsetX={-1} />
      <Txt text={"<div id=\"app\"></div>   ← no payload in the wire bytes"} fill={C.ink} fontFamily={MONO} fontSize={19} y={10} x={-(CONTENT_W / 2) + 60} offsetX={-1} />
      <Txt text={"<script src=\"/app.js\"></script>"} fill={C.dim} fontFamily={MONO} fontSize={18} y={50} x={-(CONTENT_W / 2) + 60} offsetX={-1} />
    </Rect>,
  );
  w22().add(netPane);
  const v22 = new Node({ y: 250, opacity: 0 });
  v22.add(<Chip text={"payload missing from the response, present in Elements  =  DOM-based"} color={C.mint} size={19} />);
  w22().add(v22);
  verdict22(v22);

  yield* shot("22", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["22"] - 1.0;
    yield* w22().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    tools().activate(0); // Elements
    // the split: view source vs live Elements
    yield* cameraTravel(stage(), "push", 0.6);
    t += 0.6;
    // switch to Network: the document response contains no payload
    yield* cameraTravel(stage(), "track-right", 0.5);
    t += 0.5;
    tools().activate(3); // Network
    yield* all(netPane.opacity(1, 0.35), elPane.host.opacity(0, 0.35), vsPane.host.opacity(0, 0.35));
    t += 0.35;
    yield* waitFor(0.5);
    t += 0.5;
    // …and back to Elements: the payload is still there
    tools().activate(0);
    yield* all(netPane.opacity(0, 0.3), elPane.host.opacity(1, 0.3), vsPane.host.opacity(1, 0.3));
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.5);
    t += 0.5;
    yield* verdict22().opacity(1, 0.3, easeOutBack);
    t += 0.3;
    ticks(0);
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w22());

  // ---------------- shot 23: check 2 — trace source to sink ---------------------
  const w23 = createRef<Node>();
  const searchTxt = createRef<Txt>();
  const bpMarker = createRef<Node>();
  const stackPanel = createRef<Node>();
  const ifBlock = createRef<Rect>();
  const footnote23 = createRef<Node>();

  stage().add(<Node ref={w23} opacity={0} />);

  // Sources-tab content: global search bar + file + breakpoint
  const search = new Node({ x: 0, y: -(CONTENT_H / 2) + 50 });
  search.add(
    <Rect width={CONTENT_W - 40} height={48} fill={C.panel} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
      <Txt text={FAX.magnifier} fill={C.mintSoft} fontFamily={MONO} fontSize={20} />
      <Txt text={"Ctrl+Shift+F  "} fill={C.muted} fontFamily={MONO} fontSize={16} />
      <Txt ref={searchTxt} text={""} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={700} />
    </Rect>,
  );
  w23().add(search);
  const fileBlock = codeBlock(
    [
      [{ t: "14   const data = JSON.parse(raw);", c: C.silver }],
      [{ t: "15   if (mode === \"preview\") {", c: C.amber }],
      [{ t: "16     box.innerHTML = data.tpl;", c: C.coral }],
      [{ t: "17   }", c: C.silver }],
    ],
    -(CONTENT_W / 2) + 60,
    10,
    21,
  );
  w23().add(fileBlock);
  // breakpoint marker on the sink line (line index 2)
  const bp = new Node({ x: -(CONTENT_W / 2) + 32, y: 10 + 2 * 33, opacity: 0 });
  bp.add(<Rect width={16} height={30} fill={C.coral} />);
  w23().add(bp);
  bpMarker(bp);
  // highlight over the conditional block above the sink (lines 1-3)
  const ib = new Rect({
    x: -(CONTENT_W / 2) + 60 + 220,
    y: 10 + 2 * 33,
    width: 460,
    height: 96,
    stroke: C.amber,
    lineWidth: 3,
    opacity: 0,
  });
  w23().add(ib);
  ifBlock(ib);
  // call stack panel
  const stack = new Node({ x: CONTENT_W / 2 - 200, y: 40, opacity: 0 });
  stack.add(
    <Rect width={360} height={200} fill={C.panel} stroke={C.mint} lineWidth={2} clip>
      <Rect width={360} height={36} y={-82} fill={C.raised}>
        <Txt text={"CALL STACK"} fill={C.mint} fontFamily={MONO} fontSize={16} fontWeight={800} x={-160} offsetX={-1} />
      </Rect>
      <Txt text={"▸ renderPreview"} fill={C.ink} fontFamily={MONO} fontSize={18} fontWeight={700} y={-38} x={-150} offsetX={-1} />
      <Txt text={"  applyTemplate"} fill={C.muted} fontFamily={MONO} fontSize={17} y={-6} x={-150} offsetX={-1} />
      <Txt text={"  (anonymous)"} fill={C.muted} fontFamily={MONO} fontSize={17} y={26} x={-150} offsetX={-1} />
    </Rect>,
  );
  w23().add(stack);
  stackPanel(stack);
  const fn23 = new Node({ y: 250, opacity: 0 });
  fn23.add(<Chip text={"no obvious sink? Elements › right-click the node › Break on › subtree modifications"} color={C.muted} size={16} />);
  w23().add(fn23);
  footnote23(fn23);

  yield* shot("23", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["23"] - 1.0;
    yield* w23().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    tools().activate(1); // Sources
    // global search types innerHTML and a match opens on its line
    for (let i = 1; i <= "innerHTML".length; i++) {
      searchTxt().text("innerHTML".slice(0, i));
      yield* waitFor(0.05);
    }
    t += 0.45;
    yield* cameraTravel(stage(), "push", 0.5);
    t += 0.5;
    // a breakpoint lands on the sink line; the page reload pauses on it
    yield* bpMarker().opacity(1, 0.25, easeOutBack);
    t += 0.25;
    yield* all(stackPanel().opacity(1, 0.3, easeOutCubic), stackPanel().position.x(CONTENT_W / 2 - 200, 0));
    t += 0.3;
    // the conditional block above the sink highlights
    yield* ifBlock().opacity(0.9, 0.3);
    t += 0.3;
    yield* footnote23().opacity(1, 0.3);
    t += 0.3;
    ticks(1);
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w23());

  // ---------------- shot 24: check 3 — read the exact string --------------------
  const w24 = createRef<Node>();
  const scopeValue = createRef<Rect>();
  const tag24s = createRef<Node>();

  stage().add(<Node ref={w24} opacity={0} />);

  const scope = new Node({ x: 0, y: -60 });
  scope.add(
    <Rect width={CONTENT_W - 40} height={150} fill={C.panel} stroke={C.mint} lineWidth={2} clip>
      <Rect width={CONTENT_W - 40} height={38} y={-56} fill={C.raised}>
        <Txt text={"SCOPE  —  paused on the sink line"} fill={C.mint} fontFamily={MONO} fontSize={17} fontWeight={800} x={-(CONTENT_W / 2) + 26} offsetX={-1} />
      </Rect>
      <Rect
        ref={scopeValue}
        width={CONTENT_W - 120}
        height={56}
        y={18}
        fill={C.canvas}
        stroke={C.amber}
        lineWidth={2.5}
        layout
        alignItems="center"
        paddingLeft={16}
      >
        <Txt text={"{ tpl: \"<img src=x onerror=fetch('//a')>\" }"} fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Rect>
    </Rect>,
  );
  w24().add(scope);
  const tags24Node = new Node({ x: 0, y: 90, opacity: 0 });
  const tag24Labels = ["after JSON.parse()", "after replace()", "after decodeURIComponent()"];
  for (let i = 0; i < 3; i++) {
    const chip = new Node({ x: -380 + i * 380, y: 0, opacity: 0 });
    chip.add(<Chip text={tag24Labels[i]} color={C.amber} size={17} />);
    tags24Node.add(chip);
  }
  w24().add(tags24Node);
  tag24s(tags24Node);

  yield* shot("24", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["24"] - 1.0;
    yield* w24().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    // the cursor hovers over the input variable; Scope highlights the literal
    yield* all(scopeValue().scale(1.03, 0.3, easeOutBack), cameraTravel(stage(), "push", 0.6));
    t += 0.6;
    yield* scopeValue().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    // three small tags: which step produced this exact string
    yield* tag24s().opacity(1, 0.25);
    t += 0.25;
    for (const chip of tag24s().children()) {
      yield* chip.opacity(1, 0.22, easeOutCubic);
      t += 0.22;
    }
    ticks(2);
    yield* cameraTravel(stage(), "pull", 0.5);
    t += 0.5;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w24());

  // ---------------- shots 25-27: QUIZ 3 — which payload runs --------------------
  const w25 = createRef<Node>();
  const quiz3 = createRef<QuizCard>();
  const quizCode = createRef<CodeEditor>();
  const timer3 = createRef<TimerRing>();
  const cards3 = createRef<Node>();
  const grid3 = createRef<Node>();

  stage().add(
    <Node ref={w25} opacity={0}>
      <QuizCard ref={quiz3} n={"3"} question={"WHICH PAYLOAD RUNS?"} w={1400} y={-330} />
      <CodeEditor
        ref={quizCode}
        x={0}
        y={-140}
        w={1160}
        h={150}
        title={"quiz — the sink line"}
        accent={C.coral}
        fs={25}
      />
      <Node ref={cards3} x={0} y={140}>
        <QuizOption letter={"1"} text={"<img src=x onerror=alert(1)>"} w={1360} y={0} />
        <QuizOption letter={"2"} text={'"><img src=x onerror=alert(1)>'} w={1360} y={72} />
        <QuizOption letter={"3"} text={"javascript:alert(1)"} w={1360} y={144} />
      </Node>
      <TimerRing ref={timer3} seconds={6} x={800} y={-330} opacity={0} />
      <Node ref={grid3} x={0} y={150} opacity={0}>
        {[
          ["HTML BODY", "needs a tag with an event handler"],
          ["HTML ATTRIBUTE", "needs a quote breakout"],
          ["JS STRING", "needs syntax closure"],
          ["URL SINK", "needs the javascript: scheme"],
        ].map(([title, sub], i) => (
          <Rect
            key={String(i)}
            width={760}
            height={110}
            x={i % 2 === 0 ? -390 : 390}
            y={i < 2 ? -62 : 62}
            fill={C.panel}
            stroke={C.rule}
            lineWidth={2}
            opacity={0}
          >
            <Txt text={title} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} y={-28} />
            <Txt text={sub} fill={C.ink} fontFamily={MONO} fontSize={18} y={12} />
          </Rect>
        ))}
      </Node>
    </Node>,
  );

  quizCode().setLines([
    [{ t: "box.", c: C.silver }, { t: "innerHTML", c: C.coral }, { t: " = ", c: C.silver }, { t: "'<input value=\"'", c: C.mintSoft }, { t: " + q + ", c: C.silver }, { t: "'\">'", c: C.mintSoft }, { t: ";", c: C.silver }],
  ]);

  const opt3s = cards3().children() as QuizOption[];

  yield* shot("25", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["25"] - 1.0;
    yield* w25().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // the quiz card replaces the DevTools view — dim the chrome and checklist behind it
    yield* all(tools().opacity(0.25, 0.35), checklist().opacity(0.12, 0.35));
    t += 0.35;
    yield* quizCode().revealLines(0.8);
    t += 0.8;
    for (const opt of opt3s) {
      yield* all(opt.opacity(1, 0.22, easeOutCubic), opt.position.y(opt.position.y() - 4, 0.22, easeOutCubic));
      t += 0.22;
    }
    yield* timer3().opacity(1, 0.3);
    t += 0.3;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w25());

  yield* shot("26", (function* (): ThreadGenerator {
    // pure 6-second radial countdown — silent
    yield* timer3().run(6);
  })(), w25());

  // resulting-markup rows under each verdict (built imperatively)
  const markup3 = new Node({ x: 0, y: 60 });
  const markupRows: [string, string, string][] = [
    ["1", "<input value=\"<img src=x onerror=alert(1)>\">", "still inside the attribute"],
    ["2", "<input value=\"\"> + <img …>", "quote closes the attribute, bracket closes the tag"],
    ["3", "<input value=\"javascript:alert(1)\">", "value is not a URL sink"],
  ];
  const markupNodes: Node[] = [];
  for (const [letter, markup, label] of markupRows) {
    const row = new Node({ x: 0, y: (markupNodes.length - 1) * 54, opacity: 0 });
    row.add(
      <Rect width={1360} height={46} fill={C.canvas} stroke={C.rule} lineWidth={1.5} layout alignItems="center" paddingLeft={14} gap={16}>
        <Txt text={letter} fill={C.muted} fontFamily={MONO} fontSize={18} fontWeight={800} />
        <Txt text={markup} fill={C.ink} fontFamily={MONO} fontSize={18} />
        <Txt text={label} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} />
      </Rect>,
    );
    markup3.add(row);
    markupNodes.push(row);
  }
  w25().add(markup3);

  yield* shot("27", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["27"] - 1.0;
    // the countdown ring leaves with the question
    yield* timer3().opacity(0, 0.3);
    t += 0.3;
    // B gets the check; A and C dim
    (opt3s[0].rowRect() as Rect).stroke(C.dim, 0);
    (opt3s[2].rowRect() as Rect).stroke(C.dim, 0);
    (opt3s[1].rowRect() as Rect).stroke(C.mint, 0);
    (opt3s[1].rowRect() as Rect).lineWidth(3.5, 0);
    yield* all(opt3s[0].opacity(0.4, 0.35), opt3s[2].opacity(0.4, 0.35));
    t += 0.35;
    // the cards give way to the resulting markup
    yield* cards3().opacity(0, 0.3);
    t += 0.3;
    for (const row of markupNodes) {
      yield* row.opacity(1, 0.25, easeOutCubic);
      t += 0.25;
    }
    yield* waitFor(0.4);
    t += 0.4;
    // the 2x2 context grid replaces the cards
    yield* markup3.opacity(0, 0.3);
    t += 0.3;
    yield* all(grid3().opacity(1, 0.4, easeOutCubic), cameraTravel(stage(), "push", 0.6));
    t += 0.6;
    for (const cell of grid3().children()) {
      yield* all(cell.opacity(1, 0.2, easeOutCubic), cell.scale(1.05, 0.2, easeOutBack));
      yield* cell.scale(1, 0.15, easeOutCubic);
      t += 0.35;
    }
    yield* cameraTravel(stage(), "pull", 0.5);
    t += 0.5;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w25());

  // ---------------- shot 28: check 5 — defenses and fix verification ------------
  const w28 = createRef<Node>();
  const cspLine = createRef<Node>();
  const canary = createRef<Node>();
  const textNode = createRef<Node>();
  const footnote28 = createRef<Node>();

  stage().add(<Node ref={w28} opacity={0} />);

  // console tab: CSP refusal
  const csp = new Node({ x: 0, y: -140 });
  csp.add(
    <Rect width={CONTENT_W - 40} height={110} fill={C.panel} stroke={C.coral} lineWidth={2} clip>
      <Rect width={CONTENT_W - 40} height={36} y={-37} fill={C.raised}>
        <Txt text={"CONSOLE"} fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={800} x={-(CONTENT_W / 2) + 26} offsetX={-1} />
      </Rect>
      <Txt
        text={"Refused to execute inline event handler because it violates"}
        fill={C.coral}
        fontFamily={MONO}
        fontSize={18}
        y={8}
      />
      <Txt text={"the following Content Security Policy directive: \"script-src 'self'\""} fill={C.coral} fontFamily={MONO} fontSize={18} y={40} />
    </Rect>,
  );
  w28().add(csp);
  // verification card: canary in, single text node out
  const verify = new Node({ x: 0, y: 60 });
  verify.add(
    <Rect width={CONTENT_W - 40} height={200} fill={C.panel} stroke={C.mint} lineWidth={2} clip>
      <Rect width={CONTENT_W - 40} height={36} y={-82} fill={C.raised}>
        <Txt text={"VERIFICATION"} fill={C.mint} fontFamily={MONO} fontSize={16} fontWeight={800} x={-(CONTENT_W / 2) + 26} offsetX={-1} />
      </Rect>
      <Node ref={canary} x={-280} y={14} opacity={0}>
        <Chip text={"canary: testCanary\"'<  ›  submitted"} color={C.amber} size={17} />
      </Node>
      <Node ref={textNode} x={280} y={14} opacity={0}>
        <Chip text={"Elements: one #text node — no new elements, no broken attributes"} color={C.mint} size={16} />
      </Node>
      <Txt text={"\"testCanary&#34;'&#60;\" sits as text — nothing parsed"} fill={C.mintSoft} fontFamily={MONO} fontSize={17} y={72} />
    </Rect>,
  );
  w28().add(verify);
  w28().add(
    <Node ref={footnote28} y={250} opacity={0}>
      <Chip text={"Console clean + single text node  =  the fix holds"} color={C.mint} size={18} />
    </Node>,
  );

  yield* shot("28", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["28"] - 1.0;
    yield* w28().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(tools().opacity(1, 0.3), checklist().opacity(1, 0.3));
    ticks(3); // check 4's mark lands as the checklist returns
    tools().activate(2); // Console
    yield* cameraTravel(stage(), "push", 0.6);
    t += 0.6;
    // canary goes in…
    yield* canary().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    // …Elements shows a single text node
    tools().activate(0);
    yield* textNode().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* footnote28().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    // all five checklist numbers are now checked
    ticks(3);
    ticks(4);
    yield* cameraTravel(stage(), "pull", 0.5);
    t += 0.5;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w28());
});
