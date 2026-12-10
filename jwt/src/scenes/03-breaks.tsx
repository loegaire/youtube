// Scene 03 — PART 3: FIVE WAYS JWTS BREAK. decode() vs verify(), alg:none,
// QUIZ #2 + algorithm confusion, hashcat weak-secret cracking, kid injection.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// quiz shots run their 5s countdown at body-time QT[id] (rewritten by retime.py).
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
  useTime,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  MONO,
  Tag,
  cameraTravel,
} from "../components";
import {
  AttackCursor,
  CodeEditor,
  GateNode,
  KeyBadge,
  Packet,
  QuizCard,
  TerminalWindow,
  TimerRing,
  type Span,
} from "../components";

const D: Record<string, number> = { "10": 39.91, "11": 37.7, "12": 38.12, "13": 42.74, "14": 35.64, "15": 47.64 };
const QT: Record<string, number> = { "12": 31.77 };

const CAPS: Record<string, string> = {
  "10": "When JWT authentication gets breached in real applications, the underlying cryptography almost always held up fine, and the actual bug came from how the server verified the token. The simplest mistake is calling decode() instead of verify(). Most JWT libraries provide a decode() helper that parses the Base64 text without checking the signature at all. If a developer accidentally uses decode() inside authentication middleware, an attacker can change their role to admin, leave the signature blank or corrupted, and gain full access.",
  "11": "The second classic bug is the alg: none attack. Early versions of the JWT standard allowed \"alg\": \"none\" for unsigned tokens, so some older libraries and custom validators trusted whatever algorithm the incoming header asked for. An attacker simply sets the header algorithm to none, edits the payload to admin, removes the signature while keeping the trailing dot, and sends it in. If the server obeys the header blindly, it skips signature verification completely and accepts the forged token.",
  "12": "Here is your second quiz, and this one shows up constantly in security audits and CTF challenges. This server signs tokens with RS256 and publishes its public key at jwks.json. The developer remembered to call jwt.verify(), passing in the token and the public key. Look closely at that second line and take five seconds to spot how an attacker can still forge an admin token.",
  "13": "This vulnerability is called algorithm confusion, and it happens because the developer forgot to specify an allowed algorithm list inside verify(). Since the library reads the algorithm straight from the untrusted token header, the attacker downloads the server's public key, switches the header from RS256 to HS256, and signs their forged admin payload using that public key as a symmetric HMAC secret. When the server receives the token, it sees HS256, passes public.pem into the HMAC verifier, and watches the signature match cleanly.",
  "14": "The fourth failure mode is using a weak secret with HS256. Because a JWT carries all of its own data and signature, an attacker only needs to capture one valid token and take it offline. They can run a cracking tool like Hashcat against a wordlist at tens of millions of guesses per second without ever triggering rate limits on your server. If your signing secret is a short word or a leftover string from a tutorial, it gets cracked in seconds, and the attacker can mint valid tokens for any account in your system.",
  "15": "The fifth issue is header parameter injection. JWT headers can include extra fields like kid for Key ID or jku for JWK Set URL so the server knows which key to load for verification. If your backend feeds kid directly into a file path, an attacker can traverse up to /dev/null on Linux, which always reads as an empty file, and sign their forged token with an empty string. If kid goes straight into a database query, you end up with SQL injection, and if the server blindly fetches any URL inside jku, an attacker can host their own public key on their own server and point your backend straight to it.",
};

const jsonKey = (t: string): Span => ({ t, c: C.silver });
const jsonPun = (t: string): Span => ({ t, c: C.dim });
const jsonVal = (t: string, c: string = C.gold): Span => ({ t, c });

function BugChip({ n, text }: { n: string; text: string }) {
  return (
    <Node>
      <Rect width={110} height={64} fill={C.warn}>
        <Txt text={`#${n}`} fill={C.canvas} fontFamily={MONO} fontSize={34} fontWeight={800} />
      </Rect>
      <Rect width={720} height={64} x={440} fill={C.panel} stroke={C.warn} lineWidth={2.5}>
        <Txt text={text} fill={C.warn} fontFamily={MONO} fontSize={24} fontWeight={700} letterSpacing={1} />
      </Rect>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="5 WAYS JWTS BREAK" index="03" />
      <Node ref={stage} />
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

  // ---------------- shot 10: section title + decode() bug ------------------
  const w10 = createRef<Node>();
  const sectionTitle = createRef<Node>();
  const bug1 = createRef<Node>();
  const middleware = createRef<CodeEditor>();
  let decHl: Rect;
  const decNote = createRef<Node>();
  const mGate = createRef<GateNode>();
  const mCursor = createRef<Node>();
  const advChip = createRef<Node>();

  stage().add(
    <Node ref={w10} opacity={0}>
      <Node ref={sectionTitle}>
        <Txt text="5 WAYS JWTS BREAK" fill={C.warn} fontFamily={MONO} fontSize={92} fontWeight={800} letterSpacing={6} y={-60} />
        <Txt text="THE MATH HELD — THE VERIFICATION DIDN'T" fill={C.muted} fontFamily={MONO} fontSize={24} letterSpacing={4} y={40} />
        <Rect width={900} height={6} y={92} fill={C.warn} />
      </Node>
      <Node ref={bug1} x={0} y={-330} opacity={0}>
        <BugChip n="1" text="decode() WITHOUT verify()" />
      </Node>
      <CodeEditor
        ref={middleware}
        x={-180}
        y={40}
        w={980}
        h={280}
        title="auth.middleware.js"
        accent={C.silver}
        fs={26}
      />
      {/* .decode( highlight is attached imperatively after setLines */}
      <Node ref={decNote} x={-180} y={250} opacity={0}>
        <Rect width={720} height={52} fill={C.canvas} stroke={C.header} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.ban} fill={C.header} fontFamily={MONO} fontSize={20} />
          <Txt text="PARSES THE TOKEN — NEVER CHECKS THE SIGNATURE" fill={C.header} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      <GateNode ref={mGate} x={640} y={40} w={480} h={150} title="AUTH CHECK" />
      <Node ref={advChip} x={640} y={-70} opacity={0}>
        <AttackCursor label="ATTACKER" />
      </Node>
      <Node ref={mCursor} x={200} y={40} opacity={0} />
    </Node>,
  );

  middleware().setLines([
    [
      { t: "const user = jwt.", c: C.silver },
      { t: "decode", c: C.header },
      { t: "(req.headers.authorization);", c: C.silver },
    ],
    [{ t: "if (user.role === 'admin') allowAccess();", c: C.silver }],
  ]);
  decHl = middleware().highlight(0, 17, 23, C.header);
  decHl.opacity(0);

  yield* shot("10", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["10"] - 0.6;

    yield* w10().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    // section title slams in
    yield* all(
      sectionTitle().opacity(1, 0.35, easeOutCubic),
      sectionTitle().scale(1.25, 0.35, easeOutCubic),
    );
    t += 0.7;
    yield* sectionTitle().scale(1, 0.3, easeOutBack);
    t += 0.3;
    yield* all(
      sectionTitle().opacity(0, 0.45, easeInCubic),
      sectionTitle().y(60, 0.45, easeInCubic),
      bug1().opacity(1, 0.4, easeOutCubic),
      cameraTravel(stage(), "push", 0.8),
    );
    t += 1.25;
    yield* middleware().revealLines(1.0);
    t += 1.0;
    // .decode( burns red — highlight stays translucent so the text stays readable
    yield* decHl.opacity(0.45, 0.3);
    t += 0.3;
    yield* decNote().opacity(1, 0.35);
    t += 0.35;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    // attacker flips role and drops a corrupt signature
    yield* mCursor().opacity(1, 0.25);
    t += 0.25;
    yield* mCursor().position([-260, 20], 0.6, easeInOutCubic);
    t += 0.6;
    yield* mCursor().opacity(0, 0.2);
    t += 0.2;
    yield* advChip().opacity(1, 0.3);
    t += 0.3;
    yield* mGate().verdict(true, "role: admin — ACCESS GRANTED", 0.6);
    t += 0.6;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(mGate().y(52, 0.5, easeInOutCubic));
      yield* all(mGate().y(40, 0.5, easeInOutCubic));
      idle -= 1.0;
      t += 1.0;
    }
    // keep the highlight pulsing gently, never fully opaque
    while (idle > 1.0) {
      yield* decHl.opacity(0.3, 0.5, easeInOutCubic);
      yield* decHl.opacity(0.45, 0.5, easeInOutCubic);
      idle -= 1.0;
    }
  })(), w10());

  // ---------------- shot 11: alg:none ---------------------------------------
  const w11 = createRef<Node>();
  const bug2 = createRef<Node>();
  const noneHeader = createRef<CodeEditor>();
  const cursor11 = createRef<Node>();
  const algNone = createRef<Txt>();
  const tokenMini = createRef<Node>();
  const sigGhost = createRef<Txt>();
  const trailDot = createRef<Txt>();
  const gate11 = createRef<GateNode>();
  const nonePacket = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <Node ref={bug2} x={0} y={-330} opacity={0}>
        <BugChip n="2" text={'"alg": "none"'} />
      </Node>
      <CodeEditor
        ref={noneHeader}
        x={-450}
        y={-120}
        w={560}
        h={240}
        title="TOKEN HEADER"
        accent={C.header}
        fs={25}
      />
      <Node ref={cursor11} x={-450} y={-20} opacity={0}>
        <AttackCursor />
      </Node>
      <Node ref={tokenMini} x={240} y={-120}>
        <Rect width={820} height={110} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Txt text="header . payload ." fill={C.silver} fontFamily={MONO} fontSize={27} x={-164} />
          <Txt ref={sigGhost} text="signature" fill={C.sig} fontFamily={MONO} fontSize={27} x={236} />
          <Txt ref={trailDot} text="." fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} x={330} y={-4} />
        </Rect>
      </Node>
      <Node ref={nonePacket} x={140} y={40} opacity={0}>
        <Packet label="forged token" sub='{"role": "admin"}' color={C.warn} w={380} />
      </Node>
      <GateNode ref={gate11} x={140} y={230} w={560} h={150} title="SERVER CHECK" />
      <Node x={-450} y={80}>
        <Rect width={560} height={56} fill={C.canvas} stroke={C.warn} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt
            ref={algNone}
            text="header says: alg HS256"
            fill={C.silver}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={700}
          />
        </Rect>
      </Node>
    </Node>,
  );

  noneHeader().setLines([
    [jsonPun("{")],
    [jsonKey('  "alg"'), jsonPun(": "), jsonVal('"HS256"', C.header), jsonPun(",")],
    [jsonKey('  "typ"'), jsonPun(": "), jsonVal('"JWT"', C.header)],
    [jsonPun("}")],
  ]);

  yield* shot("11", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["11"] - 0.6;

    yield* w11().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* bug2().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(noneHeader().box().opacity(1, 0.3), noneHeader().revealLines(0.8));
    t += 1.1;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // attacker rewrites the algorithm
    yield* cursor11().opacity(1, 0.25);
    t += 0.25;
    noneHeader().setSpan(1, 2, '"none"', C.warn);
    yield* all(
      noneHeader().span(1, 2).scale(1.2, 0.25, easeOutBack),
      noneHeader().span(1, 2).scale(1, 0.2),
      algNone().text("header says: alg none — SKIP VERIFY", 0),
      algNone().fill(C.warn, 0),
    );
    t += 0.45;
    yield* cursor11().opacity(0, 0.2);
    t += 0.2;
    // signature erased, trailing dot remains
    yield* all(sigGhost().opacity(0.15, 0.6), sigGhost().fill(C.dim, 0), trailDot().scale(1.6, 0.3, easeOutBack));
    t += 0.9;
    yield* trailDot().scale(1, 0.2);
    t += 0.2;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;
    // forged token hits the gate — and the gate obeys the header
    yield* all(nonePacket().opacity(1, 0.3), nonePacket().y(120, 0.6, easeInOutCubic));
    t += 0.9;
    yield* nonePacket().opacity(0, 0.25);
    t += 0.25;
    yield* gate11().verdict(true, "alg: none → SKIP VERIFY → ACCEPTED", 0.6);
    t += 0.6;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(gate11().scale(1.03, 0.5, easeInOutCubic));
      yield* all(gate11().scale(1, 0.5, easeInOutCubic));
      idle -= 1.0;
      t += 1.0;
    }
  })(), w11());

  // ---------------- shot 12: QUIZ #2 ---------------------------------------
  const w12 = createRef<Node>();
  const quiz2 = createRef<QuizCard>();
  const q2Chip = createRef<Node>();
  const q2Code = createRef<CodeEditor>();
  const timer2 = createRef<TimerRing>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <Node y={-320}>
        <QuizCard
          ref={quiz2}
          n="2"
          question="This developer properly called jwt.verify() instead of decode(). How can an attacker still forge an admin token?"
        />
      </Node>
      <Node ref={q2Chip} x={-280} y={-130}>
        <Rect width={820} height={50} fill={C.canvas} stroke={C.sig} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.key} fill={C.sig} fontFamily={MONO} fontSize={19} />
          <Txt text="RS256 · PUBLIC KEY PUBLISHED AT /.well-known/jwks.json" fill={C.sig} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      <CodeEditor
        ref={q2Code}
        x={-240}
        y={120}
        w={880}
        h={240}
        title="SERVER — TOKEN VERIFICATION"
        accent={C.valid}
        fs={25}
      />
      <Node x={640} y={120}>
        <TimerRing ref={timer2} seconds={5} />
      </Node>
    </Node>,
  );

  q2Code().setLines([
    [
      { t: "const publicKey = fs.", c: C.silver },
      { t: "readFileSync", c: C.gold },
      { t: "('public.pem');", c: C.silver },
    ],
    [
      { t: "const payload = jwt.", c: C.silver },
      { t: "verify", c: C.valid },
      { t: "(token, publicKey);", c: C.silver },
    ],
  ]);

  yield* shot("12", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["12"] - 0.6;

    yield* w12().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(
      quiz2().chip().scale(1.08, 0.35, easeOutBack),
      quiz2().chip().scale(1, 0.2, easeOutCubic),
    );
    t += 0.55;
    yield* q2Chip().opacity(1, 0.35);
    t += 0.35;
    yield* all(q2Code().box().opacity(1, 0.3), q2Code().revealLines(0.9));
    t += 1.2;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    yield* all(timer2().opacity(1, 0.35, easeOutCubic), timer2().scale(1.15, 0.35, easeOutCubic));
    t += 0.35;
    yield* timer2().scale(1, 0.25);
    t += 0.25;
    yield* waitFor(Math.max(0.02, QT["12"] - t));
    t = QT["12"];
    yield* timer2().run(5);
    t += 5;
    yield* all(timer2().scale(1.12, 0.1), timer2().scale(1, 0.1));
    t += 0.2;
  })(), w12());

  // ---------------- shot 13: algorithm confusion ----------------------------
  const w13 = createRef<Node>();
  const vCode = createRef<CodeEditor>();
  let missingBracket: Line;
  const missingNote = createRef<Node>();
  const attack13 = createRef<CodeEditor>();
  const gate13 = createRef<GateNode>();
  const confusionStamp = createRef<Node>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <CodeEditor
        ref={vCode}
        x={-430}
        y={-160}
        w={780}
        h={220}
        title="SERVER — TOKEN VERIFICATION"
        accent={C.valid}
        fs={24}
      />
      <Node ref={missingNote} x={-430} y={20} opacity={0}>
        <Rect width={640} height={52} fill={C.canvas} stroke={C.header} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.triangleExclamation} fill={C.header} fontFamily={MONO} fontSize={20} />
          <Txt text="MISSING: { algorithms: ['RS256'] }" fill={C.header} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      <CodeEditor
        ref={attack13}
        x={430}
        y={-40}
        w={760}
        h={330}
        title="attacker@box — forge.sh"
        accent={C.warn}
        fs={21}
      />
      <GateNode ref={gate13} x={-430} y={210} w={620} h={150} title="SERVER CHECK" />
      <Node ref={confusionStamp} x={430} y={230} opacity={0}>
        <Rect width={560} height={64} fill={C.panel} stroke={C.warn} lineWidth={3}>
          <Txt text={`${FA.userSecret}  ALGORITHM CONFUSION`} fill={C.warn} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
    </Node>,
  );

  vCode().setLines([
    [
      { t: "const payload = jwt.", c: C.silver },
      { t: "verify", c: C.valid },
      { t: "(token, publicKey);", c: C.silver },
    ],
  ]);
  // red bracket under the missing options object: "(token, publicKey)"
  missingBracket = vCode().bracket(0, 26, 44, C.header);
  missingBracket.opacity(0);
  attack13().setLines([
    [{ t: "# 1. steal the PUBLIC key (it's public)", c: C.dim }],
    [{ t: "$ curl site.com/.well-known/jwks.json", c: C.silver }],
    [{ t: "# 2. rewrite header  RS256 → HS256", c: C.dim }],
    [{ t: '# 3. HMAC-sign payload with public.pem', c: C.warn }],
    [{ t: "server: alg=HS256 → verify w/ public.pem", c: C.warn }],
  ]);

  yield* shot("13", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["13"] - 0.6;

    yield* w13().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(vCode().box().opacity(1, 0.3), vCode().revealLines(0.6));
    t += 0.9;
    // red bracket: no algorithm allowlist
    yield* missingBracket.opacity(1, 0.3);
    t += 0.3;
    yield* missingNote().opacity(1, 0.35);
    t += 0.35;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    yield* all(attack13().box().opacity(1, 0.3), attack13().revealLines(1.2));
    t += 1.5;
    yield* cameraTravel(stage(), "track-left", 0.8);
    t += 0.8;
    yield* gate13().verdict(true, "HS256 · public.pem as HMAC → MATCH", 0.6);
    t += 0.6;
    yield* confusionStamp().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(confusionStamp().scale(1.08, 0.2), confusionStamp().scale(1, 0.2));
    t += 0.4;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(attack13().y(-52, 0.55, easeInOutCubic));
      yield* all(attack13().y(-40, 0.55, easeInOutCubic));
      idle -= 1.1;
      t += 1.1;
    }
  })(), w13());

  // ---------------- shot 14: hashcat weak secret ----------------------------
  const w14 = createRef<Node>();
  const term = createRef<TerminalWindow>();
  const speedTxt = createRef<Txt>();
  const crackKey = createRef<Node>();
  const crackLine = createRef<Line>();
  const minted = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <TerminalWindow ref={term} x={-140} y={-40} w={1060} h={520} title="attacker@box: ~/loot" />
      <Node ref={crackKey} x={640} y={-40}>
        <KeyBadge text="HS256 SECRET" kind="gold-secret" w={340} />
        <Line
          ref={crackLine}
          points={[[-80, -26], [90, 22]]}
          stroke={C.header}
          lineWidth={7}
          opacity={0}
        />
      </Node>
      <Node ref={minted} x={640} y={160} opacity={0}>
        <Rect width={340} height={190} fill={C.panel} stroke={C.warn} lineWidth={2.5}>
          <Txt text="FORGED TOKENS MINTED" fill={C.warn} fontFamily={MONO} fontSize={20} fontWeight={700} y={-66} letterSpacing={2} />
          {["alex → admin", "bob → admin", "carol → admin"].map((s, i) => (
            <Node key={String(i)} y={-22 + i * 44}>
              <Rect width={280} height={38} fill={C.canvas} stroke={C.warn} lineWidth={2} layout alignItems="center" justifyContent="center">
                <Txt text={s} fill={C.warn} fontFamily={MONO} fontSize={18} fontWeight={700} />
              </Rect>
            </Node>
          ))}
        </Rect>
      </Node>
    </Node>,
  );

  // terminal lines (typed/revealed in order)
  const cmd = term().addLine([
    { t: "$ ", c: C.sig },
    { t: "hashcat -a 0 -m 16500 jwt.txt rockyou.txt", c: C.silver },
  ]);
  const banner = term().addLine([{ t: "hashcat (v6.2.6) starting — 1 target, 14.3M candidates", c: C.dim }]);
  const speedRow = new Node({ y: 2 * 37 });
  const speedLabel = new Txt({
    text: "Speed.#1.........: ",
    fill: C.silver,
    fontFamily: MONO,
    fontSize: 23,
    x: 0,
    offsetX: -1,
  });
  const speedVal = new Txt({
    text: "0 hashes/sec",
    fill: C.warn,
    fontFamily: MONO,
    fontSize: 23,
    x: 265,
    offsetX: -1,
  });
  speedTxt(speedVal); // imperative ref binding (constructor ref props never bind)
  speedRow.add(speedLabel);
  speedRow.add(speedVal);
  term().lines().add(speedRow);
  const status = term().addLine([{ t: "Recovered........: 1/1 (100.00%)  Digests........: 1/1", c: C.dim }]);
  const found = term().addLine([
    { t: "Secret found: ", c: C.valid },
    { t: "secret123", c: C.valid },
  ]);

  yield* shot("14", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["14"] - 0.6;

    yield* w14().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // command + banner type in
    for (const row of [cmd, banner]) {
      row.opacity(1, 0.2);
      t += 0.2;
      yield* row.opacity(1, 0.25);
    }
    // speed counter climbs
    speedRow.opacity(1, 0);
    yield* speedRow.opacity(1, 0.25);
    t += 0.25;
    const N = 26;
    for (let k = 1; k <= N; k++) {
      const frac = k / N;
      const v = Math.round(45000000 * frac * frac);
      speedTxt().text(`${v.toLocaleString("en-US")} hashes/sec`);
      yield* waitFor(2.2 / N);
      t += 2.2 / N;
    }
    // cracked
    yield* status.opacity(1, 0.3);
    t += 0.3;
    found.opacity(1, 0);
    yield* all(
      found.opacity(1, 0.35, easeOutCubic),
      crackLine().opacity(1, 0.3, easeInCubic),
      cameraTravel(stage(), "pull", 0.7),
    );
    t += 1.05;
    yield* crackKey().rotation(-2, 0.3);
    t += 0.3;
    yield* crackKey().rotation(0, 0.3);
    t += 0.3;
    yield* minted().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(minted().scale(1.03, 0.5, easeInOutCubic));
      yield* all(minted().scale(1, 0.5, easeInOutCubic));
      idle -= 1.0;
      t += 1.0;
    }
  })(), w14());

  // ---------------- shot 15: kid / header parameter injection ---------------
  const w15 = createRef<Node>();
  const bug5 = createRef<Node>();
  const kidHeader = createRef<CodeEditor>();
  const kidLoader = createRef<CodeEditor>();
  const kidArrow = createRef<Line>();
  const sqliChip = createRef<Node>();
  const jkuChip = createRef<Node>();
  const cursor15 = createRef<Node>();

  stage().add(
    <Node ref={w15} opacity={0}>
      <Node ref={bug5} x={0} y={-360} opacity={0}>
        <BugChip n="5" text="HEADER PARAMETER INJECTION" />
      </Node>
      <CodeEditor
        ref={kidHeader}
        x={-450}
        y={-70}
        w={620}
        h={300}
        title="TOKEN HEADER"
        accent={C.header}
        fs={24}
      />
      <CodeEditor
        ref={kidLoader}
        x={450}
        y={-70}
        w={680}
        h={300}
        title="SERVER — KEY LOADER"
        accent={C.warn}
        fs={23}
      />
      <Line
        ref={kidArrow}
        points={[[-130, -70], [110, -70]]}
        stroke={C.warn}
        lineWidth={4}
        endArrow
        arrowSize={16}
      />
      <Node ref={sqliChip} x={-450} y={210} opacity={0}>
        <Rect width={620} height={56} fill={C.panel} stroke={C.warn} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.database} fill={C.warn} fontFamily={MONO} fontSize={20} />
          <Txt text="kid → SQL QUERY = SQL INJECTION" fill={C.warn} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={jkuChip} x={450} y={210} opacity={0}>
        <Rect width={680} height={56} fill={C.panel} stroke={C.warn} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.globe} fill={C.warn} fontFamily={MONO} fontSize={20} />
          <Txt text="jku → SERVER FETCHES ATTACKER-HOSTED KEYS" fill={C.warn} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={cursor15} x={-450} y={-160} opacity={0}>
        <AttackCursor />
      </Node>
    </Node>,
  );

  kidHeader().setLines([
    [jsonPun("{")],
    [jsonKey('  "alg"'), jsonPun(": "), jsonVal('"RS256"', C.header), jsonPun(",")],
    [jsonKey('  "kid"'), jsonPun(": "), jsonVal('"../../../../dev/null"', C.warn)],
    [jsonPun("}")],
  ]);
  kidLoader().setLines([
    [
      { t: "readFile(", c: C.silver },
      { t: '"/keys/"', c: C.silver },
      { t: " + header.kid)", c: C.warn },
    ],
    [{ t: '→ "/keys/../../../../dev/null"', c: C.warn }],
    [{ t: '→ "/dev/null"   # always empty', c: C.header }],
    [{ t: 'returns ""  → forge with empty secret', c: C.warn }],
  ]);

  yield* shot("15", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["15"] - 0.6;

    yield* w15().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* bug5().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(kidHeader().box().opacity(1, 0.3), kidHeader().revealLines(0.9));
    t += 1.2;
    yield* cursor15().opacity(1, 0.25);
    t += 0.25;
    yield* cursor15().position([-330, -120], 0.5, easeInOutCubic);
    t += 0.5;
    yield* all(
      kidHeader().span(2, 2).scale(1.15, 0.25, easeOutBack),
      kidHeader().span(2, 2).scale(1, 0.2),
    );
    t += 0.45;
    yield* cursor15().opacity(0, 0.2);
    t += 0.2;
    // kid value flows into the key loader
    yield* kidArrow().opacity(0.9, 0.3);
    t += 0.3;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    yield* all(kidLoader().box().opacity(1, 0.3), kidLoader().revealLines(1.2));
    t += 1.5;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;
    yield* sqliChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* jkuChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    let idle = budget - t;
    while (idle > 1.2) {
      yield* all(kidHeader().span(2, 2).scale(1.06, 0.55, easeInOutCubic));
      yield* all(kidHeader().span(2, 2).scale(1, 0.55, easeInOutCubic));
      idle -= 1.1;
    }
  })(), w15());
});
