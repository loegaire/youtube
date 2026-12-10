// Scene 02 — PART 2. The "Excessive trust in client-side controls" lab
// walkthrough, negative quantities vs the 32-bit wrap, the dual-use endpoint
// that branches on a MISSING parameter key, and quiz 1.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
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
  FA,
  MONO,
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
  TrustedFlow,
  Win,
  countTxt,
  pacer,
} from "../components";

const D: Record<string, number> = { "7": 21.466666666666665, "8": 24.966666666666665, "9": 12.566666666666666, "10": 32.93333333333333, "11": 14.833333333333334, "12": 29.766666666666666, "13": 18.966666666666665, "14": 10.666666666666666 };

const CAPS: Record<string, string> = {
  "7": "PortSwigger's first business logic lab: excessive trust in client-side controls. Sign in as wiener with password peter, which gives us one hundred dollars of store credit, and open that leather jacket.",
  "8": "The product form carries a hidden input holding price=133700. Browsers hide that field from shoppers, not from proxies. Intercept POST /cart, set price=1, and forward it.",
  "9": "Refresh the cart: a one-cent total. Place order, POST /cart/checkout deducts one cent, and the lab is solved.",
  "10": "Quantity is still trusted: +1 jacket, minus 13 cheaper ones. Total: $78.21.",
  "11": "Block negatives and int32 still wraps: -2,147,483,648 passes.",
  "12": "In Weak isolation on dual-use endpoint, POST /my-account/change-password serves users and admins. An empty current-password fails validation — but deleting the parameter key entirely triggers the admin branch.",
  "13": "Quick check. Prices come from the database, checkout enforces zero to one hundred dollars, and POST /cart takes signed integers. How do you buy the thirteen hundred thirty-seven dollar jacket? Six seconds.",
  "14": "Option two. One jacket plus minus twenty-five of a fifty dollar item totals eighty-seven dollars, passing both bounds.",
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
      {/* CROP-V2: focal crop 1.15x at (494.0, -102.0) */}
      <Node ref={crop} scale={1.15} x={494.0} y={-102.0}>
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 10: negative quantities --------------------------
  const w10 = createRef<Node>();
  const flow10 = createRef<TrustedFlow>();
  const negRow10 = createRef<Node>();
  const total10 = createRef<Txt>();
  const marker10 = createRef<Rect>();
  const window10 = createRef<Node>();
  const pass10 = createRef<Node>();

  stage().add(
    <Node ref={w10} opacity={0}>
      <TrustedFlow ref={flow10} y={-300} opacity={0} w={300} h={116} gap={56} fs={18} />
      <Win x={-450} y={40} w={840} h={360} title="CART · HIGH-LEVEL LOGIC VULNERABILITY" icon={FA.sliders} accent={C.rule}>
        <Txt text="+1" x={-380} offsetX={-1} y={-118} fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} />
        <Txt text="Leather jacket" x={-260} offsetX={-1} y={-118} fill={C.ink} fontFamily={MONO} fontSize={21} />
        <Txt text="$1,337.00" x={380} offsetX={1} y={-118} fill={C.amber} fontFamily={MONO} fontSize={21} />
        <Node ref={negRow10} opacity={0}>
          <Txt text="−13" x={-380} offsetX={-1} y={-62} fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} />
          <Txt text="Secondary jacket" x={-260} offsetX={-1} y={-62} fill={C.ink} fontFamily={MONO} fontSize={21} />
          <Txt text="−$1,258.79" x={380} offsetX={1} y={-62} fill={C.coral} fontFamily={MONO} fontSize={21} />
        </Node>
        <Line points={[[-380, -14], [380, -14]]} stroke={C.rule} lineWidth={2} />
        <Txt text="cart.total" x={-380} offsetX={-1} y={40} fill={C.muted} fontFamily={MONO} fontSize={24} />
        <Txt ref={total10} text="$1,337.00" x={380} offsetX={1} y={40} fill={C.amber} fontFamily={MONO} fontSize={36} fontWeight={800} />
        <Txt text="negative quantity accepted by POST /cart" x={-380} offsetX={-1} y={110} fill={C.coral} fontFamily={MONO} fontSize={19} />
      </Win>

      {/* checkout window gauge */}
      <Node ref={window10} x={560} y={40}>
        <Rect width={560} height={360} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Txt text="CHECKOUT GATE" x={-250} offsetX={-1} y={-148} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={700} letterSpacing={2} />
          <Rect x={0} y={-20} width={480} height={70} fill={C.canvas} stroke={C.rule} lineWidth={2}>
            <Rect x={-70} width={200} height={66} fill={C.mint} opacity={0.18} />
            <Txt text="0" x={-238} offsetX={-1} y={54} fill={C.dim} fontFamily={MONO} fontSize={18} />
            <Txt text="$100" x={238} offsetX={1} y={54} fill={C.dim} fontFamily={MONO} fontSize={18} />
            <Txt text="0 < total ≤ $100" y={96} fill={C.mintSoft} fontFamily={MONO} fontSize={19} />
            <Rect ref={marker10} x={-250} y={-20} width={8} height={92} fill={C.amber} />
          </Rect>
          <Node ref={pass10} y={150} opacity={0}>
            <Chip text={`${FA.check}  passes both bounds`} color={C.mint} size={19} />
          </Node>
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("10", (function* (): ThreadGenerator {
    const p = pacer(clock, D["10"]);
    const flow = flow10();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(1);
    yield* w10().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.25);
    yield* negRow10().opacity(1, 0.4, easeOutCubic);
    yield* p.at(0.45);
    yield* countTxt(total10(), 1337, 78.21, 1.1, (v) => `$${v.toFixed(2)}`, 12);
    total10().fill(C.coral, 0);
    yield* p.at(0.62);
    yield* marker10().position.x(-70, 0.9, easeInOutCubic);
    marker10().fill(C.mint, 0);
    yield* p.at(0.8);
    yield* pass10().opacity(1, 0.3, easeOutBack);
    yield* p.end();
  })(), w10());

  // ---------------- shot 11: 32-bit wraparound ----------------------------
  const w11 = createRef<Node>();
  const flow11 = createRef<TrustedFlow>();
  const odometer = createRef<Txt>();
  const signChip = createRef<Node>();
  const gauge11 = createRef<Rect>();
  const marker11 = createRef<Rect>();
  const landChip = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <TrustedFlow ref={flow11} y={-300} opacity={0} w={300} h={116} gap={56} fs={18} />
      <Win x={-380} y={30} w={780} h={400} title="LOW-LEVEL LOGIC FLAW · int32" icon={FA.sliders} accent={C.coral}>
        <Txt text="signed 32-bit integer, in cents" x={-350} offsetX={-1} y={-140} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt ref={odometer} text="2,147,483,647" x={0} y={-40} fill={C.amber} fontFamily={MONO} fontSize={56} fontWeight={800} textWrap={false} />
        <Txt text="= $21,474,836.47" x={0} y={30} fill={C.muted} fontFamily={MONO} fontSize={21} />
        <Line points={[[-350, 74], [350, 74]]} stroke={C.rule} lineWidth={2} />
        <Txt text="keep adding one cent → sign bit flips" x={-350} offsetX={-1} y={112} fill={C.dim} fontFamily={MONO} fontSize={19} />
        <Node ref={signChip} y={160} opacity={0}>
          <Chip text={`${FA.arrowsRotate}  wraps to −2,147,483,648 → nudged back into $0–$100`} color={C.coral} size={18} />
        </Node>
      </Win>

      <Node x={560} y={30}>
        <Rect width={560} height={400} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Txt text="AFTER THE WRAP" x={-250} offsetX={-1} y={-158} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={700} letterSpacing={2} />
          <Rect ref={gauge11} y={-70} width={480} height={60} fill={C.canvas} stroke={C.rule} lineWidth={2}>
            <Rect x={0} width={210} height={56} fill={C.mint} opacity={0.18} />
            <Txt text="0" x={-238} offsetX={-1} y={50} fill={C.dim} fontFamily={MONO} fontSize={18} />
            <Txt text="$100" x={238} offsetX={1} y={50} fill={C.dim} fontFamily={MONO} fontSize={18} />
            <Rect ref={marker11} x={-250} y={0} width={8} height={82} fill={C.coral} />
          </Rect>
          <Txt text="total lands inside the allowed window" x={0} y={40} fill={C.ink} fontFamily={MONO} fontSize={20} />
          <Node ref={landChip} y={124} opacity={0}>
            <Chip text={`${FA.check}  checkout passes`} color={C.mint} size={19} />
          </Node>
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("11", (function* (): ThreadGenerator {
    const p = pacer(clock, D["11"]);
    const flow = flow11();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(1);
    yield* w11().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.2);
    yield* countTxt(odometer(), 2147483000, 2147483647, 1.0, (v) => Math.round(v).toLocaleString("en-US"), 10);
    yield* odometer().scale(1.08, 0.2);
    yield* odometer().scale(1, 0.25, easeOutBack);
    // the wrap
    odometer().text("−2,147,483,648");
    odometer().fill(C.coral, 0);
    yield* p.at(0.5);
    yield* signChip().opacity(1, 0.35, easeOutCubic);
    yield* p.at(0.66);
    yield* all(marker11().position.x(-250, 0.35), marker11().position.x(90, 0.7, easeInOutCubic));
    marker11().fill(C.mint, 0);
    yield* p.at(0.84);
    yield* landChip().opacity(1, 0.3, easeOutBack);
    yield* p.end();
  })(), w11());
});
