// Scene 03 — PART 3. Skipped steps (insufficient workflow validation), the
// flawed state machine + sister-route rule breaks, and the race-condition
// adjacency between check and commit.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  type Reference,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  Chip,
  C,
  FA,
  MONO,
  ShotRunner,
  TrustedFlow,
  Win,
  cameraTravel,
  pacer,
} from "../components";

const D: Record<string, number> = { "15": 41.53333333333333, "16": 13.9, "17": 27.866666666666667, "18": 23.466666666666665, "19": 38.4 };

const ADMIN_Q = "'admin'";

const CAPS: Record<string, string> = {
  "15": "Picture a movie theater: the box office sells tickets out front, and the usher assumes anyone walking up the hallway already paid. If a side door opens into that hallway, you watch for free. Insufficient workflow validation works the same way.",
  "16": "Buy a one-dollar item first: checkout validates credit, then redirects to GET /cart/order-confirmation?order-confirmed=true. Now put the jacket in the cart, skip checkout, and request that URL directly. The commit handler never checks payment state, so it ships.",
  "17": "Behind every workflow sits a state machine. This lab's login briefly assigns admin rights before redirecting to /role-selector to step you down. Drop that request in the proxy, open /admin, and keep the privileges.",
  "18": "Rules break across sister routes too: changing your email to @dontwannacry.com after signup unlocks admin, alternating two single-use coupons defeats a check on only the last code, and discounted gift cards redeemed at full value loop store credit.",
  "19": "Look at the wire between step two and commit: that pause is a time-of-check to time-of-use window. Send twenty redemptions in parallel and all twenty read used=false before the first commit marks the coupon used.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BUSINESS LOGIC · PART 3" index="03" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 15: the theater analog + the $1 baseline trace ---
  const w15 = createRef<Node>();
  const flow15 = createRef<TrustedFlow>();
  const ticket15 = createRef<Node>();
  const usher15 = createRef<Node>();
  const sideDoor = createRef<Line>();
  const freeChip = createRef<Node>();
  const line15 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w15} opacity={0}>
      <TrustedFlow ref={flow15} y={-296} w={318} h={116} gap={64} fs={18} />
      <Win x={-460} y={70} w={760} h={350} title="THE ANALOGY" icon={FA.house} accent={C.rule}>
        <Node ref={ticket15} x={-220} y={-30} opacity={0}>
          <Rect width={240} height={110} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
            <Txt text="BOX OFFICE" fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} y={-22} />
            <Txt text="ticket sold" fill={C.muted} fontFamily={MONO} fontSize={18} y={18} />
          </Rect>
        </Node>
        <Line points={[[-96, -30], [10, -30]]} stroke={C.mint} lineWidth={3} endArrow arrowSize={14} />
        <Node ref={usher15} x={190} y={-30} opacity={0}>
          <Rect width={260} height={110} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
            <Txt text="USHER" fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} y={-22} />
            <Txt text="assumes you paid" fill={C.muted} fontFamily={MONO} fontSize={18} y={18} />
          </Rect>
        </Node>
        <Line ref={sideDoor} points={[[-330, 92], [-330, 20], [-90, 20], [90, -18]]} stroke={C.coral} lineWidth={3.5} endArrow arrowSize={15} />
        <Txt text="side door" x={-330} offsetX={-1} y={118} fill={C.coral} fontFamily={MONO} fontSize={18} />
        <Node ref={freeChip} x={130} y={126} opacity={0}>
          <Chip text={`${FA.check}  in for free`} color={C.coral} size={19} />
        </Node>
      </Win>

      <Win x={470} y={70} w={760} h={350} title="PROXY HISTORY · HAPPY PATH" icon={FA.plug} accent={C.mintSoft}>
        <Node ref={line15[0]} x={-340} y={-92} opacity={0}>
          <Txt text="1  POST /cart/checkout" x={0} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={21} />
        </Node>
        <Node ref={line15[1]} x={-340} y={-42} opacity={0}>
          <Txt text="2  validates credit → 302" x={0} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={21} />
        </Node>
        <Node ref={line15[2]} x={-340} y={8} opacity={0}>
          <Txt text="3  GET /cart/order-confirmation" x={0} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={20} />
        </Node>
        <Txt text="?order-confirmed=true" x={-340} offsetX={-1} y={48} fill={C.amber} fontFamily={MONO} fontSize={20} />
        <Line points={[[-340, 82], [340, 82]]} stroke={C.rule} lineWidth={2} />
        <Txt text="the commit step is just a GET" x={-340} offsetX={-1} y={112} fill={C.dim} fontFamily={MONO} fontSize={18} />
      </Win>
    </Node>,
  );

  yield* shot("15", (function* (): ThreadGenerator {
    const p = pacer(clock, D["15"]);
    const flow = flow15();
    for (const l of flow.links) l.end(1);
    flow.setHead(1, "STEP 1 · CART");
    flow.setHead(2, "STEP 2 · PAY");
    flow.setHead(3, "COMMIT · SHIP");
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    yield* w15().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.2);
    yield* all(ticket15().opacity(1, 0.3, easeOutBack), usher15().opacity(1, 0.3, easeOutBack));
    yield* p.at(0.3);
    sideDoor().end(0);
    yield* sideDoor().end(1, 0.9);
    yield* p.at(0.44);
    yield* freeChip().opacity(1, 0.3, easeOutBack);
    // the lab baseline trace
    yield* p.at(0.55);
    flow.lit(1);
    flow.lit(2);
    flow.litLink(1);
    for (const l of line15) yield* l().opacity(1, 0.3, easeOutCubic);
    yield* p.at(0.78);
    flow.lit(3);
    flow.litLink(2);
    yield* p.end();
  })(), w15());

  // ---------------- shot 16: the bypass arc ships an unpaid cart ----------
  const w16 = createRef<Node>();
  const flow16 = createRef<TrustedFlow>();
  const arc16 = createRef<Node>();
  const req16 = createRef<Node>();
  const handler16 = createRef<Node>();
  const shipped16 = createRef<Node>();
  const shipLine16 = createRef<Txt>();

  stage().add(
    <Node ref={w16} opacity={0}>
      <TrustedFlow ref={flow16} y={-190} w={330} h={126} gap={70} fs={19} />
      <Node ref={arc16} opacity={0}>
        <Chip text={`${FA.arrowsRotate}  skip step 2`} color={C.coral} size={18} y={-352} x={60} />
      </Node>
      <Win ref={req16} x={-500} y={130} w={700} h={260} title="REPEATER" icon={FA.plug} accent={C.coral}>
        <Txt text="GET /cart/order-confirmation" x={-320} offsetX={-1} y={-56} fill={C.mint} fontFamily={MONO} fontSize={21} />
        <Txt text="?order-confirmed=true" x={-320} offsetX={-1} y={-14} fill={C.amber} fontFamily={MONO} fontSize={21} />
        <Line points={[[-320, 30], [320, 30]]} stroke={C.rule} lineWidth={2} />
        <Txt text="no checkout request in between" x={-320} offsetX={-1} y={62} fill={C.coral} fontFamily={MONO} fontSize={18} />
      </Win>
      <Win ref={handler16} x={490} y={130} w={700} h={260} title="order-confirmation handler" icon={FA.code} accent={C.rule}>
        <Txt text="app.get('/cart/order-confirmation', (req, res) => {" x={-320} offsetX={-1} y={-56} fill={C.code} fontFamily={MONO} fontSize={17} />
        <Txt ref={shipLine16} text="  ship(session.cart);" x={-320} offsetX={-1} y={-14} fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} />
        <Txt text="});" x={-320} offsetX={-1} y={26} fill={C.code} fontFamily={MONO} fontSize={17} />
        <Txt text="// payment state never checked" x={-320} offsetX={-1} y={66} fill={C.dim} fontFamily={MONO} fontSize={18} />
      </Win>
      <Node ref={shipped16} x={0} y={310} opacity={0}>
        <Chip text={`${FA.paperPlane}  unpaid cart shipped`} color={C.coral} size={22} />
      </Node>
    </Node>,
  );

  yield* shot("16", (function* (): ThreadGenerator {
    const p = pacer(clock, D["16"]);
    const flow = flow16();
    for (const l of flow.links) l.end(1);
    flow.setHead(1, "STEP 1 · CART");
    flow.setHead(2, "STEP 2 · PAY");
    flow.setHead(3, "COMMIT · SHIP");
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(1);
    flow.lit(2);
    flow.lit(3);
    yield* w16().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.16);
    // draw the bypass arc over step 2
    const arc = flow.arc(1, 3, C.coral, 150);
    yield* arc.end(1, 1.0);
    yield* p.at(0.42);
    yield* arc16().opacity(1, 0.3, easeOutBack);
    flow.offStage(2, "never runs");
    yield* p.at(0.52);
    yield* all(req16().opacity(1, 0.4, easeOutCubic), handler16().opacity(1, 0.4, easeOutCubic));
    yield* p.at(0.7);
    shipLine16().fill(C.coral);
    yield* all(shipLine16().scale(1.1, 0.2), shipLine16().scale(1, 0.28, easeOutCubic));
    yield* p.at(0.86);
    yield* shipped16().opacity(1, 0.3, easeOutBack);
    yield* p.end();
  })(), w16());

  // ---------------- shot 17: flawed state machine, /role-selector dropped -
  const w17 = createRef<Node>();
  const flow17 = createRef<TrustedFlow>();
  const login17 = createRef<Node>();
  const sel17 = createRef<Rect>();
  const trash17 = createRef<Rect>();
  const admin17 = createRef<Rect>();
  const keepChip = createRef<Node>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <TrustedFlow ref={flow17} y={-296} w={318} h={116} gap={64} fs={18} />
      <Node ref={login17} x={-460} y={30} opacity={0}>
        <Win x={0} y={0} w={620} h={210} title="POST /login" icon={FA.key} accent={C.rule}>
          <Txt text={"session.role = \"admin\"   // temporary default"} x={-280} offsetX={-1} y={-40} fill={C.amber} fontFamily={MONO} fontSize={18} />
          <Txt text="302 → /role-selector" x={-280} offsetX={-1} y={14} fill={C.muted} fontFamily={MONO} fontSize={18} />
        </Win>
      </Node>

      <Rect ref={sel17} x={-460} y={230} width={620} height={92} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
        <Txt text={`GET /role-selector`} x={-280} offsetX={-1} y={-18} fill={C.ink} fontFamily={MONO} fontSize={21} fontWeight={700} />
        <Txt text="steps you down to a normal role" x={-280} offsetX={-1} y={22} fill={C.muted} fontFamily={MONO} fontSize={18} />
      </Rect>
      <Rect ref={trash17} x={-460} y={358} width={620} height={70} fill={C.canvas} stroke={C.dim} lineWidth={2} lineDash={[10, 8]}>
        <Txt text={`${FA.ban}  DROPPED IN BURP PROXY`} fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} letterSpacing={2} />
      </Rect>

      <Rect ref={admin17} x={470} y={150} width={700} height={330} fill={C.panel} stroke={C.coral} lineWidth={3}>
        <Txt text={`${FA.userShield}  GET /admin`} x={-320} offsetX={-1} y={-120} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} />
        <Line points={[[-320, -82], [320, -82]]} stroke={C.rule} lineWidth={2} />
        <Txt text="session.role" x={-320} offsetX={-1} y={-34} fill={C.muted} fontFamily={MONO} fontSize={21} />
        <Txt text={ADMIN_Q} x={320} offsetX={1} y={-34} fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={800} />
        <Txt text="admin panel renders" x={-320} offsetX={-1} y={30} fill={C.ink} fontFamily={MONO} fontSize={21} />
        <Txt text="no role selection ever completed" x={-320} offsetX={-1} y={74} fill={C.coral} fontFamily={MONO} fontSize={18} />
        <Node ref={keepChip} y={126} opacity={0}>
          <Chip text={`${FA.check}  full privileges kept`} color={C.coral} size={19} />
        </Node>
      </Rect>
    </Node>,
  );

  yield* shot("17", (function* (): ThreadGenerator {
    const p = pacer(clock, D["17"]);
    const flow = flow17();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(1);
    flow.lit(2);
    flow.litLink(1);
    yield* w17().opacity(1, 0.45, easeOutCubic);
    yield* login17().opacity(1, 0.4, easeOutCubic);
    yield* p.at(0.3);
    yield* all(sel17().stroke(C.coral, 0.3), sel17().position.y(250, 0.5, easeOutCubic));
    sel17().scale(0.92, 0);
    sel17().opacity(0);
    yield* p.at(0.42);
    flow.offStage(2, "dropped");
    yield* p.at(0.55);
    yield* admin17().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.78);
    yield* keepChip().opacity(1, 0.3, easeOutBack);
    yield* p.end();
  })(), w17());

  // ---------------- shot 18: sister-route rule breaks --------------------
  const w18 = createRef<Node>();
  const loop = createRef<Node>();
  const card1 = createRef<Node>();
  const card2 = createRef<Node>();
  const card3 = createRef<Node>();

  const ruleCard = (ref: any, y: number, n: string, title: string, body: string, color: string) => (
    <Node ref={ref} x={300} y={y} opacity={0}>
      <Rect width={840} height={168} fill={C.panel} stroke={color} lineWidth={2.5}>
        <Txt text={`${n}  ${title}`} x={-400} offsetX={-1} y={-54} fill={color} fontFamily={MONO} fontSize={20} fontWeight={800} letterSpacing={2} />
        <Txt text={body} x={-400} offsetX={-1} y={4} fill={C.ink} fontFamily={MONO} fontSize={21} />
        <Txt text="" x={-400} offsetX={-1} y={52} fill={C.muted} fontFamily={MONO} fontSize={18} />
      </Rect>
    </Node>
  );

  stage().add(
    <Node ref={w18} opacity={0}>
      {/* the gift-card money loop */}
      <Node ref={loop} x={-500} y={20} opacity={0}>
        <Rect width={620} height={520} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Txt text="INFINITE MONEY LOOP" x={-280} offsetX={-1} y={-218} fill={C.amber} fontFamily={MONO} fontSize={20} fontWeight={800} letterSpacing={2} />
          <Rect x={0} y={-120} width={300} height={76} fill={C.raised} stroke={C.rule} lineWidth={2}>
            <Txt text="$10 gift card" fill={C.ink} fontFamily={MONO} fontSize={22} />
          </Rect>
          <Line points={[[150, -120], [250, -120], [250, 40], [150, 40]]} stroke={C.amber} lineWidth={3} endArrow arrowSize={14} />
          <Txt text="30% coupon" x={268} offsetX={-1} y={-46} fill={C.amber} fontFamily={MONO} fontSize={18} />
          <Rect x={0} y={40} width={300} height={76} fill={C.raised} stroke={C.rule} lineWidth={2}>
            <Txt text="pay $7.00" fill={C.ink} fontFamily={MONO} fontSize={22} />
          </Rect>
          <Line points={[[-150, 40], [-250, 40], [-250, -120], [-150, -120]]} stroke={C.mint} lineWidth={3} endArrow arrowSize={14} />
          <Txt text="redeem $10.00" x={-268} offsetX={1} y={-46} fill={C.mint} fontFamily={MONO} fontSize={18} />
          <Txt text="+$3.00 every cycle" x={0} y={140} fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} />
          <Txt text="repeat forever" x={0} y={186} fill={C.dim} fontFamily={MONO} fontSize={19} />
        </Rect>
      </Node>

      {ruleCard(card1, -184, "01", "INCONSISTENT SECURITY CONTROLS", "change email to @dontwannacry.com after signup → /admin", C.coral)}
      {ruleCard(card2, 0, "02", "FLAWED BUSINESS RULES", "alternate NEWCUST5 & SIGNUP30 — only the last code is checked", C.amber)}
      {ruleCard(card3, 184, "03", "INFINITE MONEY LOOP", "buy discounted gift cards, redeem at full value", C.coral)}
    </Node>,
  );

  yield* shot("18", (function* (): ThreadGenerator {
    const p = pacer(clock, D["18"]);
    yield* w18().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.1);
    yield* loop().opacity(1, 0.4, easeOutCubic);
    yield* p.at(0.3);
    yield* card1().opacity(1, 0.35, easeOutCubic);
    yield* p.at(0.46);
    yield* card2().opacity(1, 0.35, easeOutCubic);
    yield* p.at(0.62);
    yield* card3().opacity(1, 0.35, easeOutCubic);
    yield* p.end();
  })(), w18());

  // ---------------- shot 19: race adjacency — the gap between check & commit
  const w19 = createRef<Node>();
  const flow19 = createRef<TrustedFlow>();
  const fire19 = createRef<Node>();
  const arrows19: Reference<Line>[] = [];
  const band = createRef<Rect>();
  const flagChip = createRef<Node>();
  const usedChip = createRef<Node>();
  const banner19 = createRef<Node>();
  const stopwatch = createRef<Node>();

  for (let i = 0; i < 6; i++) arrows19.push(createRef<Line>());

  stage().add(
    <Node ref={w19} opacity={0}>
      <TrustedFlow ref={flow19} y={-110} w={330} h={128} gap={76} fs={19} />
      <Rect ref={band} x={0} y={-110} width={76} height={128} fill={C.coral} opacity={0} />
      <Node ref={stopwatch} x={0} y={-336} opacity={0}>
        <Chip text={`${FA.stopwatch}  time-of-check → time-of-use`} color={C.coral} size={18} />
      </Node>
      <Node ref={fire19} x={-640} y={150} opacity={0}>
        <Chip text={`${FA.bolt}  20× concurrent POST /redeem`} color={C.amber} size={20} />
      </Node>
      {arrows19.map((r, i) => (
        <Line
          ref={r}
          points={[[-560, 110 + i * 12], [-40 + i * 8, 60 - i * 4]]}
          stroke={C.amber}
          lineWidth={2.5}
          endArrow
          arrowSize={12}
          opacity={0}
        />
      ))}
      <Node ref={flagChip} x={-40} y={40} opacity={0}>
        <Chip text="used = false" color={C.mint} size={17} />
      </Node>
      <Node ref={usedChip} x={560} y={-232} opacity={0}>
        <Chip text="used = true" color={C.coral} size={17} />
      </Node>

      <Node ref={banner19} y={272} opacity={0}>
        <Rect width={1700} height={64} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Rect x={-850} width={10} height={64} fill={C.coral} />
          <Txt text="Sequential logic flaws skip or bend steps · race conditions crowd the timing gap between check and commit" fill={C.ink} fontFamily={MONO} fontSize={22} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("19", (function* (): ThreadGenerator {
    const p = pacer(clock, D["19"]);
    const flow = flow19();
    for (const l of flow.links) l.end(1);
    flow.setHead(2, "STEP 2 · VERIFY");
    flow.setHead(3, "COMMIT · MARK USED");
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(2);
    flow.lit(3);
    yield* w19().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.18);
    // zoom onto the wire between step 2 and commit
    const gapX = (flow.xs[2] + flow.w / 2 + flow.xs[3] - flow.w / 2) / 2;
    yield* all(
      stage().scale(1.85, 1.1, easeInOutCubic),
      stage().position.x(-gapX * 1.85, 1.1, easeInOutCubic),
      stage().position.y(110 * 1.85, 1.1, easeInOutCubic),
    );
    band().x(gapX);
    band().width(flow.xs[3] - flow.w / 2 - (flow.xs[2] + flow.w / 2));
    yield* band().opacity(0.18, 0.5, easeOutCubic);
    yield* stopwatch().position.x(gapX * 1.85 - 100, 0.0001);
    stopwatch().opacity(1);
    yield* p.at(0.42);
    flow.offStage(1, "balance read");
    yield* p.at(0.5);
    // the parallel redemptions all read used = false
    flagChip().x(flow.xs[2] + 60);
    yield* flagChip().opacity(1, 0.3, easeOutBack);
    yield* p.at(0.6);
    // re-aim the fan onto the real gap (world coords) so the zoom frames it
    for (let i = 0; i < arrows19.length; i++) {
      arrows19[i]().points([
        [gapX - 468 + i * 26, 252 - i * 18],
        [gapX - 14 - i * 2, -40],
      ]);
    }
    for (const a of arrows19) yield* a().opacity(1, 0.06);
    yield* p.at(0.7);
    yield* p.at(0.78);
    // only now does commit flip the flag
    usedChip().x(flow.xs[3] + 40);
    yield* all(usedChip().opacity(1, 0.3, easeOutBack), flagChip().opacity(0.25, 0.3));
    yield* p.at(0.86);
    // pull back out and land the callout
    yield* all(
      stage().scale(1, 0.9, easeInOutCubic),
      stage().position.x(0, 0.9, easeInOutCubic),
      stage().position.y(0, 0.9, easeInOutCubic),
    );
    yield* banner19().opacity(1, 0.4, easeOutCubic);
    yield* p.end();
  })(), w19());
});
