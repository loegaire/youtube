// Scene 01 — PART 1. Cold open ($1,337 jacket + 20x coupon), the 2014-2023
// impact timeline, the airport-kiosk analogy that BUILDS The Dual-Lane State
// Box, and why sequential testing sees a working rule.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  Banner,
  BoardingPass,
  C,
  CaptionRail,
  Chip,
  DualLane,
  FA,
  Kiosk,
  MONO,
  Meter,
  RepeaterTabs,
  ShotRunner,
  Stamp,
  Win,
  pacer,
} from "../components";

const D: Record<string, number> = { "0": 27.0, "1": 39.0, "2": 29.0, "3": 19.0 };

const CAPS: Record<string, string> = {
  "0": "Your account holds fifty dollars in credit, while this leather jacket costs thirteen hundred thirty-seven dollars. Apply the single-use code PROMO twenty once, and it drops to one thousand sixty-nine dollars. Apply it again, and the server says coupon already applied. Now remove that code and fire twenty identical coupon requests at the same millisecond. Sixteen succeed before the flag updates, dropping the jacket to thirty-seven dollars.",
  "1": "Concurrency bugs drain real ledgers and break authentication at scale. In March two thousand fourteen, simultaneous Bitcoin withdrawals on the Poloniex exchange passed balance checks before any debit completed, draining twelve point three percent of the platform's total Bitcoin reserves. In May two thousand fifteen, Egor Homakov showed parallel transfers across Starbucks gift cards copied a five-dollar balance repeatedly before zeroing the source card. And in August two thousand twenty-three, PortSwigger's James Kettle published Smashing the State Machine, using HTTP two synchronization to misroute email verification tokens in GitLab under CVE two thousand twenty-two forty thirty-seven.",
  "2": "A race condition happens when concurrent requests interleave across shared data where the app assumed one request would finish before the next began. Picture two travelers tapping two airport kiosks together: both read seat twelve A as available, and both print a boarding pass before either writes occupied. Engineers call that gap a time-of-check to time-of-use window, or TOCTOU. Whenever checking a rule and writing the update are separate steps, a race window opens.",
  "3": "That explains why normal QA tests and sequential vulnerability scanners miss PortSwigger's six race condition labs. Send one request, wait for the response, and send the next, and every check works as designed. The flaw appears only when threads collide mid-flight.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Race conditions · Part 1" index="01" series="RACE CONDITIONS EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);
  const resetCamera = () => {
    stage().position([0, 0]);
    stage().scale(1);
    stage().rotation(0);
  };

  // ===================== shot 0: cold open, 20x coupon ====================
  const w0 = createRef<Node>();
  const shop0 = createRef<Node>();
  const credit0 = createRef<Txt>();
  const total0 = createRef<Txt>();
  const totalLbl0 = createRef<Txt>();
  const coupon0 = createRef<Node>();
  const couponTxt0 = createRef<Txt>();
  const toast0 = createRef<Node>();
  const tabs0 = createRef<RepeaterTabs>();
  const confirmed0 = createRef<Node>();

  stage().add(
    <Node ref={w0} opacity={0}>
      {/* storefront */}
      <Node ref={shop0} x={-520} y={-190}>
        <Win w={860} h={330} title="shop.example/cart" icon={FA.boxes} accent={C.rule}>
          <Txt text="CART · 1 ITEM" x={-390} y={-118} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={16} letterSpacing={2} />
          <Txt text="Lightweight l33t leather jacket" x={-390} y={-72} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={26} />
          <Txt text="$1,337.00" x={390} y={-72} offsetX={1} fill={C.amber} fontFamily={MONO} fontSize={26} fontWeight={700} />
          <Rect width={790} height={2} y={-36} fill={C.rule} />
          <Txt text="STORE CREDIT" x={-390} y={6} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={1} />
          <Txt ref={credit0} text="$50.00" x={390} y={6} offsetX={1} fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} />
          <Rect width={790} height={2} y={52} fill={C.rule} />
          <Txt text="coupon" x={-390} y={96} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={18} />
          <Node ref={coupon0} y={96} x={40} opacity={0}>
            <Rect width={330} height={54} fill={C.raised} stroke={C.reqB} lineWidth={2.5}>
              <Txt ref={couponTxt0} text="PROMO20  ·  applied" fill={C.reqB} fontFamily={MONO} fontSize={22} fontWeight={700} />
            </Rect>
          </Node>
        </Win>
      </Node>

      {/* the total */}
      <Node x={470} y={-210}>
        <Txt ref={totalLbl0} text="CART TOTAL" y={-58} fill={C.dim} fontFamily={MONO} fontSize={18} letterSpacing={4} />
        <Txt ref={total0} text="$1,337.00" fill={C.ink} fontFamily={MONO} fontSize={72} fontWeight={800} />
        <Rect y={56} width={420} height={4} fill={C.rule} />
      </Node>

      {/* server rejection toast */}
      <Node ref={toast0} x={470} y={-30} opacity={0}>
        <Rect width={470} height={64} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text={`${FA.ban}  Coupon already applied`} fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} />
        </Rect>
      </Node>

      {/* Burp Repeater parallel group */}
      <Node ref={tabs0} y={190}>
        <RepeaterTabs x={-330} n={20} cols={5} tabW={140} tabH={44} label="20x POST /cart/coupon  (parallel)" />
      </Node>

      <Node ref={confirmed0} x={560} y={200} opacity={0}>
        <Stamp text="ORDER CONFIRMED!" color={C.mint} size={26} rotate={-7} />
      </Node>
    </Node>,
  );

  // ===================== shot 1: real-world impact =======================
  const w1 = createRef<Node>();
  const cards1 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const meter1 = createRef<Meter>();
  const dup1 = createRef<Node>();
  const tokens1 = createRef<Node>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Txt text="CONCURRENCY, IN PRODUCTION" y={-330} fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={4} />

      <Node ref={cards1[0]} x={-600} y={-60}>
        <Win w={540} h={400} title="MARCH 2014 · POLONIEX" icon={FA.building} accent={C.coral}>
          <Txt text="Concurrent BTC withdrawals" x={-240} y={-140} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={21} />
          <Txt text="balance checks passed before any debit" x={-240} y={-108} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={16} />
          <Meter ref={meter1} y={-16} w={440} label="TOTAL BTC RESERVES" value="12.3% drained" color={C.coral} />
          <Txt text="negative balances" x={-240} y={86} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={19} />
        </Win>
      </Node>

      <Node ref={cards1[1]} x={0} y={-60}>
        <Win w={540} h={400} title="MAY 2015 · STARBUCKS" icon={FA.box} accent={C.amber}>
          <Txt text="Egor Homakov · gift cards" x={-240} y={-140} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={21} />
          <Txt text="parallel $5 card-to-card transfers" x={-240} y={-108} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={16} />
          <Node ref={dup1} y={0}>
            {[0, 1, 2].map((i) => (
              <Rect x={-150 + i * 150} width={132} height={64} fill={C.raised} stroke={C.amber} lineWidth={2}>
                <Txt text={`$5  copy ${i + 1}`} fill={C.amber} fontFamily={MONO} fontSize={16} />
              </Rect>
            ))}
          </Node>
          <Txt text="balance duplicated before the debit" x={-240} y={96} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={16} />
        </Win>
      </Node>

      <Node ref={cards1[2]} x={600} y={-60}>
        <Win w={540} h={400} title="AUG 2023 · GITLAB" icon={FA.code} accent={C.coral}>
          <Txt text="Smashing the State Machine" x={-240} y={-140} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={21} />
          <Txt text="James Kettle · PortSwigger" x={-240} y={-108} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={16} />
          <Node ref={tokens1} y={0}>
            <Txt text="HTTP/2 single-packet" x={-240} y={-40} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={19} />
            <Txt text="email tokens misrouted" x={-240} y={0} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={19} />
            <Txt text="CVE-2022-4037" x={-240} y={40} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={18} />
          </Node>
          <Txt text="patched in GitLab 15.7.2" x={-240} y={96} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={16} />
        </Win>
      </Node>

      <Node y={310}>
        <Chip text="ledgers, gift cards, auth tokens — three shapes of the same overlap" color={C.muted} size={19} />
      </Node>
    </Node>,
  );

  // ===================== shot 2: kiosks build the box ====================
  const w2 = createRef<Node>();
  const dl2 = createRef<DualLane>();
  const kioskA2 = createRef<Node>();
  const kioskB2 = createRef<Node>();
  const passA2 = createRef<Node>();
  const passB2 = createRef<Node>();
  const kiosks2 = createRef<Node>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <Node x={-360} y={-30} scale={0.72}>
        <DualLane
          ref={dl2}
          title="The Dual-Lane State Box"
          subtitle="Request A  |  Request B  →  one shared record"
          laneA="REQUEST A"
          laneB="REQUEST B"
          readInit="seat 12A = available"
          writeInit="seat 12A = occupied"
        />
      </Node>

      <Node ref={kiosks2} x={540} y={-40}>
        <Txt text="TWO AIRPORT KIOSKS, ONE SEAT" y={-232} fill={C.muted} fontFamily={MONO} fontSize={16} letterSpacing={2} />
        <Node ref={kioskA2} x={-130} y={-90} scale={0.62}>
          <Kiosk screen="SEAT 12A AVAILABLE" screenColor={C.mint} />
        </Node>
        <Node ref={kioskB2} x={130} y={-90} scale={0.62}>
          <Kiosk screen="SEAT 12A AVAILABLE" screenColor={C.mint} />
        </Node>
        <Node ref={passA2} x={-130} y={110} opacity={0} scale={0.7}>
          <BoardingPass seat="12A" color={C.coral} />
        </Node>
        <Node ref={passB2} x={130} y={110} opacity={0} scale={0.7}>
          <BoardingPass seat="12A" color={C.coral} />
        </Node>
      </Node>
    </Node>,
  );

  // ===================== shot 3: sequential always passes ================
  const w3 = createRef<Node>();
  const dl3 = createRef<DualLane>();
  const gate3 = createRef<Node>();
  const banner3 = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <Node x={-60} y={-90} scale={0.86}>
        <DualLane
          ref={dl3}
          title="Sequential traffic"
          subtitle="one request finishes before the next begins"
          laneA="REQUEST A"
          laneB="REQUEST B"
          readInit="redeemed = false"
          writeInit="redeemed = true"
        />
      </Node>
      <Node ref={gate3} x={560} y={-90} opacity={0}>
        <Rect width={430} height={150} fill={C.panel} stroke={C.gate} lineWidth={3}>
          <Txt text={`${FA.shieldHalved}  REJECTION GATE`} y={-40} fill={C.gate} fontFamily={MONO} fontSize={19} fontWeight={800} letterSpacing={1} />
          <Txt text="409  coupon already used" y={10} fill={C.coral} fontFamily={MONO} fontSize={18} />
          <Txt text="the guard did its job" y={48} fill={C.muted} fontFamily={MONO} fontSize={15} />
        </Rect>
      </Node>
      <Banner
        ref={banner3}
        text="Sequential traffic tests rules one at a time; parallel traffic tests what happens inside the gap"
        color={C.amber}
        y={330}
        w={1720}
      />
    </Node>,
  );

  // ---------------------------------------------------------------- shots
  yield* shot(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      resetCamera();
      yield* w0().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.04);
      yield* all(shop0().opacity(1, 0.4, easeOutCubic), shop0().position.x(-520, 0.5, easeOutBack));
      yield* p.at(0.1);
      yield* all(credit0().scale(1.14, 0.2, easeOutBack), credit0().scale(1, 0.18, easeOutCubic));
      // one coupon, applied once
      yield* p.at(0.17);
      yield* coupon0().opacity(1, 0.3, easeOutCubic);
      total0().text("$1,069.60");
      total0().fill(C.mint);
      yield* total0().scale(1.1, 0.2, easeOutBack);
      yield* total0().scale(1, 0.16, easeOutCubic);
      // second attempt bounces
      yield* p.at(0.3);
      toast0().opacity(0);
      yield* all(toast0().opacity(1, 0.24, easeOutCubic), toast0().position.y(-30, 0.28, easeOutBack));
      yield* p.at(0.4);
      yield* all(toast0().opacity(0, 0.3, easeOutCubic), coupon0().opacity(0, 0.3, easeOutCubic));
      // parallel group fires
      yield* p.at(0.46);
      yield* tabs0().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.54);
      const ladder = [1069.6, 855.68, 684.54, 547.63, 438.11, 350.49, 280.39, 224.31, 179.45, 143.56, 114.85, 91.88, 73.5, 58.8, 47.04, 37.63];
      const fire = tabs0().fire(0.9, 16);
      let fired = false;
      for (let i = 0; i < ladder.length; i++) {
        total0().text(`$${ladder[i].toFixed(2)}`);
        total0().fill(i > 12 ? C.coral : C.ink);
        total0().scale(1.05, 0);
        if (!fired) {
          fired = true;
          yield* all(fire, total0().scale(1, 0.06));
        } else {
          yield* total0().scale(1, 0.06);
        }
      }
      yield* p.at(0.86);
      yield* all(confirmed0().opacity(1, 0.26, easeOutBack), confirmed0().scale(1.1, 0.24, easeOutBack));
      yield* confirmed0().scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      resetCamera();
      yield* w1().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.04);
      yield* all(cards1[0]().opacity(1, 0.36, easeOutCubic), cards1[0]().position.y(-60, 0.4, easeOutBack));
      yield* p.at(0.2);
      yield* meter1().set(0.06, "12.3% drained", 0.9);
      yield* p.at(0.36);
      yield* all(cards1[1]().opacity(1, 0.36, easeOutCubic), cards1[1]().position.y(-60, 0.4, easeOutBack));
      yield* p.at(0.48);
      dup1().opacity(0);
      yield* dup1().opacity(1, 0.2, easeOutCubic);
      for (const c of dup1().children()) {
        c.scale(1.05, 0);
        yield* c.scale(1, 0.12, easeOutCubic);
      }
      yield* p.at(0.64);
      yield* all(cards1[2]().opacity(1, 0.36, easeOutCubic), cards1[2]().position.y(-60, 0.4, easeOutBack));
      yield* p.at(0.78);
      yield* tokens1().scale(1.04, 0.3, easeOutCubic);
      yield* tokens1().scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  yield* shot(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      const dl = dl2();
      resetCamera();
      yield* w2().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.03);
      yield* dl.build(1.5);
      yield* p.at(0.2);
      yield* dl.showPackets(0.3);
      yield* kiosks2().opacity(1, 0.4, easeOutCubic);
      // both kiosks read the same seat
      yield* p.at(0.3);
      yield* all(kioskA2().opacity(1, 0.3), kioskB2().opacity(1, 0.3));
      // both requests step into READ together
      yield* p.at(0.44);
      yield* all(dl.focus(["read", "gap", "laneA", "laneB"], 0.4), dl.ride(40, 0.7, 0.06));
      yield* p.at(0.56);
      yield* dl.pulseGap(0.7, "both read seat 12A = available");
      // both passes print before either write lands
      yield* p.at(0.66);
      yield* all(passA2().opacity(1, 0.3, easeOutCubic), passA2().position.y(110, 0.34, easeOutBack));
      yield* p.at(0.72);
      yield* all(passB2().opacity(1, 0.3, easeOutCubic), passB2().position.y(110, 0.34, easeOutBack));
      yield* p.at(0.82);
      yield* dl.pulseGap(0.8, "T.O.C.T.O.U. window wide open");
      yield* all(stage().position([40, 40], 0.7, easeInOutCubic), stage().scale(1.06, 0.7, easeInOutCubic));
      yield* p.end();
    })(),
    w2(),
  );

  yield* shot(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      const dl = dl3();
      resetCamera();
      yield* w3().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.04);
      yield* dl.build(1.1);
      yield* p.at(0.16);
      yield* dl.focus(["read", "gap", "write", "laneA", "laneB"], 0.35);
      yield* dl.showPackets(0.3);
      // A runs the whole path, B waits outside
      yield* p.at(0.24);
      dl.setRead("redeemed = false");
      yield* dl.ride(40, 0.6);
      yield* p.at(0.34);
      dl.setWrite("redeemed = true");
      yield* dl.pulseGap(0.45, "A commits, gap closes");
      yield* p.at(0.44);
      yield* dl.focus(["read", "write"], 0.35, 0.5);
      // B now enters and meets a closed door
      yield* p.at(0.52);
      yield* all(gate3().opacity(1, 0.34, easeOutCubic), gate3().position.x(560, 0.4, easeOutBack));
      yield* p.at(0.62);
      dl.setRead("redeemed = true");
      yield* dl.ride(40, 0.5);
      yield* p.at(0.72);
      yield* banner3().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.86);
      yield* all(stage().position([-20, 10], 0.7, easeInOutCubic), stage().scale(1.04, 0.7, easeInOutCubic));
      yield* p.end();
    })(),
    w3(),
  );
});

// keep the typechecker honest about the unused import pattern used by siblings
void waitFor;
