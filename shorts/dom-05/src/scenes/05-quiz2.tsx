// Scene 05 — QUIZ 2: WHY DID THE EXPLOIT FAIL? Full-frame challenge card:
// page script + test URL; the fragment arrives percent-encoded so innerHTML
// gets plain text. 6s countdown, then the answer plus the two ways payloads
// still run (the page decodes, or the source is never encoded).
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
  ConsoleStrip,
  FA,
  FAX,
  MONO,
  QuizOption,
  TimerRing,
  treeNode,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "18": 16.366666666666667, "19": 7.5, "20": 30.466666666666665 };

const CAPS: Record<string, string> = {
  "18": "Quiz two. This code slices the hash and writes it into innerHTML. In Chrome you add an img onerror payload after the hash and press enter. The page shows the payload as text and no alert fires. Why?",
  "20": "2. Browsers that follow the URL standard percent-encode spaces, double quotes, angle brackets, and backticks in the fragment. So location dot hash returns percent 3C img, and innerHTML receives plain text. The payload works if the page decodes the value first, or if the data comes from a source the browser does not encode, such as postMessage, local storage, or a cookie.",
};

const PAYLOAD = "<img src=x onerror=alert(1)>";
const ENCODED = "%3Cimg%20src=x%20onerror=alert(1)%3E";

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ — THE PAYLOAD THAT DID NOTHING" index="05" series="DOM EXPLAINED" />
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

  // ---------------- shots 18-19: the challenge --------------------------------
  const w18 = createRef<Node>();
  const code = createRef<CodeEditor>();
  const barVal = createRef<Txt>();
  const pageText = createRef<Txt>();
  const noAlert = createRef<Node>();
  const timer = createRef<TimerRing>();
  const opts = createRef<Node>();

  stage().add(
    <Node ref={w18} opacity={0}>
      <CodeEditor
        ref={code}
        x={0}
        y={-320}
        w={1300}
        h={190}
        title={"site.example — page script"}
        accent={C.mintSoft}
        fs={25}
      />
      {/* typed test URL */}
      <Node x={0} y={-190}>
        <Rect width={1300} height={56} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={16}>
          <Txt text={"https://site.example/#"} fill={C.silver} fontFamily={MONO} fontSize={21} />
          <Txt ref={barVal} text={""} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} />
          <Rect width={3} height={26} fill={C.ink} marginLeft={3} />
        </Rect>
      </Node>
      {/* the page renders the payload as plain text — no alert */}
      <Node x={0} y={-70}>
        <Rect width={1300} height={80} fill={C.canvas} stroke={C.rule} lineWidth={2} clip>
          <Txt ref={pageText} text={""} fill={C.mintSoft} fontFamily={MONO} fontSize={22} />
        </Rect>
      </Node>
      <Node ref={noAlert} x={820} y={-70} opacity={0}>
        <Chip text={`${FA.ban}  no alert`} color={C.coral} size={19} />
      </Node>
      {/* answer options, built imperatively */}
      <Node ref={opts} x={0} y={60}>
        <QuizOption letter={"1"} text={"innerHTML blocks img event handlers in Chrome."} w={1300} y={0} />
        <QuizOption letter={"2"} text={"location.hash holds percent-encoded text, so innerHTML receives no real tags."} w={1300} y={80} />
        <QuizOption letter={"3"} text={"Inline scripts cannot read location.hash."} w={1300} y={160} />
      </Node>
      <TimerRing ref={timer} seconds={6} x={780} y={-320} opacity={0} />
    </Node>,
  );

  code().setLines([
    [{ t: "// Page script", c: C.dim }],
    [{ t: 'document.getElementById("banner")', c: C.silver }, { t: ".innerHTML", c: C.coral }, { t: " = ", c: C.silver }, { t: "location.hash", c: C.amber }, { t: ".slice(1);", c: C.silver }],
  ]);

  const optNodes = opts().children() as QuizOption[];

  yield* shot("18", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["18"] - 1.0;
    yield* w18().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* code().revealLines(1.0);
    t += 1.0;
    // the test URL types, then Enter: the payload shows up as plain text
    for (let i = 1; i <= PAYLOAD.length; i++) {
      barVal().text(PAYLOAD.slice(0, i));
      yield* waitFor(0.03);
    }
    barVal().text(PAYLOAD);
    t += 1.0;
    for (let i = 1; i <= ENCODED.length; i++) {
      pageText().text(ENCODED.slice(0, i));
      yield* waitFor(0.018);
    }
    pageText().text(ENCODED);
    t += 0.55;
    yield* noAlert().opacity(1, 0.25, easeOutBack);
    t += 0.25;
    // three answer boxes appear one at a time
    for (const opt of optNodes) {
      yield* all(opt.opacity(1, 0.25, easeOutCubic), opt.position.y(opt.position.y() - 6, 0.25, easeOutCubic));
      t += 0.25;
    }
    // the countdown ring arms in the corner
    yield* timer().opacity(1, 0.3);
    t += 0.3;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w18());

  yield* shot("19", (function* (): ThreadGenerator {
    // pure 6-second radial countdown — silent
    yield* timer().run(6);
  })(), w18());

  // ---------------- shot 20: the answer + the two ways around it --------------
  const w20 = createRef<Node>();
  const console1 = createRef<ConsoleStrip>();
  const verdict5 = createRef<Node>();
  const lane1 = createRef<Node>();
  const lane2 = createRef<Node>();
  const footnote = createRef<Node>();

  stage().add(
    <Node ref={w20} opacity={0}>
      {/* code + bar stay visible for the zoom */}
      <CodeEditor
        ref={code}
        x={0}
        y={-320}
        w={1300}
        h={190}
        title={"site.example — page script"}
        accent={C.mintSoft}
        fs={25}
      />
      <Node x={0} y={-190}>
        <Rect width={1300} height={56} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={16}>
          <Txt text={"https://site.example/#"} fill={C.silver} fontFamily={MONO} fontSize={21} />
          <Txt ref={barVal} text={PAYLOAD} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
      </Node>
      <ConsoleStrip ref={console1} x={0} y={-80} w={1300} />
      {/* verdict strip: 1 and 3 fall, 2 holds */}
      <Node ref={verdict5} x={0} y={-135} opacity={0}>
        <Rect width={160} height={46} x={-260} fill={C.panel} stroke={C.dim} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={"1"} fill={C.dim} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text={FA.xmark} fill={C.dim} fontFamily={MONO} fontSize={18} />
        </Rect>
        <Rect width={160} height={46} x={260} fill={C.panel} stroke={C.dim} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={"3"} fill={C.dim} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text={FA.xmark} fill={C.dim} fontFamily={MONO} fontSize={18} />
        </Rect>
        <Rect width={160} height={46} fill={C.panel} stroke={C.mint} lineWidth={3} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={"2"} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt text={FA.check} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} />
        </Rect>
      </Node>
      {/* lane 1: the page decodes the value */}
      <Node ref={lane1} x={-330} y={125}>
        <Chip text={"LANE 1 — the page decodes the value"} color={C.mint} size={18} y={-130} />
        <CodeEditor w={760} h={150} y={-20} title={""} accent={C.mint} fs={19} dots={false} />
        <Node y={120}>
          {treeNode("img — node attaches", C.coral, 320, 46, 18)}
        </Node>
        <Node y={190}>
          <Chip text={"the Scene 1 page worked for this reason"} color={C.mintSoft} size={16} />
        </Node>
      </Node>
      {/* lane 2: sources the browser never encodes */}
      <Node ref={lane2} x={430} y={125}>
        <Chip text={"LANE 2 — sources the browser never encodes"} color={C.amber} size={18} y={-130} />
      </Node>
      <Node ref={footnote} x={0} y={315} opacity={0}>
        <Chip text={"encoding is applied by the browser — test in the target browser"} color={C.muted} size={17} />
      </Node>
    </Node>,
  );

  code().setLines([
    [{ t: "// Page script", c: C.dim }],
    [{ t: 'document.getElementById("banner")', c: C.silver }, { t: ".innerHTML", c: C.coral }, { t: " = ", c: C.silver }, { t: "location.hash", c: C.amber }, { t: ".slice(1);", c: C.silver }],
  ]);

  const lane1Editor = lane1().children().filter((n) => n instanceof CodeEditor)[0] as CodeEditor;
  lane1Editor.setLines([
    [{ t: ".innerHTML", c: C.coral }, { t: " = ", c: C.silver }, { t: "decodeURIComponent", c: C.amber }, { t: "(", c: C.silver }],
    [{ t: "  ", c: C.silver }, { t: "location.hash", c: C.amber }, { t: ".slice(1));", c: C.silver }],
  ]);

  // lane 2 source chips, built imperatively
  const lane2Chips: Node[] = [];
  const lane2Labels = ["postMessage event.data", "localStorage", "document.cookie"];
  for (let i = 0; i < 3; i++) {
    const chip = new Node({ x: 0, y: -60 + i * 78, opacity: 0 });
    chip.add(
      <Rect width={700} height={60} fill={C.panel} stroke={C.amber} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
        <Txt text={FA.database} fill={C.amber} fontFamily={MONO} fontSize={20} />
        <Txt text={lane2Labels[i]} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={700} />
        <Txt text={`→  raw ${PAYLOAD}`} fill={C.coral} fontFamily={MONO} fontSize={16} />
      </Rect>,
    );
    lane2().add(chip);
    lane2Chips.push(chip);
  }

  yield* shot("20", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["20"] - 1.0;
    yield* w20().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // verdict: A and C fall, B holds
    yield* verdict5().opacity(1, 0.35, easeOutBack);
    t += 0.35;
    // zoom into the address bar: typed string morphs into what the script reads
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
    const from = PAYLOAD;
    const enc = ENCODED;
    for (let i = 0; i <= 24; i++) {
      const cutB = Math.floor(enc.length * (i / 24));
      const cutA = Math.min(from.length, cutB);
      barVal().text(enc.slice(0, cutB) + from.slice(cutA));
      yield* waitFor(0.02);
    }
    barVal().text(enc);
    t += 0.5;
    // the console strip shows the value location.hash actually holds
    console1().line().text(`location.hash === "#${enc}"`);
    yield* console1().opacity(1, 0.3);
    t += 0.3;
    // two lanes: the payload runs when the page decodes…
    yield* lane1().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* lane1Editor.revealLines(1.0);
    t += 1.0;
    // …or when the data comes from a source the browser never encodes
    yield* lane2().opacity(1, 0.3);
    t += 0.3;
    for (const chip of lane2Chips) {
      yield* chip.opacity(1, 0.25, easeOutCubic);
      t += 0.25;
    }
    yield* all(footnote().opacity(1, 0.3), cameraTravel(stage(), "pull", 0.7));
    t += 0.7;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w20());
});
