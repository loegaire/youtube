// Scene 02 — TWO SERVERS, ONE CONNECTION. Client -> front-end -> back-end,
// the reused connection queue, and the byte stream with blinking dividers.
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
  ByteStrip,
  CaptionRail,
  C,
  FA,
  MONO,
  Packet,
  ParserBox,
  ShotRunner,
  UserFigure,
  cameraTravel,
  type StripCell,
} from "../components";

const D: Record<string, number> = { "4": 15.433333333333334, "5": 16.133333333333333, "6": 14.9 };

const CAPS: Record<string, string> = {
  "4": "Most websites are not a single server. Your request first reaches a front-end, such as a load balancer, a reverse proxy, or a CDN. The front-end then passes it to a back-end that runs the application.",
  "5": "Opening a new connection for every request is slow. So the front-end often keeps one connection to the back-end open and sends many requests through it, one after another, even from different users.",
  "6": "On that connection, the back-end sees one long stream of bytes. It has to work out where each request ends and the next one begins. If the two servers pick different places, we have a problem.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="TWO SERVERS · ONE PIPE" index="02" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 4: the three boxes ---------------------------------
  const w4 = createRef<Node>();
  const client = createRef<Node>();
  const fe = createRef<Node>();
  const be = createRef<Node>();
  const pipe = createRef<Line>();
  const lbTags = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <UserFigure ref={client} label="CLIENT" color={C.user} x={-680} y={-60} opacity={0} />
      <ParserBox
        ref={fe}
        title="FRONT-END"
        icon={FA.shuffle}
        accent={C.fe}
        x={-60}
        y={-60}
        w={340}
        h={190}
        reads="WHO ARE YOU?"
      />
      <ParserBox
        ref={be}
        title="BACK-END"
        icon={FA.code}
        accent={C.be}
        x={680}
        y={-60}
        w={340}
        h={190}
        reads="THE APP"
      />
      <Line ref={pipe} points={[[110, -60], [505, -60]]} stroke={C.pipe} lineWidth={6} />
      <Txt text="ONE SHARED CONNECTION" fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={3} x={307} y={-30} />
      <Node ref={lbTags} y={110} opacity={0}>
        <Txt text="front-end roles" fill={C.dim} fontFamily={MONO} fontSize={16} letterSpacing={3} y={-36} />
        <Node>
          <Rect y={0} x={-300} width={200} height={44} fill={C.raised} stroke={C.fe} lineWidth={2} layout alignItems="center" justifyContent="center">
            <Txt text="load balancer" fill={C.fe} fontFamily={MONO} fontSize={18} />
          </Rect>
          <Rect y={0} x={-60} width={220} height={44} fill={C.raised} stroke={C.fe} lineWidth={2} layout alignItems="center" justifyContent="center">
            <Txt text="reverse proxy" fill={C.fe} fontFamily={MONO} fontSize={18} />
          </Rect>
          <Rect y={0} x={190} width={160} height={44} fill={C.raised} stroke={C.fe} lineWidth={2} layout alignItems="center" justifyContent="center">
            <Txt text="CDN" fill={C.fe} fontFamily={MONO} fontSize={18} />
          </Rect>
        </Node>
      </Node>
    </Node>,
  );
  pipe().end(0);

  yield* shot("4", (function* (): ThreadGenerator {
    const budget = D["4"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w4().opacity(1, 0.45, easeOutCubic);
    yield* client().opacity(1, 0.4, easeOutCubic);
    // boxes land left to right
    yield* all(fe().opacity(1, 0.4, easeOutCubic), fe().position.y(-60, 0.4, easeOutBack));
    yield* all(pipe().end(1, 0.6, easeInOutCubic), be().opacity(1, 0.4, easeOutCubic), be().position.y(-60, 0.4, easeOutBack));
    const untilTags = budget * 0.52;
    if (T() < untilTags) yield* waitFor(untilTags - T());
    yield* lbTags().opacity(1, 0.5, easeOutCubic);
    yield* cameraTravel(stage(), "track-right", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w4());

  // ---------------- shot 5: one connection, many requests --------------------
  const w5 = createRef<Node>();
  const q = createRef<Node>();
  const envs: Node[] = [];

  stage().add(
    <Node ref={w5} opacity={0}>
      <UserFigure label="CLIENTS" color={C.user} icon={FA.users} x={-700} y={-80} />
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-120} y={-80} w={340} h={170} reads="QUEUE + FORWARD" />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={720} y={-80} w={340} h={170} reads="THE APP" />
      <Line points={[[50, -80], [545, -80]]} stroke={C.pipe} lineWidth={6} />
      <Txt text="ONE SHARED CONNECTION" fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={3} x={297} y={-50} />
      <Txt
        text="new connection per request = SLOW"
        fill={C.coral}
        fontFamily={MONO}
        fontSize={18}
        x={-700}
        y={60}
        opacity={0}
      />
      <Node ref={q} y={-80} />
      <Txt
        text="requests line up, one behind another — even from different users"
        fill={C.silver}
        fontFamily={MONO}
        fontSize={19}
        y={190}
        opacity={0}
      />
    </Node>,
  );
  // three queued envelopes ON the pipe between front-end and back-end
  for (let i = 0; i < 3; i++) {
    const e = createRef<Node>();
    w5().add(
      <Node ref={e} x={110 + i * 145} y={-96 - i * 24} opacity={0}>
        <Packet
          label={`REQ ${i + 1}`}
          sub={["user A", "you", "user C"][i]}
          color={i === 1 ? C.user : C.silver}
          w={140}
        />
      </Node>,
    );
    envs.push(e());
  }

  yield* shot("5", (function* (): ThreadGenerator {
    const budget = D["5"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w5().opacity(1, 0.45, easeOutCubic);
    // envelopes enter the pipe one behind another
    for (let i = 0; i < envs.length; i++) {
      yield* all(envs[i].opacity(1, 0.3, easeOutCubic), envs[i].x(110 + i * 145, 0.55, easeInOutCubic));
      yield* waitFor(0.12);
    }
    const untilQueue = budget * 0.5;
    if (T() < untilQueue) yield* waitFor(untilQueue - T());
    // the whole queue creeps forward along the pipe
    yield* all(...envs.map((e) => e.x(e.x() + 120, 1.6, easeInOutCubic)));
    yield* cameraTravel(stage(), "track-right", 1.2);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w5());

  // ---------------- shot 6: one long stream of bytes -------------------------
  const w6 = createRef<Node>();
  const strip = createRef<ByteStrip>();
  const stripWrap = createRef<Node>();
  const seamNote = createRef<Txt>();
  const warnChip = createRef<Node>();
  const divs: Line[] = [];

  const streamCells: StripCell[] = [];
  const req1 = "POST /login".split("");
  const req2 = "GET /search".split("");
  for (const ch of req1) streamCells.push({ t: ch, n: 1, c: C.user });
  streamCells.push({ t: "\\r\\n\\r\\n", n: 2, c: C.amber });
  for (const ch of req2) streamCells.push({ t: ch, n: 1, c: C.mintSoft });
  streamCells.push({ t: "\\r\\n\\r\\n", n: 2, c: C.amber });

  stage().add(
    <Node ref={w6} opacity={0}>
      <ParserBox title="FRONT-END" icon={FA.shuffle} accent={C.fe} x={-770} y={-190} w={280} h={110} />
      <Txt text="writes" fill={C.dim} fontFamily={MONO} fontSize={16} x={-560} y={-190} />
      <ParserBox title="BACK-END" icon={FA.code} accent={C.be} x={770} y={-190} w={280} h={110} reads="READS IT ALL" />
      <Txt text="sees" fill={C.dim} fontFamily={MONO} fontSize={16} x={560} y={-190} />
      <Node ref={stripWrap} x={0} y={30}>
        <ByteStrip ref={strip} cells={streamCells} cellW={38} h={62} fs={22} />
      </Node>
      <Txt
        ref={seamNote}
        text="the back-end must slice this stream into requests — where does one end and the next begin?"
        fill={C.silver}
        fontFamily={MONO}
        fontSize={19}
        y={150}
        opacity={0}
      />
      <Node ref={warnChip} y={230} opacity={0}>
        <Rect x={-430} width={280} height={46} fill={C.panel} stroke={C.coral} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text="different cut points?" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
        <Txt text="→ request smuggling" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={800} x={130} />
      </Node>
    </Node>,
  );
  // dividers between the requests: right edge of the \r\n\r\n cell, and the
  // strip's right end — both relative to the strip wrapper
  {
    const CW = 38;
    const GAP = 5;
    const rights: number[] = [];
    let acc = 0;
    for (const c of streamCells) {
      acc += c.n * CW;
      rights.push(acc);
      acc += GAP;
    }
    const W = acc - GAP;
    for (const dx of [rights[req1.length] - W / 2, W / 2]) {
      const ln = createRef<Line>();
      stripWrap().add(
        <Line ref={ln} points={[[dx, -40], [dx, 40]]} stroke={C.coral} lineWidth={4} lineDash={[8, 6]} />,
      );
      divs.push(ln());
    }
  }

  yield* shot("6", (function* (): ThreadGenerator {
    const budget = D["6"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w6().opacity(1, 0.45, easeOutCubic);
    for (const c of strip().cells) c.opacity(0);
    // bytes appear in runs
    for (let i = 0; i < strip().cells.length; i++) {
      yield* strip().cells[i].opacity(1, 0.14, easeOutCubic);
      if (i % 4 === 3) yield* waitFor(0.05);
    }
    const untilDivs = budget * 0.52;
    if (T() < untilDivs) yield* waitFor(untilDivs - T());
    // dividers land, then blink
    for (const d of divs) yield* d.opacity(1, 0.3, easeOutCubic);
    for (let k = 0; k < 3; k++) {
      yield* all(...divs.map((d) => d.opacity(0.15, 0.28, easeInOutCubic)));
      yield* all(...divs.map((d) => d.opacity(1, 0.28, easeInOutCubic)));
    }
    yield* seamNote().opacity(1, 0.4, easeOutCubic);
    const untilWarn = budget * 0.78;
    if (T() < untilWarn) yield* waitFor(untilWarn - T());
    yield* warnChip().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w6());
});
