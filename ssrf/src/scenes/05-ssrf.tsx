// Scene 05 — SSRF: leaving the browser, the avatar importer cloud heist,
// blind SSRF + bypass tricks.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via the `t` ledger.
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
  C,
  FA,
  FirewallRing,
  HttpCard,
  ImporterUI,
  KeyCard,
  LockedBox,
  MONO,
  Packet,
  PortRow,
  SiteChip,
  Stamp,
  TabbedBrowser,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "9": 27.86, "10": 62.16, "11": 25.62 };

const CAPS: Record<string, string> = {
  "9": "Everything so far only works because the browser enforces it. Now forget the browser — servers have no Same-Origin Policy and they live inside your private network, behind the firewall. That's SSRF: Server-Side Request Forgery.",
  "10": "Acme adds 'paste an image URL, we fetch it.' The attacker submits the cloud metadata IP instead — the server fetches temporary IAM credentials and hands them straight back. This is the 2019 Capital One breach pattern: 100M+ records.",
  "11": "Even with no response body, blind SSRF maps internal ports via response times. Other schemes read local files. And filters? 127.0.0.1 in decimal is 2130706433 — or a 302 redirect walks straight past the check.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="SERVER SIDE" index="05" />
      <Node ref={stage} />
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

  // --- shot 9: leaving the browser behind --------------------------------------
  const world = createRef<Node>();
  const hereChip = createRef<Node>();
  const webNodes = createRef<Node>();
  const ring = createRef<Node>();
  const vpc = createRef<Node>();
  const ssrfTitle = createRef<Txt>();
  const vpcLabel = createRef<Txt>();
  const boxWeb = createRef<Node>();
  const boxAdmin = createRef<Node>();
  const boxMeta = createRef<Node>();

  stage().add(
    <Node ref={world} opacity={0}>
      <SiteChip ref={hereChip} host="mybank.com — the browser world" icon={FA.laptop} y={-260} w={620} />
      {/* public internet */}
      <Node ref={webNodes} opacity={0}>
        <Txt text={FA.globe} fill={C.mintSoft} fontFamily={MONO} fontSize={64} x={-620} y={-60} />
        <Txt text="PUBLIC INTERNET" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={3} x={-620} y={10} />
        <Circle width={16} height={16} x={-350} y={-40} fill={C.mintSoft} />
        <Circle width={16} height={16} x={-260} y={30} fill={C.mintSoft} />
        <Circle width={16} height={16} x={-440} y={60} fill={C.mintSoft} />
        <Line points={[[-560, -50], [-350, -40], [-260, 30]]} stroke={C.rule} lineWidth={2} lineDash={[10, 8]} />
        <Line points={[[-560, -50], [-440, 60]]} stroke={C.rule} lineWidth={2} lineDash={[10, 8]} />
      </Node>
      <Node ref={ring} x={-60} y={-40} scale={0.9} opacity={0}>
        <FirewallRing />
      </Node>
      {/* the VPC */}
      <Node ref={vpc} x={520} y={-30} opacity={0}>
        <Rect width={780} height={600} fill={C.panel} stroke={C.mint} lineWidth={2.5} lineDash={[16, 10]} clip>
          <Rect ref={vpcLabel} width={780} height={52} y={-274} fill={C.raised}>
            <Txt text={`${FA.city}  PRIVATE VPC · 10.0.0.0/16`} fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} x={-368} offsetX={-1} />
          </Rect>
        </Rect>
        <Node ref={boxWeb} x={-180} y={-140} opacity={0}>
          <LockedBox label="Web App Server" sub="fetches URLs on demand" icon={FA.server} accent={C.mint} w={360} h={130} />
        </Node>
        <Node ref={boxAdmin} x={-180} y={20} opacity={0}>
          <LockedBox label="Internal Admin Panel" sub="127.0.0.1:8080" icon={FA.userShield} accent={C.amber} w={360} h={130} />
        </Node>
        <Node ref={boxMeta} x={-180} y={180} opacity={0}>
          <LockedBox label="Cloud Metadata" sub="169.254.169.254" icon={FA.cloud} accent={C.amber} w={360} h={130} />
        </Node>
      </Node>
      <Txt
        ref={ssrfTitle}
        text="SSRF"
        fill={C.coral}
        fontFamily={MONO}
        fontSize={96}
        fontWeight={800}
        letterSpacing={14}
        x={-620}
        y={260}
        opacity={0}
      />
    </Node>,
  );

  // @shot 9 — leave the browser
  yield* shot("9", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["9"] - 0.6;

    // start inside the cozy browser world…
    yield* world().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* all(hereChip().scale(1.08, 0.5, easeOutBack), hereChip().scale(1, 0.25, easeOutCubic));
    t += 0.5;

    // …zoom out across the public internet
    yield* cameraTravel(stage(), "pull", 1.2);
    t += 1.2;
    yield* webNodes().opacity(1, 0.5, easeOutCubic);
    t += 0.5;

    // pass through the firewall ring
    yield* ring().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(ring().x(120, 1.0, easeInOutCubic), ring().scale(0.7, 1.0, easeInOutCubic));
    t += 1.0;
    yield* ring().opacity(0.35, 0.4, easeInCubic);
    t += 0.4;

    // land inside the VPC
    yield* all(vpc().opacity(1, 0.6, easeOutCubic), vpc().x(500, 0.8, easeOutCubic));
    t += 0.8;
    yield* vpc().x(520, 0.3, easeOutCubic);
    t += 0.3;
    for (const [box, dly] of [[boxWeb, 0], [boxAdmin, 0.3], [boxMeta, 0.6]] as const) {
      yield* all(box().opacity(1, 0.4, easeOutCubic), box().y(box().y() + 26, 0.4, easeOutCubic));
      t += 0.4;
    }
    // name the beast
    yield* all(
      ssrfTitle().opacity(1, 0.5, easeOutCubic),
      ssrfTitle().scale(1.2, 0.5, easeOutBack),
    );
    t += 0.5;
    yield* all(ssrfTitle().scale(1, 0.25), hereChip().opacity(0.4, 0.25));
    t += 0.25;
    yield* cameraTravel(stage(), "push", 0.9);
    t += 0.9;

    // ambient: locked boxes rattle
    let idle = budget - t;
    while (idle > 1.4) {
      yield* all(boxMeta().rotation(0.8, 0.7, easeInOutCubic), boxAdmin().rotation(-0.6, 0.7, easeInOutCubic));
      yield* all(boxMeta().rotation(0, 0.7, easeInOutCubic), boxAdmin().rotation(0, 0.7, easeInOutCubic));
      idle -= 1.4;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 10: the avatar importer & the cloud heist ---------------------------
  const heist = createRef<Node>();
  const importer = createRef<ImporterUI>();
  const proxyCard = createRef<HttpCard>();
  const vpcMini = createRef<Node>();
  const receptionist = createRef<Node>();
  const metaBox = createRef<Node>();
  const keys = createRef<KeyCard>();
  const keyPacket = createRef<Node>();
  const attacker = createRef<Node>();
  const breach = createRef<Node>();
  const breachChip = createRef<Rect>();
  const okChip = createRef<Rect>();

  stage().add(
    <Node ref={heist} opacity={0}>
      <ImporterUI ref={importer} x={-520} y={-300} w={820} />
      <HttpCard
        ref={proxyCard}
        title="INTERCEPTED REQUEST"
        titleColor={C.coral}
        lines={[
          ["POST", "/api/fetch-avatar", C.ink],
          ["Host:", "app.acme.com", C.mintSoft],
          ["Body:", '{ "url": "…" }', C.mintSoft],
        ]}
        w={820}
        x={-560}
        y={90}
      />
      {/* mini VPC on the right */}
      <Node ref={vpcMini} x={520} y={-60} opacity={0}>
        <Rect width={700} height={560} fill={C.panel} stroke={C.mint} lineWidth={2.5} lineDash={[16, 10]} clip>
          <Rect width={700} height={46} y={-257} fill={C.raised}>
            <Txt text={`${FA.city}  VPC 10.0.0.0/16`} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={700} x={-330} offsetX={-1} />
          </Rect>
        </Rect>
        <Node ref={receptionist} x={-160} y={-120} scale={0.85}>
          <Rect width={280} height={92} fill={C.canvas} stroke={C.mint} lineWidth={2.5}>
            <Txt text={`${FA.server}  WEB APP`} fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} />
          </Rect>
        </Node>
        <Node ref={metaBox} x={40} y={140} opacity={0}>
          <LockedBox label="Metadata 169.254.169.254" icon={FA.cloud} accent={C.amber} w={480} h={110} />
        </Node>
        <Txt text="firewall: blocks INBOUND only" fill={C.muted} fontFamily={MONO} fontSize={18} y={230} x={-160} />
      </Node>
      {/* key packet + attacker terminal */}
      <Packet ref={keyPacket} label="AKIA… temporary keys" color={C.coral} w={430} x={520} y={40} opacity={0} />
      <Node ref={attacker} x={520} y={330} opacity={0}>
        <Rect width={560} height={110} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt text={`${FA.terminal}  attacker@evil — response body`} fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} x={-250} offsetX={-1} y={-20} />
          <Txt text='{ "AccessKeyId": "AKIA…", "Secret": "…" }' fill={C.amber} fontFamily={MONO} fontSize={17} y={24} />
        </Rect>
      </Node>
      <KeyCard ref={keys} x={520} y={-260} opacity={0} />
      <Stamp ref={breach} text="CAPITAL ONE · 2019" color={C.coral} w={560} x={-560} y={240} opacity={0} />
      <Rect ref={breachChip} width={560} height={54} x={-560} y={330} fill={C.panel} stroke={C.coral} lineWidth={2} layout alignItems="center" gap={14} opacity={0}>
        <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={22} />
        <Txt text="100,000,000+ RECORDS EXPOSED" fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Rect>
      <Rect ref={okChip} width={420} height={50} x={-520} y={-60} fill={C.canvas} stroke={C.mint} lineWidth={2} layout alignItems="center" gap={12} opacity={0}>
        <Txt text={FA.image} fill={C.mint} fontFamily={MONO} fontSize={20} />
        <Txt text="cat.png imported ✓" fill={C.mint} fontFamily={MONO} fontSize={19} />
      </Rect>
    </Node>,
  );

  // @shot 10 — cloud heist
  yield* shot("10", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["10"] - 0.6;

    // clear the leaving-the-browser set
    world().opacity(0);
    // the harmless feature
    yield* heist().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    importer().urlText().text("https://cdn.photos.com/cat.png");
    yield* importer().caret().opacity(1, 0.2);
    t += 0.2;
    yield* okChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    importer().status().text("✓ avatar set");
    importer().status().fill(C.mint, 0);
    yield* cameraTravel(stage(), "track-right", 0.9);
    t += 0.9;

    // the intercepted request — URL value flips to the metadata IP
    proxyCard().setValue(2, '{ "url": "http://169.254.169.254/…" }', C.coral);
    yield* all(proxyCard().scale(1.03, 0.35, easeOutBack), proxyCard().scale(1, 0.2, easeOutCubic));
    t += 0.35;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;

    // inside the VPC: the obedient server walks to the metadata service
    yield* vpcMini().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* all(receptionist().x(80, 1.2, easeInOutCubic), cameraTravel(stage(), "track-right", 1.2));
    t += 1.2;
    yield* metaBox().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // keys get grabbed
    yield* all(keys().opacity(1, 0.4, easeOutCubic), keys().y(-270, 0.4, easeOutCubic));
    t += 0.4;
    // …and piped straight back to the attacker
    yield* keyPacket().opacity(1, 0.25);
    t += 0.25;
    yield* all(keyPacket().y(300, 1.1, easeInOutCubic), cameraTravel(stage(), "pull", 1.1));
    t += 1.1;
    yield* attacker().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* keyPacket().opacity(0, 0.2);
    t += 0.2;
    yield* keys().opacity(0, 0.3);
    t += 0.3;

    // the real-world weight
    yield* all(
      breach().opacity(1, 0.3, easeInCubic),
      breach().scale(1.5, 0.3, easeInCubic),
      cameraTravel(stage(), "track-left", 0.9),
    );
    t += 0.9;
    yield* breach().scale(1, 0.25, easeOutBack);
    t += 0.25;
    yield* breachChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;

    // ambient: attacker terminal glows, metadata box pulses
    let idle = budget - t;
    while (idle > 1.4) {
      yield* all(attacker().scale(1.015, 0.7, easeInOutCubic), metaBox().scale(1.01, 0.7, easeInOutCubic));
      yield* all(attacker().scale(1, 0.7, easeInOutCubic), metaBox().scale(1, 0.7, easeInOutCubic));
      idle -= 1.4;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 11: blind SSRF & bypass tricks --------------------------------------
  const blind = createRef<Node>();
  const card1 = createRef<Node>();
  const card2 = createRef<Node>();
  const card3 = createRef<Node>();
  const portOpen = createRef<Rect>();
  const stopwatch = createRef<Rect>();
  const fileUrl = createRef<Txt>();
  const decIp = createRef<Txt>();
  const origIp = createRef<Txt>();
  const redirArrow = createRef<Line>();

  stage().add(
    <Node ref={blind} opacity={0}>
      {/* card 1 — blind SSRF port scan */}
      <Node ref={card1} x={0} y={-300} opacity={0}>
        <Rect width={1560} height={190} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
          <Txt text={`${FA.stopwatch}  BLIND SSRF — 200 OK, NO BODY`} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} x={-740} offsetX={-1} y={-66} />
          <Txt text="server fetches http://internal-db:6379" fill={C.mintSoft} fontFamily={MONO} fontSize={21} x={-740} offsetX={-1} y={-10} />
        </Rect>
        <Rect ref={portOpen} width={360} height={46} x={420} y={-40} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" gap={12}>
          <Txt text="port 6379" fill={C.coral} fontFamily={MONO} fontSize={20} />
          <Txt text="OPEN — fast reply" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
        </Rect>
        <Rect ref={stopwatch} width={360} height={46} x={420} y={20} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" gap={12}>
          <Txt text="port 9999" fill={C.muted} fontFamily={MONO} fontSize={20} />
          <Txt text="timeout — timing leak" fill={C.muted} fontFamily={MONO} fontSize={18} />
        </Rect>
      </Node>
      {/* card 2 — scheme abuse */}
      <Node ref={card2} y={-60} opacity={0}>
        <Rect width={1560} height={170} fill={C.panel} stroke={C.amber} lineWidth={2.5} clip>
          <Txt text={`${FA.file}  SCHEME ABUSE`} fill={C.amber} fontFamily={MONO} fontSize={24} fontWeight={700} x={-740} offsetX={-1} y={-56} />
          <Txt ref={fileUrl} text="https://cdn.photos.com/cat.png" fill={C.mintSoft} fontFamily={MONO} fontSize={24} x={-740} offsetX={-1} y={12} />
        </Rect>
      </Node>
      {/* card 3 — filter bypasses */}
      <Node ref={card3} y={190} opacity={0}>
        <Rect width={1560} height={200} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
          <Txt text={`${FA.shuffle}  FILTER BYPASSES`} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} x={-740} offsetX={-1} y={-70} />
          <Txt ref={origIp} text="127.0.0.1" fill={C.mintSoft} fontFamily={MONO} fontSize={24} x={-640} offsetX={-1} y={-12} />
          <Txt text="→" fill={C.muted} fontFamily={MONO} fontSize={24} x={-480} y={-12} />
          <Txt ref={decIp} text="2130706433" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} x={-440} offsetX={-1} y={-12} />
          <Txt text="same IP, decimal form" fill={C.muted} fontFamily={MONO} fontSize={19} x={-440} offsetX={-1} y={30} />
          <Line ref={redirArrow} points={[[300, -12], [700, -12]]} stroke={C.coral} lineWidth={4} endArrow arrowSize={18} />
          <Txt text="evil.com/pic.png —302→ 169.254.169.254" fill={C.coral} fontFamily={MONO} fontSize={20} x={310} y={26} />
        </Rect>
      </Node>
    </Node>,
  );

  // @shot 11 — rapid-fire cards
  yield* shot("11", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["11"] - 0.6;

    yield* blind().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;

    // card 1: blind scan + timing
    yield* all(card1().opacity(1, 0.4, easeOutCubic), card1().y(-314, 0.4, easeOutCubic));
    t += 0.4;
    yield* portOpen().stroke(C.coral, 0.25);
    t += 0.25;
    yield* all(stopwatch().y(26, 0.4, easeOutCubic), stopwatch().y(20, 0.2, easeOutCubic));
    t += 0.4;

    // card 2: https → file scheme
    yield* card2().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* fileUrl().text("file:///etc/passwd", 0.6, linear);
    t += 0.6;
    yield* fileUrl().fill(C.coral, 0.25);
    t += 0.25;

    // card 3: decimal morph + redirect bend
    yield* card3().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(origIp().opacity(0.35, 0.3), decIp().scale(1.2, 0.3, easeOutBack));
    t += 0.3;
    yield* decIp().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* redirArrow().end(1, 0.6, easeInOutCubic);
    t += 0.6;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;

    let idle = budget - t;
    while (idle > 1.4) {
      yield* all(card1().y(-306, 0.7, easeInOutCubic), card2().y(-66, 0.7, easeInOutCubic), card3().y(196, 0.7, easeInOutCubic));
      yield* all(card1().y(-314, 0.7, easeInOutCubic), card2().y(-60, 0.7, easeInOutCubic), card3().y(190, 0.7, easeInOutCubic));
      idle -= 1.4;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());
});
