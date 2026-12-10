// SHORT 01 — HOOK (master scene 01, span 0.0-34.9 s).
// TEMPLATE v2: 1080x1920 canvas, focal-crop wrapper S=0.85 with per-shot pans,
// short header, big burned captions outside the camera.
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
  Counter,
  FA,
  MONO,
  ShotRunner,
  ShortBackdrop,
  UserFigure,
  arrow,
} from "../components";

const D: Record<string, number> = { "0": 4.6, "1": 9.366666666666667, "2": 8.566666666666666, "3": 12.366666666666667 };

const CAPS: Record<string, string> = {
  "1": "One request. The right moment. Every visitor served.",
  "2": "Every visitor gets the attacker's script.",
  "3": "This is web cache poisoning — and it starts with one header.",
};

const S = 0.85;
const FOCUS: Record<string, [number, number]> = {
  "0": [0, 0],
  "1": [-20, 20],
  "2": [0, -20],
  "3": [0, -20],
};

function PacketBig({
  x = 0,
  y = 0,
  label,
  sub,
  color,
  w = 420,
}: { x?: number; y?: number; label: string; sub: string; color: string; w?: number }) {
  return (
    <Node x={x} y={y}>
      <Rect width={w} height={116} fill={C.raised} stroke={color} lineWidth={3}>
        <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={40} y={-24} />
        <Txt text={sub} fill={color} fontFamily={MONO} fontSize={28} y={32} />
      </Rect>
      <Rect width={12} height={116} x={-w / 2 - 16} fill={color} />
    </Node>
  );
}

function ShopPage({ x = 0, y = 0, w = 840, h = 440, poison = false }: { x?: number; y?: number; w?: number; h?: number; poison?: boolean }) {
  return (
    <Rect x={x} y={y} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
      <Rect width={w} height={56} y={-h / 2 + 28} fill={C.raised}>
        <Rect x={-w / 2 + 28} y={0} width={14} height={14} fill={C.dim} />
        <Rect x={-w / 2 + 52} y={0} width={14} height={14} fill={C.dim} />
        <Rect x={-w / 2 + 76} y={0} width={14} height={14} fill={C.dim} />
        <Rect x={20} width={w - 180} height={34} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14}>
          <Txt text="https://shop.example/" fill={C.silver} fontFamily={MONO} fontSize={30} />
        </Rect>
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 56} fill={C.rule} />
      <Txt text={`${FA.house}  SHOP.EXAMPLE`} fill={C.origin} fontFamily={MONO} fontSize={38} fontWeight={700} x={-w / 2 + 28} y={-h / 2 + 104} offsetX={-1} />
      <Txt text="Fresh finds" fill={C.ink} fontFamily={MONO} fontSize={54} fontWeight={800} x={-w / 2 + 28} y={-h / 2 + 170} offsetX={-1} />
      {[-1, 0, 1].map((i) => (
        <Node key={String(i)} x={i * 210} y={-h / 2 + 300}>
          <Rect width={170} height={120} fill={C.raised} stroke={C.rule} lineWidth={2}>
            <Txt text={FA.cube} fill={C.origin} fontFamily={MONO} fontSize={50} />
          </Rect>
        </Node>
      ))}
      {poison ? (
        <Txt text={'<script src="evil.example/app.js">'} fill={C.coral} fontFamily={MONO} fontSize={30} x={-w / 2 + 28} y={h / 2 - 36} offsetX={-1} />
      ) : null}
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const cam = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <ShortBackdrop tag="THE POISONED COPY" index="01" />
      <Node ref={cam} scale={S} x={-S * FOCUS["0"][0]} y={-250 - S * FOCUS["0"][1]}>
        <Node ref={stage}>
          <Node ref={titleWrap}>
            <Txt text="WEB CACHE" fill={C.muted} fontFamily={MONO} fontSize={46} fontWeight={700} letterSpacing={16} y={-222} opacity={0} />
            <Txt text="POISONING" fill={C.ink} fontFamily={MONO} fontSize={190} fontWeight={800} letterSpacing={8} y={-72} opacity={0} />
            <Rect width={900} height={12} y={82} opacity={0}>
              <Rect width={286} height={12} x={-307} fill={C.cache} />
              <Rect width={286} height={12} x={0} fill={C.origin} />
              <Rect width={286} height={12} x={307} fill={C.coral} />
            </Rect>
            <Txt text={"How one request poisons\nthe copy everyone trusts"} fill={C.silver} fontFamily={MONO} fontSize={44} lineHeight={58} fontWeight={700} y={172} opacity={0} />
            <Txt text="KEYS · X-FORWARDED-HOST · MISS / HIT · DEFENSE" fill={C.muted} fontFamily={MONO} fontSize={30} letterSpacing={4} y={228} opacity={0} />
          </Node>
        </Node>
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS, cam(), S, FOCUS);

  // ---------------- shot 0: cold-open title card (thumbnail) ----------------
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const kids = titleWrap().children();
      yield* waitFor(0.12);
      yield* all(kids[1].opacity(1, 0.65, easeOutCubic), kids[1].scale(1.03, 0.65, easeOutCubic));
      yield* all(
        kids[0].opacity(1, 0.4, easeOutCubic),
        kids[2].opacity(1, 0.4, easeOutCubic),
        kids[3].opacity(1, 0.4, easeOutCubic),
        kids[4].opacity(1, 0.4, easeOutCubic),
      );
      yield* stage().scale(1.015, 1.0, easeOutCubic);
      const underline = kids[2] as Rect;
      let idle = 1.5;
      while (idle > 0.7) {
        yield* underline.width(930, 0.55, easeInOutCubic);
        yield* underline.width(900, 0.55, easeInOutCubic);
        idle -= 1.1;
      }
      if (idle > 0.02) yield* waitFor(idle);
      yield* all(titleWrap().opacity(0, 0.28, easeInCubic), titleWrap().scale(0.96, 0.28, easeInCubic));
    })(),
    titleWrap(),
  );

  // ---------------- shot 1: one attacker request, one website --------------
  const w1 = createRef<Node>();
  const reqA = createRef<Node>();
  const okChip = createRef<Node>();
  const attacker1 = createRef<Node>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Txt text="ONE REQUEST · ONE WEBSITE" fill={C.muted} fontFamily={MONO} fontSize={36} letterSpacing={6} y={-392} />
      <Node ref={attacker1}>
        <UserFigure label="ATTACKER" sub="OUTSIDE" color={C.attacker} icon={FA.userSecret} x={-520} y={-30} />
      </Node>
      <ShopPage x={200} y={-10} w={820} h={440} />
      {arrow(-420, -30, -60, -30, C.rule, 3.5, true)}
      <Node ref={reqA} x={-340} y={-30} opacity={0}>
        <PacketBig label="GET /home" sub="Host: shop.example" color={C.attacker} w={330} />
      </Node>
      <Node ref={okChip} x={520} y={-170} opacity={0}>
        <Rect width={190} height={58} fill={C.canvas} stroke={C.origin} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={FA.circleCheck} fill={C.origin} fontFamily={MONO} fontSize={26} />
          <Txt text="200 OK" fill={C.origin} fontFamily={MONO} fontSize={28} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const budget = D["1"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w1().opacity(1, 0.45, easeOutCubic);
      yield* all(attacker1().opacity(1, 0.4, easeOutCubic), stage().scale(1.015, 0.9, easeOutCubic));
      yield* all(reqA().opacity(1, 0.28, easeOutCubic), reqA().x(-180, 0.2, easeInOutCubic));
      yield* reqA().x(60, 1.05, easeInOutCubic);
      yield* all(reqA().opacity(0, 0.3, easeInCubic), okChip().opacity(1, 0.3, easeOutCubic));
      const untilZoom = budget * 0.58;
      if (T() < untilZoom) yield* waitFor(untilZoom - T());
      yield* stage().scale(1.015, 0.85, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w1(),
  );

  // ---------------- shot 2: the same poisoned copy for everyone ------------
  const w2 = createRef<Node>();
  const page2 = createRef<Node>();
  const visitors = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const counter = createRef<Counter>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <Txt text="THE SAME POISONED COPY" fill={C.muted} fontFamily={MONO} fontSize={36} letterSpacing={6} y={-540} />
      <Node ref={page2} x={0} y={-310} opacity={0}>
        <ShopPage w={700} h={400} poison />
        <Rect x={0} y={246} width={620} height={64} fill={C.canvas} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={26} />
          <Txt text="page now runs attacker's script" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} />
        </Rect>
      </Node>
      <Counter ref={counter} x={0} y={60} label="VISITORS SERVED" color={C.coral} value={0} />
      {visitors.map((r, i) => (
        <Node ref={r} key={String(i)} x={0} y={190 + i * 122} opacity={0}>
          <Rect width={820} height={104} fill={C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={`${FA.user}  VISITOR ${i + 1}`} fill={C.ink} fontFamily={MONO} fontSize={34} x={-380} offsetX={-1} />
            <Rect x={170} width={400} height={66} fill={C.canvas} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={8}>
              <Txt text={`${FA.triangleExclamation}  POISONED COPY`} fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing={2} />
            </Rect>
          </Rect>
        </Node>
      ))}
    </Node>,
  );

  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const budget = D["2"] - 1.0;
      const T = () => clock() - 0.3;
      yield* all(w2().opacity(1, 0.45, easeOutCubic), page2().opacity(1, 0.4, easeOutCubic));
      yield* stage().scale(1.015, 0.9, easeOutCubic);
      let served = 0;
      for (let i = 0; i < 3; i++) {
        const at = 0.9 + i * 1.15;
        if (T() < at) yield* waitFor(at - T());
        served += 733 + i * 411;
        yield* all(
          visitors[i]().opacity(1, 0.32, easeOutCubic),
          visitors[i]().position.y(190 + i * 122 - 18, 0.32, easeOutCubic),
        );
        yield* visitors[i]().position.y(190 + i * 122, 0.24, easeOutCubic);
        counter().set(served);
        counter().scale(1.06, 0.12, easeOutCubic);
        yield* counter().scale(1, 0.18, easeOutCubic);
      }
      const untilZoom = budget * 0.74;
      if (T() < untilZoom) yield* waitFor(untilZoom - T());
      yield* stage().scale(1.015, 0.85, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w2(),
  );

  // ---------------- shot 3: one request, thousands of victims -------------
  const w3 = createRef<Node>();
  const bigTitle = createRef<Node>();
  const one = createRef<Node>();
  const arrowMid = createRef<Txt>();
  const crowd = createRef<Counter>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <Node ref={bigTitle} y={-400} opacity={0}>
        <Txt text="WEB CACHE POISONING" fill={C.ink} fontFamily={MONO} fontSize={96} fontWeight={800} letterSpacing={2} />
        <Rect width={700} height={8} y={72} fill={C.coral} />
        <Txt text="ONE WELL-TIMED REQUEST. EVERY VISITOR SERVED." fill={C.muted} fontFamily={MONO} fontSize={30} letterSpacing={3} y={120} />
      </Node>
      <Node ref={one} x={-300} y={120} opacity={0}>
        <PacketBig label="1 REQUEST" sub="the attacker's" color={C.attacker} w={360} />
      </Node>
      <Txt text="→" fill={C.coral} fontFamily={MONO} fontSize={64} x={-40} y={120} ref={arrowMid} opacity={0} />
      <Counter ref={crowd} x={280} y={120} label="COPIES SERVED" color={C.coral} value={3481} />
    </Node>,
  );

  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const budget = D["3"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w3().opacity(1, 0.45, easeOutCubic);
      yield* all(bigTitle().opacity(1, 0.55, easeOutCubic), bigTitle().y(-360, 0.55, easeOutCubic));
      yield* all(one().opacity(1, 0.35, easeOutCubic), crowd().scale(1.04, 0.35, easeOutCubic), arrowMid().opacity(1, 0.35, easeOutCubic));
      yield* stage().scale(1.015, 1.0, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w3(),
  );
});
