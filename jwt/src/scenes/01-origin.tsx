// Scene 01 — PART 1: WHY JWTS EXIST. Session-cookie login, the scale-out
// bottleneck, then stateful vs stateless side by side.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// the wrapper adds two 0.3s caption fades, so scene duration === sum(D).
import { Circle, Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  MONO,
  Person,
  Tag,
  arrow,
  cameraTravel,
} from "../components";
import {
  Browser,
  DbCylinder,
  LoadBalancer,
  Packet,
  ServerChassis,
  ServiceNode,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 4.0, "1": 27.36, "2": 36.99, "3": 34.89 };

const CAPS: Record<string, string> = {
  "1": "To see why JSON Web Tokens exist, look at how web login worked before them. When you logged into a site, the server generated a random session ID, saved it in a database next to your user ID, and sent that session ID back to your browser in a cookie. Every time you clicked a link or loaded a page, your browser sent that cookie back, and the server queried the database to figure out who you were.",
  "2": "That setup is completely fine when you run one server, because the database sits right there and handles the load easily. Once you scale up to multiple servers behind a load balancer, or split your backend into separate services for billing, profiles, and notifications, every single incoming request forces a network call back to that central session store. If the session database slows down or goes offline, the entire application stalls, and sharing sessions across different domains becomes a real headache to configure.",
  "3": "JSON Web Tokens, defined in RFC 7519, solve this by moving the session data off the server and into a signed token that lives on the client. When you log in, the authentication server packs your user ID, role, and expiration time into a token, signs it with a cryptographic key, and hands it to your browser. Whenever you make a request, any server that knows the key can verify the signature locally in memory without ever touching a database.",
};

function LoginPanel() {
  return (
    <Node>
      <Txt text="SIGN IN" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} y={-150} letterSpacing={4} />
      <Rect width={420} height={54} y={-70} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
        <Txt text={FA.user} fill={C.dim} fontFamily={MONO} fontSize={20} />
        <Txt text="alex@mail.com" fill={C.silver} fontFamily={MONO} fontSize={21} />
      </Rect>
      <Rect width={420} height={54} y={-4} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
        <Txt text={FA.lock} fill={C.dim} fontFamily={MONO} fontSize={20} />
        <Txt text="••••••••••" fill={C.dim} fontFamily={MONO} fontSize={21} />
      </Rect>
      <Rect width={420} height={56} y={72} fill={C.sig}>
        <Txt text="LOG IN" fill={C.canvas} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={4} />
      </Rect>
    </Node>
  );
}

function MiniServer({ label, accent = C.silver }: { label: string; accent?: string }) {
  return (
    <Rect width={300} height={104} fill={C.panel} stroke={accent} lineWidth={2.5}>
      <Rect width={300} height={36} y={-34} fill={C.raised}>
        <Txt text={`${FA.server}  ${label}`} fill={accent} fontFamily={MONO} fontSize={18} fontWeight={700} x={-132} offsetX={-1} />
      </Rect>
      <Txt text={FA.check} fill={C.rule} fontFamily={MONO} fontSize={24} y={16} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="WHY JWTS EXIST" index="01" />
      <Node ref={stage}>
        <Node ref={titleWrap}>
          <Txt
            text="JWT"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={210}
            fontWeight={800}
            letterSpacing={14}
            y={-90}
            opacity={0}
          />
          <Rect width={640} height={10} y={30} opacity={0}>
            <Rect width={200} height={10} x={-220} fill={C.header} />
            <Rect width={200} height={10} x={0} fill={C.payload} />
            <Rect width={200} height={10} x={220} fill={C.sig} />
          </Rect>
          <Txt
            text="How JWTs Work — and How They Break"
            fill={C.silver}
            fontFamily={MONO}
            fontSize={38}
            fontWeight={700}
            y={92}
            opacity={0}
          />
          <Txt
            text="SESSIONS · SIGNATURES · FORGERY · AUDIT CHECKLIST"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={20}
            letterSpacing={5}
            y={152}
            opacity={0}
          />
        </Node>
      </Node>
      {cap}
    </>,
  );

  let lastWorlds: Node[] = [];
  function* shot(id: string, body: ThreadGenerator, world?: Node) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    clock(0); // per-shot reset so clock() reads scene time 1:1 inside the body
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        // clear the previous shot's stage nodes — nothing is cleared automatically
        for (const w of lastWorlds) {
          if (w !== world) yield* w.opacity(0, 0.4);
        }
        lastWorlds = world ? [world] : [];
        yield* body;
        // top off to the exact budget — measured from the clock, not the t ledger
        const spent = clock() - 0.3;
        const remain = d - 0.6 - spent;
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // @shot 0 — title card
  yield* shot("0", (function* (): ThreadGenerator {
    let t = 0;
    const kids = titleWrap().children();
    yield* all(kids[0].opacity(1, 0.6, easeOutCubic), kids[0].scale(1.05, 0.6, easeOutCubic));
    t += 0.6;
    yield* all(kids[1].opacity(1, 0.4, easeOutCubic), kids[2].opacity(1, 0.4, easeOutCubic), kids[3].opacity(1, 0.4, easeOutCubic));
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.9);
    t += 0.9;
    let idle = D["0"] - 0.6 - t;
    const underline = kids[1].children()[0] as Rect;
    while (idle > 0.7) {
      yield* all(underline.width(230, 0.6, easeInOutCubic));
      yield* all(underline.width(200, 0.6, easeInOutCubic));
      idle -= 1.2;
    }
    yield* all(titleWrap().opacity(0, 0.3, easeInCubic), titleWrap().scale(0.95, 0.3, easeInCubic));
    t += 0.3;
  })(), titleWrap());

  // ---------------- shot 1: classic session login --------------------------
  const world1 = createRef<Node>();
  const browser = createRef<Browser>();
  const reqPacket = createRef<Node>();
  const cookiePacket = createRef<Node>();
  const dbRow = createRef<Rect>();
  const cookieChip = createRef<Rect>();
  const lookupTag = createRef<Rect>();
  const lookCookie = createRef<Node>();

  stage().add(
    <Node ref={world1} opacity={0}>
      <Browser ref={browser} x={-580} y={-20} w={760} h={480} url="https://app.example.com/login" />
      <Node x={-580} y={-20}>
        <LoginPanel />
      </Node>
      <ServerChassis x={140} y={-60} w={380} h={240} title="APP SERVER" accent={C.sig} slots={["POST /login"]} />
      <DbCylinder x={620} y={30} w={310} h={340} label="SESSIONS DB" accent={C.silver} />
      <Node ref={dbRow} x={620} y={-20}>
        <Rect
          width={250}
          height={62}
          y={40}
          x={0}
          fill={C.canvas}
          stroke={C.warn}
          lineWidth={2}
          layout
          direction="column"
          alignItems="center"
          justifyContent="center"
          opacity={0}
        >
          <Txt text="session_id: 8f9a2" fill={C.warn} fontFamily={MONO} fontSize={19} fontWeight={700} />
          <Txt text="user: alex" fill={C.silver} fontFamily={MONO} fontSize={17} />
        </Rect>
      </Node>
      <Node ref={reqPacket} x={-580} y={-110} opacity={0}>
        <Packet label="POST /login" sub="email + password" color={C.sig} w={320} />
      </Node>
      <Node ref={cookiePacket} x={140} y={-140} opacity={0}>
        <Packet label="Set-Cookie:" sub="SID=8f9a2" color={C.warn} w={320} />
      </Node>
      <Node ref={cookieChip} x={-580} y={190} opacity={0}>
        <Rect width={420} height={54} fill={C.raised} stroke={C.warn} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
          <Txt text={FA.lock} fill={C.warn} fontFamily={MONO} fontSize={20} />
          <Txt text="Cookie: SID=8f9a2" fill={C.warn} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={lookupTag} x={140} y={110} opacity={0}>
        <Rect width={380} height={48} fill={C.canvas} stroke={C.warn} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text="SELECT * WHERE sid = 8f9a2" fill={C.warn} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={lookCookie} x={-380} y={-150} opacity={0}>
        <Packet label="Cookie: SID=8f9a2" color={C.warn} w={300} />
      </Node>
      <Line points={[[-330, -60], [-40, -60]]} stroke={C.dim} lineWidth={3} endArrow arrowSize={14} />
      <Line points={[[330, -60], [450, -10]]} stroke={C.dim} lineWidth={3} endArrow arrowSize={14} />
    </Node>,
  );

  yield* shot("1", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["1"] - 0.6;
    const b = browser();

    yield* world1().opacity(1, 0.6, easeOutCubic);
    t += 0.6;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;

    // POST /login travels to the server
    yield* all(
      reqPacket().opacity(1, 0.25),
      reqPacket().position([140, -110], 0.9, easeInOutCubic),
    );
    t += 1.15;
    yield* reqPacket().opacity(0, 0.2);
    t += 0.2;

    // INSERT INTO sessions
    yield* all(
      dbRow().children()[0].opacity(1, 0.5, easeOutCubic),
      dbRow().children()[0].position.y(-30, 0.5, easeOutCubic),
      cameraTravel(stage(), "track-right", 0.8),
    );
    t += 1.3;

    // session id comes back as a cookie
    yield* all(
      cookiePacket().opacity(1, 0.25),
      cookiePacket().position([-580, -140], 0.9, easeInOutCubic),
    );
    t += 1.15;
    yield* all(
      cookiePacket().opacity(0, 0.25),
      cookieChip().opacity(1, 0.35, easeOutCubic),
      b.flash().opacity(0.25, 0.15),
    );
    t += 0.6;
    yield* b.flash().opacity(0, 0.4);
    t += 0.4;

    // every later request replays the cookie and re-queries the database
    yield* lookupTag().opacity(1, 0.35);
    t += 0.35;
    for (let i = 0; i < 2; i++) {
      yield* all(
        lookCookie().opacity(1, 0.25),
        lookCookie().position([140, -40], 0.7, easeInOutCubic),
      );
      t += 0.95;
      yield* lookCookie().opacity(0, 0.2);
      t += 0.2;
      yield* lookupTag().scale(1.06, 0.18);
      t += 0.18;
      yield* lookupTag().scale(1, 0.18);
      t += 0.18;
    }
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
  })(), world1());

  // ---------------- shot 2: scale-out bottleneck ---------------------------
  const world2 = createRef<Node>();
  const appServers: ServerChassis[] = [];
  const services: Node[] = [];
  const hotDb = createRef<DbCylinder>();
  const latency = createRef<Rect>();
  const hotArrows: Line[] = [];
  const overload = createRef<Node>();

  stage().add(
    <Node ref={world2} opacity={0}>
      <Node x={0} y={-330}>
        <LoadBalancer w={420} />
      </Node>
      {[
        { x: -620, y: -190 }, { x: -180, y: -190 }, { x: 260, y: -190 },
        { x: -620, y: -40 }, { x: -180, y: -40 }, { x: 260, y: -40 },
      ].map((c, i) => {
        const srv = (
          <ServerChassis
            x={c.x}
            y={c.y}
            w={300}
            h={110}
            title={`APP ${i + 1}`}
            accent={C.silver}
          />
        );
        appServers.push(srv as ServerChassis);
        return srv;
      })}
      {[
        { x: -560, y: 160, label: "Billing", icon: FA.fileLines },
        { x: -220, y: 160, label: "Profile", icon: FA.idCard },
        { x: 120, y: 160, label: "Notifications", icon: FA.bell },
      ].map((s, i) => {
        const svc = (
          <Node x={s.x} y={s.y}>
            <ServiceNode label={s.label} icon={s.icon} color={C.sig} w={270} />
          </Node>
        );
        services.push(svc);
        return svc;
      })}
      <DbCylinder ref={hotDb} x={720} y={20} w={300} h={330} label="SESSIONS DB" accent={C.silver} />
      <Node ref={latency} x={720} y={-220} opacity={0}>
        <Rect width={340} height={64} fill={C.panel} stroke={C.header} lineWidth={3}>
          <Txt text={`${FA.stopwatch}  LATENCY: 940ms`} fill={C.header} fontFamily={MONO} fontSize={26} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={overload} x={720} y={250} opacity={0}>
        <Rect width={330} height={54} fill={C.panel} stroke={C.header} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.triangleExclamation} fill={C.header} fontFamily={MONO} fontSize={20} />
          <Txt text="EVERY REQUEST → DB CALL" fill={C.header} fontFamily={MONO} fontSize={18} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  // arrows built imperatively so we can animate them (JSX-map refs are null)
  const arrowTargets: [number, number][] = [];
  for (const srv of appServers) arrowTargets.push([srv.x() + 150, srv.y() + 20]);
  for (const svc of services) arrowTargets.push([svc.x() + 135, svc.y() + 10]);
  for (const [ax, ay] of arrowTargets) {
    const line = arrow(ax, ay, 560, 20, C.dim, 3, true) as Line;
    world2().add(line);
    hotArrows.push(line);
  }

  yield* shot("2", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["2"] - 0.6;

    yield* world2().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;

    // arrows fire, then accelerate — the database is the bottleneck
    for (const line of hotArrows) line.opacity(0.5);
    let loop = 1.1;
    const speedupStart = t;
    while (t < speedupStart + 4.2) {
      for (const line of hotArrows) {
        line.opacity(1, 0);
        line.opacity(0.45, loop * 0.7);
      }
      yield* waitFor(loop);
      t += loop;
      loop = Math.max(0.34, loop * 0.62);
    }
    // database turns red under load
    yield* all(
      hotDb().shell().stroke(C.header, 0),
      latency().opacity(1, 0.35, easeOutCubic),
      latency().scale(1.12, 0.35, easeOutCubic),
    );
    t += 0.35;
    yield* latency().scale(1, 0.2);
    t += 0.2;
    yield* all(
      hotDb().shell().lineWidth(6, 0.3),
      overload().opacity(1, 0.3),
      cameraTravel(stage(), "push", 0.7),
    );
    t += 1.0;
    // stall: shake the cylinder
    let idle = budget - t;
    while (idle > 0.55) {
      yield* all(hotDb().x(714, 0.22, easeInOutCubic), hotDb().rotation(-0.8, 0.22));
      yield* all(hotDb().x(726, 0.22, easeInOutCubic), hotDb().rotation(0.8, 0.22));
      idle -= 0.44;
    }
    hotDb().x(720);
    hotDb().rotation(0);
  })(), world2());

  // ---------------- shot 3: stateful vs stateless --------------------------
  const world3 = createRef<Node>();
  const rightPanel = createRef<Node>();
  const jwtServers: Node[] = [];
  const tokenPkt = createRef<Node>();
  const dbCallArrow = createRef<Line>();

  stage().add(
    <Node ref={world3} opacity={0}>
      <Line points={[[0, -440], [0, 400]]} stroke={C.rule} lineWidth={3} lineDash={[14, 12]} />
      {/* left: stateful */}
      <Node x={-480}>
        <Tag text="STATEFUL SESSION" color={C.warn} x={0} y={-380} />
        <ServerChassis x={-160} y={-140} w={330} h={170} title="SERVER" accent={C.silver} />
        <DbCylinder x={190} y={40} w={250} h={270} label="SESSIONS DB" accent={C.warn} />
        <Line
          ref={dbCallArrow}
          points={[[-20, -60], [90, 10]]}
          stroke={C.warn}
          lineWidth={4}
          endArrow
          arrowSize={16}
        />
        <Rect width={430} height={50} y={-278} x={40} fill={C.canvas} stroke={C.warn} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text="DB CALL ON EVERY REQUEST" fill={C.warn} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      {/* right: stateless */}
      <Node ref={rightPanel} x={480}>
        <Tag text="STATELESS JWT" color={C.valid} x={0} y={-380} />
        <Node x={-300} y={-40}>
          <Person name="ALEX" color={C.valid} scale={1.05} />
        </Node>
        {/* API servers are attached imperatively below (refs in JSX maps are null) */}
        <Node ref={tokenPkt} x={-190} y={-40} opacity={0}>
          <Packet label="SIGNED TOKEN" sub="header.payload.signature" color={C.payload} w={330} />
        </Node>
        <Rect width={430} height={50} y={-278} fill={C.canvas} stroke={C.valid} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text="VERIFIED LOCALLY — NO DB" fill={C.valid} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      <Node x={0} y={440}>
        <Tag text="RFC 7519" color={C.sig} />
      </Node>
    </Node>,
  );

  // right-hand API servers, checks and handoff arrows — built imperatively
  // (refs created inside JSX .map() are null at construction time)
  const panel = rightPanel();
  const srvYs = [-170, -20, 130];
  const checks: Txt[] = [];
  const handoff: Line[] = [];
  for (let i = 0; i < srvYs.length; i++) {
    const srv = new Node({ x: 180, y: srvYs[i] });
    srv.add(<MiniServer label={`API ${["A", "B", "C"][i]}`} accent={C.valid} />);
    panel.add(srv);
    jwtServers.push(srv);
    const check = new Txt({
      text: FA.circleCheck,
      fill: C.valid,
      fontFamily: MONO,
      fontSize: 34,
      x: 180 + 105,
      y: srvYs[i] + 14,
      opacity: 0,
    });
    panel.add(check);
    checks.push(check);
    const line = arrow(-160, -40, 15, srvYs[i], C.valid, 3, true) as Line;
    panel.add(line);
    line.opacity(0);
    handoff.push(line);
  }

  yield* shot("3", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["3"] - 0.6;

    yield* world3().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "track-left", 0.9);
    t += 0.9;
    // left: every request pays the DB tax
    for (let i = 0; i < 3; i++) {
      yield* all(
        dbCallArrow().opacity(1, 0.12),
        dbCallArrow().lineWidth(7, 0.25, easeOutCubic),
      );
      t += 0.37;
      yield* all(dbCallArrow().opacity(0.4, 0.3), dbCallArrow().lineWidth(4, 0.3));
      t += 0.3;
    }
    yield* cameraTravel(stage(), "track-right", 0.9);
    t += 0.9;
    // right: one signed token, verified in memory everywhere
    yield* all(
      tokenPkt().opacity(1, 0.3),
      tokenPkt().position([-40, -40], 0.8, easeInOutCubic),
    );
    t += 1.1;
    for (let i = 0; i < handoff.length; i++) {
      yield* all(handoff[i].opacity(0.9, 0.25), tokenPkt().position([jwtServers[i].x() - 150, jwtServers[i].y()], 0.55, easeInOutCubic));
      t += 0.8;
      yield* all(
        checks[i].opacity(1, 0.25, easeOutCubic),
        checks[i].scale(1.4, 0.25, easeOutCubic),
      );
      t += 0.25;
      yield* checks[i].scale(1, 0.2);
      t += 0.2;
    }
    yield* tokenPkt().opacity(0, 0.3);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    if (idle > 0.9) {
      yield* all(tokenPkt().opacity(1, 0.3), tokenPkt().position([-40, -40], 0.5, easeInOutCubic));
      idle -= 0.8;
      t += 0.8;
    }
  })(), world3());
});
