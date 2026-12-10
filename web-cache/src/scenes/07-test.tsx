// Scene 07 — TESTING SAFELY. Reflect a unique value, confirm caching with real
// response headers, then isolate the probe behind a cache buster.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  C,
  CacheBox,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  MONO,
  ResponseCard,
  ShotRunner,
  cameraTravel,
  type Span,
} from "../components";

const D: Record<string, number> = { "22": 11.466666666666667, "23": 10.133333333333333, "24": 10.833333333333334 };

const CAPS: Record<string, string> = {
  "22": "To find this on a system you are allowed to test, add a header with a unique value and search the response for it. If it shows up, that input affects the output.",
  "23": "Then check whether the response is cached. Headers such as X-Cache and Age often tell you, although the names differ between products.",
  "24": "Always add a cache buster, a random query value. If the query string is keyed, your test gets its own slot, away from real users.",
};

function HeaderRow({
  y,
  name,
  value,
  color,
}: {
  y: number;
  name: string;
  value: string;
  color: string;
}) {
  return (
    <Rect y={y} width={640} height={48} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={16} gap={12}>
      <Txt text={name} fill={color} fontFamily={MONO} fontSize={19} fontWeight={800} width={250} />
      <Txt text={value} fill={C.ink} fontFamily={MONO} fontSize={19} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="TEST IT SAFELY" index="07" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 23: unique value reflected in the response --------
  const w23 = createRef<Node>();
  const req23 = createRef<CodeEditor>();
  const resp23 = createRef<CodeEditor>();
  const refl23 = createRef<Node>();

  stage().add(
    <Node ref={w23} opacity={0}>
      <Txt text="SEND A UNIQUE VALUE · SEARCH FOR IT" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <CodeEditor ref={req23} x={-455} y={-70} w={740} h={320} title="REQUEST" accent={C.mint} fs={22} />
      <CodeEditor ref={resp23} x={455} y={-70} w={740} h={320} title="RESPONSE" accent={C.origin} fs={22} />
      <Node ref={refl23} x={455} y={-260} opacity={0}>
        <Chip text={`${FA.bell}  REFLECTED`} color={C.coral} size={18} />
      </Node>
      <Txt text="→" fill={C.muted} fontFamily={MONO} fontSize={44} y={-70} />
    </Node>,
  );

  const probe: Span[][] = [
    [
      { t: "GET", c: C.mint },
      { t: " /home HTTP/1.1", c: C.ink },
    ],
    [
      { t: "Host", c: C.muted },
      { t: ": shop.example", c: C.ink },
    ],
    [
      { t: "X-Forwarded-Host", c: C.coral },
      { t: ": test123", c: C.coral },
    ],
  ];
  const body: Span[][] = [
    [
      { t: "HTTP/1.1", c: C.muted },
      { t: " 200 OK", c: C.origin },
    ],
    [{ t: "Content-Type: text/html", c: C.muted }],
    [{ t: "", c: C.ink }],
    [{ t: "<html>", c: C.ink }],
    [
      { t: '  <a href="https://', c: C.silver },
      { t: "test123", c: C.coral },
      { t: '.example/">', c: C.silver },
    ],
  ];

  yield* shot(
    "22",
    (function* (): ThreadGenerator {
      const budget = D["22"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w23().opacity(1, 0.45, easeOutCubic);
      req23().setLines(probe);
      resp23().setLines(body);
      yield* req23().typeAll(44, 0.1);
      yield* cameraTravel(stage(), "track-right", 0.8);
      yield* resp23().revealLines(0.9);
      const hl = resp23().highlight(4, 19, 26, C.coral, 6);
      yield* all(hl.opacity(0.36, 0.3, easeOutCubic), refl23().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w23(),
  );

  // ---------------- shot 24: X-Cache / Age prove it is cached ---------------
  const w24 = createRef<Node>();
  const rowA = createRef<Node>();
  const rowB = createRef<Node>();
  const ageA = createRef<Txt>();
  const ageB = createRef<Txt>();
  const missTag = createRef<Node>();
  const hitTag = createRef<Node>();

  stage().add(
    <Node ref={w24} opacity={0}>
      <Txt text="NETWORK PANEL · IS IT CACHED?" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <Rect x={0} y={-80} width={1180} height={360} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={1180} height={44} y={-158} fill={C.raised}>
          <Txt text={`${FA.towerBroadcast}  NETWORK`} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={700} x={-570} offsetX={-1} />
          <Txt text="Name · Status · X-Cache · Age" fill={C.dim} fontFamily={MONO} fontSize={14} x={560} offsetX={1} />
        </Rect>
        <Rect width={1180} height={2} y={-135} fill={C.rule} />
        <Txt text="NAME" fill={C.muted} fontFamily={MONO} fontSize={14} letterSpacing={3} x={-560} y={-106} offsetX={-1} />
        <Txt text="STATUS" fill={C.muted} fontFamily={MONO} fontSize={14} letterSpacing={3} x={-110} y={-106} offsetX={-1} />
        <Txt text="X-CACHE" fill={C.muted} fontFamily={MONO} fontSize={14} letterSpacing={3} x={170} y={-106} offsetX={-1} />
        <Txt text="AGE" fill={C.muted} fontFamily={MONO} fontSize={14} letterSpacing={3} x={420} y={-106} offsetX={-1} />
        <Node ref={rowA} x={0} y={-44} opacity={0}>
          <Rect width={1120} height={62} fill={C.canvas} stroke={C.rule} lineWidth={2} />
          <Txt text="/home" fill={C.ink} fontFamily={MONO} fontSize={20} x={-540} offsetX={-1} />
          <Txt text="200" fill={C.origin} fontFamily={MONO} fontSize={20} x={-100} offsetX={-1} />
          <Txt text="miss" fill={C.miss} fontFamily={MONO} fontSize={20} fontWeight={700} x={170} offsetX={-1} />
          <Txt ref={ageA} text="0" fill={C.muted} fontFamily={MONO} fontSize={20} x={420} offsetX={-1} />
        </Node>
        <Node ref={rowB} x={0} y={100} opacity={0}>
          <Rect width={1120} height={62} fill={C.raised} stroke={C.hit} lineWidth={2} />
          <Txt text="/home  (resend)" fill={C.ink} fontFamily={MONO} fontSize={20} x={-540} offsetX={-1} />
          <Txt text="200" fill={C.origin} fontFamily={MONO} fontSize={20} x={-100} offsetX={-1} />
          <Txt text="hit" fill={C.hit} fontFamily={MONO} fontSize={20} fontWeight={800} x={170} offsetX={-1} />
          <Txt ref={ageB} text="4" fill={C.hit} fontFamily={MONO} fontSize={20} x={420} offsetX={-1} />
        </Node>
      </Rect>
      <Node ref={missTag} x={-160} y={250} opacity={0}>
        <Chip text={`${FA.clock}  miss: origin was asked`} color={C.miss} size={16} />
      </Node>
      <Node ref={hitTag} x={300} y={250} opacity={0}>
        <Chip text={`${FA.check}  hit: served from cache`} color={C.hit} size={16} />
      </Node>
    </Node>,
  );

  yield* shot(
    "23",
    (function* (): ThreadGenerator {
      const budget = D["23"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w24().opacity(1, 0.45, easeOutCubic);
      yield* all(rowA().opacity(1, 0.35, easeOutCubic), missTag().opacity(1, 0.35, easeOutCubic));
      yield* cameraTravel(stage(), "track-left", 0.8);
      yield* all(rowB().opacity(1, 0.4, easeOutCubic), rowB().y(40, 0.4, easeOutCubic), hitTag().opacity(1, 0.4, easeOutCubic));
      hitTag().scale(1.05, 0.2, easeOutCubic);
      yield* hitTag().scale(1, 0.2, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w24(),
  );

  // ---------------- shot 25: cache buster gets its own slot ----------------
  const w25 = createRef<Node>();
  const cache25 = createRef<CacheBox>();
  const realSlot = createRef<Node>();
  const testSlot = createRef<Node>();
  const path25 = createRef<Node>();

  stage().add(
    <Node ref={w25} opacity={0}>
      <Txt text="A CACHE BUSTER KEEPS REAL USERS OUT OF YOUR TEST" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <Node ref={path25} x={-470} y={-100} opacity={0}>
        <Rect width={760} height={150} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Rect width={760} height={38} y={-56} fill={C.raised}>
            <Txt text={`${FA.paperPlane}  REQUEST PATH`} fill={C.mint} fontFamily={MONO} fontSize={16} fontWeight={700} x={-352} offsetX={-1} />
          </Rect>
          <Txt text="/home?cb=8841" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={700} y={6} />
          <Txt text="random query value · unique to your probe" fill={C.muted} fontFamily={MONO} fontSize={15} y={48} />
        </Rect>
      </Node>
      <Node ref={cache25} x={470} y={-70}>
        <CacheBox w={430} h={300} />
      </Node>
      <Node ref={realSlot} x={470} y={-190} opacity={0}>
        <Rect width={380} height={74} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text="REAL USERS" fill={C.dim} fontFamily={MONO} fontSize={13} letterSpacing={2} y={-20} />
          <Txt text="GET shop.example /home" fill={C.silver} fontFamily={MONO} fontSize={16} y={12} />
        </Rect>
      </Node>
      <Node ref={testSlot} x={470} y={-90} opacity={0}>
        <Rect width={380} height={74} fill={C.canvas} stroke={C.hit} lineWidth={2}>
          <Txt text="YOUR TEST" fill={C.hit} fontFamily={MONO} fontSize={13} letterSpacing={2} y={-20} />
          <Txt text="GET /home?cb=8841" fill={C.hit} fontFamily={MONO} fontSize={16} y={12} />
        </Rect>
      </Node>
      <Node x={470} y={160}>
        <Rect width={430} height={62} fill={C.panel} stroke={C.hit} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={FA.shield} fill={C.hit} fontFamily={MONO} fontSize={22} />
          <Txt text="ISOLATED · NO COLLISION" fill={C.hit} fontFamily={MONO} fontSize={18} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "24",
    (function* (): ThreadGenerator {
      const budget = D["24"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w25().opacity(1, 0.45, easeOutCubic);
      yield* all(path25().opacity(1, 0.45, easeOutCubic), cameraTravel(stage(), "track-left", 0.9));
      yield* realSlot().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "track-right", 0.8);
      yield* all(testSlot().opacity(1, 0.45, easeOutCubic), testSlot().y(-90, 0.45, easeOutCubic));
      testSlot().scale(1.04, 0.2, easeOutCubic);
      yield* testSlot().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w25(),
  );
});
