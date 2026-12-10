// Scene 04 — PART 4: WHAT TO CHECK WHEN AUDITING JWTs. Four-point checklist,
// algorithm pinning fix, claims validation, storage/transport, QUIZ #3 +
// revocation architecture.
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
  ChecklistRow,
  CodeEditor,
  Packet,
  QuizCard,
  ServerChassis,
  TimerRing,
  VerdictBadge,
  type Span,
} from "../components";

const D: Record<string, number> = { "16": 11.46, "17": 34.31, "18": 27.08, "19": 33.2, "20": 36.08, "21": 39.42 };
const QT: Record<string, number> = { "20": 29.73 };

const CAPS: Record<string, string> = {
  "16": "Whenever you are reviewing production code or working through a JWT security challenge, you can verify the implementation by walking through four concrete checks.",
  "17": "First, confirm that the server verifies the signature on every protected route and enforces a strict, hardcoded allowlist of expected algorithms. The token's own header should never dictate how the server validates it. If you use HS256, make sure the secret is at least 32 random bytes from a cryptographic generator, and if you look up keys via kid, match the ID against a fixed allowlist of known keys rather than raw file paths or SQL queries.",
  "18": "Second, verify that the server validates the standard claims inside the payload. Every access token needs an exp timestamp so it eventually dies, and the server should check both iss for the expected issuer and aud for the intended audience. If an API skips the audience check, a legitimate token minted for your chat service can be replayed against your billing service and accepted as valid.",
  "19": "Third, check how the client stores and sends the token. Saving JWTs in localStorage leaves them exposed to any cross-site scripting bug on the page, because injected JavaScript can read them right out of storage. Storing the token in an HttpOnly, Secure, SameSite cookie keeps client-side scripts from touching it directly, and you should also make sure tokens are never placed in URL query strings where they leak into browser history and proxy logs.",
  "20": "Here is the final quiz. Suppose an employee is fired at 10:00 AM while holding an admin JWT that expires in seven days. IT deletes their account from the login database, and the employee logs out in the browser, having already copied the JWT string to a text file. Can they still call /api/delete-all at 10:05 AM, and how do you architect around this?",
  "21": "They still have full admin access for the entire week, because stateless servers validate the signature locally and never ask the database whether that user was deleted. That brings us to Check 4: planning for revocation. Keep JWT access tokens short-lived—around 5 to 15 minutes—and pair them with a server-tracked refresh token stored in an HttpOnly cookie with refresh token rotation. If your app requires an instant kill-switch before those 15 minutes expire, you will need to add a small Redis denylist for revoked token IDs.",
};

const jsonKey = (t: string): Span => ({ t, c: C.silver });
const jsonPun = (t: string): Span => ({ t, c: C.dim });
const jsonVal = (t: string, c: string = C.gold): Span => ({ t, c });

/** Compact rail of the four checks; #active is highlighted. */
function CheckRail({ active, y }: { active: number; y: number }) {
  const titles = [
    "Signature & Algorithm Pinning",
    "Standard Claims",
    "Client Storage & Transport",
    "Revocation Planning",
  ];
  return (
    <Node y={y}>
      {titles.map((t, i) => (
        <Rect
          y={(i - 1.5) * 74}
          width={470}
          height={62}
          fill={i === active ? C.raised : C.panel}
          stroke={i === active ? C.sig : C.rule}
          lineWidth={i === active ? 3 : 2}
          layout
          alignItems="center"
          paddingLeft={16}
          gap={14}
        >
          <Txt
            text={`${i + 1}`}
            fill={i === active ? C.sig : C.dim}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={800}
          />
          <Txt
            text={t}
            fill={i === active ? C.ink : C.muted}
            fontFamily={MONO}
            fontSize={18}
            fontWeight={i === active ? 700 : 400}
          />
          {i < active ? (
            <Txt text={FA.check} fill={C.valid} fontFamily={MONO} fontSize={17} />
          ) : null}
        </Rect>
      ))}
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="AUDIT CHECKLIST" index="04" />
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

  // ---------------- shot 16: the four checks -------------------------------
  const w16 = createRef<Node>();
  const rows16 = createRef<Node>();

  stage().add(
    <Node ref={w16} opacity={0}>
      <Txt text="JWT AUDIT CHECKLIST" fill={C.sig} fontFamily={MONO} fontSize={72} fontWeight={800} letterSpacing={6} y={-360} />
      <Node ref={rows16}>
        {[
          ["1", "Signature & Algorithm Pinning", "verify() + hardcoded algorithm allowlist"],
          ["2", "Standard Claims", "exp · nbf · iss · aud validated server-side"],
          ["3", "Client Storage & Transport", "HttpOnly cookies, never URLs"],
          ["4", "Revocation Planning", "short-lived tokens + refresh rotation"],
        ].map(([n, title, sub]) => (
          <Node key={n} y={-160 + (Number(n) - 1) * 140}>
            <ChecklistRow n={n} title={title} sub={sub} w={1180} />
          </Node>
        ))}
      </Node>
    </Node>,
  );

  yield* shot("16", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["16"] - 0.6;

    yield* w16().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    const rows = rows16().children();
    for (const row of rows) {
      row.opacity(0, 0);
      row.y(row.y() + 30, 0);
      yield* all(row.opacity(1, 0.3, easeOutCubic), row.y(row.y() - 30, 0.3, easeOutCubic));
      t += 0.28;
    }
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
  })(), w16());

  // ---------------- shot 17: check 1 — pinning ------------------------------
  const w17 = createRef<Node>();
  const fixCode = createRef<CodeEditor>();
  let hlAlgs: Rect;
  const xChips = createRef<Node>();
  const secretChip = createRef<Node>();
  const kidChip = createRef<Node>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <CheckRail active={0} y={30} />
      <CodeEditor
        ref={fixCode}
        x={560}
        y={-160}
        w={900}
        h={300}
        title="THE FIXED CALL"
        accent={C.valid}
        fs={25}
      />
      {/* algorithms highlight attaches imperatively after setLines */}
      <Node ref={xChips} x={560} y={110}>
        {[
          { text: 'alg: "none"', x: -430 },
          { text: "HS256 out-of-list", x: 0 },
          { text: "untrusted jku", x: 430 },
        ].map((c, i) => (
          <Node key={"xchip" + i} x={c.x}>
            <Rect width={400} height={52} fill={C.canvas} stroke={C.header} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
              <Txt text={FA.circleXmark} fill={C.header} fontFamily={MONO} fontSize={20} />
              <Txt text={c.text} fill={C.header} fontFamily={MONO} fontSize={19} fontWeight={700} />
            </Rect>
          </Node>
        ))}
      </Node>
      <Node ref={secretChip} x={560} y={230} opacity={0}>
        <Rect width={620} height={50} fill={C.panel} stroke={C.valid} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.key} fill={C.valid} fontFamily={MONO} fontSize={19} />
          <Txt text="HS256 SECRET ≥ 32 RANDOM BYTES" fill={C.valid} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={kidChip} x={560} y={300} opacity={0}>
        <Rect width={620} height={50} fill={C.panel} stroke={C.valid} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.listCheck} fill={C.valid} fontFamily={MONO} fontSize={19} />
          <Txt text="kid → FIXED ALLOWLIST, NOT FILE PATHS / SQL" fill={C.valid} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  fixCode().setLines([
    [{ t: "jwt.verify(token, publicKey, {", c: C.silver }],
    [
      { t: "  algorithms: ['RS256'],", c: C.valid },
      { t: "  // hardcoded allowlist", c: C.dim },
    ],
    [{ t: "});", c: C.silver }],
  ]);
  hlAlgs = fixCode().highlight(1, 0, 24, C.valid);
  hlAlgs.opacity(0.22);

  yield* shot("17", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["17"] - 0.6;

    yield* w17().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(fixCode().box().opacity(1, 0.3), fixCode().revealLines(0.8));
    t += 1.1;
    yield* hlAlgs.opacity(0.4, 0.35);
    t += 0.35;
    yield* xChips().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    yield* secretChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* kidChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    while (idle > 1.2) {
      yield* all(hlAlgs.opacity(0.4, 0.55, easeInOutCubic));
      yield* all(hlAlgs.opacity(0.22, 0.55, easeInOutCubic));
      idle -= 1.1;
    }
  })(), w17());

  // ---------------- shot 18: check 2 — claims -------------------------------
  const w18 = createRef<Node>();
  const claimBadges = createRef<Node>();
  const chatToken = createRef<CodeEditor>();
  const billing = createRef<ServerChassis>();
  const audArrow = createRef<Line>();
  const bounce = createRef<Node>();
  const audStamp = createRef<Node>();

  stage().add(
    <Node ref={w18} opacity={0}>
      <CheckRail active={1} y={30} />
      <Node ref={claimBadges} x={560} y={-300}>
        {["exp", "nbf", "iss", "aud"].map((c, i) => (
          <Node key={c} x={(i - 1.5) * 230}>
            <Rect width={200} height={62} fill={C.panel} stroke={C.sig} lineWidth={2.5}>
              <Txt text={c} fill={C.sig} fontFamily={MONO} fontSize={26} fontWeight={800} />
            </Rect>
          </Node>
        ))}
      </Node>
      <CodeEditor
        ref={chatToken}
        x={300}
        y={-60}
        w={620}
        h={240}
        title="TOKEN FOR chat-app"
        accent={C.payload}
        fs={23}
      />
      <ServerChassis ref={billing} x={820} y={30} w={380} h={190} title="BILLING-API" accent={C.warn} />
      <Line
        ref={audArrow}
        points={[[620, -60], [620, -60]]}
        stroke={C.payload}
        lineWidth={4}
        endArrow
        arrowSize={16}
      />
      <Node ref={bounce} x={300} y={140} opacity={0}>
        <Rect width={560} height={54} fill={C.panel} stroke={C.header} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.ban} fill={C.header} fontFamily={MONO} fontSize={20} />
          <Txt text="aud MISMATCH → REPLAY BLOCKED" fill={C.header} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={audStamp} x={820} y={170} opacity={0}>
        <Rect width={330} height={54} fill={C.canvas} stroke={C.header} lineWidth={3}>
          <Txt text="CHECK aud = audience" fill={C.header} fontFamily={MONO} fontSize={20} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  chatToken().setLines([
    [jsonPun("{"), jsonKey('"iss"'), jsonPun(": "), jsonVal('"auth.example.com"', C.payload), jsonPun(",")],
    [jsonKey('  "aud"'), jsonPun(": "), jsonVal('"chat-app"', C.warn)],
    [jsonPun("}")],
  ]);

  yield* shot("18", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["18"] - 0.6;

    yield* w18().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // claim badges cascade
    const badges = claimBadges().children();
    for (const b of badges) {
      b.opacity(0, 0);
      yield* b.opacity(1, 0.25, easeOutCubic);
      t += 0.25;
    }
    yield* all(chatToken().box().opacity(1, 0.3), chatToken().revealLines(0.8));
    t += 1.1;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    // token flies at billing-api — bounced: aud = chat-app
    audArrow().points([[620, -60], [620, -60]], 0);
    yield* audArrow().opacity(0.9, 0.2);
    t += 0.2;
    yield* audArrow().points([[620, -60], [640, 10]], 0.55, easeInOutCubic);
    t += 0.55;
    yield* all(
      audArrow().opacity(0, 0.25),
      bounce().opacity(1, 0.35, easeOutCubic),
      audStamp().opacity(1, 0.35, easeOutCubic),
    );
    t += 0.7;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(billing().y(42, 0.55, easeInOutCubic));
      yield* all(billing().y(30, 0.55, easeInOutCubic));
      idle -= 1.1;
      t += 1.1;
    }
  })(), w18());

  // ---------------- shot 19: check 3 — storage ------------------------------
  const w19 = createRef<Node>();
  const lsCode = createRef<CodeEditor>();
  const xssActor = createRef<Node>();
  const stolen = createRef<Node>();
  const cookieCard = createRef<CodeEditor>();
  const shield19 = createRef<Node>();
  const urlChip = createRef<Node>();

  stage().add(
    <Node ref={w19} opacity={0}>
      <CheckRail active={2} y={30} />
      <CodeEditor
        ref={lsCode}
        x={-560}
        y={-160}
        w={640}
        h={220}
        title="BROWSER — CLIENT JS"
        accent={C.header}
        fs={23}
      />
      <Node ref={xssActor} x={-560} y={60} opacity={0}>
        <Rect width={200} height={54} fill={C.warn}>
          <Txt text={`${FA.userSecret}  XSS SCRIPT`} fill={C.canvas} fontFamily={MONO} fontSize={20} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={stolen} x={-560} y={170} opacity={0}>
        <Packet label="jwt → attacker.dev" color={C.warn} w={420} />
      </Node>
      <CodeEditor
        ref={cookieCard}
        x={560}
        y={-160}
        w={700}
        h={260}
        title="SET-COOKIE — SERVER"
        accent={C.valid}
        fs={23}
      />
      <Node ref={shield19} x={560} y={80} opacity={0}>
        <Rect width={700} height={54} fill={C.canvas} stroke={C.valid} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={FA.shieldHalved} fill={C.valid} fontFamily={MONO} fontSize={20} />
          <Txt text="SCRIPTS CAN'T READ IT — client JS ISOLATED" fill={C.valid} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={urlChip} x={0} y={310} opacity={0}>
        <Rect width={900} height={54} fill={C.panel} stroke={C.warn} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={FA.link} fill={C.warn} fontFamily={MONO} fontSize={20} />
          <Txt text="NEVER IN URLS — LEAKS INTO HISTORY + PROXY LOGS" fill={C.warn} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  lsCode().setLines([
    [
      { t: "localStorage.", c: C.silver },
      { t: "getItem", c: C.header },
      { t: "('jwt')", c: C.silver },
    ],
    [{ t: "// any XSS reads it too", c: C.dim }],
  ]);
  cookieCard().setLines([
    [{ t: "Set-Cookie: token=…;", c: C.silver }],
    [{ t: "  HttpOnly;", c: C.valid }, { t: "  Secure;", c: C.valid }],
    [{ t: "  SameSite=Strict", c: C.valid }],
  ]);

  yield* shot("19", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["19"] - 0.6;

    yield* w19().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(lsCode().box().opacity(1, 0.3), lsCode().revealLines(0.7));
    t += 1.0;
    // XSS extracts the token
    yield* xssActor().opacity(1, 0.3);
    t += 0.3;
    yield* all(
      stolen().opacity(1, 0.3),
      stolen().position([-560, 230], 0.6, easeInOutCubic),
      cameraTravel(stage(), "track-left", 0.7),
    );
    t += 1.3;
    yield* stolen().opacity(0, 0.25);
    t += 0.25;
    // the cookie alternative blocks it
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    yield* all(cookieCard().box().opacity(1, 0.3), cookieCard().revealLines(0.9));
    t += 1.2;
    yield* shield19().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    yield* urlChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(shield19().scale(1.03, 0.55, easeInOutCubic));
      yield* all(shield19().scale(1, 0.55, easeInOutCubic));
      idle -= 1.1;
    }
  })(), w19());

  // ---------------- shot 20: QUIZ #3 ---------------------------------------
  const w20 = createRef<Node>();
  const quiz3 = createRef<QuizCard>();
  const q3Timeline = createRef<Node>();
  const timer3 = createRef<TimerRing>();

  stage().add(
    <Node ref={w20} opacity={0}>
      <Node y={-300}>
        <QuizCard
          ref={quiz3}
          n="3"
          question="Can they still call /api/delete-all at 10:05 AM — and how do you architect around this?"
        />
      </Node>
      <Node ref={q3Timeline} x={-160} y={100}>
        <Rect width={900} height={250} fill={C.panel} stroke={C.warn} lineWidth={2.5}>
          <Txt text={`${FA.userClock}  FIRED 10:00 AM`} fill={C.warn} fontFamily={MONO} fontSize={22} fontWeight={700} x={-320} y={-95} offsetX={-1} />
          <Txt text={`${FA.hourglass}  JWT exp: +7 DAYS`} fill={C.payload} fontFamily={MONO} fontSize={22} fontWeight={700} x={-320} y={-45} offsetX={-1} />
          <Txt text={`${FA.database}  AUTH DB ROW DELETED`} fill={C.header} fontFamily={MONO} fontSize={22} fontWeight={700} x={-320} y={5} offsetX={-1} />
          <Txt text={`${FA.rightFromBracket}  LOGGED OUT — TOKEN COPIED`} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} x={-320} y={55} offsetX={-1} />
          <Txt text={`${FA.file}  jwt.txt  ·  admin claims intact`} fill={C.warn} fontFamily={MONO} fontSize={22} fontWeight={700} x={-320} y={105} offsetX={-1} />
        </Rect>
      </Node>
      <Node x={700} y={100}>
        <TimerRing ref={timer3} seconds={5} />
      </Node>
    </Node>,
  );

  yield* shot("20", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["20"] - 0.6;

    yield* w20().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(
      quiz3().chip().scale(1.08, 0.35, easeOutBack),
      quiz3().chip().scale(1, 0.2, easeOutCubic),
    );
    t += 0.55;
    // timeline rows cascade while the scenario is narrated
    const tlRows = q3Timeline().children()[0].children();
    for (let i = 1; i < tlRows.length; i++) {
      tlRows[i].opacity(0, 0);
      yield* tlRows[i].opacity(1, 0.3, easeOutCubic);
      t += 0.3;
    }
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    yield* all(timer3().opacity(1, 0.35, easeOutCubic), timer3().scale(1.15, 0.35, easeOutCubic));
    t += 0.35;
    yield* timer3().scale(1, 0.25);
    t += 0.25;
    yield* waitFor(Math.max(0.02, QT["20"] - t));
    t = QT["20"];
    yield* timer3().run(5);
    t += 5;
    yield* all(timer3().scale(1.12, 0.1), timer3().scale(1, 0.1));
    t += 0.2;
  })(), w20());

  // ---------------- shot 21: YES + revocation architecture ------------------
  const w21 = createRef<Node>();
  const yes21 = createRef<Node>();
  const access21 = createRef<Node>();
  const rot21 = createRef<Node>();
  const refresh21 = createRef<Node>();
  const redis21 = createRef<Node>();

  stage().add(
    <Node ref={w21} opacity={0}>
      <Node ref={yes21} y={-370}>
        <VerdictBadge text="YES" color={C.valid} sub="ADMIN ACCESS FOR 7 DAYS" w={640} />
      </Node>
      <Node ref={access21} x={-640} y={-60} opacity={0}>
        <Rect width={640} height={220} fill={C.panel} stroke={C.sig} lineWidth={3}>
          <Rect width={640} height={46} y={-87} fill={C.raised}>
            <Txt text={`${FA.key}  ACCESS TOKEN (JWT)`} fill={C.sig} fontFamily={MONO} fontSize={21} fontWeight={700} x={-302} offsetX={-1} />
          </Rect>
          <Txt text="exp: 15 MIN" fill={C.sig} fontFamily={MONO} fontSize={34} fontWeight={800} y={-20} />
          <Txt text="stateless — no DB check per request" fill={C.muted} fontFamily={MONO} fontSize={19} y={34} />
          <Txt text="expires fast, damage window tiny" fill={C.muted} fontFamily={MONO} fontSize={19} y={68} />
        </Rect>
      </Node>
      <Node ref={rot21} x={0} y={-60} opacity={0}>
        <Rect width={120} height={220} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text={FA.arrowsRotate} fill={C.valid} fontFamily={MONO} fontSize={34} y={-60} />
          <Txt text="rotate" fill={C.valid} fontFamily={MONO} fontSize={18} fontWeight={700} y={-10} />
          <Txt text="on use" fill={C.valid} fontFamily={MONO} fontSize={18} fontWeight={700} y={16} />
        </Rect>
      </Node>
      <Node ref={refresh21} x={640} y={-60} opacity={0}>
        <Rect width={640} height={220} fill={C.panel} stroke={C.valid} lineWidth={3}>
          <Rect width={640} height={46} y={-87} fill={C.raised}>
            <Txt text={`${FA.lock}  REFRESH TOKEN`} fill={C.valid} fontFamily={MONO} fontSize={21} fontWeight={700} x={-302} offsetX={-1} />
          </Rect>
          <Txt text="HttpOnly cookie · stored in DB" fill={C.silver} fontFamily={MONO} fontSize={21} y={-24} />
          <Txt text="rotated on every use" fill={C.silver} fontFamily={MONO} fontSize={21} y={14} />
          <Txt text="REVOCABLE — instant logout" fill={C.valid} fontFamily={MONO} fontSize={21} fontWeight={700} y={52} />
        </Rect>
      </Node>
      <Node ref={redis21} y={190} opacity={0}>
        <Rect width={980} height={54} fill={C.panel} stroke={C.warn} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={FA.bolt} fill={C.warn} fontFamily={MONO} fontSize={20} />
          <Txt text="INSTANT KILL-SWITCH: SMALL REDIS DENYLIST OF REVOKED TOKEN IDs" fill={C.warn} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("21", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["21"] - 0.6;

    yield* w21().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(
      yes21().scale(1.7, 0.3, easeInCubic),
      yes21().opacity(1, 0.2),
    );
    t += 0.5;
    yield* yes21().scale(1, 0.3, easeOutBack);
    t += 0.3;
    // why: stateless servers never ask the DB
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
    yield* access21().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* rot21().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* refresh21().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* redis21().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    let idle = budget - t;
    if (idle > 1.2) {
      yield* all(rot21().rotation(8, 0.55, easeInOutCubic));
      yield* all(rot21().rotation(0, 0.55, easeInOutCubic));
      idle -= 1.1;
    }
  })(), w21());
});
