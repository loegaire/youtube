// Scene 01 — PART 1. A one-cent leather jacket, the real-world incidents
// (Crypto.com / Upserve / Stripe), the Trusted Flow diagram built once, and
// why scanners see HTTP 200 OK and move on.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// the wrapper adds two 0.3 s caption fades, so scene duration === sum(D).
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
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
  ShotRunner,
  Stamp,
  TrustedFlow,
  Win,
  cameraTravel,
  countTxt,
  pacer,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 10.333333333333334, "1": 21.766666666666666, "2": 31.066666666666666, "3": 21.233333333333334, "4": 17.866666666666667, "5": 16.866666666666667, "6": 24.966666666666665 };

const CAPS: Record<string, string> = {
  "0": "Your account holds one hundred dollars in credit. That jacket costs thirteen hundred thirty-seven dollars. So how does it end up in your cart for a single cent?",
  "1": "Click add to cart, pause the request in a proxy, and the price is sitting right there in the body: one hundred thirty-three thousand seven hundred cents. Change it to one, forward, place the order — you bought the jacket for a cent.",
  "2": "On January seventeenth, two thousand twenty-two, attackers bypassed two-factor validation in Crypto.com's withdrawal flow: four thousand eight hundred thirty-six Ether and four hundred forty-three Bitcoin, roughly thirty-four million dollars across four hundred eighty-three accounts.",
  "3": "Public bug bounty disclosures show the commerce side too. Upserve's ordering API let negative item quantities subtract money off restaurant checkouts, and one Stripe fee credit of twenty thousand dollars was accepted thirty times.",
  "4": "Business logic is the set of custom domain rules an application enforces: pricing, inventory, approvals, account upgrades. A logic flaw is where the app does exactly what the developer intended — and that is the bug.",
  "5": "Picture a self-checkout lane wired to trust whatever price sticker a shopper prints at home. The scanner, the math, and the database commit all run exactly as written. What failed was the developer's assumption about how a user would behave.",
  "6": "Scanners look for broken parsers, stack traces and five-hundred errors. A logic exploit sends clean integers and valid routes, gets back status two hundred, and quietly breaks a rule only a human understands.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BUSINESS LOGIC · PART 1" index="01" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 0: the $1,337 jacket for one cent -----------------
  const w0 = createRef<Node>();
  const payBtn0 = createRef<Rect>();
  const cur0 = createRef<Txt>();
  const creditVal = createRef<Txt>();
  const priceVal = createRef<Txt>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <Win x={-400} y={-70} w={1040} h={520} title="shop.example — products" icon={FA.globe} accent={C.rule}>
        {/* credit bar */}
        <Rect y={-172} width={996} height={56} fill={C.raised}>
          <Txt text={`${FA.user}  Store credit`} x={-470} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={21} />
          <Txt ref={creditVal} text="$100.00" x={470} offsetX={1} fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={700} />
        </Rect>
        {/* product card */}
        <Rect y={-20} width={996} height={214} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Rect x={-390} width={186} height={186} fill={C.raised} stroke={C.rule} lineWidth={2}>
            <Txt text={FA.box} fill={C.mint} fontFamily={MONO} fontSize={86} />
          </Rect>
          <Txt text="Lightweight l33t leather jacket" x={-274} offsetX={-1} y={-52} fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={700} />
          <Txt text="in stock · ships tomorrow" x={-274} offsetX={-1} y={-10} fill={C.muted} fontFamily={MONO} fontSize={20} />
          <Txt ref={priceVal} text="$1,337.00" x={-274} offsetX={-1} y={48} fill={C.amber} fontFamily={MONO} fontSize={46} fontWeight={800} />
        </Rect>
        {/* add to cart */}
        <Rect ref={payBtn0} y={140} width={340} height={66} fill={C.raised} stroke={C.amber} lineWidth={3}>
          <Txt text="Add to cart" fill={C.amber} fontFamily={MONO} fontSize={25} fontWeight={700} />
        </Rect>
        <Txt ref={cur0} text={FA.arrowRight} fill={C.ink} fontFamily={MONO} fontSize={34} x={160} y={168} opacity={0} />
      </Win>

      {/* the mismatch, spelled out on the right */}
      <Node x={640} y={-70}>
        <Chip text={`${FA.user}  balance in store credit`} color={C.mint} size={21} y={-190} />
        <Txt text="$100.00" y={-120} fill={C.mint} fontFamily={MONO} fontSize={58} fontWeight={800} />
        <Txt text="≠" y={-40} fill={C.coral} fontFamily={MONO} fontSize={54} fontWeight={800} />
        <Txt text="$1,337.00" y={40} fill={C.amber} fontFamily={MONO} fontSize={58} fontWeight={800} />
        <Chip text={`${FA.triangleExclamation}  cannot afford it`} color={C.coral} size={21} y={130} />
        <Txt text="unless the server takes your word" y={196} fill={C.muted} fontFamily={MONO} fontSize={19} />
      </Node>

      <Rect width={1920} height={1080} fill={C.coral} ref={undefined} opacity={0} />
    </Node>,
  );

  yield* shot("0", (function* (): ThreadGenerator {
    const p = pacer(clock, D["0"]);
    yield* w0().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.55);
    // the cursor arrives and clicks Add to cart
    yield* all(cur0().opacity(1, 0.2), cur0().position.x(198, 0.4, easeOutCubic));
    yield* all(payBtn0().fill(C.raised, 0.12), cur0().opacity(0, 0.2));
    yield* all(
      payBtn0().stroke(C.coral, 0.2),
      payBtn0().scale(0.97, 0.12),
      payBtn0().scale(1, 0.18),
      creditVal().fill(C.coral, 0.3),
    );
    yield* p.end();
  })(), w0());

  // ---------------- shot 1: intercept, edit price, order for a cent --------
  const w1 = createRef<Node>();
  const bodyVal = createRef<Txt>();
  const cartTotal = createRef<Txt>();
  const orderStamp = createRef<Node>();
  const forwardChip = createRef<Node>();
  const priceChip = createRef<Node>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Win x={-430} y={-80} w={940} h={470} title="BURP PROXY — POST /cart" icon={FA.plug} accent={C.coral}>
        <Txt text="POST /cart HTTP/1.1" x={-440} offsetX={-1} y={-142} fill={C.mint} fontFamily={MONO} fontSize={23} fontWeight={700} />
        <Txt text="Host: shop.example" x={-440} offsetX={-1} y={-104} fill={C.muted} fontFamily={MONO} fontSize={22} />
        <Txt text="Content-Type: application/x-www-form-urlencoded" x={-440} offsetX={-1} y={-66} fill={C.muted} fontFamily={MONO} fontSize={21} />
        <Line points={[[-440, -38], [440, -38]]} stroke={C.rule} lineWidth={2} />
        <Txt text="productId=1&redir=PRODUCT&quantity=1&price=" x={-440} offsetX={-1} y={-4} fill={C.ink} fontFamily={MONO} fontSize={22} />
        <Txt ref={bodyVal} text="133700" x={-440 + 42 * 13.288} offsetX={-1} y={-4} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={700} />
        <Txt text="  133700 cents = $1,337.00 — straight from the client" x={-440} offsetX={-1} y={54} fill={C.dim} fontFamily={MONO} fontSize={19} />
        <Node ref={priceChip} y={116} opacity={0}>
          <Chip text={`${FA.pen}  price → 1`} color={C.coral} size={21} />
        </Node>
        <Node ref={forwardChip} y={176} opacity={0}>
          <Chip text={`${FA.paperPlane}  forward  ·  200 OK`} color={C.mint} size={20} />
        </Node>
      </Win>

      <Win x={560} y={-70} w={560} h={430} title="CART" icon={FA.box} accent={C.rule}>
        <Txt text="Lightweight l33t leather jacket" x={-250} offsetX={-1} y={-130} fill={C.ink} fontFamily={MONO} fontSize={19} />
        <Txt text="× 1" x={250} offsetX={1} y={-96} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Line points={[[-250, -60], [250, -60]]} stroke={C.rule} lineWidth={2} />
        <Txt text="Total" x={-250} offsetX={-1} y={-26} fill={C.muted} fontFamily={MONO} fontSize={22} />
        <Txt ref={cartTotal} text="—" x={250} offsetX={1} y={-26} fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={800} />
        <Rect y={46} width={420} height={62} fill={C.raised} stroke={C.amber} lineWidth={3}>
          <Txt text="Place order" fill={C.amber} fontFamily={MONO} fontSize={24} fontWeight={700} />
        </Rect>
        <Txt text="checkout · POST /cart/checkout" y={112} fill={C.dim} fontFamily={MONO} fontSize={18} />
      </Win>
      <Stamp ref={orderStamp} text="ORDER CONFIRMED" color={C.mint} size={28} rotate={-7} x={560} y={-70} />

      <Node x={560} y={230} opacity={0} ref={undefined}>
        <Chip text="no quotes · no script tags · no crash" color={C.muted} size={20} />
      </Node>
    </Node>,
  );

  yield* shot("1", (function* (): ThreadGenerator {
    const p = pacer(clock, D["1"]);
    yield* w1().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.3);
    // the edit: 133700 -> 1
    bodyVal().text("1");
    bodyVal().fill(C.coral, 0);
    bodyVal().scale(1.35, 0);
    yield* all(bodyVal().scale(1, 0.35, easeOutBack), priceChip().opacity(1, 0.3, easeOutCubic));
    yield* cameraTravel(stage(), "push", 0.8);
    yield* p.at(0.48);
    yield* forwardChip().opacity(1, 0.35, easeOutCubic);
    yield* p.at(0.6);
    // cart recalculates from the tampered price
    yield* countTxt(cartTotal(), 133700, 1, 0.9, (v) => `$${(v / 100).toFixed(2)}`, 14);
    cartTotal().fill(C.coral, 0);
    yield* p.at(0.78);
    yield* all(
      orderStamp().opacity(1, 0.3, easeOutBack),
      orderStamp().scale(1.12, 0.25, easeOutBack),
    );
    yield* orderStamp().scale(1, 0.2, easeOutCubic);
    yield* p.end();
  })(), w1());

  // ---------------- shot 2: Crypto.com withdrawal bypass -------------------
  const w2 = createRef<Node>();
  const acct = createRef<Txt>();
  const eth = createRef<Txt>();
  const btc = createRef<Txt>();
  const usd = createRef<Txt>();
  const gateStamp = createRef<Node>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <Rect x={-360} y={-60} width={900} height={580} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
        <Rect width={900} height={62} y={-229} fill={C.raised}>
          <Txt text="JANUARY 17, 2022" x={-430} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={3} />
          <Txt text="CRYPTO.COM · WITHDRAWAL BYPASS" x={430} offsetX={1} fill={C.ink} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
        <Txt text="483 accounts drained" x={-430} offsetX={-1} y={-160} fill={C.muted} fontFamily={MONO} fontSize={22} />
        <Txt ref={acct} text="0" x={430} offsetX={1} y={-160} fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={800} />
        <Line points={[[-430, -112], [430, -112]]} stroke={C.rule} lineWidth={2} />
        <Txt text="4,836 ETH  +  443 BTC" x={-430} offsetX={-1} y={-62} fill={C.muted} fontFamily={MONO} fontSize={22} />
        <Txt ref={eth} text="0" x={430} offsetX={1} y={-62} fill={C.mintSoft} fontFamily={MONO} fontSize={30} fontWeight={800} />
        <Line points={[[-430, -16], [430, -16]]} stroke={C.rule} lineWidth={2} />
        <Txt text="value moved" x={-430} offsetX={-1} y={34} fill={C.muted} fontFamily={MONO} fontSize={22} />
        <Txt ref={usd} text="$0" x={430} offsetX={1} y={34} fill={C.amber} fontFamily={MONO} fontSize={40} fontWeight={800} />
        <Line points={[[-430, 88], [430, 88]]} stroke={C.rule} lineWidth={2} />
        <Txt text="cause: backend payouts executed without a verified second factor" x={-430} offsetX={-1} y={136} fill={C.coral} fontFamily={MONO} fontSize={21} />
        <Txt ref={btc} text="" x={430} offsetX={1} y={136} fill={C.dim} fontFamily={MONO} fontSize={18} />
      </Rect>

      {/* the 2FA gate that never ran */}
      <Node x={620} y={-60}>
        <Rect width={420} height={120} fill={C.panel} stroke={C.rule} lineWidth={2.5} y={-150}>
          <Txt text="WITHDRAWAL REQUEST" fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
        <Line points={[[0, -88], [0, -34]]} stroke={C.rule} lineWidth={3} endArrow arrowSize={14} />
        <Rect width={420} height={120} fill={C.canvas} stroke={C.coral} lineWidth={3} y={26}>
          <Txt text={`${FA.shieldHalved}  2FA ENFORCEMENT`} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={700} y={-16} />
          <Txt text="skipped" fill={C.coral} fontFamily={MONO} fontSize={28} fontWeight={800} y={24} />
        </Rect>
        <Stamp ref={gateStamp} text="NOT ENFORCED" color={C.coral} size={20} rotate={-9} x={-286} y={26} />
        <Line points={[[0, 88], [0, 140]]} stroke={C.coral} lineWidth={3} endArrow arrowSize={14} />
        <Rect width={420} height={110} fill={C.panel} stroke={C.coral} lineWidth={2.5} y={198}>
          <Txt text="PAYOUT EXECUTED" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("2", (function* (): ThreadGenerator {
    const p = pacer(clock, D["2"]);
    yield* w2().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.22);
    yield* all(
      countTxt(acct(), 0, 483, 1.2, (v) => String(Math.round(v)), 11),
      countTxt(eth(), 0, 4836, 1.2, (v) => `+${Math.round(v)}`, 11),
    );
    yield* p.at(0.42);
    yield* countTxt(btc(), 0, 443, 0.9, (v) => `+${Math.round(v)}`, 9);
    yield* p.at(0.56);
    yield* countTxt(usd(), 0, 34, 1.4, (v) => `~$${v.toFixed(1)}M`, 14);
    yield* p.at(0.74);
    yield* all(gateStamp().opacity(1, 0.25, easeOutBack), gateStamp().scale(1.1, 0.22, easeOutBack));
    yield* gateStamp().scale(1, 0.2, easeOutCubic);
    yield* p.end();
  })(), w2());

  // ---------------- shot 3: Upserve + Stripe disclosures -------------------
  const w3 = createRef<Node>();
  const upserveChip = createRef<Node>();
  const stripeChip = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <Rect x={-450} y={-30} width={790} height={470} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
        <Rect width={790} height={58} y={-176} fill={C.raised}>
          <Txt text="2018 · UPSERVE" x={-380} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={800} letterSpacing={2} />
          <Txt text="#364843" x={380} offsetX={1} fill={C.muted} fontFamily={MONO} fontSize={19} />
        </Rect>
        <Txt text="ORDERING API" x={-380} offsetX={-1} y={-104} fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} />
        <Txt text="negative item quantities subtract money" x={-380} offsetX={-1} y={-56} fill={C.muted} fontFamily={MONO} fontSize={20} />
        <Txt text="−" x={-330} offsetX={-1} y={20} fill={C.coral} fontFamily={MONO} fontSize={64} fontWeight={800} />
        <Txt text="-13 × item" x={-230} offsetX={-1} y={10} fill={C.coral} fontFamily={MONO} fontSize={34} fontWeight={800} />
        <Txt text="checkout total drops below cost" x={-380} offsetX={-1} y={86} fill={C.ink} fontFamily={MONO} fontSize={21} />
        <Txt text="live restaurant orders" x={-380} offsetX={-1} y={126} fill={C.dim} fontFamily={MONO} fontSize={19} />
        <Node ref={upserveChip} y={190} opacity={0}>
          <Chip text={`${FA.bug}  HIGH-LEVEL LOGIC VULNERABILITY`} color={C.coral} size={19} />
        </Node>
      </Rect>

      <Rect x={450} y={-30} width={790} height={470} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
        <Rect width={790} height={58} y={-176} fill={C.raised}>
          <Txt text="2023 · STRIPE" x={-380} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={21} fontWeight={800} letterSpacing={2} />
          <Txt text="#1849626" x={380} offsetX={1} fill={C.muted} fontFamily={MONO} fontSize={19} />
        </Rect>
        <Txt text="FEE CREDIT REPLAY" x={-380} offsetX={-1} y={-104} fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} />
        <Txt text="one $20,000 discount POST, replayed 30×" x={-380} offsetX={-1} y={-56} fill={C.muted} fontFamily={MONO} fontSize={20} />
        <Txt text="$20,000 × 30" x={-380} offsetX={-1} y={18} fill={C.amber} fontFamily={MONO} fontSize={36} fontWeight={800} />
        <Txt text="= $600,000 fee-free volume" x={-380} offsetX={-1} y={82} fill={C.ink} fontFamily={MONO} fontSize={22} />
        <Txt text="no crash, every response 200 OK" x={-380} offsetX={-1} y={126} fill={C.dim} fontFamily={MONO} fontSize={19} />
        <Node ref={stripeChip} y={190} opacity={0}>
          <Chip text={`${FA.arrowsRotate}  REPLAY / RACE ADJACENT`} color={C.amber} size={19} />
        </Node>
      </Rect>
    </Node>,
  );

  yield* shot("3", (function* (): ThreadGenerator {
    const p = pacer(clock, D["3"]);
    yield* w3().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.3);
    yield* upserveChip().opacity(1, 0.3, easeOutCubic);
    yield* p.at(0.5);
    yield* all(cameraTravel(stage(), "track-right", 1.0), stripeChip().opacity(1, 0.4, easeOutCubic));
    yield* p.end();
  })(), w3());

  // ---------------- shot 4: The Trusted Flow, built -----------------------
  const w4 = createRef<Node>();
  const flow4 = createRef<TrustedFlow>();
  const flowTitle = createRef<Node>();
  const defLine = createRef<Node>();
  const bugLine = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <Node ref={flowTitle} y={-250} opacity={0}>
        <Txt text="THE TRUSTED FLOW" fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={7} />
        <Line points={[[-250, 34], [250, 34]]} stroke={C.rule} lineWidth={2} />
      </Node>
      <TrustedFlow ref={flow4} y={-40} w={360} h={142} gap={72} fs={20} />
      <Node ref={defLine} y={150} opacity={0}>
        <Chip text="business logic = pricing · inventory · approvals · upgrades" color={C.mintSoft} size={22} />
      </Node>
      <Node ref={bugLine} y={240} opacity={0}>
        <Txt text="the app does exactly what the developer intended" fill={C.muted} fontFamily={MONO} fontSize={24} y={-28} />
        <Txt text="— and that is the bug" fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={800} y={18} />
      </Node>
    </Node>,
  );

  yield* shot("4", (function* (): ThreadGenerator {
    const p = pacer(clock, D["4"]);
    yield* w4().opacity(1, 0.45, easeOutCubic);
    const flow = flow4();
    for (const s of flow.shells) {
      s.opacity(0);
      s.scale(0.9);
    }
    for (const l of flow.links) l.end(0);
    yield* flowTitle().opacity(1, 0.35, easeOutCubic);
    // assemble left to right
    for (let i = 0; i < 4; i++) {
      yield* all(flow.shells[i].opacity(1, 0.24, easeOutCubic), flow.shells[i].scale(1, 0.26, easeOutBack));
      flow.lit(i);
      if (i < 3) yield* flow.links[i].end(1, 0.18);
    }
    yield* p.at(0.72);
    yield* defLine().opacity(1, 0.35, easeOutCubic);
    yield* p.at(0.85);
    yield* bugLine().opacity(1, 0.4, easeOutCubic);
    yield* p.end();
  })(), w4());

  // ---------------- shot 5: the sticker and the honest math ---------------
  const w5 = createRef<Node>();
  const flow5 = createRef<TrustedFlow>();
  const scanBeam = createRef<Line>();
  const scanOk = createRef<Node>();
  const code5 = createRef<CodeEditor>();
  const tick5 = [createRef<Txt>(), createRef<Txt>(), createRef<Txt>(), createRef<Txt>()];

  stage().add(
    <Node ref={w5} opacity={0}>
      <TrustedFlow ref={flow5} y={-300} w={316} h={122} gap={60} fs={18} />
      {/* self-checkout lane */}
      <Node x={-460} y={40}>
        <Rect width={600} height={360} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Txt text={`${FA.house}  SELF-CHECKOUT LANE`} x={-280} offsetX={-1} y={-148} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={700} letterSpacing={2} />
          <Line points={[[-280, -120], [280, -120]]} stroke={C.rule} lineWidth={2} />
          {/* the box */}
          <Rect x={-90} y={10} width={280} height={200} fill={C.raised} stroke={C.rule} lineWidth={2.5}>
            <Txt text={FA.box} fill={C.dim} fontFamily={MONO} fontSize={70} y={-26} />
            <Txt text="TV, 55 inch" fill={C.dim} fontFamily={MONO} fontSize={19} y={52} />
          </Rect>
          {/* home-printed sticker */}
          <Rect x={-90} y={62} width={130} height={54} fill={C.canvas} stroke={C.coral} lineWidth={2.5}>
            <Txt text="$0.01" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} />
          </Rect>
          <Line ref={scanBeam} points={[[150, 10], [30, 62]]} stroke={C.mint} lineWidth={4} />
          <Node ref={scanOk} x={120} y={-60} opacity={0}>
            <Chip text={`${FA.check}  SCAN OK`} color={C.mint} size={19} />
          </Node>
          <Txt text="sticker printed at home" x={-280} offsetX={-1} y={150} fill={C.coral} fontFamily={MONO} fontSize={19} />
        </Rect>
      </Node>

      {/* the perfectly valid server math */}
      <CodeEditor ref={code5} x={430} y={40} w={700} h={330} title="checkout.js" accent={C.rule} fs={24} dots={false} />
      {[-40, 60, 120, 180].map((y, i) => (
        <Txt ref={tick5[i]} text={FA.check} fill={C.mint} fontFamily={MONO} fontSize={24} x={760} y={y} opacity={0} />
      ))}
    </Node>,
  );

  yield* shot("5", (function* (): ThreadGenerator {
    const p = pacer(clock, D["5"]);
    const flow = flow5();
    for (const l of flow.links) l.end(1);
    yield* w5().opacity(1, 0.45, easeOutCubic);
    for (let i = 0; i < 4; i++) flow.lit(i);
    yield* p.at(0.2);
    code5().setLines(
      [
        [{ t: "const unit = ", c: C.mintSoft }, { t: "req.body.price", c: C.coral }, { t: ";", c: C.mintSoft }],
        [{ t: "const qty  = ", c: C.mintSoft }, { t: "req.body.quantity", c: C.coral }, { t: ";", c: C.mintSoft }],
        [{ t: "db.orders.insert({ total: unit * qty });", c: C.code }],
        [{ t: "// 0.01 * 1 = 0.01 — no exception thrown", c: C.dim }],
      ],
      58,
    );
    yield* code5().revealLines(1.1);
    scanBeam().opacity(0);
    scanBeam().end(0);
    yield* all(scanBeam().opacity(1, 0.2), scanBeam().end(1, 0.35));
    yield* scanOk().opacity(1, 0.3, easeOutBack);
    yield* p.at(0.72);
    for (const t of tick5) yield* t().opacity(1, 0.22, easeOutBack);
    yield* p.end();
  })(), w5());

  // ---------------- shot 6: scanners hit a wall, logic walks through ------
  const w6 = createRef<Node>();
  const flow6 = createRef<TrustedFlow>();
  const scanPk1 = createRef<Node>();
  const scanPk2 = createRef<Node>();
  const xMarks = [createRef<Node>(), createRef<Node>()];
  const walkPk = createRef<Node>();
  const ok200 = createRef<Node>();
  const banner = createRef<Node>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <TrustedFlow ref={flow6} y={-150} w={340} h={134} gap={68} fs={19} />
      <Node x={-640} y={100}>
        <Win x={0} y={0} w={520} h={250} title="AUTOMATED SCANNER" icon={FA.magnifier} accent={C.coral}>
          <Txt text="' OR 1=1--" x={-230} offsetX={-1} y={-64} fill={C.coral} fontFamily={MONO} fontSize={24} />
          <Txt text={"<script>alert(1)</script>"} x={-230} offsetX={-1} y={-14} fill={C.coral} fontFamily={MONO} fontSize={20} />
          <Txt text="401 · 400 · 500 — rejected" x={-230} offsetX={-1} y={44} fill={C.muted} fontFamily={MONO} fontSize={19} />
        </Win>
      </Node>
      <Node ref={scanPk1} x={-300} y={-100} opacity={0}>
        <Chip text="' OR 1=1--" color={C.coral} size={19} />
      </Node>
      <Node ref={scanPk2} x={-300} y={-186} opacity={0}>
        <Chip text="<script>" color={C.coral} size={19} />
      </Node>
      <Node ref={xMarks[0]} x={-415} y={-100} opacity={0}>
        <Txt text={FA.xmark} fill={C.coral} fontFamily={MONO} fontSize={30} />
      </Node>
      <Node ref={xMarks[1]} x={-415} y={-186} opacity={0}>
        <Txt text={FA.xmark} fill={C.coral} fontFamily={MONO} fontSize={30} />
      </Node>

      <Node ref={walkPk} x={-560} y={-150} opacity={0}>
        <Chip text="price 133700 → 1" color={C.mint} size={20} />
      </Node>
      <Node ref={ok200} x={700} y={-256} opacity={0}>
        <Chip text={`${FA.check}  200 OK`} color={C.mint} size={19} />
      </Node>

      <Node ref={banner} y={258} opacity={0}>
        <Rect width={1680} height={64} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Rect x={-840} width={10} height={64} fill={C.mint} />
          <Txt text="Scanners hunt parser crashes · logic flaws hide inside valid HTTP 200 responses" fill={C.ink} fontFamily={MONO} fontSize={23} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("6", (function* (): ThreadGenerator {
    const p = pacer(clock, D["6"]);
    const flow = flow6();
    for (const l of flow.links) l.end(1);
    yield* w6().opacity(1, 0.45, easeOutCubic);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(0);
    flow.lit(1);
    yield* p.at(0.16);
    // syntax probes fly at stage 1 and bounce
    yield* all(scanPk1().opacity(1, 0.2), scanPk1().position.x(-470, 0.5, easeInOutCubic));
    yield* all(xMarks[0]().opacity(1, 0.2, easeOutBack), scanPk1().position.x(-560, 0.25), scanPk1().opacity(0, 0.25));
    yield* all(scanPk2().opacity(1, 0.2), scanPk2().position.x(-470, 0.45, easeInOutCubic));
    yield* all(xMarks[1]().opacity(1, 0.2, easeOutBack), scanPk2().position.x(-560, 0.25), scanPk2().opacity(0, 0.25));
    yield* p.at(0.42);
    // a clean integer edit walks the whole flow
    yield* walkPk().opacity(1, 0.25, easeOutCubic);
    for (let i = 0; i < 3; i++) {
      if (i === 0) flow.litLink(0);
      yield* all(walkPk().position.x(flow.xs[i + 1] - 140, 0.55, easeInOutCubic));
      flow.lit(i + 1);
    }
    yield* all(walkPk().opacity(0, 0.3), ok200().opacity(1, 0.3, easeOutBack));
    yield* p.at(0.78);
    yield* banner().opacity(1, 0.4, easeOutCubic);
    yield* banner().position.y(250, 0.4, easeOutCubic);
    yield* p.end();
  })(), w6());
});
