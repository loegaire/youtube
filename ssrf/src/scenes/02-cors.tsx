// Scene 02 — CORS: the two-tab trap, the controlled exception, quiz #1.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via the `t` ledger.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  HttpCard,
  MONO,
  OptionRow,
  Packet,
  Person,
  QuizTimer,
  SiteChip,
  SopWall,
  TabbedBrowser,
  cameraTravel,
  typeText,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "3": 41.62, "4": 34.86, "5": 35.66 };

const CAPS: Record<string, string> = {
  "3": "You're logged into mybank.com in one tab. In another, free-prizes.evil runs JavaScript that fetch()es your bank API — with your cookie attached. The bank answers… but the Same-Origin Policy slams down and blocks the attacker from reading the response.",
  "4": "Modern apps need to talk across origins. SOP is the wall — CORS is the permission slip the server hands the browser to poke a safe, controlled hole through it.",
  "5": "Quick check: shop.com/cart calls shop.com:8443. Does CORS apply? Time's up — the answer is C. A different port is a different origin, and for simple requests the server still receives them; SOP only blocks JavaScript from reading the response.",
};

function CodeEditor({ w = 900, ...rest }: { w?: number } & Record<string, any>) {
  const l1 = createRef<Txt>();
  const l2 = createRef<Txt>();
  const l3 = createRef<Txt>();
  return (
    <Rect {...rest} width={w} height={230} fill={C.canvas} stroke={C.rule} lineWidth={2} clip>
      <Rect width={w} height={40} y={-95} fill={C.raised}>
        <Txt text={`${FA.fileCode}  evil-page.js`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-w / 2 + 16} offsetX={-1} />
      </Rect>
      <Node y={-24}>
        <Txt ref={l1} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={23} x={-w / 2 + 20} offsetX={-1} />
      </Node>
      <Node y={16}>
        <Txt ref={l2} text="" fill={C.amber} fontFamily={MONO} fontSize={23} x={-w / 2 + 44} offsetX={-1} />
      </Node>
      <Node y={56}>
        <Txt ref={l3} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={23} x={-w / 2 + 20} offsetX={-1} />
      </Node>
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="CROSS-ORIGIN" index="02" />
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

  // --- shot 3: the two-tab trap ----------------------------------------------
  const trap = createRef<Node>();
  const browser = createRef<TabbedBrowser>();
  const editor = createRef<Rect>();
  const codeL1 = createRef<Txt>();
  const codeL2 = createRef<Txt>();
  const codeL3 = createRef<Txt>();
  const bank = createRef<Node>();
  const reqPacket = createRef<Node>();
  const respCard = createRef<HttpCard>();
  const respPacket = createRef<Node>();
  const shield = createRef<Node>();
  const shieldLabel = createRef<Txt>();
  const stolenChip = createRef<Rect>();

  stage().add(
    <Node ref={trap} opacity={0}>
      <TabbedBrowser
        ref={browser}
        y={-110}
        w={1240}
        h={620}
        active={0}
        url="https://free-prizes.evil"
        tabs={[
          { host: "mybank.com", icon: FA.lock, iconColor: C.mint },
          { host: "free-prizes.evil", icon: FA.skull, iconColor: C.coral },
        ]}
      />
      {/* code editor inside the evil tab */}
      <Rect ref={editor} width={940} height={230} x={-90} y={-60} opacity={0}>
        <Rect width={940} height={230} fill={C.canvas} stroke={C.coral} lineWidth={2} clip>
          <Rect width={940} height={40} y={-95} fill={C.raised}>
            <Txt text={`${FA.fileCode}  evil-page.js`} fill={C.coral} fontFamily={MONO} fontSize={19} x={-454} offsetX={-1} />
          </Rect>
          <Node y={-24}>
            <Txt ref={codeL1} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={22} x={-450} offsetX={-1} />
          </Node>
          <Node y={16}>
            <Txt ref={codeL2} text="" fill={C.amber} fontFamily={MONO} fontSize={22} x={-426} offsetX={-1} />
          </Node>
          <Node y={56}>
            <Txt ref={codeL3} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={22} x={-450} offsetX={-1} />
          </Node>
        </Rect>
      </Rect>
      {/* the bank, out in the world */}
      <SiteChip ref={bank} host="mybank.com" icon={FA.server} x={820} y={-330} w={420} />
      <Packet ref={reqPacket} label="fetch /api/account-balance" sub="Cookie: session=***" color={C.coral} w={520} x={620} y={-160} opacity={0} />
      <HttpCard
        ref={respCard}
        title="RESPONSE — mybank.com"
        titleColor={C.mint}
        lines={[
          ["Status:", "200 OK", C.mint],
          ["Body:", '{ "balance": "$42,500" }', C.ink],
        ]}
        w={560}
        x={-640}
        y={275}
        opacity={0}
      />
      <Packet ref={respPacket} label="200 OK · balance JSON" color={C.mint} w={440} x={0} y={275} opacity={0} />
      {/* SOP shield slams down in front of the evil tab */}
      <Node ref={shield} x={-260} y={40} opacity={0}>
        <Rect width={330} height={330} fill={C.panel} stroke={C.mint} lineWidth={4}>
          <Txt text={FA.shieldHalved} fill={C.mint} fontFamily={MONO} fontSize={92} y={-30} />
          <Txt ref={shieldLabel} text="SOP" fill={C.mint} fontFamily={MONO} fontSize={44} fontWeight={800} letterSpacing={8} y={86} />
        </Rect>
      </Node>
      <Rect ref={stolenChip} width={560} height={56} x={180} y={225} fill={C.panel} stroke={C.coral} lineWidth={2} layout alignItems="center" gap={14} opacity={0}>
        <Txt text={FA.ban} fill={C.coral} fontFamily={MONO} fontSize={22} />
        <Txt text="JS CANNOT READ THE RESPONSE" fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} letterSpacing={1} />
      </Rect>
    </Node>,
  );

  // @shot 3 — two-tab trap
  yield* shot("3", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["3"] - 0.6;

    // set: browser + evil tab activates, code types itself
    yield* all(trap().opacity(1, 0.5, easeOutCubic), cameraTravel(stage(), "push", 0.9));
    t += 0.9;
    browser().setActive(1);
    browser().setUrl("https://free-prizes.evil/prizes");
    yield* waitFor(0.4);
    t += 0.4;
    yield* editor().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* typeText(codeL1(), 'fetch("https://mybank.com/api/account-balance", {', 46);
    t += 47 / 46;
    yield* typeText(codeL2(), 'credentials: "include"', 46);
    t += 22 / 46;
    yield* typeText(codeL3(), "}).then(res => res.json()).then(stealData);", 46);
    t += 43 / 46;

    // red packet — cookie rides along — bank actually answers
    yield* all(reqPacket().opacity(1, 0.25), reqPacket().x(560, 1.3, easeInOutCubic));
    t += 1.3;
    yield* all(respCard().opacity(1, 0.45, easeOutCubic), respCard().y(300, 0.45, easeOutCubic));
    t += 0.45;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;

    // response flies back toward the evil tab…
    yield* all(respPacket().opacity(1, 0.2), respPacket().x(-470, 1.2, easeInOutCubic));
    t += 1.2;

    // …and the SOP shield slams down, vaporizing the data
    yield* all(
      shield().opacity(1, 0.18, easeInCubic),
      shield().scale(1.35, 0.18, easeInCubic),
      respPacket().opacity(0, 0.3),
    );
    t += 0.3;
    yield* all(shield().scale(1, 0.3, easeOutBack));
    t += 0.3;
    yield* stolenChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;

    // ambient: shield breathes, response card glows
    let idle = budget - t;
    while (idle > 1.0) {
      yield* all(shield().scale(1.03, 0.5, easeInOutCubic), shieldLabel().scale(1.06, 0.5, easeInOutCubic));
      yield* all(shield().scale(1, 0.5, easeInOutCubic), shieldLabel().scale(1, 0.5, easeInOutCubic));
      idle -= 1.0;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 4: CORS — the controlled exception --------------------------------
  const slip = createRef<Node>();
  const wall = createRef<SopWall>();
  const appChip = createRef<Node>();
  const apiChip = createRef<Node>();
  const corsReq = createRef<Node>();
  const corsResp = createRef<HttpCard>();
  const inspector = createRef<Node>();
  const nod = createRef<Node>();
  const jsonChip = createRef<Node>();

  stage().add(
    <Node ref={slip} opacity={0}>
      <SopWall ref={wall} y={-40} h={560} />
      <SiteChip ref={appChip} host="app.company.com" icon={FA.laptop} x={-640} y={-395} w={470} />
      <SiteChip ref={apiChip} host="api.company.com" icon={FA.server} iconColor={C.amber} x={640} y={-395} w={470} />
      <Packet ref={corsReq} label="GET /orders" sub="Origin: app.company.com" color={C.mint} w={470} x={-560} y={-120} opacity={0} />
      <HttpCard
        ref={corsResp}
        title="RESPONSE — api.company.com"
        titleColor={C.mint}
        lines={[
          ["Status:", "200 OK", C.mint],
          ["A-C-Allow-Origin:", "app.company.com", C.amber],
        ]}
        w={720}
        x={380}
        y={40}
        opacity={0}
      />
      {/* bouncer inspecting the permission slip */}
      <Node ref={inspector} x={-320} y={140} scale={0.9} opacity={0}>
        <Person name="BOUNCER" color={C.mint} scale={0.8} />
        <Node ref={nod} y={-160}>
          <Rect width={250} height={52} fill={C.panel} stroke={C.mint} lineWidth={2} layout alignItems="center" gap={12}>
            <Txt text={FA.clipboardCheck} fill={C.mint} fontFamily={MONO} fontSize={22} />
            <Txt text="STAMP VERIFIED" fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} />
          </Rect>
        </Node>
      </Node>
      <Packet ref={jsonChip} label="JSON → JavaScript" color={C.mintSoft} w={380} x={-320} y={280} opacity={0} />
    </Node>,
  );

  // @shot 4 — permission slip through the wall
  yield* shot("4", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["4"] - 0.6;

    // clear the two-tab trap set
    trap().opacity(0);
    yield* all(slip().opacity(1, 0.5, easeOutCubic), cameraTravel(stage(), "push", 0.8));
    t += 0.8;
    yield* wall().open(1.1);
    t += 1.1;
    yield* all(appChip().opacity(1, 0.35), apiChip().opacity(1, 0.35));
    t += 0.35;

    // request pokes through the window
    yield* all(corsReq().opacity(1, 0.25), corsReq().x(240, 1.1, easeInOutCubic));
    t += 1.1;
    // server answers with the permission slip
    yield* all(corsResp().opacity(1, 0.45, easeOutCubic), corsResp().y(30, 0.45, easeOutCubic));
    t += 0.45;
    // bouncer inspects and nods
    yield* inspector().opacity(1, 0.35);
    t += 0.35;
    yield* nod().rotation(8, 0.25, easeInOutCubic);
    t += 0.25;
    yield* nod().rotation(-5, 0.25, easeInOutCubic);
    t += 0.25;
    yield* nod().rotation(0, 0.2, easeInOutCubic);
    t += 0.2;
    // JSON passes to JavaScript
    yield* all(jsonChip().opacity(1, 0.3), jsonChip().x(60, 0.9, easeInOutCubic));
    t += 0.9;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;

    let idle = budget - t;
    while (idle > 1.0) {
      yield* all(jsonChip().y(274, 0.5, easeInOutCubic), corsResp().scale(1.015, 0.5, easeInOutCubic));
      yield* all(jsonChip().y(280, 0.5, easeInOutCubic), corsResp().scale(1, 0.5, easeInOutCubic));
      idle -= 1.0;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 5: quiz #1 ---------------------------------------------------------
  const quiz = createRef<Node>();
  const dim = createRef<Rect>();
  const timer = createRef<QuizTimer>();
  const qChip = createRef<Rect>();
  const optA = createRef<OptionRow>();
  const optB = createRef<OptionRow>();
  const optC = createRef<OptionRow>();
  const csrfChip = createRef<Rect>();

  stage().add(
    <Node ref={quiz} opacity={0}>
      <Rect ref={dim} width={1920} height={1080} fill={C.canvas} opacity={0.6} />
      <Rect ref={qChip} width={1240} height={130} y={-320} fill={C.panel} stroke={C.amber} lineWidth={3}>
        <Txt text={`${FA.circleQuestion}  QUICK CHECK #1`} fill={C.amber} fontFamily={MONO} fontSize={26} fontWeight={700} x={-480} offsetX={-1} y={-38} />
        <Txt text="shop.com/cart  →  fetch https://shop.com:8443/api/pay" fill={C.ink} fontFamily={MONO} fontSize={27} y={22} />
      </Rect>
      <Node x={700} y={-140}>
        <QuizTimer ref={timer} />
      </Node>
      <Node y={-40}>
        <OptionRow ref={optA} letter="A" text="No CORS needed — same domain." w={1040} x={-160} />
      </Node>
      <Node y={60}>
        <OptionRow ref={optB} letter="B" text="CORS applies; SOP blocks the request before it leaves the browser." w={1040} x={-160} />
      </Node>
      <Node y={160}>
        <OptionRow ref={optC} letter="C" text="CORS applies; the server still receives it, but JS can't read the response." w={1040} x={-160} />
      </Node>
      <Rect ref={csrfChip} width={720} height={54} x={-160} y={280} fill={C.panel} stroke={C.mint} lineWidth={2} layout alignItems="center" gap={14} opacity={0}>
        <Txt text={FA.triangleExclamation} fill={C.amber} fontFamily={MONO} fontSize={22} />
        <Txt text="CORS IS NOT A CSRF DEFENSE" fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} letterSpacing={1} />
      </Rect>
    </Node>,
  );

  // @shot 5 — quiz #1
  yield* shot("5", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["5"] - 0.6;

    // clear the permission-slip set
    slip().opacity(0);
    yield* quiz().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(qChip().scale(1.06, 0.4, easeOutBack), qChip().scale(1, 0.2, easeOutCubic));
    t += 0.4;
    yield* optA().reveal(0.35);
    t += 0.35;
    yield* optB().reveal(0.35);
    t += 0.35;
    yield* optC().reveal(0.35);
    t += 0.35;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;

    // radial countdown — visible tick capped at 6s, the rest is hold time
    const remain = budget - t - 2.2;
    const countdown = Math.max(3, Math.round(remain));
    const tRun = Math.min(6, countdown);
    yield* timer().run(tRun);
    t += tRun;
    yield* waitFor(Math.max(0.02, countdown - tRun));
    t += countdown - tRun;

    // time's up — C is the answer
    yield* all(optB().pick(false, "requests still reach the server"), optB().body().stroke(C.coral, 0.3));
    t += 0.55;
    yield* optC().pick(true, "DIFFERENT PORT = DIFFERENT ORIGIN");
    t += 0.55;
    yield* csrfChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;
    yield* waitFor(Math.max(0.02, budget - t));
  })());
});
