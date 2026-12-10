// SHORT 03 — THE ATTACK (master scene 06, span 199.667-253.100 s).
// Attacker / cache / origin diagram with the server template below; per-beat
// horizontal camera pans follow the poison from request to victim.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  waitFor,
  type Reference,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  C,
  CacheBox,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  MONO,
  ServerChassis,
  ShotRunner,
  ShortBackdrop,
  UserFigure,
  arrow,
  type Span,
} from "../components";

const D: Record<string, number> = { "17": 12.1, "18": 14.033333333333333, "19": 9.366666666666667, "20": 7.466666666666667, "21": 10.466666666666667 };

const CAPS: Record<string, string> = {
  "17": "The server trusts X-Forwarded-Host and writes it into a script tag.",
  "18": "The attacker waits for the copy to expire, then sends the header.",
  "19": "The origin writes the attacker's domain into the response.",
  "20": "The cache stores it under the ordinary home-page key.",
  "21": "A normal visitor gets the poisoned page. The script runs as them.",
};

const S = 0.85;
const FOCUS: Record<string, [number, number]> = {
  "17": [0, 20],
  "18": [-30, 30],
  "19": [0, -40],
  "20": [0, 10],
  "21": [-30, 0],
};

function AttackBase({
  cache,
  origin = C.origin,
  attacker = 1,
  server = 1,
}: {
  cache: Reference<CacheBox>;
  origin?: string;
  attacker?: number;
  server?: number;
}) {
  return (
    <>
      <Txt text="ATTACKER → CACHE → ORIGIN" fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={5} y={-392} />
      <Node opacity={attacker}>
        <UserFigure label="ATTACKER" sub="SENDS THE HEADER" color={C.attacker} icon={FA.userSecret} x={-460} y={-280} />
        <UserFigure label="VICTIM" sub="SENDS NOTHING ODD" color={C.user} x={-460} y={-60} />
        {arrow(-360, -280, -180, -230, C.rule, 3.5, true)}
        {arrow(-360, -60, -180, -110, C.rule, 3.5, true)}
      </Node>
      <CacheBox ref={cache} x={0} y={-170} w={320} h={300} />
      <Node opacity={server}>
        <ServerChassis x={430} y={-170} w={320} h={300} title="ORIGIN" accent={origin} slots={["builds HTML", "reads headers"]} slotH={48} />
      </Node>
      {arrow(160, -170, 250, -170, C.rule, 3.5, true)}
    </>
  );
}

function PacketBig({ x = 0, y = 0, label, sub, color, w = 360 }: { x?: number; y?: number; label: string; sub: string; color: string; w?: number }) {
  return (
    <Node x={x} y={y}>
      <Rect width={w} height={116} fill={C.raised} stroke={color} lineWidth={3}>
        <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={36} y={-24} />
        <Txt text={sub} fill={color} fontFamily={MONO} fontSize={26} y={32} />
      </Rect>
      <Rect width={12} height={116} x={-w / 2 - 16} fill={color} />
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const cam = createRef<Node>();

  view.add(
    <>
      <ShortBackdrop tag="THE ATTACK" index="03" />
      <Node ref={cam} scale={S} x={-S * FOCUS["17"][0]} y={-250 - S * FOCUS["17"][1]}>
        <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS, cam(), S, FOCUS);

  // ---------------- shot 17: the server template --------------------------
  const w18 = createRef<Node>();
  const cache18 = createRef<CacheBox>();
  const code18 = createRef<CodeEditor>();
  const trust18 = createRef<Node>();

  stage().add(
    <Node ref={w18} opacity={0}>
      <AttackBase cache={cache18} attacker={1} server={0.35} />
      <CodeEditor ref={code18} x={0} y={190} w={1100} h={320} title="SERVER TEMPLATE · TRUSTS A REQUEST HEADER" accent={C.origin} fs={36} />
      <Node ref={trust18} x={300} y={-390} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  reads a client header`} color={C.coral} size={28} />
      </Node>
    </Node>,
  );

  const tpl: Span[][] = [
    [{ t: '<script src="https://', c: C.ink }],
    [{ t: "  {X-Forwarded-Host}", c: C.coral }],
    [{ t: '/app.js"></script>', c: C.ink }],
  ];

  yield* shots.run(
    "17",
    (function* (): ThreadGenerator {
      const budget = D["17"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w18().opacity(1, 0.45, easeOutCubic);
      yield* stage().scale(1.015, 0.9, easeOutCubic);
      code18().setLines(tpl, 58);
      yield* code18().typeAll(40, 0.15);
      const hl = code18().highlight(1, 2, 19, C.coral, 6);
      hl.opacity(0.28);
      yield* all(hl.opacity(0.16, 0.35, easeOutCubic), trust18().opacity(1, 0.4, easeOutCubic));
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w18(),
  );

  // ---------------- shot 18: attacker request, MISS, forward --------------
  const w19 = createRef<Node>();
  const cache19 = createRef<CacheBox>();
  const code19 = createRef<CodeEditor>();
  const req19 = createRef<Node>();
  const fwd19 = createRef<Node>();

  stage().add(
    <Node ref={w19} opacity={0}>
      <AttackBase cache={cache19} attacker={1} server={0.25} />
      <CodeEditor ref={code19} x={0} y={190} w={1100} h={320} title="ATTACKER'S REQUEST · OWN DOMAIN IN THE HEADER" accent={C.attacker} fs={36} />
      <Node ref={req19} opacity={0}>
        <PacketBig label="GET /home" sub="3 headers" color={C.attacker} w={340} />
      </Node>
      <Node ref={fwd19} opacity={0}>
        <PacketBig label="GET /home" sub="forwarded" color={C.cache} w={320} />
      </Node>
    </Node>,
  );

  const atkReq: Span[][] = [
    [{ t: "GET /home HTTP/1.1", c: C.ink }],
    [{ t: "Host: shop.example", c: C.mint }],
    [{ t: "X-Forwarded-Host: evil.example", c: C.coral }],
  ];

  yield* shots.run(
    "18",
    (function* (): ThreadGenerator {
      const budget = D["18"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w19().opacity(1, 0.45, easeOutCubic);
      code19().setLines(atkReq, 58);
      yield* code19().typeAll(42, 0.12);
      req19().position([-460, -280]);
      yield* all(req19().opacity(1, 0.3, easeOutCubic), req19().position([-260, -240], 0.9, easeInOutCubic));
      cache19().setBadge("MISS", C.miss);
      yield* all(req19().opacity(0, 0.25, easeInCubic), fwd19().opacity(1, 0.3, easeOutCubic));
      fwd19().position([-260, -240]);
      yield* fwd19().position([300, -200], 0.9, easeInOutCubic);
      fwd19().opacity(0);
      yield* stage().scale(1.015, 0.85, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w19(),
  );

  // ---------------- shot 19: origin writes the attacker's domain ----------
  const w20 = createRef<Node>();
  const cache20 = createRef<CacheBox>();
  const code20 = createRef<CodeEditor>();
  const resp20 = createRef<Node>();

  stage().add(
    <Node ref={w20} opacity={0}>
      <AttackBase cache={cache20} attacker={0.25} server={1} />
      <CodeEditor ref={code20} x={0} y={190} w={1100} h={320} title="RESPONSE · LOOKS NORMAL, ONE LINE IS NOT" accent={C.coral} fs={36} />
      <Node ref={resp20} x={390} y={-400} opacity={0}>
        <Rect width={360} height={72} fill={C.canvas} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={30} />
          <Txt text="200 OK · CACHED" fill={C.coral} fontFamily={MONO} fontSize={28} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  const resp: Span[][] = [
    [{ t: "HTTP/1.1 200 OK", c: C.mint }],
    [{ t: '<script src="https://', c: C.ink }],
    [{ t: "  evil.example", c: C.coral }],
    [{ t: '/app.js"></script>', c: C.ink }],
  ];

  yield* shots.run(
    "19",
    (function* (): ThreadGenerator {
      const budget = D["19"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w20().opacity(1, 0.45, easeOutCubic);
      code20().setLines(resp, 58);
      yield* code20().typeAll(40, 0.1);
      const hl = code20().highlight(2, 2, 14, C.coral, 6);
      yield* all(hl.opacity(0.3, 0.3, easeOutCubic), resp20().opacity(1, 0.4, easeOutCubic));
      yield* stage().scale(1.015, 0.9, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w20(),
  );

  // ---------------- shot 20: stored under the ordinary key -----------------
  const w21 = createRef<Node>();
  const cache21 = createRef<CacheBox>();
  const code21 = createRef<CodeEditor>();
  const keyCard = createRef<Node>();
  const head21 = createRef<Node>();

  stage().add(
    <Node ref={w21} opacity={0}>
      <AttackBase cache={cache21} attacker={0.25} server={1} />
      <CodeEditor ref={code21} x={0} y={190} w={1100} h={320} title="CACHE INSERT · KEYED BY METHOD + PATH + HOST" accent={C.cache} fs={36} />
      <Node ref={keyCard} x={330} y={-210} opacity={0}>
        <Rect width={330} height={76} fill={C.canvas} stroke={C.cache} lineWidth={3} layout alignItems="center" paddingLeft={12} gap={8}>
          <Txt text={FA.key} fill={C.cache} fontFamily={MONO} fontSize={26} />
          <Txt text="GET shop.example /home" fill={C.cache} fontFamily={MONO} fontSize={22} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={head21} x={330} y={-80} opacity={0}>
        <Rect width={260} height={58} fill={C.canvas} stroke={C.unkeyed} lineWidth={2.5} layout alignItems="center" paddingLeft={12} gap={8}>
          <Txt text="X-Forwarded-Host" fill={C.unkeyed} fontFamily={MONO} fontSize={24} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  const keyLines: Span[][] = [
    [{ t: "X-Cache: MISS", c: C.cache }],
    [{ t: "store under: GET shop.example /home", c: C.cache }],
    [{ t: "key includes: method + path + Host", c: C.mint }],
  ];

  yield* shots.run(
    "20",
    (function* (): ThreadGenerator {
      const budget = D["20"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w21().opacity(1, 0.45, easeOutCubic);
      code21().setLines(keyLines, 58);
      yield* code21().typeAll(44, 0.1);
      cache21().setBadge("FILLED", C.coral);
      yield* all(keyCard().opacity(1, 0.4, easeOutCubic));
      yield* all(head21().opacity(1, 0.3, easeOutCubic), head21().position([330, -70], 0.3, easeInOutCubic));
      yield* all(
        head21().position([330, -20], 0.7, easeInCubic),
        head21().rotation(6, 0.7, easeInCubic),
        head21().opacity(0.25, 0.7, easeOutCubic),
      );
      yield* stage().scale(1.015, 0.8, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w21(),
  );

  // ---------------- shot 21: victim HIT, script runs as the user -----------
  const w22 = createRef<Node>();
  const cache22 = createRef<CacheBox>();
  const req22 = createRef<Node>();
  const hit22 = createRef<Node>();
  const victimView = createRef<Node>();

  stage().add(
    <Node ref={w22} opacity={0}>
      <AttackBase cache={cache22} attacker={1} server={0.25} />
      <Node ref={victimView} x={0} y={210} opacity={0}>
        <Rect width={1000} height={300} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={1000} height={52} y={-124} fill={C.raised}>
            <Rect x={-476} width={14} height={14} fill={C.dim} />
            <Rect x={-452} width={14} height={14} fill={C.dim} />
            <Rect x={-428} width={14} height={14} fill={C.dim} />
            <Rect x={40} width={840} height={34} y={-124} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14}>
              <Txt text="https://shop.example/" fill={C.silver} fontFamily={MONO} fontSize={24} />
            </Rect>
          </Rect>
          <Txt text={`${FA.house}  SHOP.EXAMPLE · HOME`} fill={C.mint} fontFamily={MONO} fontSize={32} fontWeight={700} x={-460} y={-60} offsetX={-1} />
          <Txt text="Fresh finds. Everything looks normal." fill={C.muted} fontFamily={MONO} fontSize={28} x={-460} y={-10} offsetX={-1} />
          <Txt text={'<script src="evil.example/app.js">'} fill={C.coral} fontFamily={MONO} fontSize={28} x={-460} y={40} offsetX={-1} />
          <Rect x={250} y={-60} width={330} height={58} fill={C.canvas} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={8}>
            <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={24} />
            <Txt text="RUNS AS THE USER" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} />
          </Rect>
          <Txt text="the page never shows it" fill={C.dim} fontFamily={MONO} fontSize={24} x={-460} y={110} offsetX={-1} />
        </Rect>
      </Node>
      <Node ref={req22} opacity={0}>
        <PacketBig label="GET /home" sub="no extra header" color={C.user} w={340} />
      </Node>
      <Node ref={hit22} x={340} y={-170} opacity={0}>
        <Rect width={300} height={130} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text="CACHE HIT" fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={800} y={-22} />
          <Txt text="poisoned page" fill={C.muted} fontFamily={MONO} fontSize={26} y={30} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shots.run(
    "21",
    (function* (): ThreadGenerator {
      const budget = D["21"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w22().opacity(1, 0.45, easeOutCubic);
      req22().position([-460, -60]);
      yield* all(req22().opacity(1, 0.3, easeOutCubic), req22().position([-240, -110], 0.9, easeInOutCubic));
      cache22().setBadge("HIT", C.hit);
      yield* all(req22().opacity(0, 0.25, easeInCubic), hit22().opacity(1, 0.3, easeOutCubic));
      yield* all(victimView().opacity(1, 0.5, easeOutCubic), stage().scale(1.015, 1.0, easeOutCubic));
      cache22().scale(1.03, 0.2, easeOutCubic);
      yield* cache22().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w22(),
  );
});
