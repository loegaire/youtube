// Scene 03 — WHERE DOES A REQUEST END? Content-Length vs Transfer-Encoding,
// both headers in one request, quiz 1 (11) and the chunk-size 'b' note.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
  FA,
  MONO,
  QuizCard,
  QuizOption,
  ShotRunner,
  TimerRing,
  VerdictBadge,
  cameraTravel,
  type Span,
} from "../components";

const D: Record<string, number> = { "7": 16.366666666666667, "8": 17.533333333333335, "9": 14.833333333333334, "10": 9.6, "11": 8.433333333333334 };

const CAPS: Record<string, string> = {
  "7": "HTTP/1.1 gives two ways to mark the end of a body. The first is Content-Length. It states the size in bytes. Here it says 8, and \"name=bob\" is exactly 8 bytes.",
  "8": "The second is Transfer-Encoding: chunked. The body comes in pieces. Each piece starts with its size written in hexadecimal, followed by the data. A chunk of size zero, then an empty line, means the body is finished.",
  "9": "What if one request carries both? The standard, RFC 9112, says Transfer-Encoding wins, and the server must close the connection afterward. Not every server behaves that way.",
  "10": "Quick check. The body is \"hello world\". What goes in Content-Length? Pause if you need to.",
  "11": "It is 11, because the space counts. In chunked form, that same 11 would be written as b.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="WHERE A REQUEST ENDS" index="03" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 7: Content-Length -----------------------------------
  const w7 = createRef<Node>();
  const cl = createRef<CodeEditor>();
  const counter = createRef<Txt>();
  const bodyHi = createRef<Rect>();
  void bodyHi;

  stage().add(
    <Node ref={w7} opacity={0}>
      <CodeEditor ref={cl} x={-260} y={-40} w={820} h={430} title="REQUEST · Content-Length" accent={C.cl} fs={26} />
      <Node x={560} y={-40}>
        <Txt text="BYTE COUNTER" fill={C.dim} fontFamily={MONO} fontSize={16} letterSpacing={4} y={-140} />
        <Rect width={300} height={150} fill={C.panel} stroke={C.rule} lineWidth={2} layout alignItems="center" justifyContent="center" direction="column">
          <Txt ref={counter} text="0" fill={C.cl} fontFamily={MONO} fontSize={84} fontWeight={800} />
          <Txt text="BODY BYTES" fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={3} />
        </Rect>
        <Txt text="the header DECLARES the size" fill={C.silver} fontFamily={MONO} fontSize={18} y={120} opacity={0} />
        <Rect
          ref={bodyHi}
          width={760}
          height={54}
          x={-820}
          y={196}
          fill={C.cl}
          opacity={0}
        />
      </Node>
    </Node>,
  );

  cl().setLines(
    [
      [{ t: "POST /login ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "8", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "name=bob", c: C.mintSoft }],
    ],
    62,
  );

  yield* shot("7", (function* (): ThreadGenerator {
    const budget = D["7"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w7().opacity(1, 0.45, easeOutCubic);
    yield* cl().revealLines(1.6);
    // counter ticks 1..8 as each body char highlights
    const word = "name=bob";
    const bodyTxt = cl().span(4, 0);
    for (let i = 1; i <= word.length; i++) {
      bodyTxt.text(word.slice(0, i));
      counter().text(String(i));
      yield* waitFor(0.16);
    }
    // the declared 8 matches the real 8
    yield* bodyHi().opacity(0.18, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w7());

  // ---------------- shot 8: Transfer-Encoding: chunked ------------------------
  const w8 = createRef<Node>();
  const te = createRef<CodeEditor>();
  let sizeHi: Rect;
  let dataHi: Rect;
  let zeroHi: Rect;

  stage().add(
    <Node ref={w8} opacity={0}>
      <CodeEditor ref={te} x={430} y={-40} w={820} h={430} title="REQUEST · chunked" accent={C.te} fs={26} />
      <Node x={-430} y={-40}>
        <Txt text="BODY = PIECES" fill={C.dim} fontFamily={MONO} fontSize={16} letterSpacing={4} y={-150} />
        <Node>
          <Rect y={0} width={430} height={54} fill={C.raised} stroke={C.te} lineWidth={2} layout alignItems="center" paddingLeft={16} gap={10}>
            <Txt text="size in HEX" fill={C.te} fontFamily={MONO} fontSize={19} fontWeight={800} />
            <Txt text="then the data" fill={C.silver} fontFamily={MONO} fontSize={18} />
          </Rect>
          <Rect y={70} width={430} height={54} fill={C.raised} stroke={C.te} lineWidth={2} layout alignItems="center" paddingLeft={16} gap={10}>
            <Txt text="0 + empty line" fill={C.te} fontFamily={MONO} fontSize={19} fontWeight={800} />
            <Txt text="= finished" fill={C.silver} fontFamily={MONO} fontSize={18} />
          </Rect>
        </Node>
      </Node>
    </Node>,
  );

  te().setLines(
    [
      [{ t: "POST /login ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "8", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "name=bob", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "\\r\\n", c: C.dim }],
    ],
    40,
  );
  sizeHi = te().highlight(4, 0, 1, C.te);
  dataHi = te().highlight(5, 0, 8, C.te);
  zeroHi = te().highlight(6, 0, 1, C.te);
  for (const h of [sizeHi, dataHi, zeroHi]) h.opacity(0);

  yield* shot("8", (function* (): ThreadGenerator {
    const budget = D["8"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w8().opacity(1, 0.45, easeOutCubic);
    yield* all(te().x(-260, 0.8, easeInOutCubic), cameraTravel(stage(), "track-left", 0.8));
    yield* te().revealLines(1.8);
    // highlight walks: size line -> data -> the zero
    yield* sizeHi.opacity(0.22, 0.35, easeOutCubic);
    const untilData = budget * 0.38;
    if (T() < untilData) yield* waitFor(untilData - T());
    yield* all(sizeHi.opacity(0, 0.3), dataHi.opacity(0.22, 0.35, easeOutCubic));
    const untilZero = budget * 0.66;
    if (T() < untilZero) yield* waitFor(untilZero - T());
    yield* all(dataHi.opacity(0, 0.3), zeroHi.opacity(0.3, 0.35, easeOutCubic));
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w8());

  // ---------------- shot 9: both headers in one request ----------------------
  const w9 = createRef<Node>();
  const merged = createRef<CodeEditor>();
  const qMark = createRef<Txt>();
  const rfcChip = createRef<Node>();
  const butChip = createRef<Node>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <CodeEditor ref={merged} x={-280} y={-30} w={760} h={340} title="ONE REQUEST, BOTH?" accent={C.coral} fs={25} />
      <Txt ref={qMark} text="?" fill={C.coral} fontFamily={MONO} fontSize={130} fontWeight={800} x={420} y={-60} opacity={0} />
      <Node ref={rfcChip} x={420} y={110} opacity={0}>
        <Rect width={560} height={92} fill={C.panel} stroke={C.mint} lineWidth={2} layout direction="column" alignItems="center" justifyContent="center" gap={6}>
          <Txt text="RFC 9112: Transfer-Encoding wins" fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={800} />
          <Txt text="…then close the connection" fill={C.silver} fontFamily={MONO} fontSize={18} />
        </Rect>
      </Node>
      <Node ref={butChip} x={420} y={240} opacity={0}>
        <Txt text="not every server behaves that way" fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Node>
    </Node>,
  );

  merged().setLines(
    [
      [{ t: "POST /login ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "shop.example", c: C.mintSoft }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "8", c: C.ink }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "0", c: C.ink }, { t: "\\r\\n", c: C.dim }, { t: "  ← who wins?", c: C.coral }],
    ],
    42,
  );

  yield* shot("9", (function* (): ThreadGenerator {
    const budget = D["9"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w9().opacity(1, 0.45, easeOutCubic);
    yield* all(merged().revealLines(1.2), qMark().opacity(1, 0.6, easeOutBack));
    const untilRfc = budget * 0.42;
    if (T() < untilRfc) yield* waitFor(untilRfc - T());
    yield* rfcChip().opacity(1, 0.4, easeOutCubic);
    const untilBut = budget * 0.76;
    if (T() < untilBut) yield* waitFor(untilBut - T());
    yield* butChip().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.8);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w9());

  // ---------------- shot 10: quiz 1 ------------------------------------------
  const w10 = createRef<Node>();
  const quiz1 = createRef<QuizCard>();
  const opt1 = createRef<Node>();
  const opt2 = createRef<Node>();
  const opt3 = createRef<Node>();
  const ring1Wrap = createRef<Node>();
  const ring1 = createRef<TimerRing>();

  stage().add(
    <Node ref={w10} opacity={0}>
      <Node>
        <QuizCard ref={quiz1} n="1" question='Body is "hello world". What is Content-Length?' w={1240} y={-190} />
        <QuizOption ref={opt1} n="1" text="10" x={-330} y={60} accent={C.silver} w={560} />
        <QuizOption ref={opt2} n="2" text="11" x={330} y={60} accent={C.silver} w={560} />
        <QuizOption ref={opt3} n="3" text="b" x={0} y={150} accent={C.silver} w={560} />
        <Node ref={ring1Wrap} x={760} y={-160} opacity={0}>
          <TimerRing ref={ring1} seconds={5} />
        </Node>
      </Node>
    </Node>,
  );

  yield* shot("10", (function* (): ThreadGenerator {
    const budget = D["10"] - 1.0;
    const T = () => clock() - 0.3;
    yield* all(w10().opacity(1, 0.4, easeOutCubic), quiz1().scale(1, 0.5, easeOutBack));
    yield* all(opt1().opacity(1, 0.3, easeOutCubic), opt1().position.y(70, 0.3, easeOutCubic));
    yield* all(opt2().opacity(1, 0.3, easeOutCubic), opt2().position.y(70, 0.3, easeOutCubic));
    yield* all(opt3().opacity(1, 0.3, easeOutCubic), opt3().position.y(160, 0.3, easeOutCubic));
    const untilRing = budget * 0.3;
    if (T() < untilRing) yield* waitFor(untilRing - T());
    yield* ring1Wrap().opacity(1, 0.25, easeOutCubic);
    yield* ring1().run(5);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w10());

  // ---------------- shot 11: the answer --------------------------------------
  const w11 = createRef<Node>();
  const win3 = createRef<Node>();
  const note = createRef<Node>();
  const chunked = createRef<CodeEditor>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <QuizCard n="1" question='Body is "hello world". What is Content-Length?' w={1240} y={-260} />
      <Node ref={win3} x={0} y={-40}>
        <Rect width={560} height={62} fill={C.raised} stroke={C.mint} lineWidth={4} layout alignItems="center" paddingLeft={18} gap={14}>
          <Rect width={44} height={44} fill={C.mint} layout alignItems="center" justifyContent="center">
            <Txt text="2" fill={C.canvas} fontFamily={MONO} fontSize={24} fontWeight={800} />
          </Rect>
          <Txt text="11" fill={C.ink} fontFamily={MONO} fontSize={21} fontWeight={800} />
          <Txt text={`${FA.check}  the space counts`} fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={note} x={0} y={90} opacity={0}>
        <Rect width={700} height={54} fill={C.panel} stroke={C.te} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text="in chunked form that is the chunk size" fill={C.silver} fontFamily={MONO} fontSize={18} />
          <Txt text="b" fill={C.te} fontFamily={MONO} fontSize={26} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={chunked} y={210} opacity={0}>
        <Txt
          text={"b\\r\\nhello world\\r\\n0\\r\\n\\r\\n"}
          fill={C.te}
          fontFamily={MONO}
          fontSize={22}
          fontWeight={700}
        />
      </Node>
    </Node>,
  );

  yield* shot("11", (function* (): ThreadGenerator {
    const budget = D["11"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w11().opacity(1, 0.4, easeOutCubic);
    // option 2 wins: the verdict pops alone (inputs removed, not dimmed)
    yield* win3().scale(1.05, 0.35, easeOutBack);
    const untilNote = budget * 0.45;
    if (T() < untilNote) yield* waitFor(untilNote - T());
    yield* note().opacity(1, 0.35, easeOutCubic);
    yield* chunked().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.7);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w11());
});
