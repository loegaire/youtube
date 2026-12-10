// Scene 06 — PART 5a. Detection across four passes mapped onto the Auth
// Journey, the four-point verification checklist, and the fix — one lock per
// stage, code on both sides.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
import { ChecklistRow } from "../components/kit";

const D: Record<string, number> = { "12": 40.2, "13": 36.233333333333334, "14": 48.06666666666667 };

const CAPS: Record<string, string> = {
  "12": "On an authorized test, audit authentication across four passes rather than spraying blind wordlists. First, compare valid and unknown login responses byte for byte and across repeated long-password timing runs. Second, check whether rate limits trust proxy headers, accept JSON arrays, or reset after a valid login. Third, test whether post-login URLs load before MFA completes, or trust identity cookies. Fourth, audit reset links and email-change forms for header poisoning and missing re-authentication.",
  "13": "Before submitting a report, run four verification checks. One, prove timing or byte deltas across multiple baseline samples, so network jitter never fools you. Two, test lockouts and MFA retry caps strictly on your own test accounts, so you never lock out real users. Three, confirm reset-link poisoning against your own inbox and listener first — never firing blind emails at strangers. Four, verify that a protected action actually accepts the resulting session.",
  "14": "Fixing authentication means hardening all four stages. Return identical login errors, cap password length, and run a dummy hash when a username is missing so timing stays flat — while removing default accounts. Key rate limits on trusted socket IPs plus per-account backoff, never resetting counters on another user's login. Build reset links from a hardcoded server origin, using short-lived, user-bound, hashed random tokens with Referrer-Policy set to no-referrer, and require current passwords plus inbox checks for email edits. Finally, make MFA fail safe: enforce server-side MFA flags and rotate codes after failures.",
};

const PASSES: { head: string; sub: string }[] = [
  { head: "RESPONSE & TIMING DIFFS", sub: "byte count + long-password trials" },
  { head: "RATE-LIMIT KEYS", sub: "proxy headers, JSON arrays, valid-login resets" },
  { head: "MFA STATE BINDING", sub: "direct navigation + cookie tampering" },
  { head: "RECOVERY & EMAIL FLOWS", sub: "token entropy, X-Forwarded-Host, email swap" },
];

// each pass maps onto one Auth Journey stage (x of that stage's centre)
const PASS_TARGET = [-178, -534, 178, 534];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="PART 5 · DETECT & FIX" index="06" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ================= shot 12: four passes -> Auth Journey =================
  const w12 = createRef<Node>();
  const aj12 = createRef<AuthJourney>();
  const passesPanel = createRef<Node>();
  const leaderLines = [createRef<Line>(), createRef<Line>(), createRef<Line>(), createRef<Line>()];
  const passRows = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w12} opacity={0}>
      <AuthJourney ref={aj12} y={-296} />
      <Node ref={passesPanel} x={-470} y={88}>
        <Rect width={800} height={452} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={800} height={42} y={-205} fill={C.raised}>
            <Txt text={`${FA.listCheck}  AUTH AUDIT  ·  FOUR PASSES`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-384} offsetX={-1} />
          </Rect>
        </Rect>
      </Node>
      {PASSES.map((p, i) => (
        <Node key={String(i)} ref={passRows[i]} x={-370} y={-150 + i * 100}>
          <Rect width={700} height={88} fill={C.canvas} stroke={C.rule} lineWidth={2}>
            <Rect width={54} height={88} x={-323} fill={C.raised}>
              <Txt text={String(i + 1)} fill={C.amber} fontFamily={MONO} fontSize={28} fontWeight={800} />
            </Rect>
            <Txt text={p.head} fill={C.ink} fontFamily={MONO} fontSize={21} fontWeight={700} x={-282} offsetX={-1} y={-16} />
            <Txt text={p.sub} fill={C.dim} fontFamily={MONO} fontSize={15} x={-282} offsetX={-1} y={20} width={620} />
          </Rect>
        </Node>
      ))}
      {PASSES.map((_p, i) => (
        <Line
          key={String(i)}
          ref={leaderLines[i]}
          points={[
            [-100, -150 + i * 100],
            [40, -150 + i * 100],
            [PASS_TARGET[i], -248],
          ]}
          stroke={C.rule}
          lineWidth={2}
          lineDash={[9, 7]}
          endArrow
          arrowSize={10}
          opacity={0}
        />
      ))}
    </Node>,
  );

  yield* shot("12", (function* (): ThreadGenerator {
    const budget = D["12"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w12().opacity(1, 0.45, easeOutCubic);
    aj12().built(C.mint);
    for (const s of aj12().shells) s.opacity(1);
    yield* passesPanel().opacity(1, 0.35, easeOutCubic);
    for (const ref of passRows) {
      ref().opacity(0);
      ref().position.x(-420);
    }
    for (let i = 0; i < passRows.length; i++) {
      const r = passRows[i]();
      yield* all(r.opacity(1, 0.22), r.position.x(-370, 0.3, easeOutCubic));
      const line = leaderLines[i]();
      yield* line.opacity(1, 0.2);
      yield* line.end(1, 0.35, easeOutCubic);
    }
    aj12().lit(0, C.amber);
    yield* waitFor(0.2);
    aj12().lit(1, C.amber);
    yield* waitFor(0.2);
    aj12().lit(2, C.amber);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w12());

  // ================= shot 13: the verification checklist =================
  const w13 = createRef<Node>();
  const title13 = createRef<Node>();
  const rows13: ChecklistRow[] = [];

  stage().add(
    <Node ref={w13} opacity={0}>
      <Node ref={title13} y={-352}>
        <Txt text="AUTHENTICATION VERIFICATION CHECKLIST" fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} letterSpacing={4} />
        <Rect width={520} height={4} y={44} fill={C.amber} />
      </Node>
    </Node>,
  );
  const CHECK = [
    ["1", "Confirm timing or subtle diffs across repeated baseline samples", "one sample can be jitter — three runs cannot"],
    ["2", "Test lockouts and PIN limits strictly on owned test accounts", "never lock out a real user"],
    ["3", "Prove reset-link poisoning against your own inbox and listener", "never fire blind emails at strangers"],
    ["4", "Verify a protected endpoint actually honours the bypassed session", "a redirect is not a finding until the action runs"],
  ];
  for (let i = 0; i < CHECK.length; i++) {
    const row = new ChecklistRow({ n: CHECK[i][0], title: CHECK[i][1], sub: CHECK[i][2], w: 1480, y: -216 + i * 132 });
    rows13.push(row);
    w13().add(row);
  }

  yield* shot("13", (function* (): ThreadGenerator {
    const budget = D["13"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w13().opacity(1, 0.45, easeOutCubic);
    yield* title13().opacity(0, 0);
    title13().opacity(0);
    title13().position.y(-406);
    yield* all(title13().opacity(1, 0.4, easeOutCubic), title13().position.y(-352, 0.45, easeOutBack));
    for (const r of rows13) {
      r.opacity(0);
      r.position.y(r.position.y() + 34);
    }
    for (const r of rows13) {
      yield* all(r.opacity(1, 0.26), r.position.y(r.position.y() - 34, 0.32, easeOutCubic));
    }
    const speech = budget - 1.2;
    const per = speech / rows13.length;
    for (const r of rows13) {
      yield* waitFor(Math.max(0, per * 0.45 - 0.4));
      yield* r.checkOff(0.4);
      yield* waitFor(Math.max(0, per * 0.55 - 0.4));
    }
    // a late confirm chip so the last beat is not a static card
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w13());

  // ================= shot 14: the fix at all four stages =================
  const w14 = createRef<Node>();
  const aj14 = createRef<AuthJourney>();
  const left14 = createRef<Node>();
  const right14 = createRef<Node>();
  const fixTag = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <AuthJourney ref={aj14} y={-286} />
      <Node ref={left14} x={-470} y={78}>
        <Rect width={800} height={430} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Rect width={800} height={42} y={-194} fill={C.raised}>
            <Txt text={`${FA.lock}  STAGES 1-2  ·  NO ORACLE, NO FREE GUESSES`} fill={C.mint} fontFamily={MONO} fontSize={19} x={-384} offsetX={-1} />
          </Rect>
          <Txt text="if (!user) hash = DUMMY_HASH   // same work" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-120} />
          <Txt text="if (password.length > 128) reject" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-82} />
          <Txt text='error = "Invalid credentials"      // one string' fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-44} />
          <Txt text="key = socket.remoteAddress       // not XFF" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-6} />
          <Txt text="backoff(key, account)            // per account too" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={32} />
          <Txt text="no counter reset on another user's login" fill={C.dim} fontFamily={MONO} fontSize={17} x={-380} offsetX={-1} y={78} />
          <Txt text="dashboard default accounts removed" fill={C.dim} fontFamily={MONO} fontSize={17} x={-380} offsetX={-1} y={110} />
          <Txt text="flat timing, one error, trusted-IP limits" fill={C.mintSoft} fontFamily={MONO} fontSize={17} x={-380} offsetX={-1} y={158} />
        </Rect>
      </Node>
      <Node ref={right14} x={470} y={78}>
        <Rect width={800} height={430} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Rect width={800} height={42} y={-194} fill={C.raised}>
            <Txt text={`${FA.lock}  STAGES 3-4  ·  OWNED ORIGIN, CHECKED MFA`} fill={C.mint} fontFamily={MONO} fontSize={19} x={-384} offsetX={-1} />
          </Rect>
          <Txt text='link = PUBLIC_ORIGIN + "/reset?t=" + t' fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-120} />
          <Txt text="t = sha256(random(32))  // single use, user-bound" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-82} />
          <Txt text="Referrer-Policy: no-referrer" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-44} />
          <Txt text="change-email: require re-auth + inbox confirm" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-6} />
          <Txt text="if (!session.mfa_verified) return 403" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={32} />
          <Txt text="rotate the code after every failure" fill={C.code} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={70} />
          <Txt text="MFA is a state check, never a UI detour" fill={C.mintSoft} fontFamily={MONO} fontSize={17} x={-380} offsetX={-1} y={126} />
          <Txt text="reset tokens: short-lived, hashed, user-bound" fill={C.mintSoft} fontFamily={MONO} fontSize={17} x={-380} offsetX={-1} y={158} />
        </Rect>
      </Node>
      <Node ref={fixTag} y={-378} opacity={0}>
        <Chip text={`${FA.lock}  one lock per stage  ·  all four, or the weakest one wins`} color={C.mint} size={19} />
      </Node>
    </Node>,
  );

  yield* shot("14", (function* (): ThreadGenerator {
    const budget = D["14"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w14().opacity(1, 0.45, easeOutCubic);
    aj14().built(C.muted);
    for (const s of aj14().shells) s.opacity(1);
    for (const s of aj14().shells) s.fill(C.canvas);
    yield* left14().opacity(1, 0.35, easeOutCubic);
    yield* right14().opacity(1, 0.35, easeOutCubic);
    // four locks snap on, left to right, as their defences land
    for (let i = 0; i < 4; i++) {
      aj14().lit(i, C.mint);
      aj14().stage(i).fill(C.panel);
      yield* aj14().lock(i, C.mint);
      yield* waitFor(0.3);
    }
    yield* fixTag().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "pull", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w14());
});
