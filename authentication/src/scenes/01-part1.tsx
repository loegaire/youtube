// Scene 01 — PART 1. Cold open (2FA gate skipped by URL editing), the
// real-world blast radius (Yahoo Voices 2012 -> credential stuffing ->
// 23andMe 2023), the recurring Auth Journey built on the top rail, and the
// three pressure vectors (rates, reuse, side doors).
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// the wrapper adds two 0.3 s caption fades, so scene duration === sum(D).
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  sequence,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  AuthJourney,
  Backdrop,
  Browser,
  C,
  CaptionRail,
  Chip,
  FA,
  MONO,
  ShotRunner,
  TimingBar,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 28.733333333333334, "1": 46.233333333333334, "2": 25.533333333333335, "3": 34.9 };

const CAPS: Record<string, string> = {
  "0": "Watch this two-step login. Someone submits a leaked username and password, and the app stops at /login2, asking for a 4-digit verification code they don't have. Instead of guessing the code, they click the address bar, type /my-account, and press enter. The dashboard opens immediately. No code cracked, no cipher broken — just an authentication check wired to the wrong stage.",
  "1": "Broken authentication scales fast because human passwords travel across sites. In July 2012, attackers breached Yahoo Voices and dumped over 453,000 credentials stored completely unhashed in plain text, exposing reused passwords across Gmail, Hotmail, and AOL. Attackers feed dumps like that into credential stuffing — automated bots replaying leaked pairs across the web. In 2023, credential stuffing unlocked roughly 14,000 23andMe accounts lacking enforced two-factor checks, exposing ancestry and personal records for 6.9 million connected users.",
  "2": "Authentication is the act of proving you are who you claim to be, right before authorization decides what you're allowed to touch. Nearly every web login follows the same four-stage Auth Journey: a user submits the login form, the server validates credentials, the server issues a session token, and future requests present that session to reach a protected action.",
  "3": "Across PortSwigger's 14 authentication labs, password login fails for three structural reasons. First, rates: humans pick memorable passwords, while scripts test thousands of requests per second. Second, reuse: one breach elsewhere hands attackers working keys here. Third, side doors: password resets, multi-factor prompts, remember-me cookies, and email-change forms all issue or reroute sessions — so one weak side flow bypasses the strongest password.",
};

/** Small travelling credential token. */
function tokenNode(label: string, color: string) {
  return (
    <Rect width={104} height={30} fill={C.canvas} stroke={color} lineWidth={2}>
      <Txt text={label} fill={color} fontFamily={MONO} fontSize={15} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="COLD OPEN · 2FA BYPASS" index="01" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ======================= shot 0: the skipped second gate =================
  const w0 = createRef<Node>();
  const br = createRef<Browser>();
  const form = createRef<Node>();
  const mfa = createRef<Node>();
  const dash = createRef<Node>();
  const cursor = createRef<Line>();
  const mfaRing = createRef<Rect>();
  const flash0 = createRef<Rect>();
  const c0 = createRef<Node>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <Browser ref={br} url={"https://lab.example/login"} w={1240} h={640} y={-30} />
      <Node ref={cursor} opacity={0}>
        <Line
          points={[
            [0, 0],
            [0, 30],
            [8, 23],
            [13, 34],
            [19, 31],
            [14, 20],
            [23, 20],
          ]}
          closed
          fill={C.ink}
          lineWidth={2}
          stroke={C.canvas}
        />
      </Node>
      <Node ref={c0} y={-438} opacity={0}>
        <Chip
          text={`${FA.triangleExclamation}  a full session was minted before step two ran`}
          color={C.coral}
          size={21}
        />
      </Node>
      <Rect ref={flash0} width={1920} height={1080} fill={C.ink} opacity={0} />
    </Node>,
  );

  // viewport content lives inside the browser's clipped viewport
  br().viewport().add(
    <Node x={0} y={0}>
      <Node ref={form} x={0} y={-10}>
        <Txt text={`${FA.userShield}  SIGN IN`} fill={C.mint} fontFamily={MONO} fontSize={30} y={-206} letterSpacing={3} />
        <Txt text="username" fill={C.dim} fontFamily={MONO} fontSize={16} x={-300} y={-124} offsetX={-1} letterSpacing={1} />
        <Rect width={620} height={54} y={-92} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text="carlos" fill={C.cred} fontFamily={MONO} fontSize={24} x={-290} offsetX={-1} />
        </Rect>
        <Txt text="password" fill={C.dim} fontFamily={MONO} fontSize={16} x={-300} y={-32} offsetX={-1} letterSpacing={1} />
        <Rect width={620} height={54} y={0} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text="••••••••••" fill={C.cred} fontFamily={MONO} fontSize={26} x={-290} offsetX={-1} />
        </Rect>
        <Rect width={620} height={58} y={104} fill={C.raised} stroke={C.mint} lineWidth={2.5}>
          <Txt text="SIGN IN" fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={4} />
        </Rect>
        <Txt text="leaked pair from a breach dump" fill={C.dim} fontFamily={MONO} fontSize={17} y={176} />
      </Node>

      <Node ref={mfa} x={0} y={-10} opacity={0}>
        <Txt text={`${FA.shieldHalved}  STEP 2 — VERIFY`} fill={C.amber} fontFamily={MONO} fontSize={28} y={-206} letterSpacing={3} />
        <Txt text="Enter your 4-digit security code" fill={C.ink} fontFamily={MONO} fontSize={30} y={-104} />
        {[-180, -60, 60, 180].map((x) => (
          <Rect key={String(x)} x={x} y={-6} width={84} height={96} fill={C.canvas} stroke={C.rule} lineWidth={2.5}>
            <Txt text="" fill={C.ink} fontFamily={MONO} fontSize={40} />
          </Rect>
        ))}
        <Rect ref={mfaRing} width={500} height={150} y={-6} fill={"#00000000"} stroke={C.coral} lineWidth={3} opacity={0} />
        <Rect width={620} height={58} y={128} fill={C.raised} stroke={C.rule} lineWidth={2.5}>
          <Txt text="VERIFY" fill={C.dim} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={4} />
        </Rect>
        <Txt text="code lives on a device they don't control" fill={C.dim} fontFamily={MONO} fontSize={17} y={196} />
      </Node>

      <Node ref={dash} x={0} y={-10} opacity={0}>
        <Txt text={`${FA.circleCheck}  SIGNED IN AS: carlos`} fill={C.mint} fontFamily={MONO} fontSize={28} y={-200} letterSpacing={2} />
        {["MY ACCOUNT", "Order history", "API keys", "Change email"].map((t, i) => (
          <Rect key={String(i)} width={620} height={56} y={-116 + i * 70} fill={C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={t} fill={C.mintSoft} fontFamily={MONO} fontSize={22} x={-290} offsetX={-1} />
            <Txt text={FA.arrowRight} fill={C.dim} fontFamily={MONO} fontSize={18} x={280} />
          </Rect>
        ))}
      </Node>
    </Node>,
  );

  yield* shot("0", (function* (): ThreadGenerator {
    const budget = D["0"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w0().opacity(1, 0.45, easeOutCubic);
    // the leaked pair is already typed; a click submits it
    cursor().position([120, 84]);
    cursor().opacity(1);
    yield* waitFor(1.15);
    yield* all(cursor().position([240, 96], 0.32, easeInOutCubic), cursor().scale(0.85, 0.16));
    yield* cursor().scale(1, 0.16);
    mfaRing().opacity(0);
    yield* all(form().opacity(0, 0.22), mfa().opacity(1, 0.28));
    br().setUrl("https://lab.example/", "login2");
    // hold on the empty code box exactly as the direction asks
    yield* waitFor(1.5);
    // cursor climbs to the address bar and edits the URL directly
    yield* all(
      cursor().position([300, -318], 0.85, easeInOutCubic),
      cursor().scale(0.9, 0.2),
    );
    br().caret().opacity(1);
    br().setUrl("https://lab.example/", "");
    const target = "my-account";
    for (let i = 1; i <= target.length; i++) {
      br().setUrl("https://lab.example/", target.slice(0, i));
      yield* waitFor(0.085);
    }
    yield* waitFor(0.2);
    // hard cut on Enter
    yield* all(flash0().opacity(0.12, 0.08), flash0().opacity(0, 0.22));
    br().caret().opacity(0);
    cursor().opacity(0);
    br().setUrl("https://lab.example/", "my-account");
    yield* all(mfa().opacity(0, 0.2), dash().opacity(1, 0.3, easeOutCubic));
    yield* dash().y(-10, 0.4, easeOutBack);
    yield* c0().opacity(1, 0.35, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w0());

  // ==================== shot 1: real-world blast radius ====================
  const w1 = createRef<Node>();
  const yahoo = createRef<Node>();
  const andme = createRef<Node>();
  const chan = createRef<Line>();
  const stuffLabel = createRef<Node>();
  const bots = createRef<Node>();
  const n453 = createRef<Txt>();
  const n14 = createRef<Txt>();
  const n69 = createRef<Txt>();
  const tokensWrap = createRef<Node>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Node ref={yahoo} x={-556} y={-6}>
        <Rect width={560} height={376} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text="JULY 2012" fill={C.coral} fontFamily={MONO} fontSize={19} letterSpacing={4} y={-152} />
          <Txt text="YAHOO VOICES" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} y={-108} letterSpacing={2} />
          <Txt ref={n453} text="453,000+ credentials" fill={C.cred} fontFamily={MONO} fontSize={26} y={-52} />
          <Txt text="stored UNHASHED, in plain text" fill={C.coral} fontFamily={MONO} fontSize={20} y={-8} />
          <Rect width={480} height={2} y={26} fill={C.rule} />
          <Txt text="reused across" fill={C.dim} fontFamily={MONO} fontSize={17} y={54} />
          {["YAHOO", "GMAIL", "HOTMAIL", "AOL"].map((b, i) => (
            <Rect key={b} x={-186 + i * 124} y={104} width={112} height={40} fill={C.raised} stroke={C.rule} lineWidth={2}>
              <Txt text={b} fill={C.mintSoft} fontFamily={MONO} fontSize={16} />
            </Rect>
          ))}
        </Rect>
        {[-186, -62, 62, 186].map((x, i) => (
          <Line
            key={String(i)}
            points={[[x, 124], [x + 280 - i * 40, 176]]}
            stroke={C.rule}
            lineWidth={2}
            endArrow
            arrowSize={10}
          />
        ))}
      </Node>

      <Node ref={andme} x={556} y={-6}>
        <Rect width={560} height={376} fill={C.panel} stroke={C.amber} lineWidth={3}>
          <Txt text="2023" fill={C.amber} fontFamily={MONO} fontSize={19} letterSpacing={4} y={-152} />
          <Txt text="23ANDME" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} y={-108} letterSpacing={2} />
          <Txt ref={n14} text="~14,000 reused-password logins" fill={C.cred} fontFamily={MONO} fontSize={22} y={-52} />
          <Txt text="no enforced two-factor" fill={C.coral} fontFamily={MONO} fontSize={20} y={-10} />
          <Rect width={480} height={2} y={24} fill={C.rule} />
          <Txt text="personal + ancestry records" fill={C.dim} fontFamily={MONO} fontSize={17} y={52} />
          <Txt ref={n69} text="6.9 million users" fill={C.coral} fontFamily={MONO} fontSize={34} fontWeight={800} y={108} />
        </Rect>
      </Node>

      {/* centre channel: the stuffing bus */}
      <Line ref={chan} points={[[-268, 6], [268, 6]]} stroke={C.rule} lineWidth={4} endArrow arrowSize={18} />
      <Node ref={stuffLabel} y={-92} opacity={0}>
        <Chip text={`${FA.shuffle}  CREDENTIAL STUFFING`} color={C.coral} size={21} />
      </Node>
      <Txt text="automated password replay" fill={C.dim} fontFamily={MONO} fontSize={17} y={-52} opacity={0.9} />
      <Node ref={bots} y={58}>
        <Txt text={`${FA.users}  bots`} fill={C.muted} fontFamily={MONO} fontSize={20} />
      </Node>
      <Node ref={tokensWrap} y={0}>
        {[0, 1, 2].map((i) => (
          <Node key={String(i)} x={-260} y={-30 + i * 30} opacity={0}>
            {tokenNode("carlos:pw", C.cred)}
          </Node>
        ))}
      </Node>
    </Node>,
  );

  yield* shot("1", (function* (): ThreadGenerator {
    const budget = D["1"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w1().opacity(1, 0.5, easeOutCubic);
    yield* cameraTravel(stage(), "pull", 1.2);
    // stage 1: the dump
    yahoo().opacity(0);
    yahoo().position.x(-700);
    yield* all(yahoo().opacity(1, 0.4, easeOutCubic), yahoo().position.x(-556, 0.55, easeOutBack));
    yield* waitFor(1.1);
    yield* n453().scale(1.14, 0.22, easeOutBack);
    yield* n453().scale(1, 0.2, easeOutCubic);
    // stream of leaked pairs across the channel into the bots
    const stream = tokensWrap().children() as Node[];
    for (const t of stream) {
      t.opacity(0);
      t.position.x(-260);
    }
    yield* sequence(
      0.12,
      ...stream.map((t) =>
        all(t.opacity(1, 0.15), t.position.x(255, 1.15, easeInOutCubic), t.opacity(0, 0.35)),
      ),
    );
    yield* stuffLabel().opacity(1, 0.35, easeOutCubic);
    yield* bots().scale(1.12, 0.2, easeOutBack);
    yield* bots().scale(1, 0.18, easeOutCubic);
    // stage 2: 2023
    andme().opacity(0);
    andme().position.x(700);
    yield* all(andme().opacity(1, 0.4, easeOutCubic), andme().position.x(556, 0.55, easeOutBack));
    yield* waitFor(0.5);
    yield* n14().scale(1.1, 0.2, easeOutBack);
    yield* n14().scale(1, 0.18, easeOutCubic);
    // 14,000 multiplies outward into 6.9 million
    n69().opacity(0);
    n69().scale(0.62);
    yield* all(n69().opacity(1, 0.3, easeOutCubic), n69().scale(1, 0.45, easeOutBack));
    yield* cameraTravel(stage(), "push", 1.0);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w1());

  // ==================== shot 2: building the Auth Journey ==================
  const w2 = createRef<Node>();
  const aj2 = createRef<AuthJourney>();
  const reqPanel = createRef<Node>();
  const srvPanel = createRef<Node>();
  const reqLine = createRef<Txt>();
  const cookieLine = createRef<Txt>();
  const meLine = createRef<Txt>();
  const hashLine = createRef<Txt>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <AuthJourney ref={aj2} y={-286} />
      <Node ref={reqPanel} x={-470} y={110}>
        <Rect width={760} height={330} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={760} height={42} y={-144} fill={C.raised}>
            <Txt text={`${FA.laptop}  BROWSER  ->  POST /login`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-364} offsetX={-1} />
          </Rect>
          <Txt ref={reqLine} text="" fill={C.code} fontFamily={MONO} fontSize={20} x={-350} offsetX={-1} y={-92} />
          <Txt text="username=carlos&password=hunter2" fill={C.cred} fontFamily={MONO} fontSize={19} x={-350} offsetX={-1} y={-52} />
          <Txt text="Host: lab.example" fill={C.muted} fontFamily={MONO} fontSize={18} x={-350} offsetX={-1} y={-14} />
          <Txt text="Content-Type: x-www-form-urlencoded" fill={C.dim} fontFamily={MONO} fontSize={17} x={-350} offsetX={-1} y={20} />
          <Rect width={700} height={2} y={52} fill={C.rule} />
          <Txt text="one request, two credentials" fill={C.dim} fontFamily={MONO} fontSize={17} x={-350} offsetX={-1} y={86} />
        </Rect>
      </Node>
      <Node ref={srvPanel} x={470} y={110}>
        <Rect width={760} height={330} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={760} height={42} y={-144} fill={C.raised}>
            <Txt text={`${FA.server}  SERVER  /login`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-364} offsetX={-1} />
          </Rect>
          <Txt ref={hashLine} text="hash = bcrypt(password)" fill={C.code} fontFamily={MONO} fontSize={20} x={-350} offsetX={-1} y={-92} />
          <Txt text="if (hash === user.hash)  ->  ok" fill={C.code} fontFamily={MONO} fontSize={20} x={-350} offsetX={-1} y={-52} />
          <Txt ref={cookieLine} text="Set-Cookie: session=9f8a..." fill={C.session} fontFamily={MONO} fontSize={20} x={-350} offsetX={-1} y={-8} />
          <Rect width={700} height={2} y={30} fill={C.rule} />
          <Txt ref={meLine} text="GET /my-account  ->  200 OK" fill={C.safe} fontFamily={MONO} fontSize={20} x={-350} offsetX={-1} y={68} />
          <Txt text="set-cookie proves stage three ran" fill={C.dim} fontFamily={MONO} fontSize={17} x={-350} offsetX={-1} y={104} />
        </Rect>
      </Node>
      <Node y={-438}>
        <Chip text={`${FA.sitemap}  THE AUTH JOURNEY`} color={C.mint} size={19} />
      </Node>
    </Node>,
  );

  yield* shot("2", (function* (): ThreadGenerator {
    const budget = D["2"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w2().opacity(1, 0.45, easeOutCubic);
    aj2().opacity(0);
    aj2().opacity(1, 0.001);
    for (const s of aj2().shells) s.opacity(0);
    for (const l of aj2().links) l.end(0);
    // four nodes assemble left to right while the request runs below
    yield* aj2().shells[0].opacity(1, 0.3, easeOutCubic);
    aj2().lit(0, C.mint);
    yield* aj2().links[0].end(1, 0.2, easeOutCubic);
    for (let i = 1; i < 4; i++) {
      aj2().shells[i].opacity(1, 0.24, easeOutCubic);
      aj2().lit(i, C.rule);
      if (i < 3) yield* aj2().links[i].end(1, 0.18, easeOutCubic);
    }
    // stage 1 <-> the browser request
    yield* reqPanel().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "drop", 0.9);
    aj2().dimStage(1);
    aj2().dimStage(2);
    aj2().dimStage(3);
    // stage 2: hash verification
    yield* srvPanel().opacity(1, 0.4, easeOutCubic);
    aj2().lit(1, C.amber);
    yield* hashLine().fill(C.amber, 0.3);
    yield* all(aj2().links[1].stroke(C.amber, 0.3), aj2().links[1].lineWidth(4, 0.3));
    yield* cookieLine().fill(C.session, 0.25);
    aj2().offStage(1);
    aj2().lit(2, C.session);
    yield* aj2().links[2].stroke(C.session, 0.3);
    yield* meLine().fill(C.safe, 0.3);
    aj2().lit(3, C.mint);
    aj2().lit(2, C.mint);
    yield* cameraTravel(stage(), "pull", 1.0);
    aj2().stage(2).stroke(C.mint);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w2());

  // ================== shot 3: rates, reuse, and side doors =================
  const w3 = createRef<Node>();
  const aj3 = createRef<AuthJourney>();
  const rateMeter = createRef<TimingBar>();
  const keys = createRef<Node>();
  const lower = createRef<Node>();
  const lock0 = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <AuthJourney ref={aj3} y={-176} doors />
      <TimingBar ref={rateMeter} y={-34} label="1 REQUESTS / SEC" max={1000} w={470} color={C.coral} />
      <Node ref={keys} x={-178} y={-46} opacity={0}>
        {[0, 1, 2].map((i) => (
          <Txt key={String(i)} text={FA.key} fill={C.cred} fontFamily={MONO} fontSize={34} x={-58 + i * 58} y={i * 6} rotation={-14 + i * 14} />
        ))}
      </Node>
      <Txt text="memorable password" fill={C.dim} fontFamily={MONO} fontSize={17} x={-534} y={54} />
      <Txt text="reused from a breach" fill={C.dim} fontFamily={MONO} fontSize={17} x={-178} y={42} />
      <Node ref={lower} y={252} opacity={0}>
        <Rect width={1560} height={92} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt
            text="A vault door is only as strong as its fastest guess rate and its weakest side entrance"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={26}
            y={-4}
          />
          <Txt text="LOWER THIRD · the three structural failures" fill={C.dim} fontFamily={MONO} fontSize={16} y={30} letterSpacing={2} />
        </Rect>
      </Node>
      <Txt ref={lock0} text="" fill={C.rule} fontFamily={MONO} fontSize={1} opacity={0} />
    </Node>,
  );

  yield* shot("3", (function* (): ThreadGenerator {
    const budget = D["3"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w3().opacity(1, 0.45, easeOutCubic);
    aj3().built(C.mint);
    for (const s of aj3().shells) s.opacity(1);
    // 1. rate meter climbs
    yield* rateMeter().runTo(1000, "1,000+ req/sec", 1.1);
    aj3().lit(0, C.coral);
    yield* waitFor(0.5);
    // 2. reused keys land on validate
    yield* keys().opacity(1, 0.3, easeOutCubic);
    yield* all(
      ...(keys().children() as Node[]).map((k, i) => k.position.y(i * 6 - 26, 0.35 + i * 0.12, easeOutBack)),
    );
    aj3().lit(1, C.coral);
    yield* waitFor(0.6);
    // 3. three side doors into session issued
    aj3().dimStage(0);
    aj3().dimStage(1);
    aj3().lit(2, C.amber);
    for (let i = 0; i < 3; i++) {
      yield* aj3().doorOpen(i, C.amber);
      yield* waitFor(0.12);
    }
    yield* aj3().bus.end(1, 0.35, easeOutCubic);
    yield* lower().opacity(1, 0.45, easeOutCubic);
    yield* lower().y(240, 0.35, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w3());
});
