// Scene 05 — PART 5. Fixing at the root: server-side truth + deny-by-default
// state machines, isolated endpoints + atomic transactions + idempotency, and
// quiz 2 (the patched checkout that still trusts a query flag).
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  Chip,
  C,
  CodeEditor,
  FA,
  MONO,
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
  TrustedFlow,
  pacer,
} from "../components";

const D: Record<string, number> = { "22": 24.733333333333334, "23": 16.566666666666666, "24": 27.3, "25": 20.033333333333335, "26": 11.3 };

const CAPS: Record<string, string> = {
  "22": "Enforce invariants on the server at every step. Send identifiers, not prices or privilege flags: look canonical values up in the database, and bound quantities to positive integers up to stock.",
  "23": "Build workflows as explicit deny-by-default state machines. Sessions start at zero privilege until role selection completes, and every commit endpoint verifies in server storage that each required prior step actually ran.",
  "24": "Split user and admin actions into separate endpoints with independent middleware. Enforce idempotency inside atomic transactions: a repeated token applies at most once, and locks close the race window.",
  "25": "Final check. Price is gone from POST /cart, and POST /cart/checkout verifies credit before redirecting to GET /cart/order-confirmation?order-confirmed=true. Is checkout secure? Six seconds.",
  "26": "Option two. Trusting a query flag instead of server-side paid state lets anyone skip checkout and ship unpaid goods.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BUSINESS LOGIC · PART 5" index="05" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 22: server-side truth, shields, DB bar -----------
  const w22 = createRef<Node>();
  const flow22 = createRef<TrustedFlow>();
  const shields = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const wires = [createRef<Line>(), createRef<Line>(), createRef<Line>()];
  const dbBar = createRef<Rect>();
  const priceCode = createRef<CodeEditor>();
  const guardCard = createRef<Rect>();
  const guardChip = createRef<Node>();

  stage().add(
    <Node ref={w22} opacity={0}>
      <TrustedFlow ref={flow22} y={-330} w={318} h={116} gap={64} fs={18} />
      {shields.map((r, i) => (
        <Node ref={r} x={-612 + i * 382 + 0} y={-268} opacity={0}>
          <Txt text={FA.shieldHalved} fill={C.mint} fontFamily={MONO} fontSize={24} />
        </Node>
      ))}
      {wires.map((r, i) => (
        <Line ref={r} points={[[-204 + (i - 1) * 382, -256], [-204 + (i - 1) * 382, -196]]} stroke={C.mint} lineWidth={3} />
      ))}
      <Rect ref={dbBar} y={-170} width={1500} height={52} fill={C.raised} stroke={C.mint} lineWidth={2.5} opacity={0}>
        <Txt text={`${FA.database}  SERVER DATABASE / SESSION STATE — the only source of truth`} fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} />
      </Rect>

      <CodeEditor ref={priceCode} x={-450} y={120} w={820} h={330} title="cart.js — canonical values" accent={C.rule} fs={22} dots={false} />
      <Rect ref={guardCard} x={490} y={120} width={720} height={330} fill={C.panel} stroke={C.mint} lineWidth={2.5} opacity={0}>
        <Txt text={`${FA.lock}  COMMIT GUARD`} x={-330} offsetX={-1} y={-128} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} letterSpacing={2} />
        <Txt text="if (order.status !== &quot;PAID_VERIFIED&quot;)" x={-330} offsetX={-1} y={-64} fill={C.coral} fontFamily={MONO} fontSize={19} />
        <Txt text="  return res.status(409).end();" x={-330} offsetX={-1} y={-26} fill={C.code} fontFamily={MONO} fontSize={19} />
        <Line points={[[-330, 16], [330, 16]]} stroke={C.rule} lineWidth={2} />
        <Txt text="prior steps must be proven in storage" x={-330} offsetX={-1} y={62} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Node ref={guardChip} y={120} opacity={0}>
          <Chip text={`${FA.check}  deny by default`} color={C.mint} size={19} />
        </Node>
      </Rect>
    </Node>,
  );

  yield* shot("22", (function* (): ThreadGenerator {
    const p = pacer(clock, D["22"]);
    const flow = flow22();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.lit(i);
    yield* w22().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.16);
    for (let i = 0; i < 3; i++) {
      shields[i]().x(flow.xs[i + 1] + 100);
      yield* all(shields[i]().opacity(1, 0.28, easeOutBack), wires[i]().end(1, 0.3));
    }
    wires[0]().end(1);
    wires[1]().end(1);
    wires[2]().end(1);
    yield* p.at(0.34);
    yield* all(dbBar().opacity(1, 0.4, easeOutCubic), dbBar().position.y(-176, 0.4, easeOutCubic));
    yield* p.at(0.44);
    priceCode().setLines(
      [
        [{ t: "const p   = ", c: C.mintSoft }, { t: "db.products.find(productId)", c: C.mint }],
        [{ t: "const qty = ", c: C.mintSoft }, { t: "req.body.quantity", c: C.coral }, { t: ";", c: C.mintSoft }],
        [{ t: "if (!Number.isInteger(qty) || qty < 1", c: C.amber }],
        [{ t: "  || qty > p.stock) return 400;", c: C.amber }],
        [{ t: "total = p.price * qty;   // never client price", c: C.dim }],
      ],
      54,
    );
    yield* priceCode().revealLines(1.2);
    yield* p.at(0.68);
    yield* guardCard().opacity(1, 0.4, easeOutCubic);
    yield* p.at(0.86);
    yield* guardChip().opacity(1, 0.3, easeOutBack);
    yield* p.end();
  })(), w22());

  // ---------------- shot 23: deny-by-default state machine ---------------
  const w23 = createRef<Node>();
  const flow23 = createRef<TrustedFlow>();
  const smCode = createRef<CodeEditor>();
  const rules = createRef<Rect>();
  const ruleChips = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const gate = createRef<Node>();

  stage().add(
    <Node ref={w23} opacity={0}>
      <TrustedFlow ref={flow23} y={-330} w={318} h={116} gap={64} fs={18} />
      <Node ref={gate} x={612} y={-246} opacity={0}>
        <Txt text={FA.lock} fill={C.mint} fontFamily={MONO} fontSize={30} />
      </Node>
      <CodeEditor ref={smCode} x={-450} y={130} w={820} h={340} title="workflow.js — state machine" accent={C.rule} fs={23} dots={false} />
      <Rect ref={rules} x={500} y={130} width={700} height={340} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
        <Txt text={`${FA.sliders}  DENY BY DEFAULT`} x={-320} offsetX={-1} y={-136} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} letterSpacing={2} />
        <Line points={[[-320, -98], [320, -98]]} stroke={C.rule} lineWidth={2} />
        <Node ref={ruleChips[0]} y={-44} opacity={0}>
          <Chip text={`${FA.userShield}  session.role = "NONE" at login`} color={C.mintSoft} size={19} />
        </Node>
        <Node ref={ruleChips[1]} y={28} opacity={0}>
          <Chip text={`${FA.listCheck}  allow-list of transitions, nothing implicit`} color={C.mintSoft} size={19} />
        </Node>
        <Node ref={ruleChips[2]} y={100} opacity={0}>
          <Chip text={`${FA.database}  commit verifies prior steps in storage`} color={C.amber} size={19} />
        </Node>
      </Rect>
    </Node>,
  );

  yield* shot("23", (function* (): ThreadGenerator {
    const p = pacer(clock, D["23"]);
    const flow = flow23();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(0);
    flow.lit(1);
    yield* w23().opacity(1, 0.45, easeOutCubic);
    smCode().setLines(
      [
        [{ t: "session.role = ", c: C.mintSoft }, { t: '"NONE"', c: C.mint }, { t: ";  // not admin", c: C.dim }],
        [{ t: "// only these transitions are allowed", c: C.dim }],
        [{ t: "ORDER: CART → PAID → SHIPPED", c: C.amber }],
        [{ t: "if (order.status !== ", c: C.mintSoft }, { t: '"PAID_VERIFIED"', c: C.amber }, { t: ")", c: C.mintSoft }],
        [{ t: "  return res.status(409).end();", c: C.coral }],
      ],
      54,
    );
    yield* smCode().revealLines(1.3);
    yield* p.at(0.4);
    flow.lit(2);
    flow.litLink(1);
    yield* p.at(0.5);
    flow.lit(3);
    flow.litLink(2);
    yield* all(gate().opacity(1, 0.3, easeOutBack), gate().position.y(-235, 0.35, easeOutCubic));
    yield* p.at(0.6);
    yield* rules().opacity(1, 0.4, easeOutCubic);
    for (let i = 0; i < 3; i++) {
      yield* ruleChips[i]().opacity(1, 0.28, easeOutBack);
      yield* p.at(0.72 + 0.09 * i);
    }
    yield* p.end();
  })(), w23());

  // ---------------- shot 24: isolated routes, atomic tx, idempotency -------
  const w24 = createRef<Node>();
  const dualBox = createRef<Node>();
  const routeA = createRef<Rect>();
  const routeB = createRef<Rect>();
  const txCode = createRef<CodeEditor>();
  const idemChip = createRef<Node>();
  const banner24 = createRef<Node>();

  stage().add(
    <Node ref={w24} opacity={0}>
      <Node ref={dualBox} y={-250}>
        <Rect width={900} height={92} fill={C.canvas} stroke={C.coral} lineWidth={3} lineDash={[12, 8]}>
          <Txt text="changePassword()   →   if (body.currentPassword) { ... } else { adminReset() }" fill={C.coral} fontFamily={MONO} fontSize={20} />
        </Rect>
      </Node>
      <Rect ref={routeA} x={-480} y={60} width={700} height={280} fill={C.panel} stroke={C.mint} lineWidth={2.5} opacity={0}>
        <Txt text={`${FA.user}  POST /account/change-password`} x={-320} offsetX={-1} y={-104} fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} />
        <Txt text="requires current password" x={-320} offsetX={-1} y={-48} fill={C.ink} fontFamily={MONO} fontSize={21} />
        <Txt text="user session only" x={-320} offsetX={-1} y={0} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt text="own middleware" x={-320} offsetX={-1} y={48} fill={C.dim} fontFamily={MONO} fontSize={19} />
      </Rect>
      <Rect ref={routeB} x={-480} y={-90} width={700} height={250} fill={C.panel} stroke={C.amber} lineWidth={2.5} opacity={0}>
        <Txt text={`${FA.userShield}  POST /admin/reset-password`} x={-320} offsetX={-1} y={-86} fill={C.amber} fontFamily={MONO} fontSize={19} fontWeight={700} />
        <Txt text="requires admin role" x={-320} offsetX={-1} y={-30} fill={C.ink} fontFamily={MONO} fontSize={21} />
        <Txt text="audit log · no fallthrough" x={-320} offsetX={-1} y={18} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt text="separate middleware" x={-320} offsetX={-1} y={66} fill={C.dim} fontFamily={MONO} fontSize={19} />
      </Rect>

      <CodeEditor ref={txCode} x={500} y={20} w={700} h={380} title="transaction.sql" accent={C.mint} fs={21} dots={false} />
      <Node ref={idemChip} x={500} y={236} opacity={0}>
        <Chip text={`${FA.lock}  one effect per idempotency key`} color={C.mint} size={19} />
      </Node>

      <Node ref={banner24} y={282} opacity={0}>
        <Rect width={1700} height={62} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Rect x={-850} width={10} height={62} fill={C.mint} />
          <Txt text="Single-purpose routes + atomic locks + idempotency keys close both the replay and the race gap" fill={C.ink} fontFamily={MONO} fontSize={22} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("24", (function* (): ThreadGenerator {
    const p = pacer(clock, D["24"]);
    yield* w24().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.12);
    // split the dual-use handler into two single-purpose routes
    yield* dualBox().opacity(0.35, 0.4);
    routeB().y(-250);
    routeB().opacity(0);
    routeA().y(-250);
    routeA().opacity(0);
    yield* all(
      routeB().opacity(1, 0.4, easeOutCubic),
      routeB().position.y(-90, 0.6, easeOutCubic),
      routeA().opacity(1, 0.4, easeOutCubic),
      routeA().position.y(60, 0.6, easeOutCubic),
    );
    yield* p.at(0.44);
    txCode().setLines(
      [
        [{ t: "BEGIN;", c: C.amber }],
        [{ t: "SELECT balance FROM wallets", c: C.code }],
        [{ t: "  WHERE id = $1 FOR UPDATE;", c: C.mint }],
        [{ t: "INSERT INTO effects(account_id, idem_key)", c: C.code }],
        [{ t: "  VALUES ($1, $2)", c: C.code }],
        [{ t: "  ON CONFLICT DO NOTHING;", c: C.coral }],
        [{ t: "COMMIT;", c: C.amber }],
      ],
      50,
    );
    yield* txCode().revealLines(1.3);
    yield* p.at(0.72);
    yield* idemChip().opacity(1, 0.3, easeOutBack);
    yield* p.at(0.84);
    yield* banner24().opacity(1, 0.4, easeOutCubic);
    yield* p.end();
  })(), w24());

  // ---------------- shot 25: quiz 2 (question + 6 s ring) ----------------
  const w25 = createRef<Node>();
  const card25 = createRef<Node>();
  const opts25 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring25 = createRef<TimerRing>();
  const cue25 = createRef<Node>();
  const Q2 =
    "Developers remove price from POST /cart and verify user.credit >= cart.total inside POST /cart/checkout, which then redirects the browser to GET /cart/order-confirmation?order-confirmed=true to ship the items in session.cart. Is checkout now secure?";

  stage().add(
    <Node ref={w25} opacity={0}>
      <Node ref={card25} y={-356}>
        <QuizCard n="2" question={Q2} w={1240} />
      </Node>
      <QuizOption ref={opts25[0]} n="1" text="Yes — prices come from the database and checkout verifies credit" w={1240} x={-40} y={-80} />
      <QuizOption ref={opts25[1]} n="2" text="No — GET /cart/order-confirmation?order-confirmed=true skips checkout and ships an unpaid cart" w={1240} x={-40} y={20} />
      <QuizOption ref={opts25[2]} n="3" text="Yes — browsers block users from typing query strings manually" w={1240} x={-40} y={128} />
      <TimerRing ref={ring25} seconds={6} x={700} y={-20} />
      <Node ref={cue25} y={220} opacity={0}>
        <Chip text={`${FA.stopwatch}  where does "paid" actually live?`} color={C.muted} size={20} />
      </Node>
    </Node>,
  );

  yield* shot("25", (function* (): ThreadGenerator {
    const p = pacer(clock, D["25"]);
    yield* w25().opacity(1, 0.45, easeOutCubic);
    card25().opacity(0);
    card25().position.y(-424);
    yield* all(card25().opacity(1, 0.4, easeOutCubic), card25().position.y(-356, 0.45, easeOutBack));
    for (const o of opts25) {
      o().opacity(0);
      o().position.x(-150);
    }
    for (const o of opts25) {
      yield* all(o().opacity(1, 0.24, easeOutCubic), o().position.x(-40, 0.3, easeOutBack));
    }
    yield* cue25().opacity(1, 0.3, easeOutCubic);
    yield* ring25().run(6);
    yield* p.end();
  })(), w25());

  // ---------------- shot 26: quiz 2 reveal ------------------------------
  const w26 = createRef<Node>();
  const card26 = createRef<Node>();
  const opts26 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const check26 = createRef<Txt>();
  const verdict26 = createRef<Node>();
  const note26 = createRef<Node>();
  const flash26 = createRef<Rect>();

  stage().add(
    <Node ref={w26} opacity={0}>
      <Node ref={card26} y={-356}>
        <QuizCard n="2" question={Q2} w={1240} />
      </Node>
      <QuizOption ref={opts26[0]} n="1" text="Yes — prices come from the database and checkout verifies credit" w={1240} x={-40} y={-80} />
      <QuizOption ref={opts26[1]} n="2" text="No — GET /cart/order-confirmation?order-confirmed=true skips checkout and ships an unpaid cart" w={1240} x={-40} y={20} />
      <QuizOption ref={opts26[2]} n="3" text="Yes — browsers block users from typing query strings manually" w={1240} x={-40} y={128} />
      <Txt ref={check26} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={34} x={540} y={20} opacity={0} />
      <Node ref={verdict26} x={700} y={-150} opacity={0}>
        <Stamp text="NOT SECURE" color={C.coral} size={26} rotate={-8} />
      </Node>
      <Node ref={note26} y={228} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  a query flag is not proof of payment`} color={C.coral} size={21} />
      </Node>
      <Rect ref={flash26} width={1920} height={1080} fill={C.coral} opacity={0} />
    </Node>,
  );

  yield* shot("26", (function* (): ThreadGenerator {
    const p = pacer(clock, D["26"]);
    yield* w26().opacity(1, 0.4, easeOutCubic);
    opts26[1]().highlight(true);
    opts26[0]().highlight(false);
    opts26[2]().highlight(false);
    yield* p.at(0.18);
    yield* all(
      check26().opacity(1, 0.2, easeOutBack),
      flash26().opacity(0.14, 0.12),
      flash26().opacity(0, 0.28),
    );
    verdict26().opacity(0);
    verdict26().scale(1.15);
    yield* all(verdict26().opacity(1, 0.25, easeOutBack), verdict26().scale(1, 0.28, easeOutBack));
    yield* p.at(0.5);
    yield* note26().opacity(1, 0.4, easeOutCubic);
    yield* p.end();
  })(), w26());
});
