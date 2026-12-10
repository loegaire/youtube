// Scene 02 — PART 2: HOW A JWT IS BUILT. Token string anatomy, decoded
// header/payload cards, HMAC signing + tamper demo, QUIZ #1, atob console,
// symmetric vs asymmetric keys.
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
  arrow,
  cameraTravel,
} from "../components";
import {
  AttackCursor,
  CodeEditor,
  GateNode,
  KeyBadge,
  Packet,
  QuizCard,
  ServerChassis,
  TimerRing,
  TokenBar,
  VerdictBadge,
  type Span,
} from "../components";

// Shot durations (s) + quiz timer starts — rewritten by scripts/retime.py
const D: Record<string, number> = { "4": 9.7, "5": 22.78, "6": 34.67, "7": 25.52, "8": 32.06, "9": 34.14 };
// body-relative second the countdown starts (≈ speech end)
const QT: Record<string, number> = { "7": 19.17 };

const CAPS: Record<string, string> = {
  "4": "Under the hood, a JWT is a plain text string made of three Base64URL-encoded sections separated by periods.",
  "5": "The first section is the header, which declares the token type and the signing algorithm used to create it, such as HS256. The second section is the payload, which carries the actual data called claims—things like the user's subject ID, their permission role, and a Unix timestamp showing when the token expires.",
  "6": "The third section is the signature. To build it, the server takes the encoded header and the encoded payload, combines them with a secret key, and runs them through the signing algorithm. When the token comes back on a later request, the server runs that exact same calculation and compares the result to the signature attached to the token. If anyone alters even a single letter in the payload—like changing user to admin—the math comes out completely different and the server rejects the request.",
  "7": "Before we go further, take five seconds to check your understanding on this example. Suppose a developer puts an API key inside this payload, and an attacker grabs the token from a log file. Can the attacker read that api_key without knowing the server's signing secret?",
  "8": "They can read it immediately, because Base64URL only encodes the JSON so it travels safely inside HTTP headers and URLs without breaking anything. Standard JWTs provide zero encryption on their own, so anyone holding the string can decode the header and payload in one line of JavaScript. You should keep passwords, API keys, and sensitive personal data completely out of a regular JWT payload.",
  "9": "You also need to know the two ways signing keys work. Symmetric algorithms like HS256 use one shared secret to both sign and verify tokens, which works when a single backend handles both jobs. Asymmetric algorithms like RS256 or ES256 use a private key on the authentication server to sign tokens, while every other microservice gets a copy of the public key so they can verify tokens without ever gaining the ability to forge new ones.",
};

// real values (HS256, secret "secret123" — cracked later in Part 3)
const B64_HDR = "eyJhbG...VCJ9";
const B64_PL = "eyJzdW...AwfQ";
const B64_SIG = "SWcp-tEdX3RFkqi8b78Ao_fQ4KR_FU0ZgJ1WIuXeEy8";
const B64_SIG_ADMIN = "mrUN-IKENCoQP4ryB8ul-_A6WeMI8ThNutU7E2qLEGA";

const jsonKey = (t: string): Span => ({ t, c: C.silver });
const jsonPun = (t: string): Span => ({ t, c: C.dim });
const jsonVal = (t: string, c: string = C.gold): Span => ({ t, c });

function SegmentRow({
  label,
  text,
  color,
  y,
  fs = 21,
}: {
  label: string;
  text: string;
  color: string;
  y: number;
  fs?: number;
}) {
  const lines: string[] = [];
  for (let i = 0; i < text.length; i += 44) lines.push(text.slice(i, i + 44));
  return (
    <Node x={0} y={y}>
      <Rect width={980} height={fs * lines.length + 64} fill={C.panel} stroke={color} lineWidth={2.5}>
        <Rect width={240} height={40} y={-fs * lines.length / 2 - 32 + 20} fill={color}>
          <Txt text={label} fill={C.canvas} fontFamily={MONO} fontSize={17} fontWeight={800} letterSpacing={3} />
        </Rect>
        <Node y={fs * lines.length / 2 - 8}>
          {lines.map((ln, i) => (
            <Txt
              key={label + i}
              text={ln}
              fill={color}
              fontFamily={MONO}
              fontSize={fs}
              y={(i - (lines.length - 1) / 2) * (fs + 6)}
              opacity={0.95}
            />
          ))}
        </Node>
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
      <Backdrop tag="INSIDE THE TOKEN" index="02" />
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

  // ---------------- shot 4: the three-segment string -----------------------
  const w4 = createRef<Node>();
  const bar = createRef<TokenBar>();
  const rows = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <Node y={-60}>
        <TokenBar ref={bar} parts={[B64_HDR, B64_PL, B64_SIG]} fs={20} gap={18} />
      </Node>
      <Node ref={rows} opacity={0}>
        <SegmentRow label="HEADER" text={B64_HDR} color={C.header} y={-230} />
        <SegmentRow label="PAYLOAD" text={B64_PL} color={C.payload} y={-60} />
        <SegmentRow label="SIGNATURE" text={B64_SIG} color={C.sig} y={130} />
        <Txt text="." fill={C.ink} fontFamily={MONO} fontSize={54} fontWeight={800} x={-560} y={-145} />
        <Txt text="." fill={C.ink} fontFamily={MONO} fontSize={54} fontWeight={800} x={-560} y={35} />
      </Node>
    </Node>,
  );

  yield* shot("4", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["4"] - 0.6;

    yield* w4().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // the two dots swell and light up, splitting the string
    yield* all(
      bar().dot(0).scale(1.8, 0.35, easeOutBack),
      bar().dot(1).scale(1.8, 0.35, easeOutBack),
    );
    t += 0.35;
    yield* all(
      bar().plate(0).opacity(1, 0.3),
      bar().plate(1).opacity(1, 0.3),
      bar().plate(2).opacity(1, 0.3),
      bar().seg(0).fill(C.header, 0),
      bar().seg(1).fill(C.payload, 0),
      bar().seg(2).fill(C.sig, 0),
    );
    t += 0.3;
    // separate into the three labeled rows
    yield* all(
      bar().opacity(0, 0.4, easeInCubic),
      bar().scale(1.15, 0.4, easeInCubic),
      rows().opacity(1, 0.5, easeOutCubic),
      cameraTravel(stage(), "pull", 0.8),
    );
    t += 0.9;
    let idle = budget - t;
    while (idle > 1.0) {
      yield* all((rows().children()[2] as Node).scale(1.03, 0.5, easeInOutCubic));
      yield* all((rows().children()[2] as Node).scale(1, 0.5, easeInOutCubic));
      idle -= 1.0;
    }
  })(), w4());

  // ---------------- shot 5: header + payload decoded ------------------------
  const w5 = createRef<Node>();
  const hdrCard = createRef<CodeEditor>();
  const plCard = createRef<CodeEditor>();

  stage().add(
    <Node ref={w5} opacity={0}>
      <CodeEditor
        ref={hdrCard}
        x={-430}
        y={-60}
        w={640}
        h={330}
        title="HEADER — DECODED"
        accent={C.header}
        fs={28}
      />
      <CodeEditor
        ref={plCard}
        x={430}
        y={-60}
        w={680}
        h={330}
        title="PAYLOAD — CLAIMS"
        accent={C.payload}
        fs={28}
      />
      <Node x={-430} y={190}>
        <Tag text="TOKEN TYPE + SIGNING ALGORITHM" color={C.header} />
      </Node>
      <Node x={430} y={190}>
        <Tag text="CLAIMS = THE DATA CARRIED INSIDE" color={C.payload} />
      </Node>
    </Node>,
  );

  hdrCard().setLines([
    [jsonPun("{"), jsonKey('"alg"'), jsonPun(": "), jsonVal('"HS256"', C.header), jsonPun(",")],
    [jsonKey('  "typ"'), jsonPun(": "), jsonVal('"JWT"', C.header)],
    [jsonPun("}")],
  ]);
  plCard().setLines([
    [jsonPun("{"), jsonKey('"sub"'), jsonPun(": "), jsonVal('"42"', C.payload), jsonPun(",")],
    [jsonKey('  "role"'), jsonPun(": "), jsonVal('"user"', C.payload), jsonPun(",")],
    [jsonKey('  "exp"'), jsonPun(": "), jsonVal("1780000000", C.payload)],
    [jsonPun("}")],
  ]);

  yield* shot("5", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["5"] - 0.6;

    yield* w5().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // header unfolds
    yield* all(
      hdrCard().box().scale.y(0.12, 0.4, easeInCubic),
      hdrCard().box().opacity(1, 0.2),
    );
    t += 0.4;
    yield* all(hdrCard().box().scale.y(1, 0.5, easeOutCubic), hdrCard().revealLines(0.8));
    t += 1.3;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    // payload unfolds beside it
    yield* all(
      plCard().box().scale.y(0.12, 0.4, easeInCubic),
      plCard().box().opacity(1, 0.2),
    );
    t += 0.4;
    yield* all(plCard().box().scale.y(1, 0.5, easeOutCubic), plCard().revealLines(1.0));
    t += 1.5;
    // labels settle under the cards
    yield* all(
      w5().children()[2].opacity(1, 0.4, easeOutCubic),
      w5().children()[3].opacity(1, 0.4, easeOutCubic),
    );
    t += 0.4;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    // ambient: exp timestamp pulse
    let idle = budget - t;
    while (idle > 1.0) {
      yield* all(plCard().span(2, 2).scale(1.12, 0.5, easeInOutCubic));
      yield* all(plCard().span(2, 2).scale(1, 0.5, easeInOutCubic));
      idle -= 1.0;
    }
  })(), w5());

  // ---------------- shot 6: HMAC signature + tamper -------------------------
  const w6 = createRef<Node>();
  const chipHdr = createRef<Node>();
  const chipPl = createRef<Node>();
  const hmacBox = createRef<Node>();
  const hmacBar = createRef<Rect>();
  const keyBadge = createRef<Node>();
  const sigBlock = createRef<Rect>();
  const sigText = createRef<Txt>();
  const gate = createRef<GateNode>();
  const cursor = createRef<Node>();
  const plMini = createRef<CodeEditor>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <Node ref={chipHdr} x={-620} y={-300} opacity={0}>
        <Rect width={420} height={54} fill={C.panel} stroke={C.header} lineWidth={2.5}>
          <Txt text={B64_HDR.slice(0, 26) + "…"} fill={C.header} fontFamily={MONO} fontSize={20} />
        </Rect>
      </Node>
      <Node ref={chipPl} x={-620} y={-210} opacity={0}>
        <Rect width={420} height={54} fill={C.panel} stroke={C.payload} lineWidth={2.5}>
          <Txt text={B64_PL.slice(0, 26) + "…"} fill={C.payload} fontFamily={MONO} fontSize={20} />
        </Rect>
      </Node>
      <Node ref={hmacBox} x={20} y={-255}>
        <Rect width={560} height={130} fill={C.panel} stroke={C.sig} lineWidth={3}>
          <Txt text={`${FA.fileCode}  HMAC-SHA256`} fill={C.sig} fontFamily={MONO} fontSize={30} fontWeight={800} y={-22} />
          <Txt text={'sign(header + "." + payload, secret)'} fill={C.muted} fontFamily={MONO} fontSize={19} y={30} />
        </Rect>
        <Rect ref={hmacBar} width={0} height={8} y={74} x={0} fill={C.sig} />
      </Node>
      <Node ref={keyBadge} x={20} y={-130} opacity={0}>
        <KeyBadge text="SERVER SECRET" kind="gold-secret" w={340} />
      </Node>
      <Rect ref={sigBlock} x={600} y={-255} width={560} height={130} fill={C.panel} stroke={C.sig} lineWidth={3} opacity={0}>
        <Txt text={`${FA.pen}  SIGNATURE`} fill={C.sig} fontFamily={MONO} fontSize={22} fontWeight={800} y={-38} />
        <Txt
          ref={sigText}
          text={B64_SIG}
          fill={C.sig}
          fontFamily={MONO}
          fontSize={17}
          width={500}
          textAlign="center"
          y={16}
        />
      </Rect>
      <CodeEditor
        ref={plMini}
        x={-560}
        y={160}
        w={560}
        h={280}
        title="PAYLOAD"
        accent={C.payload}
        fs={25}
      />
      <Node ref={cursor} x={-560} y={60} opacity={0}>
        <AttackCursor />
      </Node>
      <GateNode ref={gate} x={430} y={190} w={520} h={150} title="SIGNATURE COMPARE" />
      <Line points={[[-280, -210], [-220, -255]]} stroke={C.dim} lineWidth={3} endArrow arrowSize={13} />
      <Line points={[[-280, -215], [-220, -240]]} stroke={C.dim} lineWidth={3} endArrow arrowSize={13} />
    </Node>,
  );

  plMini().setLines([
    [jsonPun("{"), jsonKey('"sub"'), jsonPun(": "), jsonVal('"42"', C.payload), jsonPun(",")],
    [jsonKey('  "role"'), jsonPun(": "), jsonVal('"user"', C.payload)],
    [jsonPun("}")],
  ]);

  yield* shot("6", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["6"] - 0.6;

    yield* w6().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // header + payload flow into HMAC
    yield* all(chipHdr().opacity(1, 0.3), chipPl().opacity(1, 0.3));
    t += 0.3;
    yield* all(
      chipHdr().position([20, -330], 0.7, easeInOutCubic),
      chipPl().position([20, -300], 0.7, easeInOutCubic),
      keyBadge().opacity(1, 0.5, easeOutCubic),
      keyBadge().y(-130, 0.5, easeOutCubic),
    );
    t += 1.2;
    yield* all(chipHdr().opacity(0, 0.25), chipPl().opacity(0, 0.25));
    t += 0.25;
    // the algorithm runs
    yield* hmacBar().width(560, 1.0, easeInOutCubic);
    t += 1.0;
    // cyan signature out
    yield* all(
      sigBlock().opacity(1, 0.4, easeOutCubic),
      sigBlock().x(600, 0.4, easeOutCubic),
      cameraTravel(stage(), "push", 0.8),
    );
    t += 1.2;
    yield* all(sigBlock().scale(1.05, 0.2), sigBlock().scale(1, 0.2));
    t += 0.4;
    // attacker edits role
    yield* cursor().opacity(1, 0.3);
    t += 0.3;
    yield* cursor().position([-700, 25], 0.7, easeInOutCubic);
    t += 0.7;
    plMini().setSpan(1, 2, '"admin"', C.warn);
    yield* all(plMini().span(1, 2).scale(1.25, 0.25, easeOutBack), plMini().span(1, 2).scale(1, 0.2));
    t += 0.45;
    yield* cursor().position([-380, 120], 0.6, easeInOutCubic);
    t += 0.6;
    yield* cursor().opacity(0, 0.25);
    t += 0.25;
    // recompute → different signature → rejected
    yield* all(
      sigText().text(B64_SIG_ADMIN, 0),
      sigText().fill(C.header, 0),
      sigBlock().stroke(C.header, 0),
      hmacBar().fill(C.header, 0),
    );
    t += 0.01;
    yield* all(sigBlock().scale(1.06, 0.3), sigBlock().scale(1, 0.3));
    t += 0.6;
    yield* gate().verdict(false, "MISMATCH — REJECTED", 0.6);
    t += 0.6;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(sigBlock().rotation(-1.2, 0.5, easeInOutCubic));
      yield* all(sigBlock().rotation(0, 0.5, easeInOutCubic));
      idle -= 1.0;
      t += 1.0;
    }
  })(), w6());

  // ---------------- shot 7: QUIZ #1 ----------------------------------------
  const w7 = createRef<Node>();
  const quiz1 = createRef<QuizCard>();
  const q1Payload = createRef<CodeEditor>();
  const timer1 = createRef<TimerRing>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <Node y={-300}>
        <QuizCard
          ref={quiz1}
          n="1"
          question="If someone intercepts this JWT from browser storage or a log file, can they read api_key without knowing the server's secret?"
        />
      </Node>
      <CodeEditor
        ref={q1Payload}
        x={-240}
        y={140}
        w={760}
        h={300}
        title="DECODED PAYLOAD"
        accent={C.payload}
        fs={25}
      />
      <Node x={640} y={140}>
        <TimerRing ref={timer1} seconds={5} />
      </Node>
    </Node>,
  );

  q1Payload().setLines([
    [jsonPun("{"), jsonKey('"sub"'), jsonPun(": "), jsonVal('"42"', C.payload), jsonPun(",")],
    [jsonKey('  "email"'), jsonPun(": "), jsonVal('"alex@mail.com"', C.payload), jsonPun(",")],
    [jsonKey('  "api_key"'), jsonPun(": "), jsonVal('"«redacted:sk_live_…»"', C.warn)],
    [jsonPun("}")],
  ]);

  yield* shot("7", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["7"] - 0.6;

    yield* w7().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(
      quiz1().chip().scale(1.08, 0.35, easeOutBack),
      quiz1().chip().scale(1, 0.2, easeOutCubic),
    );
    t += 0.55;
    yield* all(
      q1Payload().box().opacity(1, 0.35),
      q1Payload().revealLines(0.9),
    );
    t += 1.25;
    yield* all(timer1().opacity(1, 0.35, easeOutCubic), timer1().scale(1.15, 0.35, easeOutCubic));
    t += 0.35;
    yield* timer1().scale(1, 0.25);
    t += 0.25;
    // countdown lands exactly on the 5s silence window
    yield* waitFor(Math.max(0.02, QT["7"] - t));
    t = QT["7"];
    yield* timer1().run(5);
    t += 5;
    yield* all(timer1().scale(1.12, 0.1), timer1().scale(1, 0.1));
    t += 0.2;
    yield* waitFor(Math.max(0.02, budget - t));
  })(), w7());

  // ---------------- shot 8: YES — atob() console ----------------------------
  const w8 = createRef<Node>();
  const yes = createRef<Node>();
  const console_ = createRef<CodeEditor>();
  const consoleLine = createRef<Node>();
  const zeroEnc = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <Node ref={yes} y={-330}>
        <VerdictBadge text="YES" color={C.valid} sub="READABLE BY ANYONE" w={470} />
      </Node>
      <CodeEditor
        ref={console_}
        x={0}
        y={60}
        w={980}
        h={330}
        title="BROWSER CONSOLE"
        accent={C.rule}
        fs={24}
      />
      <Node ref={consoleLine} x={0} y={-160} opacity={0}>
        <Packet label="token payload" sub="3rd line of the JWT" color={C.payload} w={360} />
      </Node>
      <Node ref={zeroEnc} x={0} y={300} opacity={0}>
        <Rect width={760} height={54} fill={C.panel} stroke={C.header} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={FA.triangleExclamation} fill={C.header} fontFamily={MONO} fontSize={20} />
          <Txt text="ZERO ENCRYPTION — KEEP SECRETS OUT OF PAYLOADS" fill={C.header} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  console_().setLines([
    [{ t: "> atob(token.split('.')[1])", c: C.sig }],
    [jsonPun("{"), jsonKey('"sub"'), jsonPun(": "), jsonVal('"42"', C.payload), jsonPun(",")],
    [jsonKey('  "email"'), jsonPun(": "), jsonVal('"alex@mail.com"', C.payload), jsonPun(",")],
    [jsonKey('  "api_key"'), jsonPun(": "), jsonVal('"«redacted:sk_live_…»"', C.warn)],
    [jsonPun("}")],
  ]);

  yield* shot("8", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["8"] - 0.6;

    yield* w8().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(
      yes().scale(1.7, 0.3, easeInCubic),
      yes().opacity(1, 0.2),
    );
    t += 0.5;
    yield* yes().scale(1, 0.3, easeOutBack);
    t += 0.3;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // the payload drops into the console and decodes instantly
    yield* consoleLine().opacity(1, 0.3);
    t += 0.3;
    yield* all(consoleLine().position([0, -30], 0.7, easeInOutCubic), consoleLine().opacity(0, 0.5));
    t += 1.0;
    yield* console_().revealLines(1.4);
    t += 1.4;
    yield* all(
      console_().span(3, 2).scale(1.15, 0.3, easeOutBack),
      console_().span(3, 2).scale(1, 0.25),
    );
    t += 0.55;
    yield* zeroEnc().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(console_().span(3, 2).fill(C.header, 0.2));
      idle -= 0.3;
      t += 0.3;
    }
  })(), w8());

  // ---------------- shot 9: symmetric vs asymmetric -------------------------
  const w9 = createRef<Node>();
  const symKey = createRef<Node>();
  const asymSign = createRef<Line>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <Line points={[[0, -420], [0, 400]]} stroke={C.rule} lineWidth={3} lineDash={[14, 12]} />
      {/* symmetric */}
      <Node x={-480}>
        <Tag text="SYMMETRIC — HS256" color={C.gold} x={0} y={-390} />
        <ServerChassis x={-220} y={-140} w={330} h={170} title="AUTH SERVER" accent={C.sig} />
        <ServerChassis x={220} y={-140} w={330} h={170} title="API SERVER" accent={C.sig} />
        <Node ref={symKey} x={0} y={-30}>
          <KeyBadge text="ONE SHARED SECRET" kind="gold-secret" w={380} />
        </Node>
        <Line points={[[-60, -60], [60, -60]]} stroke={C.gold} lineWidth={3.5} endArrow arrowSize={14} />
        <Txt text="signs" fill={C.gold} fontFamily={MONO} fontSize={17} y={-84} x={0} />
        <Line points={[[60, -6], [-60, -6]]} stroke={C.gold} lineWidth={3.5} endArrow arrowSize={14} />
        <Txt text="verifies" fill={C.gold} fontFamily={MONO} fontSize={17} y={-30} x={0} />
        <Txt text="both jobs, one key" fill={C.muted} fontFamily={MONO} fontSize={18} y={40} fontStyle="italic" />
      </Node>
      {/* asymmetric */}
      <Node x={480}>
        <Tag text="ASYMMETRIC — RS256 · ES256" color={C.valid} x={0} y={-390} />
        <ServerChassis x={-260} y={-60} w={330} h={190} title="AUTH SERVER" accent={C.gold} />
        <Node x={-260} y={100}>
          <KeyBadge text="PRIVATE KEY" kind="gold-private" w={300} />
        </Node>
        {[
          { y: -200, label: "BILLING" },
          { y: -40, label: "PROFILE" },
          { y: 120, label: "NOTIFICATIONS" },
        ].map((s, i) => (
          <Node key={"svc" + i} x={300} y={s.y}>
            <ServerChassis w={320} h={96} title={s.label} accent={C.silver} />
            <Node y={64}>
              <KeyBadge text="PUBLIC KEY" kind="silver-public" w={280} h={48} />
            </Node>
          </Node>
        ))}
        <Line
          ref={asymSign}
          points={[[-80, -70], [80, -70]]}
          stroke={C.gold}
          lineWidth={3.5}
          endArrow
          arrowSize={14}
        />
        <Txt text="signs · private key" fill={C.gold} fontFamily={MONO} fontSize={17} y={-96} x={0} />
        <Line points={[[-80, -20], [80, -20]]} stroke={C.silver} lineWidth={3.5} endArrow arrowSize={14} />
        <Txt text="verifies · public key" fill={C.silver} fontFamily={MONO} fontSize={17} y={6} x={0} />
      </Node>
    </Node>,
  );

  yield* shot("9", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["9"] - 0.6;

    yield* w9().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "track-left", 0.9);
    t += 0.9;
    // symmetric key ping-pongs between the two boxes
    for (let i = 0; i < 2; i++) {
      yield* all(symKey().position([60, -30], 0.5, easeInOutCubic));
      yield* all(symKey().position([-60, -30], 0.5, easeInOutCubic));
      t += 2.0;
    }
    yield* cameraTravel(stage(), "track-right", 0.9);
    t += 0.9;
    // asymmetric: sign once, verify everywhere
    yield* asymSign().opacity(0.4, 0.2);
    t += 0.2;
    for (let i = 0; i < 3; i++) {
      yield* asymSign().opacity(1, 0.18);
      yield* asymSign().opacity(0.4, 0.3);
      t += 0.48;
    }
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
  })(), w9());
});
