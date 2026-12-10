// Scene 04 — PART 3. MFA failures. (a) 2FA simple bypass: the gate floats free
// of the session arrow, /login issues a full session and /my-account never
// checks mfa_verified. (b) 2FA broken logic: verify=carlos in a plain cookie
// plus a 10,000-key PIN space with no rate limit and no reset.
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
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "7": 40.0, "8": 38.06666666666667 };

const CAPS: Record<string, string> = {
  "7": "Multi-factor authentication, or MFA, requires two independent factors — like a password you know plus a temporary code from a device you hold. MFA fails whenever the server treats step two as a polite detour instead of a hard state check. In PortSwigger's 2FA simple bypass lab — our cold open — submitting carlos and his password immediately sets a full session cookie and redirects to /login2. Because /my-account checks only whether a session exists, never whether MFA finished, browsing straight there skips step two.",
  "8": "Even when routes enforce MFA, short codes fail without strict retry limits. A 4-digit PIN from 0000 to 9999 holds just 10,000 combinations. In PortSwigger's 2FA broken logic lab, /login2 reads target identity from a plain cookie named verify. Swap verify=wiener to verify=carlos to generate a code for carlos — and because wrong guesses neither hit a rate limit nor reset the active PIN, 10,000 requests hit the code and sign in.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="PART 3 · MFA FAILURES" index="04" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ============= shot 7: the MFA gate that is only a detour ===============
  const w7 = createRef<Node>();
  const aj7 = createRef<AuthJourney>();
  const gate = createRef<Node>();
  const gateLink = createRef<Line>();
  const loginCard = createRef<Node>();
  const cookieRow = createRef<Node>();
  const redirectRow = createRef<Node>();
  const acctCard = createRef<Node>();
  const mfaCheck = createRef<Node>();
  const bypassArrow = createRef<Line>();
  const note7 = createRef<Node>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <AuthJourney ref={aj7} y={-204} />
      {/* the detached MFA gate */}
      <Node ref={gate} x={612} y={-330} opacity={0}>
        <Rect width={330} height={84} fill={C.canvas} stroke={C.coral} lineWidth={3} lineDash={[10, 7]}>
          <Txt text={`${FA.shieldHalved}  MFA GATE`} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={800} y={-14} />
          <Txt text="/login2  ·  not wired in" fill={C.dim} fontFamily={MONO} fontSize={16} y={18} />
        </Rect>
      </Node>
      <Line
        ref={gateLink}
        points={[[534, -252], [612, -288]]}
        stroke={C.coral}
        lineWidth={2}
        lineDash={[8, 7]}
        endArrow
        arrowSize={11}
        opacity={0}
      />

      {/* session arrow runs underneath the gate, stage 2 -> stage 4 */}
      <Line
        ref={bypassArrow}
        points={[[-116, -140], [546, -140]]}
        stroke={C.coral}
        lineWidth={4}
        endArrow
        arrowSize={16}
        opacity={0}
      />

      {/* left: the login response */}
      <Node ref={loginCard} x={-470} y={96}>
        <Rect width={780} height={392} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-175} fill={C.raised}>
            <Txt text={`${FA.envelope}  POST /login  ->  302`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          <Txt text={`${FA.user}  username=carlos`} fill={C.cred} fontFamily={MONO} fontSize={20} x={-370} offsetX={-1} y={-108} />
          <Txt text={`${FA.key}  password=hunter2`} fill={C.cred} fontFamily={MONO} fontSize={20} x={-370} offsetX={-1} y={-64} />
          <Line points={[[-370, -26], [336, -26]]} stroke={C.rule} lineWidth={2} />
          <Node ref={redirectRow} x={-370} y={16} opacity={0}>
            <Txt text="302 Found  ->  /login2" fill={C.amber} fontFamily={MONO} fontSize={21} x={0} offsetX={-1} />
          </Node>
          <Node ref={cookieRow} x={-370} y={72} opacity={0}>
            <Txt text="Set-Cookie: session=full_auth" fill={C.session} fontFamily={MONO} fontSize={21} x={0} offsetX={-1} />
            <Txt text="   the session is already complete" fill={C.coral} fontFamily={MONO} fontSize={16} x={0} offsetX={-1} y={30} />
          </Node>
        </Rect>
      </Node>

      {/* right: the account route */}
      <Node ref={acctCard} x={470} y={96}>
        <Rect width={780} height={392} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-175} fill={C.raised}>
            <Txt text={`${FA.server}  GET /my-account`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          <Txt text="app.get('/my-account', (req, res) => {" fill={C.code} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={-108} />
          <Txt text="  if (session.valid) {" fill={C.mint} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={-66} />
          <Txt text="    render dashboard" fill={C.code} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={-24} />
          <Txt text="  }" fill={C.code} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={18} />
          <Txt text="  // if (session.mfa_verified)  <- MISSING" fill={C.coral} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={60} />
          <Txt text="});" fill={C.code} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={102} />
          <Node ref={mfaCheck} x={-370} y={146} opacity={0}>
            <Chip text={`${FA.circleXmark}  no MFA state check anywhere on the route`} color={C.coral} size={18} />
          </Node>
        </Rect>
      </Node>
      <Node ref={note7} y={-278} x={-330} opacity={0}>
        <Chip text={`${FA.arrowRight}  browse straight to /my-account`} color={C.amber} size={19} />
      </Node>
    </Node>,
  );

  yield* shot("7", (function* (): ThreadGenerator {
    const budget = D["7"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w7().opacity(1, 0.45, easeOutCubic);
    aj7().built(C.mint);
    for (const s of aj7().shells) s.opacity(1);
    aj7().lit(0, C.mint);
    aj7().lit(1, C.mint);
    yield* cameraTravel(stage(), "drop", 1.0);
    // login response: 302 then a full session cookie
    yield* loginCard().opacity(1, 0.35, easeOutCubic);
    yield* redirectRow().opacity(1, 0.3, easeOutCubic);
    yield* cookieRow().opacity(1, 0.35, easeOutCubic);
    aj7().lit(2, C.session);
    yield* waitFor(0.4);
    // the gate appears, then detaches upward off the session arrow
    gate().opacity(0);
    gate().position.y(-290);
    gate().opacity(1);
    yield* gateLink().opacity(1, 0.2);
    yield* all(gate().position.y(-330, 0.55, easeInOutCubic), gateLink().opacity(0.45, 0.4));
    yield* bypassArrow().opacity(1, 0.35, easeOutCubic);
    aj7().offStage(2);
    aj7().lit(2, C.coral);
    yield* acctCard().opacity(1, 0.35, easeOutCubic);
    yield* mfaCheck().opacity(1, 0.3, easeOutBack);
    aj7().lit(3, C.mint);
    yield* note7().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w7());

  // ================= shot 8: the 10,000-key PIN space =====================
  const w8 = createRef<Node>();
  const aj8 = createRef<AuthJourney>();
  const reqPanel = createRef<Node>();
  const cookieVerify = createRef<Node>();
  const cookieSwap = createRef<Node>();
  const codeTxt = createRef<Txt>();
  const counterBar = createRef<Rect>();
  const keyspace = createRef<Node>();
  const statePanel = createRef<Node>();
  const stateRows: string[] = ["rate limit", "attempt reset", "active PIN"];
  const stateVals = createRef<Node>();
  const pinBox = createRef<Txt>();
  const success = createRef<Node>();
  const stampPin = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <AuthJourney ref={aj8} y={-300} />
      {/* left: the guessing request */}
      <Node ref={reqPanel} x={-470} y={64}>
        <Rect width={780} height={470} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-214} fill={C.raised}>
            <Txt text={`${FA.terminal}  POST /login2`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          <Node ref={cookieVerify} x={-370} y={-150}>
            <Txt text="Cookie: verify=wiener" fill={C.muted} fontFamily={MONO} fontSize={19} x={0} offsetX={-1} />
          </Node>
          <Node ref={cookieSwap} x={-370} y={-150} opacity={0}>
            <Txt text="Cookie: verify=carlos" fill={C.coral} fontFamily={MONO} fontSize={21} x={0} offsetX={-1} />
            <Txt text="   identity comes from the client" fill={C.dim} fontFamily={MONO} fontSize={15} x={0} offsetX={-1} y={28} />
          </Node>
          <Txt text="mfa-code=" fill={C.code} fontFamily={MONO} fontSize={21} x={-370} offsetX={-1} y={-52} />
          <Txt ref={codeTxt} text="0000" fill={C.token} fontFamily={MONO} fontSize={56} fontWeight={800} x={-190} offsetX={-1} y={-34} />
          <Rect width={700} height={22} y={58} fill={C.canvas} stroke={C.rule} lineWidth={2}>
            <Rect ref={counterBar} width={2} height={18} x={-349} fill={C.coral} />
          </Rect>
          <Txt text="0" fill={C.dim} fontFamily={MONO} fontSize={15} x={-370} offsetX={-1} y={94} />
          <Txt text="10,000" fill={C.dim} fontFamily={MONO} fontSize={15} x={330} offsetX={1} y={94} />
          <Node ref={keyspace} x={-370} y={150} opacity={0}>
            <Chip text={`${FA.arrowsRotate}  keyspace: 10,000  ·  no rate limit  ·  no reset`} color={C.amber} size={19} />
          </Node>
        </Rect>
      </Node>

      {/* right: server state */}
      <Node ref={statePanel} x={470} y={64}>
        <Rect width={780} height={470} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-214} fill={C.raised}>
            <Txt text={`${FA.server}  /login2  SERVER STATE`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          {["RATE LIMIT", "FAILED-ATTEMPT RESET"].map((t, i) => (
            <Node key={t} x={-370} y={-150 + i * 56}>
              <Txt text={t} fill={C.muted} fontFamily={MONO} fontSize={19} x={0} offsetX={-1} />
              <Txt text="NONE" fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={800} x={330} offsetX={1} />
            </Node>
          ))}
          <Line points={[[-370, 6], [336, 6]]} stroke={C.rule} lineWidth={2} />
          <Txt text="ACTIVE PIN" fill={C.muted} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={44} />
          <Rect x={110} y={44} width={220} height={64} fill={C.canvas} stroke={C.amber} lineWidth={2.5}>
            <Txt ref={pinBox} text="4829" fill={C.token} fontFamily={MONO} fontSize={38} fontWeight={800} />
          </Rect>
          <Txt text="stays fixed while guesses burn" fill={C.dim} fontFamily={MONO} fontSize={16} x={-370} offsetX={-1} y={100} />
          <Node ref={success} x={-370} y={168} opacity={0}>
            <Txt text={`${FA.circleCheck}  request 4,830  ->  302 Found -> /my-account`} fill={C.safe} fontFamily={MONO} fontSize={20} x={0} offsetX={-1} />
          </Node>
          <Node ref={stateVals} y={0} opacity={0} />
        </Rect>
      </Node>
      <Node ref={stampPin} x={470} y={-238} opacity={0}>
        <Chip text={`${FA.hourglass}  a 4-digit PIN is a 4-digit secret`} color={C.coral} size={19} />
      </Node>
      {stateRows.map((t) => (
        <Txt key={t} text={t} opacity={0} fontFamily={MONO} fontSize={1} />
      ))}
    </Node>,
  );

  yield* shot("8", (function* (): ThreadGenerator {
    const budget = D["8"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w8().opacity(1, 0.45, easeOutCubic);
    aj8().built(C.mint);
    for (const s of aj8().shells) s.opacity(1);
    aj8().lit(0, C.mint);
    aj8().lit(1, C.mint);
    yield* reqPanel().opacity(1, 0.35, easeOutCubic);
    yield* statePanel().opacity(1, 0.35, easeOutCubic);
    yield* waitFor(0.35);
    // swap the identity cookie
    yield* all(cookieVerify().opacity(0, 0.22), cookieSwap().opacity(1, 0.26));
    aj8().lit(1, C.coral);
    yield* waitFor(0.3);
    // fast-forward the four-digit counter
    const steps = 44;
    const dur = 3.4;
    for (let i = 0; i <= steps; i++) {
      const n = Math.round((4829 * i) / steps);
      codeTxt().text(String(n).padStart(4, "0"));
      counterBar().width(Math.max(2, (700 * n) / 10000 - 2));
      yield* waitFor(dur / steps);
    }
    yield* keyspace().opacity(1, 0.3, easeOutCubic);
    yield* stampPin().opacity(1, 0.3, easeOutCubic);
    codeTxt().text("4830");
    counterBar().width(690);
    yield* all(
      success().opacity(1, 0.35, easeOutCubic),
      pinBox().fill(C.safe, 0.3),
      counterBar().fill(C.safe, 0.3),
    );
    aj8().lit(2, C.coral);
    aj8().lit(3, C.coral);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w8());
});
