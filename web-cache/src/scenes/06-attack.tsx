// Scene 06 — HOW THE ATTACK WORKS. Attacker top-left, victim bottom-left,
// cache centre, origin right, code panel below. The origin trusts
// X-Forwarded-Host; the poison is stored under the normal cache key.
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
  Backdrop,
  C,
  CacheBox,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  MONO,
  Packet,
  ResponseCard,
  ServerChassis,
  ShotRunner,
  UserFigure,
  arrow,
  cameraTravel,
  type Span,
} from "../components";

const D: Record<string, number> = { "17": 12.1, "18": 14.033333333333333, "19": 9.366666666666667, "20": 7.466666666666667, "21": 10.466666666666667 };

const CAPS: Record<string, string> = {
  "17": "Here is an example. A shop sits behind a proxy. To build links, the server reads a header called X-Forwarded-Host and puts its value into the address of a script.",
  "18": "The attacker waits until the saved copy of the home page has expired. Then they request it with that header set to their own domain. The cache has nothing stored, so it forwards the request.",
  "19": "The server trusts the header and writes the attacker's domain into the script tag. The response looks normal apart from that one line.",
  "20": "The cache saves it under the key for the ordinary home page, because the extra header was never part of the key.",
  "21": "A victim sends a normal request and gets the poisoned page. The attacker's script runs as part of the shop and can act as the user.",
};

function AttackBase({ cache, origin = C.origin }: { cache: Reference<CacheBox>; origin?: string }) {
  return (
    <>
      <Txt text="ATTACKER  →  CACHE  →  ORIGIN" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <UserFigure label="ATTACKER" sub="SENDS THE HEADER" color={C.attacker} icon={FA.userSecret} x={-680} y={-250} />
      <UserFigure label="VICTIM" sub="SENDS NOTHING ODD" color={C.user} x={-680} y={-60} />
      <CacheBox ref={cache} x={0} y={-150} w={300} h={280} />
      <ServerChassis x={650} y={-150} w={340} h={280} title="ORIGIN SERVER" accent={origin} slots={["builds HTML", "reads headers"]} />
      {arrow(-600, -250, -160, -230, C.rule, 3, true)}
      {arrow(-600, -60, -160, -90, C.rule, 3, true)}
      {arrow(150, -150, 470, -150, C.rule, 3, true)}
    </>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE ATTACK" index="06" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 18: the server template ----------------
  const w18 = createRef<Node>();
  const cache18 = createRef<CacheBox>();
  const code18 = createRef<CodeEditor>();
  const trust18 = createRef<Node>();

  stage().add(
    <Node ref={w18} opacity={0}>
      <AttackBase cache={cache18} />
      <CodeEditor ref={code18} x={0} y={196} w={1160} h={248} title="SERVER TEMPLATE · TRUSTS A REQUEST HEADER" accent={C.origin} fs={22} />
      <Node ref={trust18} x={650} y={-330} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  reads a client header`} color={C.coral} size={16} />
      </Node>
    </Node>,
  );

  const tpl: Span[][] = [
    [
      { t: '<script src="https://', c: C.ink },
      { t: "{X-Forwarded-Host}", c: C.coral },
      { t: '/app.js"></script>', c: C.ink },
    ],
    [{ t: "// header value becomes the script's origin", c: C.muted }],
  ];

  yield* shot(
    "17",
    (function* (): ThreadGenerator {
      const budget = D["17"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w18().opacity(1, 0.45, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      code18().setLines(tpl);
      yield* code18().typeAll(42, 0.15);
      const hl = code18().highlight(0, 22, 38, C.coral, 6);
      hl.opacity(0.28);
      yield* all(hl.opacity(0.16, 0.35, easeOutCubic), trust18().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "track-right", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w18(),
  );

  // ---------------- shot 19: the attacker's request, MISS, forward ----------
  const w19 = createRef<Node>();
  const cache19 = createRef<CacheBox>();
  const code19 = createRef<CodeEditor>();
  const req19 = createRef<Node>();
  const fwd19 = createRef<Node>();

  stage().add(
    <Node ref={w19} opacity={0}>
      <AttackBase cache={cache19} />
      <CodeEditor ref={code19} x={0} y={196} w={1160} h={248} title="ATTACKER'S REQUEST · OWN DOMAIN IN THE HEADER" accent={C.attacker} fs={22} />
      <Node ref={req19} x={-690} y={-250} opacity={0}>
        <Packet label="GET /home" sub="3 headers" color={C.attacker} w={300} />
      </Node>
      <Node ref={fwd19} x={60} y={-210} opacity={0}>
        <Packet label="GET /home" sub="forwarded" color={C.cache} w={280} />
      </Node>
    </Node>,
  );

  const atkReq: Span[][] = [
    [
      { t: "GET", c: C.attacker },
      { t: " /home HTTP/1.1", c: C.ink },
    ],
    [
      { t: "Host", c: C.mint },
      { t: ": shop.example", c: C.ink },
    ],
    [
      { t: "X-Forwarded-Host", c: C.coral },
      { t: ": evil.example", c: C.coral },
    ],
  ];

  yield* shot(
    "18",
    (function* (): ThreadGenerator {
      const budget = D["18"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w19().opacity(1, 0.45, easeOutCubic);
      code19().setLines(atkReq);
      yield* code19().typeAll(44, 0.12);
      yield* all(req19().opacity(1, 0.3, easeOutCubic), req19().position([-380, -250], 0.9, easeInOutCubic));
      cache19().setBadge("MISS", C.miss);
      yield* all(req19().opacity(0, 0.25, easeInCubic), fwd19().opacity(1, 0.3, easeOutCubic));
      yield* fwd19().position([470, -180], 0.9, easeInOutCubic);
      fwd19().opacity(0);
      yield* cameraTravel(stage(), "push", 0.85);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w19(),
  );

  // ---------------- shot 20: origin writes the attacker's domain -----------
  const w20 = createRef<Node>();
  const cache20 = createRef<CacheBox>();
  const code20 = createRef<CodeEditor>();
  const response20 = createRef<Node>();

  stage().add(
    <Node ref={w20} opacity={0}>
      <AttackBase cache={cache20} />
      <CodeEditor ref={code20} x={0} y={196} w={1160} h={248} title="RESPONSE · LOOKS NORMAL, ONE LINE IS NOT" accent={C.coral} fs={22} />
      <Node ref={response20} x={650} y={-390} opacity={0}>
        <ResponseCard w={360} h={150} status="200 OK" lines={["<html> shop home", '<script src="evil...">']} accent={C.coral} warn />
      </Node>
    </Node>,
  );

  const resp: Span[][] = [
    [
      { t: "HTTP/1.1", c: C.muted },
      { t: " 200 OK", c: C.mint },
    ],
    [
      { t: '<script src="https://', c: C.ink },
      { t: "evil.example", c: C.coral },
      { t: '/app.js"></script>', c: C.ink },
    ],
    [{ t: "everything else: unchanged", c: C.muted }],
  ];

  yield* shot(
    "19",
    (function* (): ThreadGenerator {
      const budget = D["19"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w20().opacity(1, 0.45, easeOutCubic);
      code20().setLines(resp);
      yield* code20().typeAll(40, 0.1);
      const hl = code20().highlight(1, 21, 33, C.coral, 6);
      yield* all(hl.opacity(0.3, 0.3, easeOutCubic), response20().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "track-right", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w20(),
  );

  // ---------------- shot 21: stored under the ordinary key ------------------
  const w21 = createRef<Node>();
  const cache21 = createRef<CacheBox>();
  const code21 = createRef<CodeEditor>();
  const keyCard = createRef<Node>();
  const head21 = createRef<Node>();
  const copy21 = createRef<Node>();

  stage().add(
    <Node ref={w21} opacity={0}>
      <AttackBase cache={cache21} />
      <CodeEditor ref={code21} x={0} y={196} w={1160} h={248} title="CACHE INSERT · KEYED BY METHOD + PATH + HOST" accent={C.cache} fs={22} />
      <Node ref={keyCard} x={325} y={-150} opacity={0}>
        <Rect width={290} height={64} fill={C.canvas} stroke={C.cache} lineWidth={3} layout alignItems="center" paddingLeft={10} gap={8}>
          <Txt text={FA.key} fill={C.cache} fontFamily={MONO} fontSize={16} />
          <Txt text="GET shop.example /home" fill={C.cache} fontFamily={MONO} fontSize={15} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={copy21} x={0} y={-150} opacity={0}>
        <ResponseCard w={280} h={220} status="STORED COPY" lines={["<html> shop home", '<script src="', "evil.example", '/app.js">']} accent={C.coral} warn />
      </Node>
      <Node ref={head21} x={325} y={-40} opacity={0}>
        <Rect width={240} height={52} fill={C.canvas} stroke={C.unkeyed} lineWidth={2.5} layout alignItems="center" paddingLeft={12} gap={8}>
          <Txt text="X-Forwarded-Host" fill={C.unkeyed} fontFamily={MONO} fontSize={15} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  const keyLines: Span[][] = [
    [
      { t: "X-Cache", c: C.cache },
      { t: ": MISS", c: C.ink },
    ],
    [
      { t: "store under", c: C.muted },
      { t: ": GET shop.example /home", c: C.cache },
    ],
    [
      { t: "key includes", c: C.muted },
      { t: ": method + path + Host", c: C.mint },
    ],
  ];

  yield* shot(
    "20",
    (function* (): ThreadGenerator {
      const budget = D["20"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w21().opacity(1, 0.45, easeOutCubic);
      code21().setLines(keyLines);
      yield* code21().typeAll(48, 0.1);
      cache21().setBadge("FILLED", C.coral);
      yield* all(copy21().opacity(1, 0.4, easeOutCubic), keyCard().opacity(1, 0.4, easeOutCubic));
      // the unkeyed header falls away from the key
      yield* all(
        head21().opacity(1, 0.3, easeOutCubic),
        head21().position([325, -20], 0.3, easeInOutCubic),
      );
      yield* all(
        head21().position([325, 26], 0.7, easeInCubic),
        head21().rotation(6, 0.7, easeInCubic),
        head21().opacity(0.25, 0.7, easeOutCubic),
      );
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w21(),
  );

  // ---------------- shot 22: victim HIT, script runs as the user ------------
  const w22 = createRef<Node>();
  const cache22 = createRef<CacheBox>();
  const req22 = createRef<Node>();
  const hit22 = createRef<Node>();
  const victimView = createRef<Node>();

  stage().add(
    <Node ref={w22} opacity={0}>
      <AttackBase cache={cache22} />
      <Node ref={victimView} x={0} y={196} opacity={0}>
        <Rect width={1040} height={250} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={1040} height={40} y={-105} fill={C.raised}>
            <Rect x={-496} width={11} height={11} fill={C.dim} />
            <Rect x={-476} width={11} height={11} fill={C.dim} />
            <Rect x={-456} width={11} height={11} fill={C.dim} />
            <Rect x={10} width={900} height={26} y={-105} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={12}>
              <Txt text="https://shop.example/" fill={C.silver} fontFamily={MONO} fontSize={15} />
            </Rect>
          </Rect>
          <Txt text={`${FA.house}  SHOP.EXAMPLE · HOME`} fill={C.mint} fontFamily={MONO} fontSize={17} fontWeight={700} x={-492} y={-56} offsetX={-1} />
          <Txt text="Fresh finds. Everything looks normal." fill={C.muted} fontFamily={MONO} fontSize={17} x={-492} y={-20} offsetX={-1} />
          <Txt text={'<script src="https://evil.example/app.js"></script>'} fill={C.coral} fontFamily={MONO} fontSize={17} x={-492} y={22} offsetX={-1} />
          <Rect x={320} y={22} width={260} height={44} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" justifyContent="center" gap={8}>
            <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={18} />
            <Txt text="RUNS AS THE USER" fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={800} />
          </Rect>
          <Txt text="the page never shows it" fill={C.dim} fontFamily={MONO} fontSize={14} x={-492} y={78} offsetX={-1} />
        </Rect>
      </Node>
      <Node ref={req22} x={-690} y={-20} opacity={0}>
        <Packet label="GET /home" sub="no extra header" color={C.user} w={300} />
      </Node>
      <Node ref={hit22} x={-120} y={-80} opacity={0}>
        <ResponseCard w={250} h={140} status="CACHE HIT" lines={["poisoned page", "<script evil>"]} accent={C.coral} warn />
      </Node>
    </Node>,
  );

  yield* shot(
    "21",
    (function* (): ThreadGenerator {
      const budget = D["21"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w22().opacity(1, 0.45, easeOutCubic);
      yield* all(req22().opacity(1, 0.3, easeOutCubic), req22().position([-360, -40], 0.9, easeInOutCubic));
      cache22().setBadge("HIT", C.hit);
      yield* all(req22().opacity(0, 0.25, easeInCubic), hit22().opacity(1, 0.3, easeOutCubic));
      yield* hit22().position([-360, -40], 0.8, easeInOutCubic);
      yield* all(victimView().opacity(1, 0.5, easeOutCubic), cameraTravel(stage(), "drop", 1.0));
      cache22().scale(1.03, 0.2, easeOutCubic);
      yield* cache22().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w22(),
  );
});
