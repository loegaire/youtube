// Scene 03 — CACHE KEYS. A full request on the left, the key box on the right.
// Method/path/Host lift into the key; everything else is unkeyed (the cache
// ignores it but the origin still reads it); two different User-Agents still
// produce the same key.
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
  Backdrop,
  C,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  HeaderChip,
  KeyBox,
  MONO,
  Packet,
  ServerChassis,
  ShotRunner,
  arrow,
  cameraTravel,
  type Span,
} from "../components";

const D: Record<string, number> = { "8": 10.833333333333334, "9": 12.533333333333333, "10": 11.466666666666667, "11": 11.733333333333333 };

const CAPS: Record<string, string> = {
  "8": "How does the cache know two requests are asking for the same thing? It cannot compare every byte, because browsers all send slightly different headers.",
  "9": "So it picks a few parts and compares only those. This is the cache key. Typically it is the method, the path with its query string, and the Host header.",
  "10": "Everything else is unkeyed. The cache ignores it when deciding which saved response to send. The server, however, still receives these headers and may read them.",
  "11": "These two requests have different User-Agent values but the same key. To the cache they are identical. Remember this, because the whole attack depends on it.",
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

/** Compact request summary card used in the same-key comparison. */
function RequestSummary({
  x,
  y,
  agent,
  color,
  ...rest
}: { x: number; y: number; agent: string; color: string } & Record<string, unknown>) {
  return (
    <Rect {...rest} x={x} y={y} width={560} height={214} fill={C.panel} stroke={color} lineWidth={2.5}>
      <Rect width={560} height={40} y={-87} fill={C.raised}>
        <Txt text={`${FA.paperPlane}  REQUEST · ${agent.toUpperCase()}`} fill={color} fontFamily={MONO} fontSize={17} fontWeight={700} x={-258} offsetX={-1} />
      </Rect>
      <Rect width={560} height={2} y={-67} fill={C.rule} />
      <Txt text="GET /home HTTP/1.1" fill={C.key} fontFamily={MONO} fontSize={20} x={-258} y={-34} offsetX={-1} />
      <Txt text="Host: shop.example" fill={C.key} fontFamily={MONO} fontSize={20} x={-258} y={4} offsetX={-1} />
      <Txt text={`User-Agent: ${agent}`} fill={C.unkeyed} fontFamily={MONO} fontSize={20} x={-258} y={42} offsetX={-1} />
      <Txt text="X-Forwarded-Host: shop.example" fill={C.unkeyed} fontFamily={MONO} fontSize={20} x={-258} y={80} offsetX={-1} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE CACHE KEY" index="03" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 8: the full request, byte by byte ----------------
  const w8 = createRef<Node>();
  const req8 = createRef<CodeEditor>();
  const key8 = createRef<KeyBox>();
  const note8 = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <Txt text="ONE REQUEST · EVERY BYTE" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <CodeEditor ref={req8} x={-420} y={-40} w={820} h={400} title="REQUEST · FROM A BROWSER" accent={C.mint} fs={24} />
      <KeyBox ref={key8} x={430} y={-60} opacity={1} w={420} h={250} />
      <Node ref={note8} y={276} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  browsers differ — every byte is noisy`} color={C.muted} size={17} />
      </Node>
    </Node>,
  );

  yield* shot(
    "8",
    (function* (): ThreadGenerator {
      const budget = D["8"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w8().opacity(1, 0.45, easeOutCubic);
      req8().setLines(requestSpans(), 44);
      yield* all(cameraTravel(stage(), "track-left", 0.8), req8().typeAll(38, 0.12));
      yield* note8().opacity(1, 0.35, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w8(),
  );

  // ---------------- shot 9: key parts lift into the key box ----------------
  const w9 = createRef<Node>();
  const req9 = createRef<CodeEditor>();
  const key9 = createRef<KeyBox>();
  const fly = [createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w9} opacity={0}>
      <Txt text="PICK A FEW PARTS · COMPARE ONLY THOSE" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <CodeEditor ref={req9} x={-420} y={-40} w={820} h={400} title="REQUEST · FROM A BROWSER" accent={C.mint} fs={24} />
      <KeyBox ref={key9} x={430} y={-60} w={420} h={300} />
      {[
        { x: -650, y: -144, t: "GET" },
        { x: -650, y: -100, t: "/home" },
        { x: -650, y: -56, t: "shop.example" },
      ].map((c, i) => (
        <Node ref={fly[i]} key={String(i)} x={c.x} y={c.y} opacity={0}>
          <Rect width={190} height={44} fill={C.canvas} stroke={C.key} lineWidth={2.5} layout alignItems="center" justifyContent="center">
            <Txt text={c.t} fill={C.key} fontFamily={MONO} fontSize={19} fontWeight={800} />
          </Rect>
        </Node>
      ))}
      {arrow(-700, 40, -40, 70, C.rule, 2.5, true)}
    </Node>,
  );

  yield* shot(
    "9",
    (function* (): ThreadGenerator {
      const budget = D["9"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w9().opacity(1, 0.45, easeOutCubic);
      req9().setLines(requestSpans(), 44);
      req9().span(0, 0).opacity(0.25);
      req9().span(0, 2).opacity(0.25);
      req9().span(1, 0).opacity(0.25);
      req9().span(1, 2).opacity(0.25);
      // method + path chips lift out
      yield* all(fly[0]().opacity(1, 0.3, easeOutCubic), fly[1]().opacity(1, 0.3, easeOutCubic));
      yield* all(
        fly[0]().position([448, -142], 0.9, easeInOutCubic),
        fly[1]().position([448, -84], 0.9, easeInOutCubic),
      );
      const r0 = key9().addRow("METHOD", "GET", C.key);
      const r1 = key9().addRow("PATH", "/home", C.key);
      yield* all(r0.opacity(1, 0.25), r1.opacity(1, 0.25), fly[0]().opacity(0, 0.2), fly[1]().opacity(0, 0.2));
      // Host value follows
      req9().span(1, 0).opacity(0.2);
      req9().span(1, 2).opacity(0.2);
      yield* all(fly[2]().opacity(1, 0.3, easeOutCubic));
      yield* fly[2]().position([448, -26], 0.9, easeInOutCubic);
      const r2 = key9().addRow("HOST", "shop.example", C.key);
      yield* all(r2.opacity(1, 0.25), r2.scale(1.05, 0.2, easeOutCubic), fly[2]().opacity(0, 0.2));
      yield* r2.scale(1, 0.2, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w9(),
  );

  // ---------------- shot 10: unkeyed headers, cache ignores, server reads ---
  const w10 = createRef<Node>();
  const req10 = createRef<CodeEditor>();
  const key10 = createRef<KeyBox>();
  const unkeyed = createRef<Node>();
  const server10 = createRef<Node>();
  const fly10 = [createRef<Node>(), createRef<Node>()];
  const dest = [createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w10} opacity={0}>
      <Txt text="UNKEYED  ·  THE CACHE LOOKS AWAY" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <CodeEditor ref={req10} x={-420} y={-40} w={820} h={400} title="REQUEST · FROM A BROWSER" accent={C.mint} fs={24} />
      <KeyBox ref={key10} x={430} y={-150} w={420} h={260} />
      <Node ref={server10} x={620} y={210} opacity={0}>
        <ServerChassis w={360} h={150} title="ORIGIN SERVER" accent={C.origin} slots={["headers arrive"]} slotH={34} />
      </Node>
      <Node ref={unkeyed} x={-40} y={-34} rotation={-4} opacity={0}>
        <Rect height={50} paddingLeft={16} paddingRight={16} fill={C.canvas} stroke={C.unkeyed} lineWidth={3} layout alignItems="center">
          <Txt text="UNKEYED" fill={C.unkeyed} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={3} />
        </Rect>
      </Node>
      <Node ref={dest[0]} x={-250} y={276} opacity={0}>
        <Chip text={`${FA.ban}  CACHE IGNORES IT`} color={C.unkeyed} size={18} />
      </Node>
      <Node ref={dest[1]} x={200} y={276} opacity={0}>
        <Chip text={`${FA.eye}  SERVER STILL READS IT`} color={C.coral} size={18} />
      </Node>
      <Node ref={fly10[0]} x={-620} y={-144} opacity={0}>
        <HeaderChip name="User-Agent:" value="Firefox" color={C.unkeyed} w={300} />
      </Node>
      <Node ref={fly10[1]} x={-620} y={-100} opacity={0}>
        <HeaderChip name="X-Forwarded-Host:" value="shop.example" color={C.unkeyed} w={380} />
      </Node>
      {arrow(-140, -34, 430, 170, C.rule, 2.5, true)}
    </Node>,
  );

  yield* shot(
    "10",
    (function* (): ThreadGenerator {
      const budget = D["10"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w10().opacity(1, 0.45, easeOutCubic);
      req10().setLines(requestSpans(), 44);
      req10().highlight(2, 0, 20, C.unkeyed);
      req10().highlight(3, 0, 26, C.unkeyed);
      req10().highlight(4, 0, 10, C.unkeyed);
      yield* all(unkeyed().opacity(1, 0.35, easeOutCubic), cameraTravel(stage(), "track-left", 0.8));
      yield* all(dest[0]().opacity(1, 0.3, easeOutCubic), dest[1]().opacity(1, 0.3, easeOutCubic), server10().opacity(1, 0.4, easeOutCubic));
      yield* all(fly10[0]().opacity(1, 0.3, easeOutCubic), fly10[1]().opacity(1, 0.3, easeOutCubic));
      yield* all(
        fly10[0]().position([520, 190], 1.0, easeInOutCubic),
        fly10[1]().position([520, 240], 1.2, easeInOutCubic),
      );
      yield* all(fly10[0]().opacity(0, 0.3, easeInCubic), fly10[1]().opacity(0, 0.3, easeInCubic));
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w10(),
  );

  // ---------------- shot 11: different agents, same key ----------------
  const w11 = createRef<Node>();
  const key11 = createRef<KeyBox>();
  const eq = [createRef<Node>(), createRef<Node>()];
  const banner = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <Txt text="DIFFERENT BROWSERS. IDENTICAL TO THE CACHE." fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <RequestSummary x={-480} y={-150} agent="Firefox" color={C.mint} />
      <RequestSummary x={320} y={-150} agent="Chrome" color={C.mintSoft} />
      <KeyBox ref={key11} x={-80} y={168} w={460} h={240} />
      <Node ref={eq[0]} x={-480} y={-8}>
        <Txt text="=" fill={C.key} fontFamily={MONO} fontSize={46} fontWeight={800} />
      </Node>
      <Node ref={eq[1]} x={320} y={-8}>
        <Txt text="=" fill={C.key} fontFamily={MONO} fontSize={46} fontWeight={800} />
      </Node>
      <Node ref={banner} x={520} y={190} opacity={0}>
        <Rect width={360} height={86} fill={C.panel} stroke={C.key} lineWidth={3}>
          <Txt text="SAME KEY" fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={3} y={-20} />
          <Txt text="= SAME RESPONSE" fill={C.key} fontFamily={MONO} fontSize={22} fontWeight={800} y={18} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "11",
    (function* (): ThreadGenerator {
      const budget = D["11"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w11().opacity(1, 0.45, easeOutCubic);
      yield* cameraTravel(stage(), "pull", 0.9);
      key11().addRow("METHOD", "GET", C.key);
      key11().addRow("PATH", "/home", C.key);
      key11().addRow("HOST", "shop.example", C.key);
      yield* all(...key11().rows.map((r) => r.opacity(1, 0.3)));
      yield* all(eq[0]().opacity(1, 0.25, easeOutCubic), eq[1]().opacity(1, 0.25, easeOutCubic));
      yield* all(banner().opacity(1, 0.4, easeOutCubic), banner().x(540, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w11(),
  );
});
