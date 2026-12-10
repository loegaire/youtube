// Scene 10 — FINDING AND STOPPING IT. Half the frame tests (time-based probe,
// Burp extension, permission notice), half defends (HTTP/2 end-to-end,
// normalize, reject+close, connection reuse caveat).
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
  CaptionRail,
  C,
  CodeEditor,
  FA,
  MONO,
  Panel,
  ShotRunner,
  cameraTravel,
} from "../components";
import { ChecklistRow } from "../components/kit";

const D: Record<string, number> = { "33": 14.7, "34": 12.733333333333333, "35": 7.766666666666667, "36": 14.5 };

const CAPS: Record<string, string> = {
  "33": "To test for CL.TE, send an incomplete chunked body. The front-end forwards only 4 bytes. A vulnerable back-end keeps waiting for the rest, so the response is noticeably slow.",
  "34": "The HTTP Request Smuggler extension for Burp automates this. Only test systems you have permission to test, because a probe can break other users' requests.",
  "35": "The strongest fix is to use HTTP/2 all the way to the back-end, with no downgrading.",
  "36": "If you cannot, have the front-end normalize requests, and have the back-end reject ambiguous ones and close the connection. Turning off connection reuse helps, but does not stop every variant.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="FIND IT · STOP IT" index="10" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 33: the time-based probe ------------------------------
  const w33 = createRef<Node>();
  const probe = createRef<CodeEditor>();
  const timer = createRef<Txt>();
  const feNote = createRef<Node>();
  const beNote = createRef<Node>();

  stage().add(
    <Node ref={w33} opacity={0}>
      <Txt text="TEST · TIMING PROBE" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-360} />
      <CodeEditor ref={probe} x={-300} y={-20} w={780} h={430} title="PROBE · CL.TE" accent={C.te} fs={23} />
      <Node ref={feNote} x={570} y={-140} opacity={0}>
        <Rect width={420} height={96} fill={C.panel} stroke={C.fe} lineWidth={2} layout direction="column" alignItems="center" justifyContent="center" gap={4}>
          <Txt text="front-end forwards 4 bytes" fill={C.fe} fontFamily={MONO} fontSize={18} fontWeight={800} />
          <Txt text="(Content-Length) — and moves on" fill={C.silver} fontFamily={MONO} fontSize={15} />
        </Rect>
      </Node>
      <Node ref={beNote} x={570} y={90} opacity={0}>
        <Rect width={420} height={130} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={6}>
          <Txt text="back-end still waiting…" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={800} />
          <Rect layout alignItems="center" gap={10}>
            <Txt text={FA.stopwatch} fill={C.coral} fontFamily={MONO} fontSize={26} />
            <Txt ref={timer} text="0.0 s" fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} />
          </Rect>
          <Txt text="slow response = vulnerable" fill={C.silver} fontFamily={MONO} fontSize={15} />
        </Rect>
      </Node>
    </Node>,
  );

  probe().setLines(
    [
      [{ t: "POST / ", c: C.mintSoft }, { t: "HTTP/1.1", c: C.dim }],
      [{ t: "Host: ", c: C.mint }, { t: "lab.example", c: C.mintSoft }],
      [{ t: "Transfer-Encoding: ", c: C.te }, { t: "chunked", c: C.ink }],
      [{ t: "Content-Length: ", c: C.cl }, { t: "4", c: C.ink }],
      [{ t: "", c: C.dim }],
      [{ t: "1", c: C.ink }, { t: "\\r\\n", c: C.dim }],
      [{ t: "A", c: C.mintSoft }, { t: "\\r\\n", c: C.dim }],
      [{ t: "X", c: C.coral }, { t: "  ← body never completes", c: C.dim }],
    ],
    46,
  );

  yield* shot("33", (function* (): ThreadGenerator {
    const budget = D["33"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w33().opacity(1, 0.45, easeOutCubic);
    yield* probe().typeAll(30, 0.12);
    const untilFe = budget * 0.38;
    if (T() < untilFe) yield* waitFor(untilFe - T());
    yield* feNote().opacity(1, 0.35, easeOutCubic);
    const untilTimer = budget * 0.52;
    if (T() < untilTimer) yield* waitFor(untilTimer - T());
    // the back-end timer runs up
    yield* beNote().opacity(1, 0.3, easeOutCubic);
    const ticks = 10;
    for (let i = 1; i <= ticks; i++) {
      timer().text(`${(i * 0.9).toFixed(1)} s`);
      yield* waitFor(0.16);
    }
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w33());

  // ---------------- shot 34: Burp extension + permission -----------------------
  const w34 = createRef<Node>();
  const tool = createRef<Node>();
  const notice = createRef<Node>();

  stage().add(
    <Node ref={w34} opacity={0}>
      <Txt text="AUTOMATE IT" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-360} />
      <Node ref={tool} x={-260} y={-140} opacity={0}>
        <Rect width={900} height={110} fill={C.panel} stroke={C.amber} lineWidth={2.5} layout alignItems="center" paddingLeft={24} gap={18}>
          <Txt text={FA.puzzle} fill={C.amber} fontFamily={MONO} fontSize={40} />
          <Rect layout direction="column" gap={4}>
            <Txt text="Burp Suite extension" fill={C.silver} fontFamily={MONO} fontSize={17} />
            <Txt text="HTTP Request Smuggler" fill={C.amber} fontFamily={MONO} fontSize={28} fontWeight={800} />
          </Rect>
        </Rect>
      </Node>
      <Node ref={notice} y={40} opacity={0}>
        <Rect width={900} height={130} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={8}>
          <Rect layout alignItems="center" gap={12}>
            <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={30} />
            <Txt text="PERMISSION FIRST" fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing={3} />
          </Rect>
          <Txt text="a probe can break other users' requests — only test what you own" fill={C.silver} fontFamily={MONO} fontSize={18} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("34", (function* (): ThreadGenerator {
    const budget = D["34"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w34().opacity(1, 0.45, easeOutCubic);
    yield* all(tool().opacity(1, 0.4, easeOutBack), tool().position.y(-160, 0.4, easeOutBack));
    const untilNotice = budget * 0.5;
    if (T() < untilNotice) yield* waitFor(untilNotice - T());
    yield* all(notice().opacity(1, 0.4, easeOutCubic), notice().position.y(60, 0.4, easeOutBack));
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w34());

  // ---------------- shot 35: defend — HTTP/2 end to end ------------------------
  const w35 = createRef<Node>();
  const row1 = createRef<ChecklistRow>();
  const row2 = createRef<ChecklistRow>();

  stage().add(
    <Node ref={w35} opacity={0}>
      <Txt text="DEFEND" fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={10} y={-350} />
      <ChecklistRow ref={row1} n="1" title="HTTP/2 end to end" sub="the strongest fix — no shared byte stream to mis-slice" w={1240} y={-120} />
      <ChecklistRow ref={row2} n="2" title="no downgrading" sub="if the back-end speaks H2, never rewrite to HTTP/1.1" w={1240} y={20} />
      <Txt text="frames carry their own length — nothing to disagree about" fill={C.silver} fontFamily={MONO} fontSize={18} y={140} opacity={0} />
    </Node>,
  );

  yield* shot("35", (function* (): ThreadGenerator {
    const budget = D["35"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w35().opacity(1, 0.45, easeOutCubic);
    yield* row1().opacity(1, 0.4, easeOutCubic);
    const untilR2 = budget * 0.35;
    if (T() < untilR2) yield* waitFor(untilR2 - T());
    yield* row2().opacity(1, 0.4, easeOutCubic);
    yield* row1().checkOff(0.4);
    yield* row2().checkOff(0.4);
    yield* w35().children()[3].opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w35());

  // ---------------- shot 36: defense in depth ----------------------------------
  const w36 = createRef<Node>();
  const rows36: ChecklistRow[] = [];

  stage().add(
    <Node ref={w36} opacity={0}>
      <Txt text="IF YOU CANNOT (YET)" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-360} />
      <ChecklistRow n="3" title="front-end normalizes requests" sub="duplicate CL/TE headers are rewritten to one form" w={1240} y={-170} />
      <ChecklistRow n="4" title="back-end rejects ambiguity + closes" sub="never guess — refuse the request and drop the connection" w={1240} y={-30} />
      <ChecklistRow n="5" title="limit connection reuse" sub="helps, but does not stop every variant" w={1240} y={110} />
    </Node>,
  );
  rows36.push(
    w36().children()[1] as ChecklistRow,
    w36().children()[2] as ChecklistRow,
    w36().children()[3] as ChecklistRow,
  );

  yield* shot("36", (function* (): ThreadGenerator {
    const budget = D["36"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w36().opacity(1, 0.45, easeOutCubic);
    for (const r of rows36) {
      yield* r.opacity(1, 0.35, easeOutCubic);
      yield* r.checkOff(0.35);
      yield* waitFor(0.15);
    }
    yield* cameraTravel(stage(), "pull", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w36());
});
