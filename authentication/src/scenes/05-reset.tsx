// Scene 05 — PART 4. Reset-flow flaws: weak token shapes, header-poisoned
// reset links (Host / X-Forwarded-Host / Referer replayed in the emailed URL),
// the Password reset poisoning via middleware walkthrough, and the
// change-email → resets → takeover loop.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  AuthJourney,
  Backdrop,
  C,
  CaptionRail,
  Chip,
  FA,
  MONO,
  ShotRunner,
  Stamp,
  TerminalWindow,
  Win,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "9": 45.96666666666667, "10": 57.666666666666664, "11": 33.766666666666666 };

const CAPS: Record<string, string> = {
  "9": "Password resets are like mailing a spare house key: safety depends on whether strangers can guess the key, and who writes the address on the envelope. If tokens use timestamps or sequential IDs instead of random bytes, or fail to bind each token to one user, recovery breaks immediately. Worse is password reset poisoning. Apps often build emailed reset links dynamically from incoming headers like Host, X-Forwarded-Host, or Referer. Point that header at your domain when requesting a victim's reset, and the app emails your link carrying their live token. Third-party links on reset pages also leak URL tokens via Referer.",
  "10": "Let's run PortSwigger's Password reset poisoning via middleware lab. Step 1: submit forgot-password for our test account wiener, and inspect the inbox to see a link carrying temp-forgot-password-token. Changing the Host header gets blocked by the front-end proxy — so step 2 adds X-Forwarded-Host pointing to our exploit server. Wiener's next email points straight at our exploit server. Step 3: keep X-Forwarded-Host, change the POST body from username=wiener to username=carlos, and send it. When carlos clicks his emailed link, our exploit server access log records GET /forgot-password with his temp-forgot-password-token. Paste that token onto the real lab's reset URL, set a new password, sign in, and solve the lab.",
  "11": "Once inside an account — or even a pre-MFA session — inspect the change-email endpoint. If an app updates a user's recovery email immediately, without asking for the current password, without step-up MFA, and without confirming the new inbox first, any brief session exposure turns into permanent takeover: swap the email, trigger a password reset, and own the account. Verbose email-already-taken errors also create an enumeration oracle.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="PART 4 · RESET FLOWS" index="05" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ========== shot 9: weak tokens + header-poisoned reset links ============
  const w9 = createRef<Node>();
  const aj9 = createRef<AuthJourney>();
  const tokPanel = createRef<Node>();
  const tamper = createRef<Node>();
  const linkPanel = createRef<Node>();
  const linkLine = createRef<Txt>();
  const hHost = createRef<Node>();
  const hXfh = createRef<Node>();
  const hRef = createRef<Node>();
  const poisonTag = createRef<Node>();
  const refererLeak = createRef<Node>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <AuthJourney ref={aj9} y={-312} doors />
      {/* left: the token shapes */}
      <Node ref={tokPanel} x={-470} y={60}>
        <Rect width={780} height={460} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-209} fill={C.raised}>
            <Txt text={`${FA.key}  RESET TOKENS  ·  GUESSABLE`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          {[
            ["/reset?token=1042", "sequential ID — one off from 1041"],
            ["/reset?token=1728395", "unix timestamp — the clock is public"],
            ["/reset?token=&user=carlos", "not bound to a single user"],
          ].map(([t, why], i) => (
            <Node key={String(i)} ref={null as never} x={-370} y={-142 + i * 88}>
              <Txt text={t} fill={C.token} fontFamily={MONO} fontSize={21} x={0} offsetX={-1} />
              <Txt text={why} fill={C.dim} fontFamily={MONO} fontSize={16} x={0} offsetX={-1} y={28} />
            </Node>
          ))}
          <Line points={[[-370, 96], [336, 96]]} stroke={C.rule} lineWidth={2} />
          <Node ref={tamper} x={-370} y={148} opacity={0}>
            <Chip text={`${FA.pen}  token for wiener + username=carlos  ->  carlos`} color={C.coral} size={18} />
          </Node>
        </Rect>
      </Node>

      {/* right: the link template */}
      <Node ref={linkPanel} x={470} y={60}>
        <Rect width={780} height={460} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Rect width={780} height={42} y={-209} fill={C.raised}>
            <Txt text={`${FA.code}  RESET LINK BUILT FROM HEADERS`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          <Txt ref={linkLine} text="" fill={C.code} fontFamily={MONO} fontSize={18} x={-370} offsetX={-1} y={-142} width={740} />
          <Txt text='link = "https://" + req.headers["x-forwarded-host"] + "/reset?token=" + token' fill={C.code} fontFamily={MONO} fontSize={17} x={-370} offsetX={-1} y={-142} width={740} />
          <Line points={[[-370, -96], [336, -96]]} stroke={C.rule} lineWidth={2} />
          <Node ref={hHost} x={-370} y={-52} opacity={0}>
            <Txt text="Host: lab.example" fill={C.muted} fontFamily={MONO} fontSize={19} x={0} offsetX={-1} />
            <Txt text="blocked by the front-end proxy" fill={C.dim} fontFamily={MONO} fontSize={15} x={330} offsetX={1} />
          </Node>
          <Node ref={hXfh} x={-370} y={10} opacity={0}>
            <Txt text="X-Forwarded-Host: exploit-server.net" fill={C.coral} fontFamily={MONO} fontSize={19} x={0} offsetX={-1} />
            <Txt text="app trusts it, email points here" fill={C.dim} fontFamily={MONO} fontSize={15} x={330} offsetX={1} />
          </Node>
          <Node ref={hRef} x={-370} y={72} opacity={0}>
            <Txt text="Referer: /reset?token=..." fill={C.amber} fontFamily={MONO} fontSize={19} x={0} offsetX={-1} />
            <Txt text="third-party links receive it" fill={C.dim} fontFamily={MONO} fontSize={15} x={330} offsetX={1} />
          </Node>
          <Node ref={poisonTag} x={-370} y={146} opacity={0}>
            <Chip text={`${FA.envelope}  the victim's next email points at your domain`} color={C.coral} size={18} />
          </Node>
          <Node ref={refererLeak} x={-370} y={196} opacity={0}>
            <Txt text="GET /analytics.js  Referer: https://lab.example/reset?token=8a7c..." fill={C.dim} fontFamily={MONO} fontSize={15} x={0} offsetX={-1} />
          </Node>
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("9", (function* (): ThreadGenerator {
    const budget = D["9"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w9().opacity(1, 0.45, easeOutCubic);
    aj9().built(C.mint);
    for (const s of aj9().shells) s.opacity(1);
    yield* aj9().doorOpen(0, C.coral);
    aj9().lit(2, C.coral);
    // token flaws first
    yield* tokPanel().opacity(1, 0.35, easeOutCubic);
    const tokRowsAll = (tokPanel().children()[0].children() as Node[]).filter(
      (c) => c instanceof Node && c.children().length === 2,
    );
    for (const r of tokRowsAll as Node[]) {
      r.opacity(0);
      r.position.x(-400);
    }
    for (const r of tokRowsAll as Node[]) {
      yield* all(r.opacity(1, 0.22), r.position.x(-370, 0.3, easeOutCubic));
    }
    yield* tamper().opacity(1, 0.3, easeOutBack);
    // then the poisoned template
    yield* linkPanel().opacity(1, 0.35, easeOutCubic);
    yield* hHost().opacity(1, 0.3, easeOutCubic);
    yield* hXfh().opacity(1, 0.35, easeOutCubic);
    yield* poisonTag().opacity(1, 0.3, easeOutBack);
    yield* hRef().opacity(1, 0.3, easeOutCubic);
    yield* refererLeak().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w9());

  // ============ shot 10: the middleware lab, step by step ================
  const w10 = createRef<Node>();
  const aj10 = createRef<AuthJourney>();
  const stepsWrap = createRef<Node>();
  const logWin = createRef<TerminalWindow>();
  const solved = createRef<Node>();
  const solvedStamp = createRef<Node>();
  const emailIcon = createRef<Node>();

  stage().add(
    <Node ref={w10} opacity={0}>
      <AuthJourney ref={aj10} y={-404} />
      <Node ref={stepsWrap} x={-500} y={-10}>
        {[
          ["STEP 1", "POST /forgot-password", "username=wiener   ·   inspect the inbox"],
          ["STEP 2", "+ X-Forwarded-Host: exploit-server.net", "Host is blocked by the proxy, this is not"],
          ["STEP 3", "username=carlos", "same header, victim's email now points at us"],
        ].map(([tag, head, sub], i) => (
          <Node key={String(i)} y={-136 + i * 158}>
            <Rect width={860} height={140} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
              <Rect width={150} height={140} x={-355} fill={C.raised}>
                <Txt text={tag} fill={i === 2 ? C.coral : C.amber} fontFamily={MONO} fontSize={20} fontWeight={800} letterSpacing={2} />
                <Txt text={String(i + 1)} fill={C.dim} fontFamily={MONO} fontSize={34} fontWeight={800} y={36} />
              </Rect>
              <Txt text={head} fill={C.ink} fontFamily={MONO} fontSize={22} x={-258} offsetX={-1} y={-18} />
              <Txt text={sub} fill={C.dim} fontFamily={MONO} fontSize={16} x={-258} offsetX={-1} y={22} />
            </Rect>
          </Node>
        ))}
      </Node>
      <TerminalWindow
        ref={logWin}
        x={520}
        y={20}
        w={820}
        h={520}
        title="exploit-server.net — access log"
      />
      <Node ref={emailIcon} x={-70} y={-260} opacity={0}>
        <Txt text={FA.envelope} fill={C.amber} fontFamily={MONO} fontSize={30} />
      </Node>
      <Node ref={solved} x={520} y={-330} opacity={0}>
        <Stamp ref={solvedStamp} text="LAB SOLVED" color={C.mint} size={26} rotate={-7} />
      </Node>
    </Node>,
  );

  const log = (text: string, color: string) => {
    const row = logWin().addLine([{ t: text, c: color }], 19);
    row.opacity(1);
    return row;
  };

  yield* shot("10", (function* (): ThreadGenerator {
    const budget = D["10"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w10().opacity(1, 0.45, easeOutCubic);
    aj10().built(C.mint);
    for (const s of aj10().shells) s.opacity(1);
    aj10().lit(2, C.coral);
    const cards = stepsWrap().children() as Node[];
    for (const c of cards) {
      c.opacity(0);
      c.position.x(-60);
    }
    // step 1
    yield* all(cards[0].opacity(1, 0.3), cards[0].position.x(0, 0.35, easeOutCubic));
    yield* logWin().opacity(1, 0.3, easeOutCubic);
    log("POST /forgot-password  username=wiener", C.muted);
    yield* waitFor(0.5);
    // an email goes out with a plain lab link
    yield* emailIcon().opacity(1, 0.25);
    yield* emailIcon().position([140, -250], 0.6, easeInOutCubic);
    yield* emailIcon().opacity(0, 0.2);
    log("  inbox: /forgot-password?temp-forgot-password-token=8a7c...", C.code);
    yield* waitFor(0.4);
    // step 2
    yield* all(cards[1].opacity(1, 0.3), cards[1].position.x(0, 0.35, easeOutCubic));
    yield* waitFor(0.6);
    emailIcon().position([-70, -260]);
    emailIcon().opacity(1);
    yield* emailIcon().position([300, -250], 0.7, easeInOutCubic);
    yield* emailIcon().opacity(0, 0.2);
    log("POST /forgot-password  X-Forwarded-Host: exploit-server.net", C.coral);
    yield* waitFor(0.5);
    // step 3
    yield* all(cards[2].opacity(1, 0.3), cards[2].position.x(0, 0.35, easeOutCubic));
    emailIcon().position([-70, -160]);
    emailIcon().opacity(1);
    yield* emailIcon().position([300, -150], 0.8, easeInOutCubic);
    yield* emailIcon().opacity(0, 0.2);
    yield* waitFor(0.3);
    // the access log catches carlos's click
    const hit = log("GET /forgot-password?temp-forgot-password-token=4b1e8d...  200", C.amber);
    yield* hit.opacity(1, 0.2);
    yield* hit.scale(1.04, 0.2, easeOutBack);
    yield* hit.scale(1, 0.2, easeOutCubic);
    log("  token copied  ->  lab.example/reset?temp-forgot-password-token=4b1e8d...", C.session);
    yield* waitFor(0.5);
    log("POST /reset-password  new password set", C.code);
    yield* waitFor(0.3);
    log("POST /login  carlos  ->  302 /my-account", C.safe);
    yield* solved().opacity(1, 0.3, easeOutCubic);
    yield* solvedStamp().opacity(1, 0.3, easeOutBack);
    yield* solvedStamp().scale(1.2, 0.3, easeOutBack);
    yield* solvedStamp().scale(1, 0.2, easeOutCubic);
    aj10().lit(3, C.mint);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w10());

  // ================= shot 11: change-email logic flaw =====================
  const w11 = createRef<Node>();
  const aj11 = createRef<AuthJourney>();
  const changeReq = createRef<Node>();
  const recoverRow = createRef<Node>();
  const missing1 = createRef<Node>();
  const missing2 = createRef<Node>();
  const loopArrow = createRef<Line>();
  const resetReq = createRef<Node>();
  const takeOver = createRef<Node>();
  const lower11 = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <AuthJourney ref={aj11} y={-312} doors />
      <Node ref={changeReq} x={-330} y={-30}>
        <Win x={0} y={0} w={980} h={420} title="POST /my-account/change-email" icon={FA.envelope} accent={C.coral}>
          <Txt text="email=attacker@mail.test" fill={C.coral} fontFamily={MONO} fontSize={24} x={-450} offsetX={-1} y={-140} />
          <Line points={[[-460, -100], [460, -100]]} stroke={C.rule} lineWidth={2} />
          <Node ref={recoverRow} x={-450} y={-62} opacity={0}>
            <Txt text="user.recovery_email = attacker@mail.test    // updated immediately" fill={C.amber} fontFamily={MONO} fontSize={20} x={0} offsetX={-1} />
          </Node>
          <Node ref={missing1} x={-450} y={-8} opacity={0}>
            <Txt text={`${FA.xmark}  current-password check`} fill={C.coral} fontFamily={MONO} fontSize={20} x={0} offsetX={-1} />
            <Txt text="MISSING" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} x={450} offsetX={1} />
          </Node>
          <Node ref={missing2} x={-450} y={46} opacity={0}>
            <Txt text={`${FA.xmark}  new-inbox confirmation`} fill={C.coral} fontFamily={MONO} fontSize={20} x={0} offsetX={-1} />
            <Txt text="MISSING" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} x={450} offsetX={1} />
          </Node>
          <Node ref={resetReq} x={-450} y={124} opacity={0}>
            <Txt text="POST /forgot-password   ->   reset link mailed to the new inbox" fill={C.session} fontFamily={MONO} fontSize={20} x={0} offsetX={-1} />
          </Node>
        </Win>
      </Node>
      <Line ref={loopArrow} points={[[160, 60], [160, 60]]} stroke={C.coral} lineWidth={3} opacity={0} />
      <Node ref={takeOver} x={640} y={150} opacity={0}>
        <Stamp text="PERMANENT TAKEOVER" color={C.coral} size={22} rotate={-6} />
      </Node>
      <Node ref={lower11} y={262} opacity={0}>
        <Rect width={1560} height={88} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text="Unverified email change  +  password reset  =  permanent account takeover" fill={C.ink} fontFamily={MONO} fontSize={26} y={-4} />
          <Txt text="no step-up password · no step-up MFA · no inbox confirmation" fill={C.dim} fontFamily={MONO} fontSize={16} y={28} letterSpacing={1} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("11", (function* (): ThreadGenerator {
    const budget = D["11"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w11().opacity(1, 0.45, easeOutCubic);
    aj11().built(C.mint);
    for (const s of aj11().shells) s.opacity(1);
    aj11().lit(3, C.mint);
    yield* aj11().doorOpen(0, C.coral);
    yield* changeReq().opacity(1, 0.35, easeOutCubic);
    yield* recoverRow().opacity(1, 0.3, easeOutCubic);
    yield* missing1().opacity(1, 0.28, easeOutCubic);
    yield* missing2().opacity(1, 0.28, easeOutCubic);
    aj11().lit(2, C.coral);
    yield* resetReq().opacity(1, 0.35, easeOutCubic);
    yield* takeOver().opacity(1, 0.3, easeOutBack);
    yield* lower11().opacity(1, 0.4, easeOutCubic);
    yield* lower11().y(250, 0.3, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w11());
});
