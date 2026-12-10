// Scene 02 — WHAT A WEB CACHE IS. Users left, cache centre, origin right.
// MISS → forward → store → hand back, then a HIT that never reaches the origin,
// then the stored copy expires (Cache-Control: max-age=30).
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
  CacheBox,
  CaptionRail,
  Chip,
  FA,
  MONO,
  Packet,
  ResponseCard,
  ServerChassis,
  ShotRunner,
  UserFigure,
  arrow,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "4": 10.333333333333334, "5": 14.933333333333334, "6": 11.633333333333333, "7": 12.333333333333334 };

const CAPS: Record<string, string> = {
  "4": "A web cache sits between users and the server. It can be a CDN, a proxy like Nginx or Varnish, or part of your framework.",
  "5": "User A asks for the home page. The cache has no copy yet, which is called a miss. It forwards the request to the server, gets the response, saves a copy and passes it on to User A.",
  "6": "Now User B asks for the same page. The cache already has it, so it answers directly. This is a hit. The server never sees User B's request.",
  "7": "The copy only lives for a set time. Here it is 30 seconds. After that, the next request goes to the server again. This saves bandwidth and makes sites faster.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="MEET THE CACHE" index="02" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 4: three boxes appear left to right ----------------
  const w4 = createRef<Node>();
  const userA4 = createRef<Node>();
  const userB4 = createRef<Node>();
  const cache4 = createRef<CacheBox>();
  const origin4 = createRef<ServerChassis>();
  const chips4 = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <Txt text="TWO USERS  ·  ONE CACHE  ·  ONE ORIGIN" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <Node ref={userA4} x={-710} y={-170} opacity={0}>
        <UserFigure label="USER A" sub="BROWSER" color={C.user} />
      </Node>
      <Node ref={userB4} x={-710} y={60} opacity={0}>
        <UserFigure label="USER B" sub="BROWSER" color={C.user} />
      </Node>
      <CacheBox ref={cache4} x={-20} y={-40} opacity={0} w={300} h={380} />
      <ServerChassis ref={origin4} x={610} y={-40} opacity={0} w={360} h={300} title="ORIGIN SERVER" accent={C.origin} slots={["home page", "app.js", "API"]} />
      <Node ref={chips4} y={270} opacity={0}>
        <Chip text="C D N" color={C.cache} x={-330} />
        <Chip text="NGINX" color={C.cache} x={-130} />
        <Chip text="VARNISH" color={C.cache} x={80} />
        <Chip text="FRAMEWORK" color={C.cache} x={300} />
      </Node>
      {arrow(-600, -170, -190, -120, C.rule, 3, true)}
      {arrow(-600, 60, -175, 20, C.rule, 3, true)}
      {arrow(135, -20, 425, -40, C.rule, 3, true)}
    </Node>,
  );

  yield* shot(
    "4",
    (function* (): ThreadGenerator {
      const budget = D["4"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w4().opacity(1, 0.45, easeOutCubic);
      yield* all(userA4().opacity(1, 0.4, easeOutCubic), cameraTravel(stage(), "track-left", 0.8));
      yield* userB4().opacity(1, 0.4, easeOutCubic);
      yield* all(cache4().opacity(1, 0.45, easeOutCubic), cache4().y(-60, 0.45, easeOutCubic));
      yield* all(origin4().opacity(1, 0.45, easeOutCubic), origin4().x(580, 0.45, easeOutCubic));
      yield* chips4().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "track-right", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w4(),
  );

  // ---------------- shot 5: MISS → origin → store → User A ----------------
  const w5 = createRef<Node>();
  const cache5 = createRef<CacheBox>();
  const req5 = createRef<Node>();
  const fwd5 = createRef<Node>();
  const resp5 = createRef<Node>();
  const stored5 = createRef<Node>();
  const hand5 = createRef<Node>();
  const a5 = createRef<Node>();

  stage().add(
    <Node ref={w5} opacity={0}>
      <Txt text="MISS  ·  FORWARD  ·  STORE" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <Node ref={a5} x={-710} y={-170}>
        <UserFigure label="USER A" sub="BROWSER" color={C.user} />
      </Node>
      <UserFigure label="USER B" sub="WAITING" color={C.user} x={-710} y={60} />
      <CacheBox ref={cache5} x={-20} y={-40} w={300} h={380} />
      <ServerChassis x={610} y={-40} w={360} h={300} title="ORIGIN SERVER" accent={C.origin} slots={["GET /home", "", "app.js"]} />
      {arrow(-600, -170, -190, -120, C.rule, 3, true)}
      {arrow(135, -20, 425, -40, C.rule, 3, true)}
      <Node ref={req5} x={-600} y={-170} opacity={0}>
        <Packet label="GET /home" color={C.user} w={260} />
      </Node>
      <Node ref={fwd5} x={120} y={-30} opacity={0}>
        <Packet label="GET /home" color={C.cache} w={260} />
      </Node>
      <Node ref={resp5} x={440} y={10} opacity={0}>
        <ResponseCard w={250} h={140} status="200 OK" lines={["<html> home page", "<script src=app.js>"]} accent={C.origin} />
      </Node>
      <Node ref={stored5} x={-20} y={-16} opacity={0}>
        <ResponseCard w={260} h={150} status="COPY SAVED" lines={["key: GET /home", "ttl: 30 s"]} accent={C.cache} />
      </Node>
      <Node ref={hand5} x={-360} y={-170} opacity={0}>
        <ResponseCard w={230} h={120} status="200 OK" lines={["home page", "copy #1"]} accent={C.user} />
      </Node>
    </Node>,
  );

  yield* shot(
    "5",
    (function* (): ThreadGenerator {
      const budget = D["5"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w5().opacity(1, 0.45, easeOutCubic);
      yield* all(req5().opacity(1, 0.3, easeOutCubic), req5().x(-230, 1.0, easeInOutCubic));
      cache5().setBadge("MISS", C.miss);
      cache5().scale(1.04, 0.18, easeOutCubic);
      yield* cache5().scale(1, 0.2, easeOutCubic);
      yield* all(req5().opacity(0, 0.25, easeInCubic), fwd5().opacity(1, 0.25, easeOutCubic));
      yield* fwd5().x(440, 0.9, easeInOutCubic);
      yield* all(fwd5().opacity(0, 0.25, easeInCubic), resp5().opacity(1, 0.3, easeOutCubic));
      yield* resp5().x(90, 0.85, easeInOutCubic);
      // the copy drops into the cache body (cache centre is (-20, -40))
      yield* all(resp5().opacity(0, 0.3, easeInCubic), stored5().opacity(1, 0.35, easeOutCubic), stored5().scale(1.06, 0.35, easeOutCubic));
      yield* stored5().scale(1, 0.25, easeOutCubic);
      // a clone is handed back to User A
      yield* all(hand5().opacity(1, 0.3, easeOutCubic), hand5().x(-500, 0.7, easeInOutCubic));
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w5(),
  );

  // ---------------- shot 6: HIT, origin untouched ----------------
  const w6 = createRef<Node>();
  const cache6 = createRef<CacheBox>();
  const req6 = createRef<Node>();
  const hitResp6 = createRef<Node>();
  const untouched = createRef<Node>();
  const origin6 = createRef<Node>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <Txt text="HIT  ·  SERVER NEVER ASKED" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <UserFigure label="USER A" sub="BROWSER" color={C.user} x={-710} y={-170} />
      <Node x={-710} y={60}>
        <UserFigure label="USER B" sub="BROWSER" color={C.user} />
      </Node>
      <CacheBox ref={cache6} x={-20} y={-40} w={300} h={380} />
      <ResponseCard x={-20} y={24} w={260} h={150} status="COPY SAVED" lines={["key: GET /home", "ttl: 30 s"]} accent={C.cache} />
      <ServerChassis ref={origin6} x={610} y={-40} w={360} h={300} title="ORIGIN SERVER" accent={C.rule} slots={["idle", "", "no request"]} />
      <Node ref={untouched} x={610} y={-220} opacity={0}>
        <Chip text={`${FA.ban}  NOT CONTACTED`} color={C.mint} size={18} />
      </Node>
      {arrow(-600, 60, -180, 10, C.rule, 3, true)}
      <Node ref={req6} x={-600} y={60} opacity={0}>
        <Packet label="GET /home" color={C.user} w={260} />
      </Node>
      <Node ref={hitResp6} x={-180} y={40} opacity={0}>
        <ResponseCard w={230} h={120} status="CACHE HIT" lines={["home page", "copy #1"]} accent={C.hit} />
      </Node>
    </Node>,
  );

  yield* shot(
    "6",
    (function* (): ThreadGenerator {
      const budget = D["6"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w6().opacity(1, 0.45, easeOutCubic);
      cache6().setBadge("HIT", C.hit);
      yield* all(req6().opacity(1, 0.3, easeOutCubic), req6().x(-250, 0.9, easeInOutCubic), cameraTravel(stage(), "push", 0.8));
      yield* all(req6().opacity(0, 0.25, easeInCubic), hitResp6().opacity(1, 0.3, easeOutCubic));
      yield* hitResp6().x(-520, 0.8, easeInOutCubic);
      yield* all(origin6().opacity(0.35, 0.4, easeOutCubic), untouched().opacity(1, 0.4, easeOutCubic));
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w6(),
  );

  // ---------------- shot 7: max-age countdown, copy expires ----------------
  const w7 = createRef<Node>();
  const cache7 = createRef<CacheBox>();
  const copy7 = createRef<Node>();
  const bar7 = createRef<Rect>();
  const secs7 = createRef<Txt>();
  const code7 = createRef<Node>();
  const refetch7 = createRef<Node>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <Txt text="A COPY HAS A LIFETIME" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <UserFigure label="USER A" sub="BROWSER" color={C.user} x={-710} y={-170} />
      <UserFigure label="USER B" sub="BROWSER" color={C.user} x={-710} y={60} />
      <CacheBox ref={cache7} x={-20} y={-40} w={300} h={380} />
      <ServerChassis x={610} y={-40} w={360} h={300} title="ORIGIN SERVER" accent={C.origin} slots={["GET /home", "app.js", "API"]} />
      <Node ref={copy7} x={-20} y={-40} opacity={0}>
        <ResponseCard w={260} h={150} status="COPY SAVED" lines={["key: GET /home", "ttl: 30 s"]} accent={C.cache} />
        <Rect ref={bar7} width={240} height={12} y={100} fill={C.cache} />
        <Txt ref={secs7} text="30" fill={C.cache} fontFamily={MONO} fontSize={46} fontWeight={800} y={-118} />
        <Txt text="SECONDS LEFT" fill={C.dim} fontFamily={MONO} fontSize={13} letterSpacing={3} y={-80} />
      </Node>
      <Node ref={code7} y={272} opacity={0}>
        <Rect width={560} height={52} fill={C.panel} stroke={C.cache} lineWidth={2} layout alignItems="center" gap={10} paddingLeft={16}>
          <Txt text={FA.clock} fill={C.cache} fontFamily={MONO} fontSize={20} />
          <Txt text="Cache-Control: max-age=30" fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={refetch7} x={-320} y={20} opacity={0}>
        <Packet label="GET /home" sub="copy expired" color={C.user} w={300} />
      </Node>
      {arrow(-600, 60, -175, 20, C.rule, 3, true)}
      {arrow(135, -20, 425, -40, C.rule, 3, true)}
    </Node>,
  );

  yield* shot(
    "7",
    (function* (): ThreadGenerator {
      const budget = D["7"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w7().opacity(1, 0.45, easeOutCubic);
      yield* all(copy7().opacity(1, 0.35, easeOutCubic), code7().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "push", 0.8);
      // compress 30 s into a visible countdown
      for (let s = 25; s >= 5; s -= 10) {
        secs7().text(String(s));
        yield* all(bar7().width(240 * (s / 30), 0.8, easeInOutCubic), secs7().scale(1.12, 0.2, easeOutCubic));
        yield* secs7().scale(1, 0.2, easeOutCubic);
      }
      secs7().text("0");
      cache7().setBadge("EXPIRED", C.coral);
      yield* all(copy7().opacity(0, 0.4, easeInCubic), copy7().scale(0.9, 0.4, easeInCubic), refetch7().opacity(1, 0.35, easeOutCubic));
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w7(),
  );
});
