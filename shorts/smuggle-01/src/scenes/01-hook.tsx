// Scene 01 — HOOK. Two users, one server; the attacker's leftover glues onto
// the victim's request; title reveal. Shot 0 is the silent title card whose
// FIRST FRAME (masthead only, stage empty) doubles as the thumbnail.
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
  CaptionRail,
  C,
  FA,
  MONO,
  Packet,
  ParserBox,
  ServerChassis,
  ShotRunner,
  UserFigure,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "0": 4.0, "1": 10.633333333333333, "2": 8.9, "3": 11.7 };

const CAPS: Record<string, string> = {
  "1": "Two people visit the same website. One is an attacker. The other is you. You never click a bad link, or install anything.",
  "2": "But the attacker's request leaves something behind on the server, and that leftover gets glued to the front of your request.",
  "3": "This is HTTP request smuggling. In the next few minutes, we will see what it is, why it happens, how it works, and how to stop it.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail({ y: 660 });
  // bigger subtitle treatment for Shorts: re-style the rail's panel + text
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(330).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(52).lineHeight(66);
  railTxt.opacity(0.95);
  const stage = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
      <Backdrop tag="THE INVISIBLE ATTACK" index="01" />
      <Node ref={stage}>
        <Node ref={titleWrap}>
          <Txt
            text="HTTP REQUEST"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={40}
            fontWeight={700}
            letterSpacing={16}
            y={-176}
            opacity={0}
          />
          <Txt
            text="SMUGGLING"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={172}
            fontWeight={800}
            letterSpacing={10}
            y={-60}
            opacity={0}
          />
          <Rect width={700} height={10} y={62} opacity={0}>
            <Rect width={220} height={10} x={-240} fill={C.mint} />
            <Rect width={220} height={10} x={0} fill={C.amber} />
            <Rect width={220} height={10} x={240} fill={C.coral} />
          </Rect>
          <Txt
            text="One connection. Two parsers. Two different truths."
            fill={C.silver}
            fontFamily={MONO}
            fontSize={32}
            fontWeight={700}
            y={122}
            opacity={0}
          />
          <Txt
            text="CL.TE   ·   TE.CL   ·   TE.TE   ·   H2.CL"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={19}
            letterSpacing={5}
            y={176}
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

  // @shot 0 — title card (frame 0 = masthead only = thumbnail)
  yield* shot("0", (function* (): ThreadGenerator {
    let t = 0.1;
    yield* waitFor(0.1);
    const kids = titleWrap().children();
    yield* all(kids[1].opacity(1, 0.6, easeOutCubic), kids[1].scale(1.05, 0.6, easeOutCubic));
    t += 0.6;
    yield* all(kids[0].opacity(1, 0.4, easeOutCubic), kids[2].opacity(1, 0.4, easeOutCubic), kids[3].opacity(1, 0.4, easeOutCubic), kids[4].opacity(1, 0.4, easeOutCubic));
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.9);
    t += 0.9;
    let idle = D["0"] - 0.7 - t;
    const underline = kids[2] as Rect;
    while (idle > 0.7) {
      yield* all(underline.width(760, 0.6, easeInOutCubic));
      yield* all(underline.width(700, 0.6, easeInOutCubic));
      idle -= 1.2;
    }
    if (idle > 0.02) yield* waitFor(idle);
    yield* all(titleWrap().opacity(0, 0.3, easeInCubic), titleWrap().scale(0.95, 0.3, easeInCubic));
  })(), titleWrap());

  // ---------------- shot 1: two users, one server ---------------------------
  const w1 = createRef<Node>();
  const userA = createRef<Node>();
  const userB = createRef<Node>();
  const server = createRef<ServerChassis>();
  const envA = createRef<Node>();
  const envB = createRef<Node>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Txt text="SAME WEBSITE  ·  SAME SERVER" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-392} />
      <UserFigure ref={userA} label="USER A" color={C.attacker} icon={FA.userSecret} x={-620} y={-130} opacity={0} />
      <UserFigure ref={userB} label="USER B" color={C.user} x={-620} y={120} opacity={0} />
      <ServerChassis
        ref={server}
        x={560}
        y={-10}
        w={400}
        h={300}
        title="SHOP.EXAMPLE"
        accent={C.silver}
        slots={["POST /login", "GET /search"]}
      />
      <Node ref={envA} x={-470} y={-130} opacity={0}>
        <Packet label="REQUEST A" sub="POST /login" color={C.attacker} w={300} />
      </Node>
      <Node ref={envB} x={-470} y={120} opacity={0}>
        <Packet label="REQUEST B" sub="GET /search" color={C.user} w={300} />
      </Node>
    </Node>,
  );

  yield* shot("1", (function* (): ThreadGenerator {
    const budget = D["1"] - 1.0;
    const T = () => clock() - 0.3;
    yield* all(w1().opacity(1, 0.45, easeOutCubic), userA().opacity(1, 0.45, easeOutCubic), userB().opacity(1, 0.45, easeOutCubic));
    yield* cameraTravel(stage(), "track-right", 1.0);
    // attacker's envelope flies first
    yield* all(envA().opacity(1, 0.3, easeOutCubic), envA().x(280, 1.1, easeInOutCubic));
    const untilB = budget * 0.62;
    if (T() < untilB) yield* waitFor(untilB - T());
    // the victim's envelope follows
    yield* all(envB().opacity(1, 0.3, easeOutCubic), envB().x(280, 1.1, easeInOutCubic));
    yield* cameraTravel(stage(), "push", 0.8);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w1());

  // ---------------- shot 2: leftover glued to the victim's request ----------
  const w2 = createRef<Node>();
  const splitA = createRef<Node>();
  const half1 = createRef<Node>();
  const half2 = createRef<Node>();
  const stick = createRef<Node>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <Txt text="INSIDE THE SERVER" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={6} y={-392} />
      <ServerChassis ref={server} x={560} y={-10} w={400} h={300} title="SHOP.EXAMPLE" accent={C.silver} slots={["POST /login", "GET /search"]} />
      <Node ref={splitA} x={-320} y={-190} opacity={0}>
        <Packet label="REQUEST A" sub="POST /login" color={C.attacker} w={280} />
      </Node>
      <Node ref={half1} x={330} y={-60} opacity={0}>
        <Packet label="A · PART 1" sub="parsed, done" color={C.attacker} w={240} />
      </Node>
      <Node ref={half2} x={330} y={40} opacity={0}>
        <Packet label="A · PART 2" sub="leftover bytes" color={C.coral} w={240} />
      </Node>
      <Node ref={stick} x={-330} y={150} opacity={0}>
        <Packet label="REQUEST B" sub="GET /search" color={C.user} w={280} />
      </Node>
    </Node>,
  );

  yield* shot("2", (function* (): ThreadGenerator {
    const budget = D["2"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w2().opacity(1, 0.45, easeOutCubic);
    yield* splitA().opacity(1, 0.35, easeOutCubic);
    // A splits in two; both halves fly into the server
    yield* all(splitA().opacity(0, 0.4, easeInCubic), half1().opacity(1, 0.4, easeOutCubic), half2().opacity(1, 0.4, easeOutCubic));
    yield* all(half1().x(500, 0.9, easeInOutCubic), half1().y(-95, 0.9, easeInOutCubic));
    // the second half stops just inside and waits, pulsing
    yield* all(half2().x(470, 0.9, easeInOutCubic), half2().y(-30, 0.9, easeInOutCubic));
    const untilB = budget * 0.58;
    if (T() < untilB) yield* waitFor(untilB - T());
    // B's request arrives and sticks to the leftover
    yield* all(
      stick().opacity(1, 0.3, easeOutCubic),
      stick().x(140, 1.0, easeInOutCubic),
      stick().y(20, 1.0, easeInOutCubic),
    );
    yield* all(
      half2().y(58, 0.5, easeInOutCubic),
      half2().x(420, 0.5, easeInOutCubic),
    );
    yield* cameraTravel(stage(), "push", 0.8);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w2());

  // ---------------- shot 3: title reveal ------------------------------------
  const w3 = createRef<Node>();
  const reveal = createRef<Node>();
  const stuck = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <Node ref={reveal} y={-250} opacity={0}>
        <Txt text="HTTP REQUEST SMUGGLING" fill={C.ink} fontFamily={MONO} fontSize={72} fontWeight={800} letterSpacing={6} />
        <Rect width={880} height={6} y={58} fill={C.coral} />
      </Node>
      <Node ref={stuck} y={120}>
        <Node x={-150} y={-20}>
          <Packet label="A · PART 2" sub="leftover" color={C.coral} w={260} />
        </Node>
        <Node x={160} y={20}>
          <Packet label="REQUEST B" sub="GET /search" color={C.user} w={260} />
        </Node>
      </Node>
    </Node>,
  );

  yield* shot("3", (function* (): ThreadGenerator {
    const budget = D["3"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w3().opacity(1, 0.45, easeOutCubic);
    // the stuck pair pulses once
    yield* all(stuck().scale(1.06, 0.35, easeOutCubic), stuck().scale(1, 0.35, easeOutCubic));
    // title moves in from the top
    yield* all(reveal().opacity(1, 0.8, easeOutCubic), reveal().y(-180, 0.8, easeOutCubic));
    const untilList = budget * 0.55;
    if (T() < untilList) yield* waitFor(untilList - T());
    yield* cameraTravel(stage(), "pull", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w3());
});
