// Scene 06 — Final boss quiz (blocklist bypasses), the cheat-sheet table,
// and the outro: the bouncer gets an allowlist, the vault gets an iris valve.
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
  CodePanel,
  CompareTable,
  FA,
  HttpCard,
  IrisValve,
  MONO,
  Packet,
  Person,
  QuizTimer,
  SiteChip,
  Stamp,
  cameraTravel,
  type Span,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "12": 53.64, "13": 45.99, "14": 21.74 };

const CAPS: Record<string, string> = {
  "12": "Final boss: Acme blocklists 127.0.0.1, localhost and 169.254. Are they safe? Nope — fetch() follows redirects by default, and 127.0.0.1 in decimal is 2130706433. Or point your own DNS at loopback. Blocklists almost always lose.",
  "13": "Lock both down: strict Origin allowlists for CORS — never reflect untrusted headers. For SSRF: allowlist domains, https-only, re-validate redirects, isolate outbound fetchers, and enforce IMDSv2.",
  "14": "CORS governs what a browser will share across tabs; SSRF governs where your server is allowed to walk inside your own house. Respect both boundaries.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="DEFENSE" index="06" />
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

  // --- shot 12: the final boss quiz -------------------------------------------
  const quiz = createRef<Node>();
  const code = createRef<CodePanel>();
  const timer = createRef<QuizTimer>();
  const ans1 = createRef<Node>();
  const ans2 = createRef<Node>();
  const verdict = createRef<Node>();

  stage().add(
    <Node ref={quiz} opacity={0}>
      <CodePanel ref={code} title="acme-avatar-importer.js — PATCH v1" accent={C.mint} w={880} h={380} x={-420} y={-190} />
      <Node x={640} y={-300}>
        <QuizTimer ref={timer} />
      </Node>
      <Txt text={`${FA.circleQuestion}  NAME TWO WAYS PAST THIS BLOCKLIST`} fill={C.amber} fontFamily={MONO} fontSize={25} fontWeight={700} y={-380} x={140} offsetX={-1} />
      {/* answer 1: redirects */}
      <Node ref={ans1} x={440} y={40} opacity={0}>
        <Rect width={900} height={230} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
          <Txt text={`1. HTTP REDIRECTS — fetch() follows by default`} fill={C.coral} fontFamily={MONO} fontSize={23} fontWeight={700} x={-410} offsetX={-1} y={-80} />
          <SiteChip host="evil.com/cat.png ✓ passes check" icon={FA.circleCheck} iconColor={C.mint} x={-190} y={-10} w={520} h={56} />
          <Line points={[[-420, 44], [420, 44]]} stroke={C.coral} lineWidth={4} endArrow arrowSize={18} />
          <Txt text="302 → http://169.254.169.254" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} y={80} />
        </Rect>
      </Node>
      {/* answer 2: obfuscation / rebinding */}
      <Node ref={ans2} x={-420} y={220} opacity={0}>
        <Rect width={900} height={140} fill={C.panel} stroke={C.amber} lineWidth={2.5} clip>
          <Txt text={`2. IP OBFUSCATION · DNS REBINDING`} fill={C.amber} fontFamily={MONO} fontSize={23} fontWeight={700} x={-410} offsetX={-1} y={-42} />
          <Txt text="http://2130706433  =  127.0.0.1      evil.com. A → 127.0.0.1" fill={C.mintSoft} fontFamily={MONO} fontSize={21} y={22} />
        </Rect>
      </Node>
      <Stamp ref={verdict} text="BLOCKLISTS LOSE" color={C.coral} w={520} x={440} y={280} opacity={0} />
    </Node>,
  );

  const codeLines: Span[][] = [
    [{ t: "if (url.includes(\"127.0.0.1\")", c: C.coral }, { t: " ||", c: C.muted }],
    [{ t: "    url.includes(\"localhost\")", c: C.coral }, { t: " ||", c: C.muted }],
    [{ t: "    url.includes(\"169.254\")) {", c: C.coral }],
    [{ t: "  throw new Error(\"Blocked!\");", c: C.coral }],
    [{ t: "}", c: C.coral }],
    [{ t: "const res = await fetch(url);", c: C.mintSoft }, { t: " // follows redirects", c: C.muted }],
  ];
  code().setLines(codeLines);

  // @shot 12 — final boss
  yield* shot("12", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["12"] - 0.6;

    yield* quiz().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* code().revealLines(1.6);
    t += 1.6;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;

    // countdown over the code (visible tick capped at 6s)
    const remain = budget - t - 5.0;
    const countdown = Math.max(3, Math.round(remain));
    const tRun = Math.min(6, countdown);
    yield* timer().run(tRun);
    t += tRun;
    yield* waitFor(Math.max(0.02, countdown - tRun));
    t += countdown - tRun;

    // answer 1: redirects bend past the check
    yield* ans1().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    // answer 2: decimal + rebinding
    yield* ans2().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;
    yield* all(verdict().opacity(1, 0.25, easeInCubic), verdict().scale(1.5, 0.25, easeInCubic));
    t += 0.25;
    yield* verdict().scale(1, 0.25, easeOutBack);
    t += 0.25;

    let idle = budget - t;
    while (idle > 1.4) {
      yield* all(verdict().rotation(-2, 0.7, easeInOutCubic), ans1().y(34, 0.7, easeInOutCubic));
      yield* all(verdict().rotation(0, 0.7, easeInOutCubic), ans1().y(40, 0.7, easeInOutCubic));
      idle -= 1.4;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 13: the cheat sheet -------------------------------------------------
  const table = createRef<CompareTable>();
  const sheet = createRef<Node>();
  const ddChip = createRef<Rect>();

  stage().add(
    <Node ref={sheet} opacity={0}>
      <Txt text={`${FA.book}  THE CHEAT SHEET`} fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={4} y={-430} />
      <CompareTable
        ref={table}
        y={-20}
        data={[
          ["WHO IS TRICKED?", "the victim's browser", "your backend server"],
          ["ENFORCED BY", "browser (Same-Origin Policy)", "firewalls & server code"],
          ["PRIMARY RISK", "reading user data cross-origin", "internal net · localhost · metadata"],
          ["CORE DEFENSE", "strict Origin allowlist — never reflect", "domain allowlist · https-only · IMDSv2"],
        ]}
      />
      <Rect ref={ddChip} width={720} height={56} y={300} fill={C.panel} stroke={C.mint} lineWidth={2} layout alignItems="center" gap={14} opacity={0}>
        <Txt text={FA.shieldHalved} fill={C.mint} fontFamily={MONO} fontSize={22} />
        <Txt text="DEFENSE IN DEPTH — LAYERS, NOT LISTS" fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} letterSpacing={1} />
      </Rect>
    </Node>,
  );

  // @shot 13 — cheat sheet
  yield* shot("13", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["13"] - 0.6;

    // clear the final-boss set
    quiz().opacity(0);
    yield* sheet().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
    yield* table().reveal(0.55);
    t += 4 * 0.55;
    yield* ddChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;

    let idle = budget - t;
    while (idle > 1.6) {
      yield* all(table().scale(1.012, 0.8, easeInOutCubic));
      yield* all(table().scale(1, 0.8, easeInOutCubic));
      idle -= 1.6;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 14: outro — the fix, both sides --------------------------------------
  const outro = createRef<Node>();
  const bouncerSide = createRef<Node>();
  const allowlist = createRef<Rect>();
  const vaultSide = createRef<Node>();
  const iris = createRef<IrisValve>();
  const endTitle = createRef<Txt>();
  const endSub = createRef<Txt>();

  stage().add(
    <Node ref={outro} opacity={0}>
      {/* LEFT — bouncer with laminated allowlist */}
      <Node ref={bouncerSide} x={-480}>
        <Rect width={800} height={560} y={-60} fill={C.panel} stroke={C.mint} lineWidth={2.5} clip>
          <Rect width={800} height={52} y={-254} fill={C.raised}>
            <Txt text={`${FA.laptop}  CLIENT SIDE — FIXED`} fill={C.mint} fontFamily={MONO} fontSize={23} fontWeight={700} x={-382} offsetX={-1} />
          </Rect>
          <Node x={-190} y={100} scale={1.05}>
            <Person name="BOUNCER" color={C.mint} />
          </Node>
        </Rect>
        <Rect ref={allowlist} width={420} height={280} x={210} y={-88} fill={C.canvas} stroke={C.mint} lineWidth={3}>
          <Txt text={`${FA.listCheck}  ORIGIN ALLOWLIST`} fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} y={-108} />
          {["app.company.com", "partner.example.com"].map((h, i) => (
            <Node key={String(i)} y={-40 + i * 56}>
              <Txt text={FA.circleCheck} fill={C.mint} fontFamily={MONO} fontSize={22} x={-160} />
              <Txt text={h} fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={40} />
            </Node>
          ))}
          <Node y={72}>
            <Txt text={FA.xmark} fill={C.coral} fontFamily={MONO} fontSize={22} x={-160} />
            <Txt text="everything else" fill={C.coral} fontFamily={MONO} fontSize={20} x={40} />
          </Node>
          <Txt text="laminated — no reflections" fill={C.muted} fontFamily={MONO} fontSize={17} y={122} />
        </Rect>
      </Node>
      {/* RIGHT — vault with iris valve */}
      <Node ref={vaultSide} x={480}>
        <Rect width={800} height={560} y={-60} fill={C.panel} stroke={C.mint} lineWidth={2.5} clip>
          <Rect width={800} height={52} y={-254} fill={C.raised}>
            <Txt text={`${FA.server}  SERVER SIDE — FIXED`} fill={C.mint} fontFamily={MONO} fontSize={23} fontWeight={700} x={-382} offsetX={-1} />
          </Rect>
          <Node y={-110} scale={0.72}>
            <IrisValve ref={iris} r={95} />
          </Node>
          <Txt text="outbound fetches: allowlist + https-only + re-validate redirects" fill={C.mintSoft} fontFamily={MONO} fontSize={18} y={120} width={720} textAlign="center" />
          <Txt text="metadata: IMDSv2 (token required)" fill={C.amber} fontFamily={MONO} fontSize={18} y={170} />
        </Rect>
      </Node>
      {/* end title */}
      <Txt ref={endTitle} text="KNOW WHO HOLDS THE KEYS" fill={C.ink} fontFamily={MONO} fontSize={58} fontWeight={800} letterSpacing={6} y={392} opacity={0} />
      <Txt ref={endSub} text="CORS & SSRF — EXPLAINED" fill={C.muted} fontFamily={MONO} fontSize={22} letterSpacing={5} y={440} opacity={0} />
    </Node>,
  );

  // @shot 14 — outro
  yield* shot("14", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["14"] - 0.6;

    // clear the cheat sheet
    sheet().opacity(0);
    yield* outro().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "push", 0.9);
    t += 0.9;

    // allowlist stamps in; iris cracks open for verified traffic only
    yield* all(
      allowlist().opacity(1, 0.45, easeOutCubic),
      allowlist().scale(1.06, 0.45, easeOutBack),
    );
    t += 0.45;
    yield* allowlist().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* iris().open(0.9);
    t += 0.9;

    yield* all(
      endTitle().opacity(1, 0.5, easeOutCubic),
      endTitle().y(386, 0.5, easeOutCubic),
      endSub().opacity(1, 0.5, easeOutCubic),
      cameraTravel(stage(), "pull", 0.9),
    );
    t += 0.9;
    yield* waitFor(Math.max(0.02, budget - t));
  })());
});
