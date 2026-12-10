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
  waitFor,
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
  "18": "Buy a $10 gift card for $7.00. Coupon 30%. Net: $3.00 every cycle.",
  "19": "Look at the wire between step two and commit: that pause is a time-of-check to time-of-use window. Send twenty redemptions in parallel and all twenty read used=false before the first commit marks the coupon used.",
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
      {/* CROP-V2: focal crop 1.4x at (700.0, -193.0) */}
      <Node ref={crop} scale={1.15} x={575} y={-188}>
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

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
          <Txt text="30% coupon" x={248} offsetX={-1} y={-46} fill={C.amber} fontFamily={MONO} fontSize={18} />
          <Rect x={0} y={40} width={300} height={76} fill={C.raised} stroke={C.rule} lineWidth={2}>
            <Txt text="pay $7.00" fill={C.ink} fontFamily={MONO} fontSize={22} />
          </Rect>
          <Line points={[[-150, 40], [-250, 40], [-250, -120], [-150, -120]]} stroke={C.mint} lineWidth={3} endArrow arrowSize={14} />
          <Txt text="redeem $10.00" x={-268} offsetX={1} y={-46} fill={C.mint} fontFamily={MONO} fontSize={18} />
          <Txt text="+$3.00 every cycle" x={0} y={140} fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} />
          <Txt text="repeat forever" x={0} y={186} fill={C.dim} fontFamily={MONO} fontSize={19} />
        </Rect>
      </Node>

      {/* ruleCard removed */ false && ruleCard(card1, -184, "01", "INCONSISTENT SECURITY CONTROLS", "change email to @dontwannacry.com after signup → /admin", C.coral)}
      {/* ruleCard removed */ false && ruleCard(card2, 0, "02", "FLAWED BUSINESS RULES", "alternate NEWCUST5 & SIGNUP30 — only the last code is checked", C.amber)}
      {/* ruleCard removed */ false && ruleCard(card3, 184, "03", "INFINITE MONEY LOOP", "buy discounted gift cards, redeem at full value", C.coral)}

    </Node>,
  );

  yield* shot("18", (function* (): ThreadGenerator {
    const p = pacer(clock, D["18"]);
    // short cold open: the loop is on screen by ~0.4 s (no empty opening beat)
    yield* all(w18().opacity(1, 0.25, easeOutCubic), loop().opacity(1, 0.3, easeOutCubic));
    yield* p.at(0.3);
    yield* waitFor(0.35);
    yield* p.at(0.46);
    yield* waitFor(0.35);
    yield* p.at(0.62);
    yield* waitFor(0.35);
    yield* p.end();
  })(), w18());
});
