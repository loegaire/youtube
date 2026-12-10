// SHORT 02 — CACHE KEYS (master scene 03, span 84.133-130.700 s).
// Vertical re-composition: full request on top, key box underneath, unkeyed
// headers called out. TEMPLATE v2 wrapper, S=0.85, per-shot pans.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  C,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  KeyBox,
  MONO,
  ServerChassis,
  ShotRunner,
  ShortBackdrop,
  type Span,
} from "../components";

const D: Record<string, number> = { "8": 10.833333333333334, "9": 12.533333333333333, "10": 11.466666666666667, "11": 11.733333333333333 };

const CAPS: Record<string, string> = {
  "8": "A cache cannot compare every byte. So it compares a key.",
  "9": "Method, path and Host go in. That is the whole key.",
  "10": "Everything else is unkeyed: the cache ignores it, the server still reads it.",
  "11": "Different browsers, same key. The cache sees no difference.",
};

const S = 0.85;
const FOCUS: Record<string, [number, number]> = {
  "8": [0, -10],
  "9": [0, 40],
  "10": [0, 40],
  "11": [0, 20],
};

function requestSpans(): Span[][] {
  return [
    [
      { t: "GET", c: C.key },
      { t: " ", c: C.ink },
      { t: "/home", c: C.key },
      { t: " HTTP/1.1", c: C.muted },
    ],
    [
      { t: "Host", c: C.key },
      { t: ": ", c: C.ink },
      { t: "shop.example", c: C.key },
    ],
    [
      { t: "User-Agent", c: C.unkeyed },
      { t: ": ", c: C.ink },
      { t: "Firefox", c: C.unkeyed },
    ],
    [
      { t: "X-Forwarded-Host", c: C.unkeyed },
      { t: ": ", c: C.ink },
      { t: "shop.example", c: C.unkeyed },
    ],
    [
      { t: "Cookie", c: C.unkeyed },
      { t: ": ", c: C.ink },
      { t: "***", c: C.unkeyed },
    ],
  ];
}

function ReqSummary({
  y,
  agent,
  color,
  opacity = 1,
}: {
  y: number;
  agent: string;
  color: string;
  opacity?: number;
}) {
  return (
    <Rect x={0} y={y} width={920} height={200} fill={C.panel} stroke={color} lineWidth={2.5} opacity={opacity}>
      <Rect width={920} height={54} y={-73} fill={C.raised}>
        <Txt text={`${FA.paperPlane}  REQUEST · ${agent.toUpperCase()}`} fill={color} fontFamily={MONO} fontSize={28} fontWeight={700} x={-430} offsetX={-1} />
      </Rect>
      <Rect width={920} height={2} y={-46} fill={C.rule} />
      <Txt text="GET /home HTTP/1.1" fill={C.key} fontFamily={MONO} fontSize={30} x={-430} y={-8} offsetX={-1} />
      <Txt text="Host: shop.example" fill={C.key} fontFamily={MONO} fontSize={30} x={-430} y={38} offsetX={-1} />
      <Txt text={`User-Agent: ${agent}`} fill={C.unkeyed} fontFamily={MONO} fontSize={30} x={-430} y={84} offsetX={-1} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const cam = createRef<Node>();

  view.add(
    <>
      <ShortBackdrop tag="THE CACHE KEY" index="02" />
      <Node ref={cam} scale={S} x={-S * FOCUS["8"][0]} y={-250 - S * FOCUS["8"][1]}>
        <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS, cam(), S, FOCUS);

  // ---------------- shot 8: the full request, byte by byte ----------------
  const w8 = createRef<Node>();
  const req8 = createRef<CodeEditor>();
  const key8 = createRef<KeyBox>();
  const note8 = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <Txt text="ONE REQUEST · EVERY BYTE" fill={C.muted} fontFamily={MONO} fontSize={36} letterSpacing={6} y={-470} />
      <CodeEditor ref={req8} x={0} y={-160} w={880} h={430} title="REQUEST · FROM A BROWSER" accent={C.mint} fs={40} />
      <KeyBox ref={key8} x={0} y={330} w={560} h={310} opacity={0} />
      <Node ref={note8} y={130} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  browsers differ — every byte is noisy`} color={C.muted} size={30} />
      </Node>
    </Node>,
  );

  yield* shots.run(
    "8",
    (function* (): ThreadGenerator {
      const budget = D["8"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w8().opacity(1, 0.45, easeOutCubic);
      req8().setLines(requestSpans(), 62);
      yield* stage().scale(1.015, 0.8, easeOutCubic);
      yield* req8().typeAll(44, 0.12);
      yield* note8().opacity(1, 0.35, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w8(),
  );

  // ---------------- shot 9: key parts move into the key box ---------------
  const w9 = createRef<Node>();
  const req9 = createRef<CodeEditor>();
  const key9 = createRef<KeyBox>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <Txt text="PICK A FEW PARTS · COMPARE ONLY THOSE" fill={C.muted} fontFamily={MONO} fontSize={36} letterSpacing={5} y={-470} />
      <CodeEditor ref={req9} x={0} y={-190} w={880} h={430} title="REQUEST · FROM A BROWSER" accent={C.mint} fs={40} />
      <KeyBox ref={key9} x={0} y={330} w={560} h={310} />
    </Node>,
  );

  yield* shots.run(
    "9",
    (function* (): ThreadGenerator {
      const budget = D["9"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w9().opacity(1, 0.45, easeOutCubic);
      req9().setLines(requestSpans(), 62);
      // dim everything that does not go into the key
      for (const [l, i] of [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 2]]) {
        req9().span(l, i).opacity(0.28);
      }
      const r0 = key9().addRow("METHOD", "GET", C.key);
      const r1 = key9().addRow("PATH", "/home", C.key);
      yield* all(r0.opacity(1, 0.3, easeOutCubic), r0.scale(1.04, 0.3, easeOutCubic));
      yield* all(r1.opacity(1, 0.3, easeOutCubic), r1.scale(1.04, 0.3, easeOutCubic));
      const r2 = key9().addRow("HOST", "shop.example", C.key);
      yield* all(r2.opacity(1, 0.3, easeOutCubic), r2.scale(1.04, 0.3, easeOutCubic));
      yield* all(r0.scale(1, 0.2), r1.scale(1, 0.2), r2.scale(1, 0.2));
      yield* stage().scale(1.015, 0.8, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w9(),
  );

  // ---------------- shot 10: unkeyed — cache ignores, server reads --------
  const w10 = createRef<Node>();
  const req10 = createRef<CodeEditor>();
  const key10 = createRef<KeyBox>();
  const server10 = createRef<Node>();
  const unkeyed = createRef<Node>();
  const dest = [createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w10} opacity={0}>
      <Txt text="UNKEYED · THE CACHE LOOKS AWAY" fill={C.muted} fontFamily={MONO} fontSize={36} letterSpacing={5} y={-470} />
      <CodeEditor ref={req10} x={0} y={-230} w={880} h={430} title="REQUEST · FROM A BROWSER" accent={C.mint} fs={40} />
      <KeyBox ref={key10} x={-250} y={310} w={470} h={300} />
      <Node ref={server10} x={320} y={310} opacity={0}>
        <ServerChassis w={430} h={220} title="ORIGIN SERVER" accent={C.origin} slots={["headers arrive"]} slotH={46} />
      </Node>
      <Node ref={unkeyed} x={0} y={30} rotation={-3} opacity={0}>
        <Rect height={66} paddingLeft={20} paddingRight={20} fill={C.canvas} stroke={C.unkeyed} lineWidth={3} layout alignItems="center">
          <Txt text="UNKEYED" fill={C.unkeyed} fontFamily={MONO} fontSize={32} fontWeight={800} letterSpacing={3} />
        </Rect>
      </Node>
      <Node ref={dest[0]} x={-250} y={500} opacity={0}>
        <Chip text={`${FA.ban}  CACHE IGNORES IT`} color={C.unkeyed} size={28} />
      </Node>
      <Node ref={dest[1]} x={320} y={500} opacity={0}>
        <Chip text={`${FA.eye}  SERVER STILL READS IT`} color={C.coral} size={28} />
      </Node>
    </Node>,
  );

  yield* shots.run(
    "10",
    (function* (): ThreadGenerator {
      const budget = D["10"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w10().opacity(1, 0.45, easeOutCubic);
      req10().setLines(requestSpans(), 62);
      req10().highlight(2, 0, 18, C.unkeyed);
      req10().highlight(3, 0, 26, C.unkeyed);
      req10().highlight(4, 0, 10, C.unkeyed);
      yield* all(unkeyed().opacity(1, 0.35, easeOutCubic), stage().scale(1.015, 0.8, easeOutCubic));
      yield* all(dest[0]().opacity(1, 0.3, easeOutCubic), dest[1]().opacity(1, 0.3, easeOutCubic), server10().opacity(1, 0.4, easeOutCubic));
      yield* stage().scale(1.015, 0.8, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w10(),
  );

  // ---------------- shot 11: different agents, same key -------------------
  const w11 = createRef<Node>();
  const key11 = createRef<KeyBox>();
  const eq = [createRef<Node>(), createRef<Node>()];
  const banner = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <Txt text="DIFFERENT BROWSERS · IDENTICAL TO CACHE" fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={4} y={-480} />
      <ReqSummary y={-340} agent="Firefox" color={C.mint} />
      <ReqSummary y={-110} agent="Chrome" color={C.mintSoft} />
      <KeyBox ref={key11} x={0} y={230} w={560} h={280} />
      <Node ref={eq[0]} x={-500} y={-225}>
        <Txt text="=" fill={C.key} fontFamily={MONO} fontSize={54} fontWeight={800} />
      </Node>
      <Node ref={eq[1]} x={-500} y={-45}>
        <Txt text="=" fill={C.key} fontFamily={MONO} fontSize={54} fontWeight={800} />
      </Node>
      <Node ref={banner} x={0} y={470} opacity={0}>
        <Rect width={620} height={100} fill={C.panel} stroke={C.key} lineWidth={3}>
          <Txt text="SAME KEY" fill={C.muted} fontFamily={MONO} fontSize={24} letterSpacing={3} y={-24} />
          <Txt text="= SAME RESPONSE" fill={C.key} fontFamily={MONO} fontSize={32} fontWeight={800} y={22} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shots.run(
    "11",
    (function* (): ThreadGenerator {
      const budget = D["11"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w11().opacity(1, 0.45, easeOutCubic);
      yield* stage().scale(1.015, 0.9, easeOutCubic);
      key11().addRow("METHOD", "GET", C.key);
      key11().addRow("PATH", "/home", C.key);
      key11().addRow("HOST", "shop.example", C.key);
      yield* all(...key11().rows.map((r) => r.opacity(1, 0.3)));
      yield* all(eq[0]().opacity(1, 0.25, easeOutCubic), eq[1]().opacity(1, 0.25, easeOutCubic));
      yield* all(banner().opacity(1, 0.4, easeOutCubic), banner().y(450, 0.4, easeOutCubic));
      yield* stage().scale(1.015, 0.8, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w11(),
  );
});
