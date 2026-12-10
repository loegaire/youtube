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
  "0": "One hundred dollars in credit. A $1,337 jacket. One cent at checkout.",
  "1": "Set price to one, forward, place the order. Jacket for a cent.",
  "2": "On January seventeenth, two thousand twenty-two, attackers bypassed two-factor validation in Crypto.com's withdrawal flow: four thousand eight hundred thirty-six Ether and four hundred forty-three Bitcoin, roughly thirty-four million dollars across four hundred eighty-three accounts.",
  "3": "Public bug bounty disclosures show the commerce side too. Upserve's ordering API let negative item quantities subtract money off restaurant checkouts, and one Stripe fee credit of twenty thousand dollars was accepted thirty times.",
  "4": "Business logic is the set of custom domain rules an application enforces: pricing, inventory, approvals, account upgrades. A logic flaw is where the app does exactly what the developer intended — and that is the bug.",
  "5": "Picture a self-checkout lane wired to trust whatever price sticker a shopper prints at home. The scanner, the math, and the database commit all run exactly as written. What failed was the developer's assumption about how a user would behave.",
  "6": "Scanners look for broken parsers, stack traces and five-hundred errors. A logic exploit sends clean integers and valid routes, gets back status two hundred, and quietly breaks a rule only a human understands.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  // CROP-V2 caption band: panel bottom edge at y=+870 (centre origin).
  const cap = new CaptionRail({ y: 750 });
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(940).height(240).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(880).fontSize(42).lineHeight(52);
  railTxt.opacity(0.95);
  const crop = createRef<Node>();
  const stage = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      {/* short header — the 1920 masthead never survives the crop */}
      <Rect x={-476} y={-846} width={12} height={40} fill={C.mint} />
      <Txt text="BUSINESS LOGIC" x={-448} offsetX={-1} y={-816} fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={5} />
      <Txt text="PART 1 / 02" x={476} offsetX={1} y={-816} fill={C.dim} fontFamily={MONO} fontSize={28} letterSpacing={3} />
      <Line points={[[-480, -790], [480, -790]]} stroke={C.rule} lineWidth={2} />
      {/* CROP-V2: focal crop, beat 0 centres the balance column */}
      <Node ref={crop} scale={1.5} x={-900} y={-60}>
      <Node ref={stage} />
      </Node>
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

  // CROP-V2 pan: balance column -> cart panel (S=1.4, the $0.01 payoff + stamp)
  yield* all(crop().position.x(-840, 0.6, easeInOutCubic), crop().position.y(-60, 0.6, easeInOutCubic));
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
});
