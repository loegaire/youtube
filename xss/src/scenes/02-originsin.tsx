// Scene 02 — THE ORIGINAL SIN: how the web invented XSS. 1993 static papers,
// JavaScript gear locks on, server assembly line glues user input into HTML,
// the parser's reading head flips between DATA and TAG mode, QUIZ #1 + answer.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// quiz shots run their countdown at body-time QT[id] (rewritten by retime.py).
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
  FA,
  FAX,
  MONO,
  QuizCard,
  QuizOption,
  Tag,
  TimerRing,
  cameraTravel,
  type Span,
} from "../components";
import { Browser, CodeEditor, Chip, Conveyor, ParserHead, ServerChassis } from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "2": 41.75, "3": 20.42, "4": 17.8, "5": 29.87 };
// quiz countdown starts at body-time QT (speech - 0.15), rewritten by retime.py
const QT: Record<string, number> = { "4": 11.45 };

const CAPS: Record<string, string> = {
  "2": "To understand why XSS has haunted the web for nearly three decades, you have to look at the original architectural shortcut that made dynamic websites possible in the first place. When HTML was invented, it was simply a passive markup language designed to format static research papers, which meant there was no danger in keeping formatting tags and readable text inside the exact same file. Everything changed when browsers gained the ability to execute JavaScript directly inside those documents, and web servers began assembling pages on the fly by gluing untrusted user input straight into HTML templates.",
  "3": "Because HTML relies on in-band signaling, meaning structural instructions and passive user data share the exact same text stream, the browser receives a single flat string of characters with no cryptographic boundary separating what the developer wrote from what a stranger typed into a search bar.",
  "4": "Before we go any further, take five seconds to trace what happens inside that parser if a visitor types a bold tag around the word hello into the search box, and submits the form.",
  "5": "The browser immediately switches into tag mode and renders the word hello in bold, because the parser cannot distinguish a user's angle brackets from the developer's own markup. Once you realize that the browser will happily obey a bold tag smuggled through a search query, swapping that harmless tag for an executable script tag requires nothing more than changing a few letters, and that single boundary collapse is the entire root cause of Cross-Site Scripting.",
};

const phpKey = (t: string): Span => ({ t, c: C.silver });
const phpTag = (t: string): Span => ({ t, c: C.mint });
const phpStr = (t: string): Span => ({ t, c: C.gold });
const phpVar = (t: string): Span => ({ t, c: C.coral });

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE ORIGINAL SIN" index="02" />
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
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        for (const w of lastWorlds) {
          if (w !== world) yield* w.opacity(0, 0.4);
        }
        lastWorlds = world ? [world] : [];
        yield* body;
        const spent = clock() - 0.3;
        const remain = d - 0.6 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // ---------------- shot 2: static papers -> dynamic assembly line ----------
  const w2 = createRef<Node>();
  const doc1993 = createRef<Node>();
  const gear = createRef<Node>();
  const gearTag = createRef<Node>();
  const php = createRef<CodeEditor>();
  const beltStrip = createRef<Node>();
  const merged = createRef<Node>();
  const server = createRef<ServerChassis>();
  const browser2 = createRef<Browser>();

  stage().add(
    <Node ref={w2} opacity={0}>
      {/* 1993 static document blueprint */}
      <Node ref={doc1993} x={-600} y={-240}>
        <Rect width={520} height={290} fill={C.panel} stroke={C.mintSoft} lineWidth={2.5}>
          <Rect width={380} height={16} x={-50} y={-105} fill={C.ink} />
          {[0, 1, 2].map((k) => (
            <Rect width={400} height={8} x={-40} y={-52 + k * 34} fill={C.dim} />
          ))}
          <Txt text={`${FA.link}  a hyperlink`} fill={C.mint} fontFamily={MONO} fontSize={19} x={-155} y={78} offsetX={-1} />
          <Line points={[[-240, 96], [-78, 96]]} stroke={C.mint} lineWidth={2} />
        </Rect>
        <Node y={-171}>
          <Chip text="1993 — STATIC RESEARCH PAPERS" color={C.mintSoft} size={17} />
        </Node>
        <Node y={172}>
          <Chip text={`${FA.fileLines}  PASSIVE MARKUP — TAGS + TEXT, ONE FILE`} color={C.silver} size={16} />
        </Node>
      </Node>
      {/* JavaScript gear locking on */}
      <Node ref={gear} x={-280} y={-120} opacity={0}>
        <Rect width={110} height={110} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text={FAX.gear} fill={C.coral} fontFamily={MONO} fontSize={62} />
        </Rect>
        <Txt text="JavaScript" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={800} y={78} />
      </Node>
      <Node ref={gearTag} x={-120} y={-90} opacity={0}>
        <Chip text="EXECUTABLE CODE INSIDE DOCUMENTS" color={C.coral} size={18} />
      </Node>
      {/* PHP assembly line */}
      <CodeEditor ref={php} x={-520} y={110} w={720} h={220} title="SERVER — results.php" accent={C.gold} fs={23} />
      <ServerChassis ref={server} x={110} y={100} w={360} h={220} title="WEB SERVER" accent={C.silver} slots={["GLUE: template + input"]} />
      <Browser ref={browser2} x={660} y={60} w={560} h={400} url="https://shop.example.com/search" />
      {/* conveyor belt */}
      <Conveyor w={1820} y={300} />
      {/* user-input strip riding the belt */}
      <Node ref={beltStrip} x={-420} y={268} opacity={0}>
        <Rect width={300} height={46} fill={C.raised} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text="USER INPUT: hello" fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      {/* merged single strip pressed together */}
      <Node ref={merged} x={-40} y={268} opacity={0}>
        <Rect width={640} height={46} fill={C.canvas} stroke={C.amber} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt
            text={"<h1>Search results for:  hello </h1>"}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={20}
          />
        </Rect>
      </Node>
      <Node x={110} y={236} opacity={0.9}>
        <Chip text={`${FA.arrowsRotate}  ONE UNBROKEN CHARACTER STREAM`} color={C.amber} size={17} />
      </Node>
    </Node>,
  );

  php().setLines([
    [phpTag("echo "), phpStr("\"<h1>Search results for: \"")],
    [phpKey("  . "), phpVar("$_GET['query'"), phpKey(" . "), phpStr("\"</h1>\""), phpKey(";")],
  ]);

  yield* shot("2", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["2"] - 0.6;

    // 1993: passive markup, no danger in one shared file
    yield* w2().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    yield* all(doc1993().scale(1.03, 0.4, easeOutCubic));
    t += 0.4;
    yield* doc1993().scale(1, 0.3, easeOutCubic);
    t += 0.3;

    // JavaScript gear locks onto the page
    yield* all(gear().opacity(1, 0.3, easeOutCubic), gear().position.x(-350, 0.5, easeOutBack), gear().rotation(-90, 0.5));
    t += 0.8;
    yield* all(gear().rotation(0, 0.4, easeOutBack), gearTag().opacity(1, 0.3));
    t += 0.7;
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;

    // assembly line: server glues untrusted input into the template
    yield* php().box().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* php().revealLines(0.8);
    t += 0.8;
    yield* all(beltStrip().opacity(1, 0.3), beltStrip().position.x(-60, 1.2, easeInOutCubic));
    t += 1.5;
    // press the two together into one seamless strip
    yield* all(
      beltStrip().position.x(-40, 0.4, easeInCubic),
      beltStrip().opacity(0, 0.35),
      merged().opacity(1, 0.35, easeOutCubic),
      merged().scale(1.06, 0.35, easeOutBack),
    );
    t += 0.4;
    yield* merged().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    // strip travels down the wire into the browser's HTML parser
    yield* all(
      merged().position.x(560, 1.3, easeInOutCubic),
      cameraTravel(stage(), "track-right", 1.3),
    );
    t += 1.3;
    yield* browser2().flash().opacity(0.18, 0.2);
    t += 0.2;
    yield* browser2().flash().opacity(0, 0.3);
    t += 0.3;
  })(), w2());

  // ---------------- shot 3: the parser reading head -------------------------
  const w3 = createRef<Node>();
  const stripTxt = "<h1>Search results for: hello</h1>";
  const head = createRef<ParserHead>();
  const modeData = createRef<Rect>();
  const modeTag = createRef<Rect>();
  const scanline = createRef<Line>();
  const stamps3 = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <Node y={-160}>
        <Chip text={`${FA.code}  HTML PARSER — READING HEAD`} color={C.mint} size={22} />
      </Node>
      {/* the flat character stream */}
      <Node y={-30}>
        <Rect width={1560} height={92} fill={C.panel} stroke={C.rule} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text={stripTxt} fill={C.ink} fontFamily={MONO} fontSize={44} letterSpacing={2} />
        </Rect>
      </Node>
      <ParserHead ref={head} x={-700} y={110} scale={1.1} />
      {/* mode switch panel */}
      <Node x={430} y={215}>
        <Rect ref={modeData} width={330} height={58} x={-180} fill={C.canvas} stroke={C.mint} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text="DATA MODE" fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={2} />
        </Rect>
        <Rect ref={modeTag} width={330} height={58} x={180} fill={C.canvas} stroke={C.rule} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text="TAG EXECUTION MODE" fill={C.dim} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={2} />
        </Rect>
        <Txt text="flips at every angle bracket" fill={C.muted} fontFamily={MONO} fontSize={17} y={52} />
      </Node>
      <Node ref={stamps3} y={250} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  ONE FLAT STRING — NO CRYPTOGRAPHIC BOUNDARY`} color={C.coral} size={21} />
      </Node>
      <Line ref={scanline} points={[[0, -76], [0, 16]]} stroke={C.mint} lineWidth={4} x={-700} y={-30} opacity={0} />
    </Node>,
  );

  // flip helpers: which mode is lit
  const setMode = (tag: boolean) => {
    if (tag) {
      modeData().stroke(C.rule);
      (modeData().children()[0] as Txt).fill(C.dim);
      modeTag().stroke(C.coral);
      (modeTag().children()[0] as Txt).fill(C.coral);
    } else {
      modeData().stroke(C.mint);
      (modeData().children()[0] as Txt).fill(C.mint);
      modeTag().stroke(C.rule);
      (modeTag().children()[0] as Txt).fill(C.dim);
    }
  };

  yield* shot("3", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["3"] - 0.6;

    yield* w3().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.6);
    t += 0.6;
    // reading head sweeps the strip; switch flips at each bracket run
    setMode(false);
    const stops: [number, boolean][] = [
      [-749, true], // <h1>  <
      [-600, false], // between tags
      [-350, false],
      [421, true], // "<h1>" close run
      [540, false],
      [620, true], // <
      [672, false],
      [712, true], // </
      [745, false],
    ];
    for (const [x, tag] of stops) {
      const dist = Math.abs(x - (scanline().x() || -700));
      const dur = Math.min(0.5, Math.max(0.12, dist / 2600));
      yield* all(
        scanline().opacity(0.9, 0.1),
        scanline().x(x, dur, linear),
        head().position.x(x, dur, linear),
      );
      t += dur;
      setMode(tag);
      yield* head().scale(1.16, 0.1, easeOutCubic);
      yield* head().scale(1.1, 0.1, easeOutCubic);
      t += 0.2;
    }
    yield* scanline().opacity(0, 0.2);
    t += 0.2;
    yield* all(stamps3().opacity(1, 0.3, easeOutCubic), stamps3().scale(1.08, 0.3, easeOutBack));
    t += 0.3;
    yield* stamps3().scale(1, 0.2, easeOutCubic);
    t += 0.2;
  })(), w3());

  // ---------------- shot 4: QUIZ #1 (5s countdown) --------------------------
  const w4 = createRef<Node>();
  const quiz1 = createRef<QuizCard>();
  const optA = createRef<QuizOption>();
  const optB = createRef<QuizOption>();
  const optC = createRef<QuizOption>();
  const timer1 = createRef<TimerRing>();
  const phpFrozen = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <Node ref={phpFrozen} y={-392}>
        <Rect width={980} height={72} fill={C.panel} stroke={C.gold} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text={`echo "<h1>Search results for: " . $_GET['query'] . "</h1>";`} fill={C.gold} fontFamily={MONO} fontSize={23} />
        </Rect>
        <Txt text="CONVEYOR FROZEN ON THE CONCATENATION LINE" fill={C.muted} fontFamily={MONO} fontSize={15} y={54} letterSpacing={2} />
      </Node>
      <QuizCard
        ref={quiz1}
        n="1"
        y={-260}
        question="When a visitor searches for the exact string <b>hello</b> on this page, how does the browser's HTML parser interpret what the server sends back?"
      />
      <QuizOption ref={optA} letter="A" y={-130} w={1300} text="It prints the literal characters <b>hello</b> on the screen as plain text." />
      <QuizOption ref={optB} letter="B" y={-40} w={1300} text="It flips into tag mode, hides the brackets, and renders the word hello in bold." />
      <QuizOption ref={optC} letter="C" y={50} w={1300} text="It rejects the entire HTTP response and throws a syntax error in the console." />
      <TimerRing ref={timer1} x={790} y={-330} seconds={5} opacity={0} />
    </Node>,
  );

  yield* shot("4", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["4"] - 0.6;

    yield* w4().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(quiz1().chip().scale(1.08, 0.35, easeOutBack), quiz1().chip().scale(1, 0.2, easeOutCubic));
    t += 0.55;
    yield* all(optA().opacity(1, 0.3, easeOutCubic), optB().opacity(1, 0.3, easeOutCubic), optC().opacity(1, 0.3, easeOutCubic));
    t += 0.3;
    yield* all(timer1().opacity(1, 0.35, easeOutCubic), timer1().scale(1.15, 0.35, easeOutCubic));
    t += 0.35;
    yield* timer1().scale(1, 0.25);
    t += 0.25;
    yield* waitFor(Math.max(0.02, QT["4"] - t));
    t = QT["4"];
    yield* timer1().run(5);
    t += 5;
    yield* all(timer1().scale(1.12, 0.1), timer1().scale(1, 0.1));
    t += 0.2;
  })(), w4());

  // ---------------- shot 5: quiz #1 answer — boundary collapse ---------------
  const w5 = createRef<Node>();
  const demo5 = createRef<Node>();
  const morph = createRef<CodeEditor>();
  const collapse = createRef<Node>();

  stage().add(
    <Node ref={w5} opacity={0}>
      <QuizOption ref={optA} letter="A" y={-350} w={1300} text="It prints the literal characters <b>hello</b> on the screen as plain text." opacity={0} />
      <QuizOption ref={optB} letter="B" y={-260} w={1300} text="It flips into tag mode, hides the brackets, and renders the word hello in bold." opacity={0} />
      <QuizOption ref={optC} letter="C" y={-170} w={1300} text="It rejects the entire HTTP response and throws a syntax error in the console." opacity={0} />
      {/* parser stamp: bold hello rendered */}
      <Node ref={demo5} x={-350} y={30} opacity={0}>
        <Rect width={560} height={120} fill={C.canvas} stroke={C.mint} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text="hello" fill={C.ink} fontFamily={MONO} fontSize={64} fontWeight={800} />
          <Txt text="brackets hidden — tag mode" fill={C.muted} fontFamily={MONO} fontSize={16} y={48} />
        </Rect>
      </Node>
      {/* the harmless tag becomes an executable one */}
      <CodeEditor ref={morph} x={330} y={30} w={880} h={140} title="SAME BOUNDARY — NEW TAG" accent={C.coral} fs={26} />
      <Node ref={collapse} x={0} y={200} opacity={0}>
        <Rect width={900} height={68} fill={C.panel} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={24} />
          <Txt text="BOUNDARY COLLAPSE — THE ROOT CAUSE OF XSS" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={1} />
        </Rect>
      </Node>
    </Node>,
  );

  morph().setLines([
    [
      phpTag("<b>"),
      phpStr("hello"),
      phpTag("</b>"),
      phpKey("   →   "),
      phpVar("<script>"),
      phpStr("alert(1)"),
      phpVar("</script>"),
    ],
  ]);

  yield* shot("5", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["5"] - 0.6;

    yield* w5().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // option B is correct
    yield* all(optA().opacity(1, 0.25), optB().opacity(1, 0.25), optC().opacity(1, 0.25));
    t += 0.25;
    optA().highlight(false);
    optC().highlight(false);
    optB().highlight(true);
    yield* all(optB().scale(1.03, 0.2, easeOutBack), optB().scale(1, 0.2, easeOutCubic));
    t += 0.4;
    yield* all(demo5().opacity(1, 0.35, easeOutCubic), demo5().scale(1.06, 0.35, easeOutBack));
    t += 0.7;
    yield* demo5().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // swap the harmless tag for an executable one — a few letters apart
    yield* all(morph().box().opacity(1, 0.3), morph().revealLines(0.9));
    t += 1.2;
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    yield* all(collapse().opacity(1, 0.35, easeOutCubic), collapse().scale(1.07, 0.35, easeOutBack));
    t += 0.7;
    yield* collapse().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    let idle = budget - t;
    while (idle > 0.8) {
      yield* all(collapse().scale(1.015, 0.35, easeInOutCubic));
      yield* all(collapse().scale(1, 0.35, easeInOutCubic));
      idle -= 0.7;
    }
  })(), w5());
});
