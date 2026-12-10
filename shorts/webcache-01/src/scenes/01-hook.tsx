// Scene 01 — HOOK. Cold-open JWT-style title card (its built frame is the
// thumbnail), then one attacker request, poisoned copies for every visitor,
// and the title reveal. Every body consumes (D - 1.0) via ShotRunner.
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
  Counter,
  FA,
  MONO,
  MiniPage,
  Packet,
  ShotRunner,
  UserFigure,
  arrow,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "0": 4.6, "1": 9.366666666666667, "2": 8.566666666666666, "3": 12.366666666666667 };

const CAPS: Record<string, string> = {
  "1": "Imagine you open a website you use every day. The address is correct, the padlock is there, and you did not click anything strange.",
  "2": "But the page runs a script written by an attacker. The next visitor gets it too, and so does the one after that.",
  "3": "The attacker may have sent just one well-timed request. This is web cache poisoning: what it is, what it does, why and how it happens, and how to stop it.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail({ y: 660 });
  // bigger subtitle treatment for Shorts: re-style the rail's panel + text
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(560).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(48).lineHeight(60);
  railTxt.opacity(0.95);
  const stage = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
      <Backdrop tag="THE POISONED COPY" index="01" />
      <Node ref={stage}>
        <Node ref={titleWrap}>
          <Txt
            text="WEB CACHE"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={40}
            fontWeight={700}
            letterSpacing={18}
            y={-214}
            opacity={0}
          />
          <Txt
            text="POISONING"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={176}
            fontWeight={800}
            letterSpacing={10}
            y={-74}
            opacity={0}
          />
          <Rect width={880} height={11} y={72} opacity={0}>
            <Rect width={280} height={11} x={-300} fill={C.cache} />
            <Rect width={280} height={11} x={0} fill={C.origin} />
            <Rect width={280} height={11} x={300} fill={C.coral} />
          </Rect>
          <Txt
            text="How one request poisons the copy everyone trusts"
            fill={C.silver}
            fontFamily={MONO}
            fontSize={36}
            fontWeight={700}
            y={136}
            opacity={0}
          />
          <Txt
            text="KEYS  ·  X-FORWARDED-HOST  ·  MISS / HIT  ·  DEFENSE"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={18}
            letterSpacing={5}
            y={190}
            opacity={0}
          />
        </Node>
      </Node>
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // @shot 0 — title card (built frame ≈ 2.6 s is the thumbnail)
  yield* shot(
    "0",
    (function* (): ThreadGenerator {
      const kids = titleWrap().children();
      yield* waitFor(0.12);
      yield* all(kids[1].opacity(1, 0.65, easeOutCubic), kids[1].scale(1.04, 0.65, easeOutCubic));
      yield* all(
        kids[0].opacity(1, 0.4, easeOutCubic),
        kids[2].opacity(1, 0.4, easeOutCubic),
        kids[3].opacity(1, 0.4, easeOutCubic),
        kids[4].opacity(1, 0.4, easeOutCubic),
      );
      yield* cameraTravel(stage(), "push", 1.0);
      const underline = kids[2] as Rect;
      let idle = 1.5;
      while (idle > 0.7) {
        yield* underline.width(908, 0.55, easeInOutCubic);
        yield* underline.width(880, 0.55, easeInOutCubic);
        idle -= 1.1;
      }
      if (idle > 0.02) yield* waitFor(idle);
      yield* all(titleWrap().opacity(0, 0.28, easeInCubic), titleWrap().scale(0.96, 0.28, easeInCubic));
    })(),
    titleWrap(),
  );

  // ---------------- shot 1: one attacker request to the shop ----------------
  const w1 = createRef<Node>();
  const reqA = createRef<Node>();
  const okChip = createRef<Node>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Txt text="ONE REQUEST · ONE WEBSITE" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-390} />
      <UserFigure label="ATTACKER" sub="OUTSIDE" color={C.attacker} icon={FA.userSecret} x={-640} y={-70} opacity={0} />
      <MiniPage x={280} y={-30} w={600} h={392} />
      {arrow(-500, -70, -40, -70, C.rule, 3, true)}
      <Node ref={reqA} x={-400} y={-70} opacity={0}>
        <Packet label="GET /home" sub="Host: shop.example" color={C.attacker} w={300} />
      </Node>
      <Node ref={okChip} x={510} y={-170} opacity={0}>
        <Rect width={170} height={42} fill={C.canvas} stroke={C.origin} lineWidth={2} layout alignItems="center" justifyContent="center" gap={8}>
          <Txt text={FA.circleCheck} fill={C.origin} fontFamily={MONO} fontSize={18} />
          <Txt text="200 OK" fill={C.origin} fontFamily={MONO} fontSize={17} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  const w1kids = () => w1().children();

  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const budget = D["1"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w1().opacity(1, 0.45, easeOutCubic);
      yield* all(w1kids()[1].opacity(1, 0.4, easeOutCubic), cameraTravel(stage(), "track-right", 0.9));
      yield* all(reqA().opacity(1, 0.28, easeOutCubic), reqA().x(-250, 0.2, easeInOutCubic));
      yield* reqA().x(40, 1.05, easeInOutCubic);
      yield* all(reqA().opacity(0, 0.3, easeInCubic), okChip().opacity(1, 0.3, easeOutCubic));
      const untilZoom = budget * 0.58;
      if (T() < untilZoom) yield* waitFor(untilZoom - T());
      yield* cameraTravel(stage(), "push", 0.85);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w1(),
  );

  // ---------------- shot 2: every visitor gets the same bad copy -------------
  const w2 = createRef<Node>();
  const page2 = createRef<Node>();
  const visitors = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const copies = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const counter = createRef<Counter>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <Txt text="THE SAME POISONED COPY" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-390} />
      <Node ref={page2} x={-470} y={-20} opacity={0}>
        <MiniPage w={500} h={330} />
        <Rect x={0} y={112} width={456} height={40} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={19} />
          <Txt text="page now runs attacker's script" fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={700} />
        </Rect>
      </Node>
      <Counter ref={counter} x={560} y={-300} label="VISITORS SERVED" color={C.coral} value={0} />
      {visitors.map((r, i) => (
        <Node ref={r} key={String(i)} opacity={0}>
          <UserFigure label={`VISITOR ${i + 1}`} sub="NO WARNING" color={C.user} x={640} y={-130 + i * 165} />
        </Node>
      ))}
      {copies.map((r, i) => (
        <Node ref={r} key={String(i)} x={410} y={-130 + i * 165} opacity={0} rotation={-5}>
          <Rect height={44} paddingLeft={14} paddingRight={14} fill={C.canvas} stroke={C.coral} lineWidth={3} layout alignItems="center" gap={8}>
            <Txt text={`${FA.triangleExclamation} POISONED`} fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={800} letterSpacing={2} />
          </Rect>
        </Node>
      ))}
    </Node>,
  );

  yield* shot(
    "2",
    (function* (): ThreadGenerator {
      const budget = D["2"] - 1.0;
      const T = () => clock() - 0.3;
      yield* all(w2().opacity(1, 0.45, easeOutCubic), page2().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "track-right", 0.9);
      let served = 0;
      for (let i = 0; i < 3; i++) {
        const at = 0.9 + i * 1.15;
        if (T() < at) yield* waitFor(at - T());
        served += 733 + i * 411;
        yield* all(
          visitors[i]().opacity(1, 0.32, easeOutCubic),
          visitors[i]().position.y(-130 + i * 165 - 18, 0.32, easeOutCubic),
        );
        yield* all(visitors[i]().position.y(-130 + i * 165, 0.24, easeOutCubic), copies[i]().opacity(1, 0.3, easeOutCubic));
        counter().set(served);
        counter().scale(1.06, 0.12, easeOutCubic);
        yield* counter().scale(1, 0.18, easeOutCubic);
      }
      const untilZoom = budget * 0.74;
      if (T() < untilZoom) yield* waitFor(untilZoom - T());
      yield* cameraTravel(stage(), "push", 0.85);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w2(),
  );

  // ---------------- shot 3: one request, thousands of victims ---------------
  const w3 = createRef<Node>();
  const bigTitle = createRef<Node>();
  const one = createRef<Node>();
  const arrowMid = createRef<Txt>();
  const crowd = createRef<Counter>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <Node ref={one} x={-430} y={-70} opacity={0}>
        <Packet label="1 REQUEST" sub="the attacker's" color={C.attacker} w={360} />
      </Node>
      <Txt text="→" fill={C.coral} fontFamily={MONO} fontSize={64} x={-40} y={-70} ref={arrowMid} opacity={0} />
      <Counter ref={crowd} x={470} y={-70} label="COPIES SERVED" color={C.coral} value={3481} />
      <Node ref={bigTitle} y={-320} opacity={0}>
        <Txt text="WEB CACHE POISONING" fill={C.ink} fontFamily={MONO} fontSize={64} fontWeight={800} letterSpacing={4} />
        <Rect width={560} height={6} y={52} fill={C.coral} />
        <Txt text="ONE WELL-TIMED REQUEST. EVERY VISITOR SERVED." fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={3} y={88} />
      </Node>
    </Node>,
  );

  yield* shot(
    "3",
    (function* (): ThreadGenerator {
      const budget = D["3"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w3().opacity(1, 0.45, easeOutCubic);
      yield* all(bigTitle().opacity(1, 0.55, easeOutCubic), bigTitle().y(-280, 0.55, easeOutCubic));
      yield* all(one().opacity(1, 0.35, easeOutCubic), crowd().scale(1.04, 0.35, easeOutCubic), arrowMid().opacity(1, 0.35, easeOutCubic));
      yield* cameraTravel(stage(), "pull", 1.0);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w3(),
  );
});
