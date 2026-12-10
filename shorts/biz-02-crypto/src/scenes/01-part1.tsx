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
  "2": "Attackers skipped 2FA. 483 accounts. ~$34M gone.",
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
      {/* CROP-V2: focal crop 1.15x at (414.0, -96.0) */}
      <Node ref={crop} scale={1.15} x={414.0} y={-96.0}>
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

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
        <Txt text="cause: payouts ran without a verified second factor" x={-430} offsetX={-1} y={136} fill={C.coral} fontFamily={MONO} fontSize={21} />
        <Txt ref={btc} text="" x={430} offsetX={1} y={136} fill={C.dim} fontFamily={MONO} fontSize={14} />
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
});
