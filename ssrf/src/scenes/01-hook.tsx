// Scene 01 — THE HOOK: bouncer vs vault split screen, then origin anatomy.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via the `t` ledger;
// the shot() wrapper adds two 0.3s caption fades, so scene duration === sum(D).
import { Circle, Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  CookieJar,
  C,
  FA,
  MONO,
  OriginTuple,
  Packet,
  Person,
  SiteChip,
  TabbedBrowser,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 4.0, "1": 31.52, "2": 47.49 };

const CAPS: Record<string, string> = {
  "1": "Every time you open a web app, two completely different security models are fighting to keep your data safe. Your browser acts like a paranoid bouncer — that's CORS. Trick a server into fetching the wrong URL — that's SSRF.",
  "2": "When you log into your bank, the server hands your browser a session cookie — attached to every request back to that domain. The browser groups sites by Origin: scheme, domain, port. Change any one of the three? Completely different origin.",
};

function KeyStack({ n = 3, ...rest }: { n?: number } & Record<string, any>) {
  return (
    <Node {...rest}>
      <Rect width={230} height={150} fill={C.panel} stroke={C.amber} lineWidth={3}>
        <Rect width={230} height={34} y={-58} fill={C.raised}>
          <Txt text={`${FA.key}  SECRET KEYS`} fill={C.amber} fontFamily={MONO} fontSize={17} fontWeight={700} />
        </Rect>
        <Txt text={Array.from({ length: n }).map(() => FA.key).join(" ")} fill={C.amber} fontFamily={MONO} fontSize={26} y={14} />
      </Rect>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="WEB SECURITY EXPLAINER" index="01" />
      <Node ref={stage}>
        <Node ref={titleWrap}>
          <Txt
            text="CORS & SSRF"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={170}
            fontWeight={800}
            letterSpacing={8}
            y={-80}
            opacity={0}
          />
          <Txt
            text="The Bouncer & The Inside Job"
            fill={C.mint}
            fontFamily={MONO}
            fontSize={42}
            fontWeight={700}
            y={90}
            opacity={0}
          />
          <Txt
            text="SAME-ORIGIN POLICY · PREFLIGHTS · METADATA IPS"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={21}
            letterSpacing={5}
            y={158}
            opacity={0}
          />
          <Rect width={700} height={4} y={30} fill={C.amber} opacity={0} />
        </Node>
      </Node>
      {cap}
    </>,
  );

  function* shot(id: string, body: ThreadGenerator) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        yield* body;
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // @shot 0 — title card
  yield* shot("0", (function* (): ThreadGenerator {
    let t = 0;
    const title = titleWrap().children();
    yield* all(title[0].opacity(1, 0.6, easeOutCubic), title[0].scale(1.06, 0.6, easeOutCubic));
    t += 0.6;
    yield* all(
      title[1].opacity(1, 0.5, easeOutCubic),
      title[2].opacity(1, 0.5, easeOutCubic),
      title[3].opacity(1, 0.5, easeOutCubic),
    );
    t += 0.5;
    yield* title[0].y(-66, 1.0, easeInOutCubic);
    t += 1.0;
    yield* all(titleWrap().opacity(0, 0.45, easeInCubic), titleWrap().scale(0.96, 0.45, easeInCubic));
    t += 0.45;
    yield* waitFor(Math.max(0.02, D["0"] - 0.6 - t));
  })());

  // --- shot 1: the bouncer vs the inside job --------------------------------
  const world = createRef<Node>();
  const divider = createRef<Line>();
  const userChip = createRef<Node>();
  const idBadge = createRef<Node>();
  const shadyChip = createRef<Node>();
  const verdictL = createRef<Txt>();
  const verdictR = createRef<Txt>();
  const keyStack = createRef<Node>();
  const stranger = createRef<Node>();
  const noBouncer = createRef<Node>();
  const corsLabel = createRef<Txt>();
  const ssrfLabel = createRef<Txt>();

  stage().add(
    <Node ref={world} opacity={0}>
      {/* divider */}
      <Line ref={divider} points={[[0, -420], [0, 350]]} stroke={C.rule} lineWidth={3} />
      {/* LEFT — the browser club */}
      <Node x={-480}>
        <Rect width={800} height={560} y={-60} fill={C.panel} stroke={C.mint} lineWidth={2.5} clip>
          <Rect width={800} height={52} y={-254} fill={C.raised}>
            <Txt text={`${FA.laptop}  CLIENT SIDE — YOUR BROWSER`} fill={C.mint} fontFamily={MONO} fontSize={23} fontWeight={700} x={-382} offsetX={-1} />
          </Rect>
          <Rect width={800} height={2} y={-227} fill={C.rule} />
          {/* velvet rope */}
          <Line points={[[-330, -60], [330, -60]]} stroke={C.coral} lineWidth={5} />
          <Rect width={14} height={70} x={-337} y={-95} fill={C.coral} />
          <Rect width={14} height={70} x={323} y={-95} fill={C.coral} />
          <Txt text="VELVET ROPE — EVERY REQUEST CHECKED" fill={C.muted} fontFamily={MONO} fontSize={18} x={90} y={-4} letterSpacing={1} />
          {/* bouncer */}
          <Node x={-180} y={90} scale={1.15}>
            <Person name="BOUNCER" color={C.mint} />
          </Node>
          <Node x={110} y={100}>
            <Rect width={330} height={54} fill={C.canvas} stroke={C.mint} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
              <Txt text={FA.idBadge} fill={C.mint} fontFamily={MONO} fontSize={22} />
              <Txt text="CHECKS EVERY ID" fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} />
            </Rect>
          </Node>
          {/* verdict line */}
          <Node y={250}>
            <Txt ref={verdictL} text="" fill={C.mint} fontFamily={MONO} fontSize={28} fontWeight={800} letterSpacing={2} />
          </Node>
        </Rect>
        {/* arriving user */}
        <Node ref={userChip} x={-700} y={-150} opacity={0}>
          <Rect width={300} height={66} fill={C.panel} stroke={C.mintSoft} lineWidth={2.5} layout alignItems="center" paddingLeft={14} gap={12}>
            <Txt text={FA.user} fill={C.mintSoft} fontFamily={MONO} fontSize={22} />
            <Txt text="your request" fill={C.mintSoft} fontFamily={MONO} fontSize={21} />
          </Rect>
        </Node>
        {/* ID badge handed over */}
        <Node ref={idBadge} x={-400} y={-40} opacity={0}>
          <Rect width={130} height={86} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
            <Txt text={FA.idBadge} fill={C.mint} fontFamily={MONO} fontSize={34} />
          </Rect>
        </Node>
        {/* shady visitor the bouncer refuses */}
        <Node ref={shadyChip} x={-720} y={-150} opacity={0}>
          <Rect width={300} height={66} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" paddingLeft={14} gap={12}>
            <Txt text={FA.mask} fill={C.coral} fontFamily={MONO} fontSize={22} />
            <Txt text="cross-origin site" fill={C.coral} fontFamily={MONO} fontSize={21} />
          </Rect>
        </Node>
        {/* CORS stamp */}
        <Txt
          ref={corsLabel}
          text="CORS"
          fill={C.mint}
          fontFamily={MONO}
          fontSize={64}
          fontWeight={800}
          letterSpacing={10}
          y={330}
          opacity={0}
        />
      </Node>
      {/* RIGHT — the vault with no bouncer */}
      <Node x={480}>
        <Rect width={800} height={560} y={-60} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
          <Rect width={800} height={52} y={-254} fill={C.raised}>
            <Txt text={`${FA.server}  SERVER SIDE — THE VAULT`} fill={C.coral} fontFamily={MONO} fontSize={23} fontWeight={700} x={-382} offsetX={-1} />
          </Rect>
          <Rect width={800} height={2} y={-227} fill={C.rule} />
          {/* server chassis */}
          <Node y={-120}>
            <Rect width={430} height={170} fill={C.canvas} stroke={C.amber} lineWidth={2.5}>
              <Txt text={FA.server} fill={C.amber} fontFamily={MONO} fontSize={44} x={-160} />
              <Txt text="cloud server" fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={700} x={40} y={-30} />
              <Txt text="holds secret keys" fill={C.amber} fontFamily={MONO} fontSize={20} x={40} y={16} />
            </Rect>
          </Node>
          {/* vault wall + mail slot */}
          <Line points={[[-380, 40], [380, 40]]} stroke={C.rule} lineWidth={4} />
          <Rect width={230} height={56} y={62} fill={C.canvas} stroke={C.amber} lineWidth={3}>
            <Txt text="MAIL SLOT" fill={C.amber} fontFamily={MONO} fontSize={19} fontWeight={700} letterSpacing={2} />
          </Rect>
          <Txt text="anything addressed to the server gets fetched" fill={C.muted} fontFamily={MONO} fontSize={18} x={-40} y={130} />
          <Txt ref={verdictR} text="" fill={C.coral} fontFamily={MONO} fontSize={28} fontWeight={800} letterSpacing={2} y={250} />
        </Rect>
        {/* keys sliding out through the slot */}
        <Node ref={keyStack} y={62} opacity={0}>
          <KeyStack />
        </Node>
        {/* stranger waiting outside */}
        <Node ref={stranger} x={420} y={40} opacity={0} scale={1.05}>
          <Person name="STRANGER" color={C.coral} />
        </Node>
        {/* no-bouncer chip */}
        <Node ref={noBouncer} y={-410} opacity={0}>
          <Rect width={520} height={54} fill={C.panel} stroke={C.coral} lineWidth={2}>
            <Txt text="NO BOUNCER ON DUTY" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} letterSpacing={2} />
          </Rect>
        </Node>
        {/* SSRF stamp */}
        <Txt
          ref={ssrfLabel}
          text="SSRF"
          fill={C.coral}
          fontFamily={MONO}
          fontSize={64}
          fontWeight={800}
          letterSpacing={10}
          y={330}
          opacity={0}
        />
      </Node>
    </Node>,
  );

  // @shot 1 — bouncer vs inside job
  yield* shot("1", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["1"] - 0.6;

    yield* world().opacity(1, 0.6, easeOutCubic);
    t += 0.6;
    yield* cameraTravel(world(), "push", 0.9);
    t += 0.9;

    // LEFT: request walks up, hands over an ID, bouncer checks it
    yield* all(userChip().opacity(1, 0.3), userChip().x(-540, 1.0, easeInOutCubic));
    t += 1.0;
    yield* all(idBadge().opacity(1, 0.25), idBadge().y(-10, 0.7, easeInOutCubic));
    t += 0.7;
    verdictL().text("IDENTITY VERIFIED");
    yield* all(verdictL().opacity(1, 0.3), verdictL().scale(1.2, 0.3, easeOutBack));
    t += 0.3;
    yield* verdictL().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* userChip().opacity(0, 0.3);
    t += 0.3;

    // RIGHT: keys slide out through the mail slot to a stranger — no check
    yield* all(keyStack().opacity(1, 0.3), keyStack().y(140, 1.2, easeInOutCubic));
    t += 1.2;
    verdictR().text("NO QUESTIONS ASKED");
    yield* all(
      verdictR().opacity(1, 0.3),
      noBouncer().opacity(1, 0.3),
      stranger().opacity(1, 0.35),
      stranger().x(280, 0.8, easeOutCubic),
    );
    t += 0.8;
    yield* all(keyStack().x(280, 1.0, easeInOutCubic), cameraTravel(world(), "track-right", 1.0));
    t += 1.0;
    yield* keyStack().opacity(0, 0.25);
    t += 0.25;
    // LEFT, round two: a cross-origin site walks up — and gets refused
    yield* all(shadyChip().opacity(1, 0.3), shadyChip().x(-520, 1.0, easeInOutCubic));
    t += 1.0;
    verdictL().text("SUSPICIOUS — DENIED");
    verdictL().fill(C.coral, 0);
    yield* all(verdictL().opacity(1, 0.3), verdictL().scale(1.2, 0.3, easeOutBack));
    t += 0.3;
    yield* all(verdictL().scale(1, 0.25), shadyChip().x(-760, 0.7, easeInCubic));
    t += 0.7;
    yield* shadyChip().opacity(0, 0.2);
    t += 0.2;
    verdictL().text("IDENTITY VERIFIED");
    verdictL().fill(C.mint, 0);

    // RIGHT, round two: the vault hands out another stack — blindly
    yield* all(keyStack().opacity(1, 0.3), keyStack().y(140, 1.1, easeInOutCubic));
    t += 1.1;
    yield* keyStack().opacity(0, 0.25);
    t += 0.25;

    // name the two fights
    yield* all(
      corsLabel().opacity(1, 0.5, easeOutCubic),
      corsLabel().scale(1.15, 0.5, easeOutBack),
      ssrfLabel().opacity(1, 0.5, easeOutCubic),
      ssrfLabel().scale(1.15, 0.5, easeOutBack),
    );
    t += 0.5;
    yield* all(corsLabel().scale(1, 0.3), ssrfLabel().scale(1, 0.3));
    t += 0.3;
    yield* cameraTravel(world(), "pull", 1.0);
    t += 1.0;

    // ambient pulse while the narration lands
    let idle = budget - t;
    while (idle > 0.9) {
      yield* all(
        divider().lineWidth(6, 0.45),
        corsLabel().scale(1.04, 0.45, easeInOutCubic),
        ssrfLabel().scale(1.04, 0.45, easeInOutCubic),
      );
      yield* all(
        divider().lineWidth(3, 0.45),
        corsLabel().scale(1, 0.45, easeInOutCubic),
        ssrfLabel().scale(1, 0.45, easeInOutCubic),
      );
      idle -= 0.9;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 2: anatomy of a request + the origin -----------------------------
  const req = createRef<Node>();
  const browser2 = createRef<TabbedBrowser>();
  const jar = createRef<CookieJar>();
  const serverChip = createRef<Node>();
  const tuple = createRef<Node>();
  const tupleWrap = createRef<Node>();
  const sameChip = createRef<Rect>();
  const diffChip = createRef<Rect>();

  stage().add(
    <Node ref={req} opacity={0}>
      <TabbedBrowser
        ref={browser2}
        y={-170}
        w={1160}
        h={520}
        url="https://mybank.com/dashboard"
        tabs={[{ host: "mybank.com", icon: FA.lock, iconColor: C.mint }]}
      />
      {/* jar sits inside the browser viewport, bottom-left */}
      <Node x={-240} y={10} scale={0.72}>
        <CookieJar ref={jar} />
      </Node>
      {/* server + packets fly in from the right */}
      <SiteChip ref={serverChip} host="mybank.com" icon={FA.server} x={640} y={-300} w={400} />
    </Node>,
  );

  stage().add(
    <Node ref={tupleWrap} opacity={0}>
      <OriginTuple ref={tuple} y={40} />
      <Rect ref={sameChip} width={640} height={58} x={-350} y={250} fill={C.panel} stroke={C.mint} lineWidth={2} layout alignItems="center" paddingLeft={16} gap={12} opacity={0}>
        <Txt text={FA.circleCheck} fill={C.mint} fontFamily={MONO} fontSize={22} />
        <Txt text="/login → /balance — SAME ORIGIN" fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} />
      </Rect>
      <Rect ref={diffChip} width={820} height={58} x={130} y={250} fill={C.panel} stroke={C.coral} lineWidth={2} layout alignItems="center" paddingLeft={16} gap={12} opacity={0}>
        <Txt text={FA.xmark} fill={C.coral} fontFamily={MONO} fontSize={22} />
        <Txt text="https→http · :443→:8443 — DIFFERENT ORIGIN" fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} />
      </Rect>
    </Node>,
  );

  // flying packets for shot 2
  const pHtml = createRef<Node>();
  const pJs = createRef<Node>();
  const pKey = createRef<Node>();

  stage().add(
    <Node opacity={0}>
      <Packet ref={pHtml} label="index.html" w={300} x={640} y={-180} opacity={0} />
      <Packet ref={pJs} label="app.js" w={300} x={640} y={-100} opacity={0} />
      <Packet ref={pKey} label="Set-Cookie: ***" color={C.amber} w={340} x={640} y={-20} opacity={0} />
    </Node>,
  );

  // @shot 2 — anatomy + origin
  yield* shot("2", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["2"] - 0.6;

    // clear the split-screen world, then load mybank.com
    world().opacity(0);
    yield* all(
      browser2().opacity(1, 0.5, easeOutCubic),
      browser2().scale(0.95, 0.5, easeOutCubic),
      req().opacity(1, 0.4, easeOutCubic),
    );
    t += 0.5;
    yield* browser2().caret().opacity(1, 0.15);
    t += 0.15;
    yield* all(serverChip().opacity(1, 0.4), serverChip().y(-290, 0.5, easeOutCubic));
    t += 0.5;
    yield* cameraTravel(stage(), "push", 0.9);
    t += 0.9;

    // packets fly back: index.html, app.js, golden cookie key
    for (const p of [pHtml, pJs]) {
      yield* all(p().opacity(1, 0.2), p().x(-380, 1.0, easeInOutCubic));
      t += 1.0;
      yield* p().opacity(0, 0.2);
      t += 0.2;
    }
    // the golden key drops into the cookie jar
    yield* all(pKey().opacity(1, 0.2), pKey().x(-240, 1.1, easeInOutCubic));
    t += 1.1;
    yield* all(pKey().y(60, 0.7, easeInCubic), pKey().rotation(8, 0.7));
    t += 0.7;
    yield* pKey().opacity(0, 0.2);
    t += 0.2;
    yield* jar().fill(0, "session");
    t += 0.25;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;

    // the URL explodes into the origin tuple
    yield* all(req().opacity(0, 0.4, easeInCubic), tupleWrap().opacity(1, 0.5, easeOutCubic));
    t += 0.5;
    const tupleParts = tuple().children();
    const blocks = (tupleParts[1] as Node).children();
    for (const b of blocks) {
      yield* all(b.scale(1.12, 0.28, easeOutBack));
      t += 0.28;
      yield* b.scale(1, 0.18, easeOutCubic);
      t += 0.18;
    }
    // path fades to gray
    yield* tupleParts[2].opacity(0.35, 0.6, easeInCubic);
    t += 0.6;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;

    // same vs different origin examples
    yield* sameChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* diffChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(
      sameChip().stroke(C.mint, 0.2),
      diffChip().stroke(C.coral, 0.2),
      cameraTravel(stage(), "pull", 0.9),
    );
    t += 0.9;
    yield* waitFor(Math.max(0.02, budget - t));
  })());
});
