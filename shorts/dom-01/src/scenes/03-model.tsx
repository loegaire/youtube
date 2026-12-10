// Scene 03 — SOURCES, DATA FLOW, SINKS + QUIZ 1. Three-column pipeline fills
// as spoken: source list, flow boxes that reshape the token, sink list with
// effect tags, the rule line, then a full-frame quiz card with a 6s countdown
// and verdict stamps.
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
  PipelineColumn,
  QuizCard,
  QuizOption,
  Stamp,
  TimerRing,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "8": 23.066666666666666, "9": 25.666666666666668, "10": 6.5, "11": 10.066666666666666, "12": 7.5, "13": 21.566666666666666 };

const CAPS: Record<string, string> = {
  "8": "A DOM-based vulnerability has three parts: a source, a data flow, and a sink. A source is a property that holds data an attacker can influence. The query string, the URL fragment, the referrer, window dot name, cookies, local storage, and the data of an incoming postMessage all count.",
  "9": "The data flow is whatever the script does with the value on the way: slicing, decoding, regex replacement, conditions. A sink is a function or property that does something dangerous with its input. innerHTML parses HTML. eval runs code. location dot href navigates. setAttribute can set event handlers.",
  "10": "When a source reaches a sink without safe handling, the vulnerability exists.",
  "11": "Quiz one. Three snippets, and only one is a DOM-based vulnerability. Check where each value comes from and where it ends up.",
  "13": "Option 2. It reads location dot hash, decodes it, and writes it with innerHTML. Option 1 reads an attacker-controlled value, but textContent treats it as plain text. Option 3 is server-side reflection: the server put the input into the HTML before the browser received it.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="SOURCES · FLOW · SINKS" index="03" series="DOM EXPLAINED" />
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

  // ---------------- shots 8-10: the three-column pipeline ---------------------
  const w8 = createRef<Node>();
  const srcCol = createRef<PipelineColumn>();
  const flowCol = createRef<PipelineColumn>();
  const sinkCol = createRef<PipelineColumn>();
  const token = createRef<Node>();
  const ruleLine = createRef<Line>();
  const ruleLabel = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <PipelineColumn
        ref={srcCol}
        x={-620}
        y={-140}
        title={"SOURCE"}
        sub={"data an attacker can influence"}
        color={C.amber}
        w={520}
      />
      <PipelineColumn ref={flowCol} x={0} y={-140} title={"DATA FLOW"} color={C.mintSoft} w={520} />
      <PipelineColumn ref={sinkCol} x={620} y={-140} title={"SINK"} color={C.coral} w={520} />
      {/* traveling data token */}
      <Node ref={token} x={0} y={-100} opacity={0}>
        <Packet label={"%3Cimg%20onerror%3D…"} sub={"trailing chars trimmed · decoded · swapped"} color={C.amber} w={480} />
      </Node>
      {/* the rule line + label (drawn only in shot 10) */}
      <Line
        ref={ruleLine}
        points={[[-620, -40], [620, -40]]}
        stroke={C.coral}
        lineWidth={5}
        endArrow
        arrowSize={16}
      />
      <Node ref={ruleLabel} y={-88} opacity={0}>
        <Chip text={"source reaches sink without safe handling  =  vulnerability"} color={C.coral} size={19} fill={C.canvas} />
      </Node>
    </Node>,
  );
  // lines render fully drawn by default — arm the rule line at zero
  ruleLine().end(0);

  // source rows (order = spoken order), built imperatively
  const sourceRows: [string, string][] = [
    ["location.search", "the query string"],
    ["location.hash", "the URL fragment"],
    ["document.referrer", "the previous URL"],
    ["window.name", "survives navigation between pages"],
    ["document.cookie", ""],
    ["localStorage", ""],
    ["postMessage", "event.data from another window"],
  ];
  const srcRowNodes: Node[] = [];
  for (const [name, sub] of sourceRows) {
    const label = sub ? `${name}  ·  ${sub}` : name;
    const row = srcCol().addRow([
      new Txt({ text: FA.database, fill: C.amber, fontFamily: MONO, fontSize: 18 }),
      new Txt({ text: label, fill: C.ink, fontFamily: MONO, fontSize: 18, fontWeight: 700 }),
    ], 46);
    srcRowNodes.push(row);
  }

  // flow boxes (inline transformations)
  const flowBoxes: [string, string][] = [
    ["slice()", "trailing character trimmed"],
    ["decodeURIComponent()", "%3C  becomes  <"],
    ["replace()", "one pattern swapped out"],
    ["if (...)", "condition passes"],
  ];
  const flowRowNodes: Node[] = [];
  for (const [name, sub] of flowBoxes) {
    const row = flowCol().addRow([
      new Txt({ text: FAX.gear, fill: C.mintSoft, fontFamily: MONO, fontSize: 18 }),
      new Txt({ text: name, fill: C.mintSoft, fontFamily: MONO, fontSize: 18, fontWeight: 800 }),
      new Txt({ text: sub, fill: C.muted, fontFamily: MONO, fontSize: 15 }),
    ], 46);
    flowRowNodes.push(row);
  }

  // sink rows with effect tags
  const sinkRows: [string, string][] = [
    ["innerHTML / outerHTML", "parses HTML"],
    ["document.write()", "parses HTML"],
    ["eval() / setTimeout(string)", "runs code"],
    ["location.href / assign()", "navigates"],
    ["setAttribute()", "can set onclick handlers"],
  ];
  const sinkRowNodes: Node[] = [];
  for (const [name, effect] of sinkRows) {
    const row = sinkCol().addRow([
      new Txt({ text: FA.bolt, fill: C.coral, fontFamily: MONO, fontSize: 18 }),
      new Txt({ text: name, fill: C.coral, fontFamily: MONO, fontSize: 18, fontWeight: 800 }),
      new Txt({ text: effect, fill: C.muted, fontFamily: MONO, fontSize: 15 }),
    ], 46);
    sinkRowNodes.push(row);
  }

  yield* shot("8", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["8"] - 1.0;
    yield* w8().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* cameraTravel(stage(), "push", 0.6);
    t += 0.6;
    // each source row highlights in spoken order
    for (let i = 0; i < srcRowNodes.length; i++) {
      const row = srcRowNodes[i];
      yield* row.opacity(1, 0.22, easeOutCubic);
      t += 0.22;
      if (i < srcRowNodes.length - 1) {
        (row.children()[0] as Rect).stroke(C.amber, 0);
        yield* waitFor(0.12);
        t += 0.12;
        (row.children()[0] as Rect).stroke(C.rule, 0);
      }
    }
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w8());

  yield* shot("9", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["9"] - 1.0;
    // the token runs the flow column, then the sinks stack in
    yield* token().opacity(1, 0.25, easeOutCubic);
    t += 0.25;
    for (const row of flowRowNodes) {
      yield* row.opacity(1, 0.2, easeOutCubic);
      t += 0.2;
      yield* all(token().position.y(token().position.y() + 58, 0.22, easeInOutCubic));
      t += 0.22;
    }
    yield* token().opacity(0, 0.2);
    t += 0.2;
    yield* cameraTravel(stage(), "track-right", 0.7);
    t += 0.7;
    for (const row of sinkRowNodes) {
      yield* row.opacity(1, 0.25, easeOutCubic);
      t += 0.25;
    }
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w8());

  yield* shot("10", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["10"] - 1.0;
    // the rule: one line from the top source row, through flow, into the top sink
    yield* ruleLine().end(1, 0.9, easeInOutCubic);
    t += 0.9;
    yield* all(ruleLabel().opacity(1, 0.35, easeOutBack), ruleLabel().scale(1.08, 0.35, easeOutBack));
    t += 0.35;
    yield* ruleLabel().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w8());

  // ---------------- shots 11-13: QUIZ 1 ---------------------------------------
  const w11 = createRef<Node>();
  const quiz1 = createRef<QuizCard>();
  const optA = createRef<CodeEditor>();
  const optB = createRef<CodeEditor>();
  const optC = createRef<CodeEditor>();
  const timer = createRef<TimerRing>();
  const stampA = createRef<Node>();
  const stampC = createRef<Node>();
  const trace = createRef<Node>();
  const letters = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <QuizCard ref={quiz1} n={"1"} question={"WHICH ONE IS A DOM-BASED VULNERABILITY?"} w={1500} y={-300} />
      <CodeEditor
        ref={optA}
        x={-620}
        y={40}
        w={560}
        h={240}
        title={"Option 1"}
        accent={C.rule}
        fs={18}
      />
      <CodeEditor
        ref={optB}
        x={0}
        y={40}
        w={560}
        h={240}
        title={"Option 2"}
        accent={C.rule}
        fs={18}
      />
      <CodeEditor
        ref={optC}
        x={620}
        y={40}
        w={560}
        h={240}
        title={"Option 3"}
        accent={C.rule}
        fs={18}
      />
      <TimerRing ref={timer} seconds={6} x={780} y={-300} opacity={0} />
      <Stamp ref={stampA} x={-620} y={230} text={"SAFE SINK: textContent"} color={C.mint} rotate={-5} />
      <Stamp ref={stampC} x={620} y={230} text={"SERVER-SIDE REFLECTION, NOT DOM"} color={C.coral} rotate={4} />
      <Node ref={trace} x={0} y={230} opacity={0}>
        <Chip text={"location.hash  →  decodeURIComponent  →  innerHTML"} color={C.amber} size={19} />
      </Node>
    </Node>,
  );

  optA().setLines([
    [{ t: "const msg = new URLSearchParams(", c: C.silver }, { t: "location.search", c: C.amber }, { t: ")", c: C.silver }],
    [{ t: '  .get("msg");', c: C.silver }],
    [{ t: 'document.getElementById("out")', c: C.silver }],
    [{ t: "  .", c: C.silver }, { t: "textContent", c: C.mint }, { t: " = msg;", c: C.silver }],
  ]);
  optB().setLines([
    [{ t: "const raw = decodeURIComponent(", c: C.silver }, { t: "location.hash", c: C.amber }],
    [{ t: "  .slice(1));", c: C.silver }],
    [{ t: 'document.getElementById("out")', c: C.silver }],
    [{ t: "  .", c: C.silver }, { t: "innerHTML", c: C.coral }, { t: " = raw;", c: C.silver }],
  ]);
  optC().setLines([
    [{ t: "<!-- arrives in the server's", c: C.dim }],
    [{ t: "     HTTP response -->", c: C.dim }],
    [{ t: '<div id="out">', c: C.mintSoft }],
    [{ t: "  Hello, attacker_input_from_server", c: C.coral }],
    [{ t: "</div>", c: C.mintSoft }],
  ]);

  // option number chips (1/2/3 — matching the numbered quizzes) over the cards
  const letterChips: Node[] = [];
  const letterXs = [-620, 0, 620];
  for (let i = 0; i < 3; i++) {
    const chip = new Node({ x: letterXs[i], y: -110, opacity: 0 });
    chip.add(
      <Rect width={54} height={54} fill={C.raised} stroke={C.rule} lineWidth={2.5}>
        <Txt text={String(i + 1)} fill={C.ink} fontFamily={MONO} fontSize={28} fontWeight={800} />
      </Rect>,
    );
    w11().add(chip);
    letterChips.push(chip);
  }

  yield* shot("11", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["11"] - 1.0;
    yield* w11().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(quiz1().opacity(1, 0.3), cameraTravel(stage(), "push", 0.6));
    t += 0.7;
    for (const chip of letterChips) {
      yield* chip.opacity(1, 0.25, easeOutBack);
      t += 0.25;
    }
    // countdown starts in the corner as the narration falls silent
    yield* timer().opacity(1, 0.3);
    t += 0.3;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w11());

  yield* shot("12", (function* (): ThreadGenerator {
    // pure 6-second radial countdown — silent
    yield* timer().run(6);
  })(), w11());

  yield* shot("13", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["13"] - 1.0;
    // the countdown ring leaves with the question
    yield* timer().opacity(0, 0.3);
    t += 0.3;
    // A and C dim, B gets the check
    (optA().box() as Rect).stroke(C.dim, 0);
    (optC().box() as Rect).stroke(C.dim, 0);
    (optB().box() as Rect).stroke(C.mint, 0);
    (optB().box() as Rect).lineWidth(3.5, 0);
    yield* all(
      optA().box().opacity(0.45, 0.4),
      optC().box().opacity(0.45, 0.4),
      stampA().opacity(1, 0.3, easeOutBack),
      stampC().opacity(1, 0.3, easeOutBack),
    );
    t += 0.4;
    yield* all(trace().opacity(1, 0.35, easeOutCubic), trace().scale(1.06, 0.35, easeOutBack));
    t += 0.35;
    yield* trace().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w11());
});
