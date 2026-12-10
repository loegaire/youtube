// Scene 04 — PART 2b. Blind XXE: the same Request Pipeline, but the RESPONSE
// stage is dead, so the entity has to call home (out-of-band DNS/HTTP) or a
// malicious external DTD breaks parsing and leaks via the error message.
import { Circle, Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  Chip,
  C,
  FA,
  MONO,
  Pipeline,
  ServerChassis,
  ShotRunner,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "8": 27.033333333333335 };

const CAPS: Record<string, string> = {
  "8": "Most real targets don't echo the file back — that's blind XXE. The fix is to make the entity call home instead: point it at a server you control over DNS or HTTP, or craft a malicious external DTD that deliberately breaks parsing so the error message leaks the file. Either way, you're exfiltrating out-of-band instead of reading it straight off the page.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BLIND XXE · OUT-OF-BAND" index="04" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const w = createRef<Node>();
  const pipe = createRef<Pipeline>();
  const srv = createRef<ServerChassis>();
  const wire = createRef<Line>();
  const packet = createRef<Node>();
  const pulse = createRef<Circle>();
  const oobChip = createRef<Node>();
  const dtdCard = createRef<Node>();
  const errChip = createRef<Node>();
  const emptyNote = createRef<Node>();

  stage().add(
    <Node ref={w} opacity={0}>
      <Txt text="THE REQUEST PIPELINE" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} x={-500} y={-306} offsetX={-1} />
      <Chip text="recurring diagram · part 1" color={C.dim} size={16} x={620} y={-306} />
      <Node y={-176}>
        <Pipeline ref={pipe} />
      </Node>
      <Node ref={emptyNote} y={-74} opacity={0}>
        <Chip text={`${FA.ban}  nothing comes back in the response`} color={C.dim} size={18} />
      </Node>
      <ServerChassis ref={srv} x={560} y={150} w={420} h={180} title="attacker.example" icon={FA.globe} accent={C.coral} slots={["DNS listener", "HTTP listener"]} />
      <Line ref={wire} points={[[700, -112], [700, 20], [600, 58]]} stroke={C.coral} lineWidth={3} lineDash={[10, 8]} endArrow arrowSize={16} />
      <Node ref={packet} x={700} y={-112} opacity={0}>
        <Rect width={104} height={30} fill={C.canvas} stroke={C.amber} lineWidth={2}>
          <Txt text="file data" fill={C.amber} fontFamily={MONO} fontSize={16} />
        </Rect>
      </Node>
      <Circle ref={pulse} x={560} y={58} width={60} height={60} stroke={C.coral} lineWidth={3} opacity={0} />
      <Node ref={oobChip} x={560} y={-74} opacity={0}>
        <Chip text={`${FA.towerBroadcast}  out-of-band: DNS / HTTP`} color={C.coral} size={18} />
      </Node>
      <Node ref={dtdCard} x={-560} y={150} opacity={0}>
        <Rect width={600} height={180} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={600} height={42} y={-69} fill={C.raised}>
            <Txt text="malicious external DTD" fill={C.amber} fontFamily={MONO} fontSize={19} fontWeight={800} x={-282} offsetX={-1} />
          </Rect>
          <Txt text={'<!ENTITY % file SYSTEM "file:///etc/passwd">'} fill={C.code} fontFamily={MONO} fontSize={16} y={-10} />
          <Txt text={"<!ENTITY % eval '&#x25;file;'>"} fill={C.code} fontFamily={MONO} fontSize={16} y={22} />
          <Txt text={'"broken" entity -> parser error echoes the file'} fill={C.muted} fontFamily={MONO} fontSize={15} y={58} />
        </Rect>
      </Node>
      <Node ref={errChip} x={-560} y={272} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  error-based leak: the file rides the exception`} color={C.amber} size={17} />
      </Node>
    </Node>,
  );
  wire().end(0);

  yield* shot("8", (function* (): ThreadGenerator {
    const budget = D["8"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w().opacity(1, 0.45, easeOutCubic);
    // request flows client -> parser -> resolver while the VO sets up the problem
    for (let i = 0; i < 3; i++) {
      pipe().lit(i, i === 2 ? C.amber : C.mint);
      yield* waitFor(0.22);
    }
    const untilDead = budget * 0.2;
    if (T() < untilDead) yield* waitFor(untilDead - T());
    // the response stage is dead: blind
    pipe().offStage(4, "nothing comes back");
    pipe().dimStage(3);
    yield* emptyNote().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "push", 1.0);
    const untilOob = budget * 0.38;
    if (T() < untilOob) yield* waitFor(untilOob - T());
    // make the entity call home
    srv().opacity(0);
    packet().opacity(0);
    pulse().opacity(0);
    yield* all(srv().opacity(1, 0.4, easeOutCubic), srv().position.y(150, 0.4, easeOutBack));
    yield* all(wire().end(1, 0.6, easeInOutCubic), oobChip().opacity(1, 0.4, easeOutCubic));
    yield* all(packet().opacity(1, 0.15), packet().position.y(20, 0.45, easeInOutCubic));
    yield* packet().position([600, 58], 0.35, easeInOutCubic);
    // arrival pulse
    yield* all(packet().opacity(0, 0.2), pulse().opacity(0.9, 0.1), pulse().scale(2.2, 0.5, easeOutCubic), pulse().opacity(0, 0.5));
    const untilDtd = budget * 0.68;
    if (T() < untilDtd) yield* waitFor(untilDtd - T());
    // second technique: malicious external DTD / error-based leak
    yield* cameraTravel(stage(), "pull", 0.9);
    yield* all(dtdCard().opacity(1, 0.4, easeOutCubic), dtdCard().position.y(150, 0.4, easeOutBack));
    yield* errChip().opacity(1, 0.4, easeOutCubic);
    yield* cameraTravel(stage(), "tilt-left", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
    yield* all(dtdCard().opacity(0, 0.25), errChip().opacity(0, 0.25));
  })(), w());
});
