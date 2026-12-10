// Scene 02 — PART 2a. Username enumeration: the one-character response diff
// and the hashing-time spike, then default credentials, X-Forwarded-For
// spoofing and the broken lockout counter.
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
  TimingBar,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "4": 41.0, "5": 49.53333333333333 };

const CAPS: Record<string, string> = {
  "4": "Online guessing gets far easier after username enumeration — confirming which accounts exist, so a two-variable search shrinks to password guessing alone. Picture a hotel clerk who waves you off instantly for an unknown name, yet pauses to check the safe for a real guest. Sometimes the tell is an error string, status code, or one missing period between two error messages, as in PortSwigger's subtly different responses lab. Even with identical text, if code hashes the password only for valid users, sending a 1,000-character password stretches variable-length hashing into a clear millisecond spike.",
  "5": "Before brute-forcing anything, testers check default and curious credentials left in production — admin:admin, or staging accounts in page comments. Next come rate-limit flaws. When an IP blocker reads X-Forwarded-For, the HTTP header proxies use to report the original client IP, trusting a client-sent header lets an attacker spoof a fresh IP per guess. Lockout logic breaks too. In one PortSwigger lab, three bad guesses block you — unless every third request signs into your own account, resetting the counter like a turnstile that forgets bad swipes whenever one real badge passes. Another lab accepts a JSON password array in one request.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="PART 2 · ENUMERATION & LOCKOUTS" index="02" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ================= shot 4: response diff + hashing-time spike ============
  const w4 = createRef<Node>();
  const aj4 = createRef<AuthJourney>();
  const respA = createRef<Node>();
  const respB = createRef<Node>();
  const periodBox = createRef<Rect>();
  const byteTag = createRef<Node>();
  const codePanel = createRef<Node>();
  const barUnknown = createRef<TimingBar>();
  const barValid = createRef<TimingBar>();
  const spike = createRef<Node>();
  const stampEn = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <AuthJourney ref={aj4} y={-300} />
      {/* left: the diff inspector */}
      <Rect x={-470} y={56} width={780} height={492} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={780} height={42} y={-225} fill={C.raised}>
          <Txt text={`${FA.code}  RESPONSE DIFF`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
        </Rect>
        <Node ref={respA} x={-370} y={-150}>
          <Txt text="unknown user" fill={C.dim} fontFamily={MONO} fontSize={16} x={0} offsetX={-1} letterSpacing={2} />
          <Txt text="Invalid username or password." fill={C.ink} fontFamily={MONO} fontSize={25} x={0} offsetX={-1} y={34} />
          <Rect
            width={478}
            height={2}
            y={58}
            x={2}
            fill={C.rule}
          />
        </Node>
        <Rect ref={periodBox} x={-372} y={-100} width={26} height={40} fill={"#00000000"} stroke={C.coral} lineWidth={3} opacity={0} />
        <Node ref={respB} x={-370} y={-8}>
          <Txt text="valid user (wrong password)" fill={C.dim} fontFamily={MONO} fontSize={16} x={0} offsetX={-1} letterSpacing={2} />
          <Txt text="Invalid username or password" fill={C.ink} fontFamily={MONO} fontSize={25} x={0} offsetX={-1} y={34} />
        </Node>
        <Node ref={byteTag} x={-370} y={78} opacity={0}>
          <Chip text={`${FA.magnifier}  byte length:  479  vs  478`} color={C.coral} size={19} />
        </Node>
        <Rect width={700} height={2} y={126} fill={C.rule} />
        <Txt text="identical text is the goal — one stray byte is the leak" fill={C.muted} fontFamily={MONO} fontSize={18} x={-370} offsetX={-1} y={160} />
      </Rect>

      {/* right: the hashing branch + timing */}
      <Node ref={codePanel} x={470} y={56}>
        <Rect width={780} height={492} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={780} height={42} y={-225} fill={C.raised}>
            <Txt text={`${FA.server}  SERVER  /login`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          <Txt text="if (userExists) {" fill={C.code} fontFamily={MONO} fontSize={21} x={-370} offsetX={-1} y={-178} />
          <Txt text="    verifyHash(password)   // slow" fill={C.cred} fontFamily={MONO} fontSize={21} x={-370} offsetX={-1} y={-140} />
          <Txt text="} else {" fill={C.code} fontFamily={MONO} fontSize={21} x={-370} offsetX={-1} y={-102} />
          <Txt text="    return err   // instant" fill={C.muted} fontFamily={MONO} fontSize={21} x={-370} offsetX={-1} y={-64} />
          <Txt text="}" fill={C.code} fontFamily={MONO} fontSize={21} x={-370} offsetX={-1} y={-26} />
          <TimingBar ref={barUnknown} x={0} y={30} label="unknown user  ·  no hash runs" max={500} w={640} color={C.dim} />
          <TimingBar ref={barValid} x={0} y={130} label="valid user  ·  1,000-char password hashed" max={500} w={640} color={C.coral} />
        </Rect>
      </Node>
      <Node ref={spike} x={470} y={-140} opacity={0}>
        <Chip text={`${FA.stopwatch}  +406 ms  =  account exists`} color={C.amber} size={21} />
      </Node>
      <Node ref={stampEn} y={-238} x={470} opacity={0}>
        <Txt text="USERNAME ORACLE" fill={C.coral} fontFamily={MONO} fontSize={17} letterSpacing={4} />
      </Node>
    </Node>,
  );

  yield* shot("4", (function* (): ThreadGenerator {
    const budget = D["4"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w4().opacity(1, 0.45, easeOutCubic);
    aj4().built(C.mint);
    for (const s of aj4().shells) s.opacity(1);
    aj4().lit(0, C.mint);
    aj4().lit(1, C.mint);
    // zoom onto the missing period first
    yield* cameraTravel(stage(), "push", 1.0);
    yield* respA().opacity(1, 0.3, easeOutCubic);
    yield* respB().opacity(1, 0.3, easeOutCubic);
    yield* periodBox().opacity(1, 0.25, easeOutBack);
    yield* periodBox().scale(1.25, 0.2, easeOutBack);
    yield* periodBox().scale(1, 0.18, easeOutCubic);
    yield* byteTag().opacity(1, 0.35, easeOutCubic);
    yield* cameraTravel(stage(), "pull", 0.9);
    // then the timing panel
    yield* codePanel().opacity(1, 0.35, easeOutCubic);
    yield* barUnknown().runTo(14, "14 ms", 0.6);
    yield* waitFor(0.2);
    yield* barValid().runTo(420, "420 ms", 1.05);
    yield* spike().opacity(1, 0.3, easeOutBack);
    yield* stampEn().opacity(1, 0.3, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w4());

  // ============= shot 5: defaults, X-Forwarded-For, lockout cycle =========
  const w5 = createRef<Node>();
  const aj5 = createRef<AuthJourney>();
  const defCard = createRef<Node>();
  const xffPanel = createRef<Node>();
  const gate = createRef<Rect>();
  const cycleCard = createRef<Node>();
  const cycleReset = createRef<Node>();
  const jsonCard = createRef<Node>();
  const jsonArr = createRef<Node>();

  stage().add(
    <Node ref={w5} opacity={0}>
      <AuthJourney ref={aj5} y={-300} />
      {/* defaults */}
      <Node ref={defCard} x={-470} y={-134}>
        <Rect width={780} height={196} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-77} fill={C.raised}>
            <Txt text={`${FA.key}  DEFAULT / CURIOUS CREDENTIALS`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          {["admin : admin", "test : test", "staging : changeme"].map((t, i) => (
            <Node key={String(i)} x={-374} y={-30 + i * 44}>
              <Txt text={FA.xmark} fill={C.coral} fontFamily={MONO} fontSize={20} x={0} />
              <Txt text={t} fill={C.cred} fontFamily={MONO} fontSize={22} x={34} offsetX={-1} />
            </Node>
          ))}
          <Txt text="often left in page comments" fill={C.dim} fontFamily={MONO} fontSize={16} x={170} offsetX={-1} y={36} />
        </Rect>
      </Node>

      {/* X-Forwarded-For rotation past an IP gate */}
      <Node ref={xffPanel} x={-470} y={116}>
        <Rect width={780} height={330} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-144} fill={C.raised}>
            <Txt text={`${FA.filter}  IP RATE LIMIT  vs  X-FORWARDED-FOR`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          <Rect ref={gate} width={70} height={196} x={-40} y={16} fill={C.raised} stroke={C.amber} lineWidth={3}>
            <Txt text="IP" fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={800} y={-60} />
            <Txt text="LIMIT" fill={C.amber} fontFamily={MONO} fontSize={18} y={-30} />
            <Txt text={FA.ban} fill={C.coral} fontFamily={MONO} fontSize={26} y={30} />
          </Rect>
          {["203.0.113.1", "203.0.113.2", "203.0.113.3"].map((ip, i) => (
            <Rect key={String(i)} x={-300} y={-58 + i * 62} width={300} height={46} fill={C.canvas} stroke={C.rule} lineWidth={2}>
              <Txt text={`X-Forwarded-For: ${ip}`} fill={C.cred} fontFamily={MONO} fontSize={17} />
            </Rect>
          ))}
          <Txt text="1  request / login" fill={C.dim} fontFamily={MONO} fontSize={16} x={210} offsetX={-1} y={-40} />
          <Txt text="fresh IP each guess" fill={C.coral} fontFamily={MONO} fontSize={16} x={210} offsetX={-1} y={-10} />
          <Txt text="counter never fills" fill={C.coral} fontFamily={MONO} fontSize={16} x={210} offsetX={-1} y={20} />
        </Rect>
      </Node>

      {/* lockout cycle */}
      <Node ref={cycleCard} x={470} y={-134}>
        <Rect width={780} height={196} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-77} fill={C.raised}>
            <Txt text={`${FA.arrowsRotate}  LOCKOUT COUNTER  RESET BY OWN LOGIN`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          {["1", "2", "3", "0"].map((t, i) => (
            <Rect key={String(i)} x={-330 + i * 108} y={-8} width={44} height={44} fill={C.canvas} stroke={C.rule} lineWidth={2.5}>
              <Txt text={t} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={800} />
            </Rect>
          ))}
          {["fail 1", "fail 2", "valid login", "reset to 0"].map((t, i) => (
            <Txt key={t} text={t} fill={i === 3 ? C.coral : C.muted} fontFamily={MONO} fontSize={14} x={-330 + i * 108} y={36} />
          ))}
          <Line points={[[-262, -8], [452, -8]]} stroke={C.rule} lineWidth={2} endArrow arrowSize={10} y={0} />
          <Txt text="one real badge clears the turnstile" fill={C.coral} fontFamily={MONO} fontSize={16} x={-374} offsetX={-1} y={74} />
        </Rect>
      </Node>
      <Node ref={cycleReset} x={640} y={-70} opacity={0}>
        <Chip text={`${FA.arrowsRotate}  counter := 0`} color={C.coral} size={18} />
      </Node>

      {/* JSON array */}
      <Node ref={jsonCard} x={470} y={116}>
        <Rect width={780} height={330} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={780} height={42} y={-144} fill={C.raised}>
            <Txt text={`${FA.code}  ONE REQUEST  ·  MANY GUESSES`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-374} offsetX={-1} />
          </Rect>
          <Txt text="POST /login" fill={C.mint} fontFamily={MONO} fontSize={21} x={-370} offsetX={-1} y={-92} />
          <Txt text="Content-Type: application/json" fill={C.muted} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={-56} />
          <Node ref={jsonArr} x={-370} y={18}>
            <Txt text='{"username": "carlos",' fill={C.code} fontFamily={MONO} fontSize={21} x={0} offsetX={-1} />
            <Txt text=' "password": [' fill={C.code} fontFamily={MONO} fontSize={21} x={0} offsetX={-1} y={34} />
            <Txt text='   "guess1", "guess2", "guess3", ...' fill={C.coral} fontFamily={MONO} fontSize={21} x={44} offsetX={-1} y={68} />
            <Txt text=" ]}" fill={C.code} fontFamily={MONO} fontSize={21} x={0} offsetX={-1} y={102} />
          </Node>
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("5", (function* (): ThreadGenerator {
    const budget = D["5"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w5().opacity(1, 0.45, easeOutCubic);
    aj5().built(C.mint);
    for (const s of aj5().shells) s.opacity(1);
    aj5().lit(0, C.mint);
    // defaults
    yield* defCard().opacity(1, 0.35, easeOutCubic);
    yield* waitFor(0.8);
    // XFF rotation
    yield* xffPanel().opacity(1, 0.35, easeOutCubic);
    const ipRows = (xffPanel().children()[0].children() as Node[]).filter(
      (c) => c instanceof Rect && (c as Rect).width() === 300,
    ) as Rect[];
    aj5().lit(0, C.coral);
    for (const r of ipRows) {
      r.opacity(0);
    }
    for (const r of ipRows) {
      yield* all(r.opacity(1, 0.18), r.position.x(-260, 0.3, easeOutCubic));
      yield* r.opacity(0, 0.12);
    }
    // lockout cycle
    aj5().dimStage(0);
    yield* cycleCard().opacity(1, 0.35, easeOutCubic);
    const dots = (cycleCard().children()[0].children() as Node[]).filter(
      (c) => c instanceof Rect && (c as Rect).width() === 44,
    ) as Rect[];
    for (const d of dots) {
      yield* all(d.stroke(C.coral, 0.12), d.fill(C.raised, 0.12));
      yield* waitFor(0.14);
    }
    yield* cycleReset().opacity(1, 0.3, easeOutBack);
    // JSON array
    yield* jsonCard().opacity(1, 0.35, easeOutCubic);
    yield* jsonArr().opacity(1, 0.3, easeOutCubic);
    yield* cameraTravel(stage(), "push", 0.9);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w5());
});
