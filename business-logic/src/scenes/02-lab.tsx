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
  "10": "Developers deleted the price field, so prices come from the database. But quantity is still trusted: one jacket plus minus thirteen cheaper jackets lands the net total at seventy-eight dollars and twenty-one cents — inside the checkout window.",
  "11": "If negative inputs are blocked, thirty-two-bit signed integers still wrap: past two billion one hundred forty-seven million cents, the sign bit flips negative, then climbs back into the checkout window.",
  "12": "In Weak isolation on dual-use endpoint, POST /my-account/change-password serves users and admins. An empty current-password fails validation — but deleting the parameter key entirely triggers the admin branch.",
  "13": "Quick check. Prices come from the database, checkout enforces zero to one hundred dollars, and POST /cart takes signed integers. How do you buy the thirteen hundred thirty-seven dollar jacket? Six seconds.",
  "14": "Option two. One jacket plus minus twenty-five of a fifty dollar item totals eighty-seven dollars, passing both bounds.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BUSINESS LOGIC · PART 2" index="02" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 7: sign in + product page ------------------------
  const w7 = createRef<Node>();
  const flow7 = createRef<TrustedFlow>();
  const pointer7 = createRef<Txt>();
  const credit7 = createRef<Node>();
  const labTag7 = createRef<Node>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <TrustedFlow ref={flow7} y={-296} w={300} h={118} gap={56} fs={18} />
      <Node ref={labTag7} y={-178} opacity={0}>
        <Chip text={`${FA.flask}  LAB 01 · EXCESSIVE TRUST IN CLIENT-SIDE CONTROLS`} color={C.amber} size={20} />
      </Node>

      <Win x={-520} y={70} w={620} h={350} title="SIGN IN" icon={FA.user} accent={C.rule}>
        <Txt text="username" x={-270} offsetX={-1} y={-96} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Rect y={-58} width={540} height={48} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text="wiener" x={-250} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={23} />
        </Rect>
        <Txt text="password" x={-270} offsetX={-1} y={16} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Rect y={54} width={540} height={48} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text="peter" x={-250} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={23} />
        </Rect>
        <Rect y={128} width={540} height={54} fill={C.raised} stroke={C.mint} lineWidth={2.5}>
          <Txt text={`${FA.arrowRight}  Sign in`} fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} />
        </Rect>
      </Win>

      <Win x={560} y={70} w={620} h={350} title="PRODUCT · LIGHTWEIGHT L33T LEATHER JACKET" icon={FA.box} accent={C.rule}>
        <Rect x={-230} y={-40} width={150} height={150} fill={C.raised} stroke={C.rule} lineWidth={2}>
          <Txt text={FA.box} fill={C.mint} fontFamily={MONO} fontSize={64} />
        </Rect>
        <Txt text="$1,337.00" x={-50} offsetX={-1} y={-76} fill={C.amber} fontFamily={MONO} fontSize={40} fontWeight={800} />
        <Txt text="price from the product page" x={-270} offsetX={-1} y={0} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt text="in stock" x={-270} offsetX={-1} y={38} fill={C.dim} fontFamily={MONO} fontSize={19} />
        <Rect y={112} width={540} height={52} fill={C.raised} stroke={C.amber} lineWidth={2.5}>
          <Txt text="Add to cart" fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={700} />
        </Rect>
      </Win>

      <Node ref={credit7} x={-520} y={266} opacity={0}>
        <Chip text={`${FA.user}  store credit  $100.00`} color={C.mint} size={21} />
      </Node>
      <Txt ref={pointer7} text={FA.arrowRight} fill={C.ink} fontFamily={MONO} fontSize={30} x={-160} y={182} opacity={0} />
    </Node>,
  );

  yield* shot("7", (function* (): ThreadGenerator {
    const p = pacer(clock, D["7"]);
    const flow = flow7();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    yield* w7().opacity(1, 0.45, easeOutCubic);
    flow.lit(0);
    yield* p.at(0.25);
    flow.lit(1);
    flow.litLink(0);
    yield* p.at(0.42);
    yield* credit7().opacity(1, 0.3, easeOutBack);
    yield* p.at(0.62);
    yield* labTag7().opacity(1, 0.35, easeOutCubic);
    yield* p.at(0.82);
    yield* all(pointer7().opacity(1, 0.2), pointer7().position.x(-116, 0.35, easeOutCubic));
    yield* pointer7().opacity(0, 0.2);
    yield* p.end();
  })(), w7());

  // ---------------- shot 8: the hidden field, intercepted -----------------
  const w8 = createRef<Node>();
  const flow8 = createRef<TrustedFlow>();
  const tag8 = createRef<Node>();
  const hiddenVal8 = createRef<Txt>();
  const body8 = createRef<Txt>();
  const edit8 = createRef<Node>();
  const fwd8 = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <TrustedFlow ref={flow8} y={-296} w={300} h={118} gap={56} fs={18} />
      <Node ref={tag8} x={flow8().xs ? 0 : 0} y={-150} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  UNCHECKED INPUT`} color={C.coral} size={18} />
      </Node>

      <Win x={-430} y={70} w={880} h={330} title="VIEW SOURCE · /product?productId=1" icon={FA.code} accent={C.rule}>
        <Txt text={"<form action=\"/cart\" method=\"POST\">"} x={-410} offsetX={-1} y={-96} fill={C.mint} fontFamily={MONO} fontSize={21} />
        <Txt text={'  <input name="productId" value="1">'} x={-410} offsetX={-1} y={-56} fill={C.code} fontFamily={MONO} fontSize={21} />
        <Rect y={-2} width={860} height={44} fill={C.coral} opacity={0.16} />
        <Txt text={'  <input type="hidden" name="price" value="'} x={-410} offsetX={-1} y={-2} fill={C.muted} fontFamily={MONO} fontSize={21} />
        <Txt ref={hiddenVal8} text="133700" x={-410 + 41 * 12.684} offsetX={-1} y={-2} fill={C.amber} fontFamily={MONO} fontSize={21} fontWeight={700} />
        <Txt text={'">'} x={-410 + 48 * 12.684} offsetX={-1} y={-2} fill={C.muted} fontFamily={MONO} fontSize={21} />
        <Txt text={"</form>"} x={-410} offsetX={-1} y={46} fill={C.mint} fontFamily={MONO} fontSize={21} />
        <Txt text="hidden from shoppers — not from a proxy" x={-410} offsetX={-1} y={112} fill={C.coral} fontFamily={MONO} fontSize={19} />
      </Win>

      <Win x={560} y={70} w={620} h={330} title="REPEATER · POST /cart" icon={FA.plug} accent={C.coral}>
        <Txt text="productId=1&redir=PRODUCT&" x={-280} offsetX={-1} y={-104} fill={C.ink} fontFamily={MONO} fontSize={18} />
        <Txt text="quantity=1&price=" x={-280} offsetX={-1} y={-66} fill={C.ink} fontFamily={MONO} fontSize={18} />
        <Txt ref={body8} text="133700" x={-280} offsetX={-1} y={-28} fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={800} />
        <Node ref={edit8} y={46} opacity={0}>
          <Chip text={`${FA.pen}  set price=1`} color={C.coral} size={19} />
        </Node>
        <Node ref={fwd8} y={116} opacity={0}>
          <Chip text={`${FA.paperPlane}  forward`} color={C.mint} size={19} />
        </Node>
      </Win>
    </Node>,
  );

  yield* shot("8", (function* (): ThreadGenerator {
    const p = pacer(clock, D["8"]);
    const flow = flow8();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    flow.lit(0);
    flow.lit(1);
    flow.litLink(0);
    yield* w8().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.35);
    yield* all(tag8().opacity(1, 0.3, easeOutBack), tag8().position.y(-158, 0.3, easeOutCubic));
    yield* p.at(0.5);
    yield* all(hiddenVal8().scale(1.3, 0.2), hiddenVal8().scale(1, 0.25, easeOutBack));
    yield* p.at(0.62);
    body8().text("1");
    body8().fill(C.coral, 0);
    yield* edit8().opacity(1, 0.3, easeOutCubic);
    yield* p.at(0.82);
    yield* fwd8().opacity(1, 0.3, easeOutCubic);
    yield* p.end();
  })(), w8());

  // ---------------- shot 9: one-cent cart, checkout, lab solved -----------
  const w9 = createRef<Node>();
  const total9 = createRef<Txt>();
  const credit9 = createRef<Txt>();
  const price9 = createRef<Txt>();
  const solved9 = createRef<Node>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <Win x={-400} y={0} w={680} h={420} title="CART" icon={FA.box} accent={C.rule}>
        <Txt text="Lightweight l33t leather jacket" x={-300} offsetX={-1} y={-118} fill={C.ink} fontFamily={MONO} fontSize={21} />
        <Txt text="× 1" x={300} offsetX={1} y={-118} fill={C.muted} fontFamily={MONO} fontSize={21} />
        <Txt text="price came from the request body" x={-300} offsetX={-1} y={-76} fill={C.coral} fontFamily={MONO} fontSize={18} />
        <Line points={[[-300, -34], [300, -34]]} stroke={C.rule} lineWidth={2} />
        <Txt text="Total" x={-300} offsetX={-1} y={8} fill={C.muted} fontFamily={MONO} fontSize={24} />
        <Txt ref={total9} text="$1,337.00" x={300} offsetX={1} y={8} fill={C.amber} fontFamily={MONO} fontSize={34} fontWeight={800} />
        <Rect y={92} width={560} height={60} fill={C.raised} stroke={C.amber} lineWidth={3}>
          <Txt text="Place order" fill={C.amber} fontFamily={MONO} fontSize={24} fontWeight={700} />
        </Rect>
        <Txt text="POST /cart/checkout" y={150} fill={C.dim} fontFamily={MONO} fontSize={18} />
      </Win>

      <Win x={500} y={0} w={600} h={420} title="SERVER SESSION" icon={FA.database} accent={C.mintSoft}>
        <Txt text="session.cart.price" x={-260} offsetX={-1} y={-118} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt ref={price9} text="133700" x={260} offsetX={1} y={-118} fill={C.amber} fontFamily={MONO} fontSize={22} />
        <Txt text="user.credit" x={-260} offsetX={-1} y={-56} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt ref={credit9} text="$100.00" x={260} offsetX={1} y={-56} fill={C.mint} fontFamily={MONO} fontSize={22} />
        <Line points={[[-260, -18], [260, -18]]} stroke={C.rule} lineWidth={2} />
        <Txt text="deducted" x={-260} offsetX={-1} y={26} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt text="$0.01" x={260} offsetX={1} y={26} fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} />
      </Win>

      <Node ref={solved9} y={286} opacity={0}>
        <Chip text={`${FA.circleCheck}  LAB SOLVED`} color={C.mint} size={24} />
      </Node>
    </Node>,
  );

  yield* shot("9", (function* (): ThreadGenerator {
    const p = pacer(clock, D["9"]);
    yield* w9().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.22);
    yield* countTxt(total9(), 133700, 1, 0.9, (v) => `$${(v / 100).toFixed(2)}`, 12);
    total9().fill(C.coral, 0);
    price9().text("1", 0);
    yield* p.at(0.52);
    yield* countTxt(credit9(), 100, 99.99, 0.9, (v) => `$${v.toFixed(2)}`, 10);
    yield* p.at(0.72);
    yield* all(solved9().opacity(1, 0.3, easeOutBack), solved9().scale(1.1, 0.25, easeOutBack));
    yield* solved9().scale(1, 0.2, easeOutCubic);
    yield* p.end();
  })(), w9());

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
      <TrustedFlow ref={flow10} y={-300} w={300} h={116} gap={56} fs={18} />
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
      <TrustedFlow ref={flow11} y={-300} w={300} h={116} gap={56} fs={18} />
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

  // ---------------- shot 12: parameter omission --------------------------
  const w12 = createRef<Node>();
  const reqBox = createRef<Node>();
  const delChip = createRef<Node>();
  const bodyPart = createRef<Txt>();
  const branchA = createRef<Rect>();
  const branchB = createRef<Rect>();
  const arrowA = createRef<Line>();
  const arrowB = createRef<Line>();
  const banner12 = createRef<Node>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <Win x={0} y={-268} w={1160} h={198} title="POST /my-account/change-password" icon={FA.key} accent={C.coral}>
        <Txt text="username=administrator&" x={-540} offsetX={-1} y={-26} fill={C.ink} fontFamily={MONO} fontSize={24} />
        <Txt ref={bodyPart} text="current-password=peter" x={-20} offsetX={-1} y={-26} fill={C.amber} fontFamily={MONO} fontSize={24} />
        <Txt text="delete the KEY, not just the value" x={-540} offsetX={-1} y={34} fill={C.muted} fontFamily={MONO} fontSize={20} />
      </Win>
      <Node ref={delChip} x={420} y={-232} opacity={0}>
        <Chip text={`${FA.scissors}  key removed`} color={C.coral} size={19} />
      </Node>

      <Rect ref={branchA} x={-440} y={92} width={760} height={230} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
        <Txt text={'if ("current-password" in body)'} x={-350} offsetX={-1} y={-76} fill={C.mintSoft} fontFamily={MONO} fontSize={21} />
        <Txt text="verify the old password" x={-350} offsetX={-1} y={-16} fill={C.ink} fontFamily={MONO} fontSize={22} />
        <Txt text="— normal user path" x={-350} offsetX={-1} y={28} fill={C.muted} fontFamily={MONO} fontSize={19} />
        <Txt text="empty value → fails validation" x={-350} offsetX={-1} y={78} fill={C.dim} fontFamily={MONO} fontSize={18} />
      </Rect>
      <Rect ref={branchB} x={440} y={92} width={760} height={230} fill={C.panel} stroke={C.coral} lineWidth={3.5}>
        <Txt text="else // admin helper" x={-350} offsetX={-1} y={-76} fill={C.coral} fontFamily={MONO} fontSize={21} />
        <Txt text="no verification at all" x={-350} offsetX={-1} y={-16} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} />
        <Txt text="resets administrator" x={-350} offsetX={-1} y={28} fill={C.amber} fontFamily={MONO} fontSize={22} />
        <Txt text="without the old password" x={-350} offsetX={-1} y={78} fill={C.muted} fontFamily={MONO} fontSize={19} />
      </Rect>
      <Line ref={arrowA} points={[[-160, -160], [-440, -30]]} stroke={C.rule} lineWidth={3} endArrow arrowSize={14} />
      <Line ref={arrowB} points={[[180, -160], [440, -30]]} stroke={C.coral} lineWidth={3} endArrow arrowSize={14} opacity={0.25} />

      <Node ref={banner12} y={256} opacity={0}>
        <Rect width={1600} height={62} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Rect x={-800} width={10} height={62} fill={C.amber} />
          <Txt text="Omitting a parameter key triggers different code branches than sending an empty value" fill={C.ink} fontFamily={MONO} fontSize={23} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("12", (function* (): ThreadGenerator {
    const p = pacer(clock, D["12"]);
    yield* w12().opacity(1, 0.45, easeOutCubic);
    yield* p.at(0.18);
    // delete the parameter key outright
    bodyPart().opacity(0);
    yield* delChip().opacity(1, 0.3, easeOutBack);
    yield* p.at(0.42);
    arrowB().opacity(1, 0);
    arrowA().stroke(C.rule, 0);
    yield* all(branchA().fill(C.canvas, 0), branchA().opacity(0.5, 0));
    yield* p.at(0.6);
    yield* all(branchB().stroke(C.coral, 0.2), branchB().scale(1.015, 0.2), branchB().scale(1, 0.25, easeOutCubic));
    yield* p.at(0.78);
    yield* banner12().opacity(1, 0.4, easeOutCubic);
    yield* p.end();
  })(), w12());

  // ---------------- shot 13: quiz 1 (question + 6 s ring) -----------------
  const w13 = createRef<Node>();
  const card13 = createRef<Node>();
  const opts13 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring13 = createRef<TimerRing>();
  const cue13 = createRef<Node>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <Node ref={card13} y={-356}>
        <QuizCard
          n="1"
          question={
            "A store fetches item prices strictly from its database and enforces 0 < cartTotal <= $100 at checkout. You have $100 credit and want a $1,337 jacket. POST /cart accepts signed integers for quantity. Which action passes checkout?"
          }
          w={1240}
        />
      </Node>
      <QuizOption ref={opts13[0]} n="1" text="Submit quantity = -1 for the $1,337 jacket and check out at -$1,337" w={1240} x={-40} y={-96} />
      <QuizOption ref={opts13[1]} n="2" text="Add 1 jacket ($1,337), then add quantity = -25 of a $50 item so cartTotal equals $87" w={1240} x={-40} y={4} />
      <QuizOption ref={opts13[2]} n="3" text="Append price=50 to POST /cart to override the database lookup" w={1240} x={-40} y={118} />
      <TimerRing ref={ring13} seconds={6} x={700} y={-20} />
      <Node ref={cue13} y={214} opacity={0}>
        <Chip text={`${FA.hourglass}  signed integers · 0 < total ≤ $100`} color={C.muted} size={20} />
      </Node>
    </Node>,
  );

  yield* shot("13", (function* (): ThreadGenerator {
    const p = pacer(clock, D["13"]);
    yield* w13().opacity(1, 0.45, easeOutCubic);
    card13().opacity(0);
    card13().position.y(-424);
    yield* all(card13().opacity(1, 0.4, easeOutCubic), card13().position.y(-356, 0.45, easeOutBack));
    for (const o of opts13) {
      o().opacity(0);
      o().position.x(-150);
    }
    for (const o of opts13) {
      yield* all(o().opacity(1, 0.24, easeOutCubic), o().position.x(-40, 0.3, easeOutBack));
    }
    yield* cue13().opacity(1, 0.3, easeOutCubic);
    // 6 s countdown — ticks are absolute-time SFX in retime.py
    yield* ring13().run(6);
    yield* p.end();
  })(), w13());

  // ---------------- shot 14: quiz 1 reveal -------------------------------
  const w14 = createRef<Node>();
  const card14 = createRef<Node>();
  const opts14 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const check14 = createRef<Txt>();
  const verdict14 = createRef<Node>();
  const note14 = createRef<Node>();
  const flash14 = createRef<Rect>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <Node ref={card14} y={-356}>
        <QuizCard
          n="1"
          question={
            "A store fetches item prices strictly from its database and enforces 0 < cartTotal <= $100 at checkout. You have $100 credit and want a $1,337 jacket. POST /cart accepts signed integers for quantity. Which action passes checkout?"
          }
          w={1240}
        />
      </Node>
      <QuizOption ref={opts14[0]} n="1" text="Submit quantity = -1 for the $1,337 jacket and check out at -$1,337" w={1240} x={-40} y={-96} />
      <QuizOption ref={opts14[1]} n="2" text="Add 1 jacket ($1,337), then add quantity = -25 of a $50 item so cartTotal equals $87" w={1240} x={-40} y={4} />
      <QuizOption ref={opts14[2]} n="3" text="Append price=50 to POST /cart to override the database lookup" w={1240} x={-40} y={118} />
      <Txt ref={check14} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={34} x={540} y={4} opacity={0} />
      <Node ref={verdict14} x={700} y={-150} opacity={0}>
        <Stamp text="CORRECT" color={C.mint} size={30} rotate={-8} />
      </Node>
      <Node ref={note14} y={224} opacity={0}>
        <Chip text={`${FA.check}  $1,337 − (25 × $50) = $87.00 — passes both bounds`} color={C.mint} size={21} />
      </Node>
      <Rect ref={flash14} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot("14", (function* (): ThreadGenerator {
    const p = pacer(clock, D["14"]);
    yield* w14().opacity(1, 0.4, easeOutCubic);
    opts14[1]().highlight(true);
    opts14[0]().highlight(false);
    opts14[2]().highlight(false);
    yield* p.at(0.18);
    yield* all(
      check14().opacity(1, 0.2, easeOutBack),
      flash14().opacity(0.16, 0.12),
      flash14().opacity(0, 0.28),
    );
    verdict14().opacity(0);
    verdict14().scale(1.15);
    yield* all(verdict14().opacity(1, 0.25, easeOutBack), verdict14().scale(1, 0.28, easeOutBack));
    yield* p.at(0.5);
    yield* note14().opacity(1, 0.4, easeOutCubic);
    yield* p.end();
  })(), w14());
});
