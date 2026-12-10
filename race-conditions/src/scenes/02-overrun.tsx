// Scene 02 — PART 2. Limit overruns (coupons, votes, rate limits), network
// jitter versus last-byte + HTTP/2 single-packet sync, the Limit overrun lab
// walkthrough, and Quiz 1 (why single-packet delivery beats a local loop).
import { Circle, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  C,
  CaptionRail,
  Chip,
  DualLane,
  FA,
  MONO,
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  StreamStack,
  TimerRing,
  Win,
  pacer,
} from "../components";

const D: Record<string, number> = { "4": 35.0, "5": 41.0, "6": 39.0, "7": 13.0, "8": 15.0 };

const CAPS: Record<string, string> = {
  "4": "The classic family is the limit overrun, where an app enforces a ceiling, one gift card redemption, one vote per user, one promo code per order, by checking a flag and updating it moments later. If ten requests read redeemed equals false before the first write commits true, all ten succeed. Security controls fail the same way. In PortSwigger's Bypassing rate limits via race conditions lab, three bad logins lock an account, yet thirty parallel password guesses all pass the lockout check before the counter updates.",
  "5": "For years, testers dismissed tiny remote windows because of network jitter, the random millisecond delays packets pick up across routers. Mailing twenty letters across town never puts them through one mail slot together. Over HTTP one point one, last-byte sync opened twenty sockets, sent everything except each final byte, then released those final bytes together. James Kettle's HTTP two single-packet technique goes further: multiplex twenty to thirty streams on one TLS connection, pre-send headers and bodies minus the final frame, then pack all twenty final bytes into one TCP packet. Like twenty sprinters waiting for one starter pistol, the server unpacks them inside one millisecond.",
  "6": "Let's solve PortSwigger's Limit overrun race conditions lab. Sign in as wiener with password peter, holding fifty dollars of credit against the thirteen hundred thirty-seven dollar leather jacket. Add the jacket to your cart, test PROMO twenty once to record POST /cart/coupon in proxy history, then remove it. Send POST /cart/coupon to Burp Repeater, duplicate it twenty times in a tab group, and run Send group in parallel. Over a dozen tabs return 200 OK, compounding twenty percent off below fifty dollars, and checkout solves the lab.",
  "7": "Quick check. A remote endpoint has a two-millisecond race window over HTTP two. A standard async request loop fails every time, while single-packet synchronization hits immediately. Why?",
  "8": "Take six seconds. Option two is right. Pre-loading the streams and packing every final frame into one TCP packet removes hop-by-hop network jitter.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Race conditions · Part 2" index="02" series="RACE CONDITIONS EXPLAINED" />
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

  // ===================== shot 4: limit overruns ==========================
  const w4 = createRef<Node>();
  const dl4 = createRef<DualLane>();
  const cards4 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const attempts4 = createRef<Txt>();
  const lock4 = createRef<Node>();
  const loginRows4 = [createRef<Txt>(), createRef<Txt>(), createRef<Txt>()];

  stage().add(
    <Node ref={w4} opacity={0}>
      <Node y={-322} scale={0.44}>
        <DualLane
          ref={dl4}
          hideTitle
          laneA="REQUEST A"
          laneB="REQUEST B"
          readInit="redeemed = false"
          writeInit="redeemed = true"
        />
      </Node>

      {/* three classic commerce limits */}
      {[
        { t: "GIFT CARD REDEMPTION", s: "$10 card credited 5x", i: FA.box },
        { t: "POLL / UPVOTE LIMIT", s: "1 account casting 15 votes", i: FA.listCheck },
        { t: "SINGLE-USE PROMO CODE", s: "stacked discounts on one order", i: FA.filter },
      ].map((row, i) => (
        <Node ref={cards4[i]} x={-620} y={-130 + i * 138} opacity={0}>
          <Rect width={700} height={120} fill={C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={row.i} x={-320} fill={C.gate} fontFamily={MONO} fontSize={28} />
            <Txt text={row.t} x={-270} y={-22} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} />
            <Txt text={row.s} x={-270} y={20} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={18} />
            <Txt text="reads false  →  writes true" x={320} y={-22} offsetX={1} fill={C.gap} fontFamily={MONO} fontSize={15} />
            <Txt text="one ceiling, two steps" x={320} y={20} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={14} />
          </Rect>
        </Node>
      ))}

      {/* rate-limit lab: 30 parallel logins beat a 3-attempt lockout */}
      <Node x={520} y={20}>
        <Win w={760} h={470} title="BYPASSING RATE LIMITS" icon={FA.lock} accent={C.gate}>
          <Txt text="30x POST /login  ·  30 candidate passwords" y={-186} fill={C.amber} fontFamily={MONO} fontSize={18} />
          <Node y={-96}>
            {Array.from({ length: 30 }).map((_, i) => (
              <Rect
                x={-315 + (i % 10) * 70}
                y={Math.floor(i / 10) * 46}
                width={62}
                height={38}
                fill={C.canvas}
                stroke={C.rule}
                lineWidth={1.5}
              >
                <Txt text={`${i + 1}`} fill={C.muted} fontFamily={MONO} fontSize={16} />
              </Rect>
            ))}
          </Node>
          <Txt ref={attempts4} text="failed_attempts = 2" y={72} fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={700} />
          <Txt text="every guess reads attempts < 3" y={110} fill={C.muted} fontFamily={MONO} fontSize={16} />
          <Node ref={lock4} y={166} opacity={0}>
            <Rect width={560} height={62} fill={C.panel} stroke={C.coral} lineWidth={3}>
              <Txt text={`${FA.lock}  LOCKOUT FLAG COMMITS LAST`} fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={800} />
            </Rect>
          </Node>
        </Win>
      </Node>
    </Node>,
  );

  // ===================== shot 5: jitter vs single packet =================
  const w5 = createRef<Node>();
  const jitDots = createRef<Node>();
  const jitWin = createRef<Node>();
  const stack5 = createRef<StreamStack>();
  const single5 = createRef<Node>();

  stage().add(
    <Node ref={w5} opacity={0}>
      {/* left: 20 packets across router hops, all missing the window */}
      <Node ref={jitWin} x={-500} y={-20}>
        <Win w={820} h={470} title="STANDARD PARALLEL REQUESTS" icon={FA.globe} accent={C.jitter}>
          <Txt text="network jitter  ±15–80 ms" y={-186} fill={C.coral} fontFamily={MONO} fontSize={18} />
          {[0, 1, 2].map((i) => (
            <Node y={-120 + i * 92}>
              <Rect width={740} height={2} fill={C.rule} />
              <Txt text={["router 1", "router 2", "origin"][i]} x={-350} y={20} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} />
              {Array.from({ length: 7 }).map((_, k) => (
                <Circle
                  x={-300 + k * 96 + (i % 2) * 14}
                  y={0}
                  width={12}
                  height={12}
                  fill={i === 2 ? C.coral : C.net}
                />
              ))}
            </Node>
          ))}
          <Node ref={jitDots} y={188}>
            <Rect width={560} height={44} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
              <Txt text="each packet lands outside the 1 ms window" fill={C.coral} fontFamily={MONO} fontSize={17} />
            </Rect>
          </Node>
        </Win>
      </Node>

      {/* right: one TLS connection, 20 pre-loaded streams, one final packet */}
      <Node ref={single5} x={500} y={-20} opacity={0.25}>
        <Win w={820} h={470} title="HTTP/2 SINGLE-PACKET" icon={FA.bolt} accent={C.mint}>
          <Txt text="last-byte sync  →  one TCP packet" y={-186} fill={C.mint} fontFamily={MONO} fontSize={18} />
          <Node y={-16} scale={0.9}>
            <StreamStack ref={stack5} n={20} w={720} />
          </Node>
        </Win>
      </Node>

      <Node y={300}>
        <Chip text="20 sprinters, one starter pistol: jitter between requests is deleted, not reduced" color={C.mintSoft} size={18} />
      </Node>
    </Node>,
  );

  // ===================== shot 6: the Limit overrun lab ===================
  const w6 = createRef<Node>();
  const steps6 = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const ladder6 = createRef<Node>();
  const total6 = createRef<Txt>();
  const solved6 = createRef<Node>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <Node x={-460} y={-20}>
        <Txt text="BURP PROXY  →  REPEATER  →  TAB GROUP" y={-266} fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={2} />
        {[
          { n: "1", t: "Sign in wiener:peter  ·  $50 credit", s: "add the $1,337 jacket to the cart", i: FA.user },
          { n: "2", t: "POST /cart/coupon   coupon=PROMO20", s: "test once, record it in proxy history", i: FA.pen },
          { n: "3", t: "Duplicate the request 20x into a tab group", s: "Repeater  →  right click  →  Duplicate", i: FA.boxes },
          { n: "4", t: "Send group in parallel  →  POST /cart/checkout", s: "all 20 fire on the same millisecond", i: FA.bolt },
        ].map((row, i) => (
          <Node ref={steps6[i]} x={0} y={-190 + i * 118} opacity={0}>
            <Rect width={880} height={102} fill={C.panel} stroke={C.rule} lineWidth={2}>
              <Txt text={row.n} x={-400} fill={C.amber} fontFamily={MONO} fontSize={28} fontWeight={800} />
              <Txt text={row.i} x={-344} fill={C.mintSoft} fontFamily={MONO} fontSize={24} />
              <Txt text={row.t} x={-300} y={-18} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
              <Txt text={row.s} x={-300} y={20} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={15} />
            </Rect>
          </Node>
        ))}
      </Node>

      {/* cart total compounding 20% off, twice per beat */}
      <Node ref={ladder6} x={500} y={-40}>
        <Rect width={620} height={420} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Txt text="CART TOTAL" y={-176} fill={C.dim} fontFamily={MONO} fontSize={16} letterSpacing={3} />
          <Txt ref={total6} text="$1,337.00" y={-104} fill={C.ink} fontFamily={MONO} fontSize={56} fontWeight={800} />
          <Rect y={-40} width={540} height={2} fill={C.rule} />
          {["200 OK · PROMO20 applied", "200 OK · PROMO20 applied", "200 OK · PROMO20 applied", "credit covers the rest"].map((t, i) => (
            <Txt text={t} x={-260} y={-4 + i * 44} offsetX={-1} fill={i === 3 ? C.mint : C.mintSoft} fontFamily={MONO} fontSize={18} />
          ))}
          <Txt text="20% off, applied n times:  1337 x 0.8^n" y={176} fill={C.amber} fontFamily={MONO} fontSize={16} />
        </Rect>
      </Node>

      <Node ref={solved6} x={500} y={250} opacity={0}>
        <Stamp text="LAB SOLVED" color={C.mint} size={30} rotate={-6} />
      </Node>
    </Node>,
  );

  // ===================== shot 7: QUIZ 1 question =========================
  const w7 = createRef<Node>();
  const card7 = createRef<Node>();
  const opts7 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring7 = createRef<TimerRing>();
  const check7 = createRef<Txt>();
  const verdict7 = createRef<Node>();
  const note7 = createRef<Node>();
  const flash7 = createRef<Rect>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <Node ref={card7} y={-330} opacity={0}>
        <QuizCard
          n="1"
          question={
            "A remote endpoint has a 2-millisecond race window over HTTP/2. Firing 25 requests from a standard async loop fails every time, while HTTP/2 single-packet synchronization succeeds immediately. Why?"
          }
          w={1400}
        />
      </Node>
      <QuizOption
        ref={opts7[0]}
        n="1"
        text="Single-packet synchronization disables database transactions on the server"
        w={1260}
        x={-60}
        y={-130}
        opacity={0}
      />
      <QuizOption
        ref={opts7[1]}
        n="2"
        text="Pre-sending 25 streams and packing all 25 final frames into one TCP packet eliminates network jitter between requests"
        w={1260}
        x={-60}
        y={-6}
        opacity={0}
      />
      <QuizOption
        ref={opts7[2]}
        n="3"
        text="HTTP/2 encrypts headers twice so rate limiters skip validation"
        w={1260}
        x={-60}
        y={112}
        opacity={0}
      />
      <Txt ref={check7} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={38} x={556} y={-6} opacity={0} />
      <TimerRing ref={ring7} seconds={6} x={706} y={-6} opacity={0} />
      <Node ref={verdict7} x={540} y={206} opacity={0}>
        <Stamp text="CORRECT" color={C.mint} size={26} rotate={-8} />
      </Node>
      <Node ref={note7} y={252} opacity={0}>
        <Chip text="jitter is the enemy — 20-30 streams, one final packet" color={C.amber} size={19} />
      </Node>
      <Rect ref={flash7} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  // ---------------------------------------------------------------- shots
  yield* shot(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      const dl = dl4();
      resetCamera();
      yield* w4().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.03);
      yield* dl.build(1.2);
      yield* p.at(0.12);
      yield* all(dl.focus(["read", "gap", "laneA", "laneB"], 0.4), dl.showPackets(0.3));
      dl.setRead("redeemed = false");
      dl.setGap("both read 'false'");
      yield* dl.ride(40, 0.6);
      yield* dl.pulseGap(0.5);
      yield* p.at(0.2);
      yield* all(cards4[0]().opacity(1, 0.34, easeOutCubic), cards4[0]().position.x(-620, 0.4, easeOutBack));
      yield* p.at(0.42);
      yield* all(cards4[1]().opacity(1, 0.34, easeOutCubic), cards4[1]().position.x(-620, 0.4, easeOutBack));
      yield* p.at(0.58);
      yield* all(cards4[2]().opacity(1, 0.34, easeOutCubic), cards4[2]().position.x(-620, 0.4, easeOutBack));
      yield* p.at(0.68);
      loginRows4.forEach((r) => r().fill(C.mint, 0));
      yield* p.at(0.76);
      attempts4().text("failed_attempts = 2  ·  still under 3");
      attempts4().fill(C.amber);
      yield* p.at(0.84);
      yield* all(lock4().opacity(1, 0.3, easeOutCubic), lock4().position.y(166, 0.32, easeOutBack));
      attempts4().text("failed_attempts = 30");
      attempts4().fill(C.coral);
      yield* p.end();
    })(),
    w4(),
  );

  yield* shot(
    "5",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["5"]);
      const stack = stack5();
      resetCamera();
      yield* w5().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.03);
      yield* all(jitWin().opacity(1, 0.4, easeOutCubic), jitWin().position.x(-500, 0.44, easeOutBack));
      yield* p.at(0.12);
      yield* jitDots().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.3);
      yield* all(single5().opacity(1, 0.5, easeOutCubic), stage().position([200, 20], 0.9, easeInOutCubic), stage().scale(1.02, 0.9));
      yield* p.at(0.4);
      yield* stack.preload(0.9);
      yield* p.at(0.62);
      yield* stack.release(0.7);
      yield* p.at(0.76);
      yield* all(stage().position([420, 30], 0.8, easeInOutCubic), stage().scale(1.1, 0.8, easeInOutCubic));
      yield* p.end();
    })(),
    w5(),
  );

  yield* shot(
    "6",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["6"]);
      resetCamera();
      yield* w6().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.04);
      yield* all(steps6[0]().opacity(1, 0.3, easeOutCubic), steps6[0]().position.x(-460, 0.36, easeOutBack));
      yield* p.at(0.2);
      yield* all(steps6[1]().opacity(1, 0.3, easeOutCubic), steps6[1]().position.x(-460, 0.36, easeOutBack));
      yield* p.at(0.36);
      yield* all(steps6[2]().opacity(1, 0.3, easeOutCubic), steps6[2]().position.x(-460, 0.36, easeOutBack));
      yield* p.at(0.52);
      yield* all(
        steps6[3]().opacity(1, 0.3, easeOutCubic),
        steps6[3]().position.x(-460, 0.36, easeOutBack),
        steps6[3]().opacity(1, 0.3),
      );
      yield* p.at(0.6);
      const ladder = [1069.6, 855.68, 547.63, 350.49, 224.31, 143.56, 91.88, 58.8, 37.63];
      for (const v of ladder) {
        total6().text(`$${v.toFixed(2)}`);
        total6().fill(v < 50 ? C.mint : C.ink);
        total6().scale(1.05, 0);
        yield* total6().scale(1, 0.08);
      }
      yield* p.at(0.88);
      yield* all(solved6().opacity(1, 0.28, easeOutBack), solved6().scale(1.1, 0.26, easeOutBack));
      yield* solved6().scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w6(),
  );

  // quiz question card: enters while the question is spoken
  yield* shot(
    "7",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["7"]);
      resetCamera();
      yield* w7().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.04);
      yield* all(card7().opacity(1, 0.4, easeOutCubic), card7().position.y(-330, 0.45, easeOutBack));
      for (let i = 0; i < 3; i++) {
        opts7[i]().position.x(-160);
      }
      for (let i = 0; i < 3; i++) {
        yield* p.at(0.34 + i * 0.18);
        yield* all(opts7[i]().opacity(1, 0.26, easeOutCubic), opts7[i]().position.x(-60, 0.3, easeOutBack));
      }
      yield* p.at(0.9);
      ring7().opacity(1);
      yield* p.end();
    })(),
    w7(),
  );

  // quiz answer: six-second ring, then the reveal
  yield* shot(
    "8",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["8"]);
      resetCamera();
      yield* waitFor(0.2);
      yield* ring7().run(6);
      opts7[1]().highlight(true);
      opts7[0]().highlight(false);
      opts7[2]().highlight(false);
      yield* all(
        check7().opacity(1, 0.2, easeOutBack),
        flash7().opacity(0.14, 0.12),
        flash7().opacity(0, 0.25),
        verdict7().opacity(1, 0.26, easeOutBack),
      );
      yield* note7().opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    w7(),
  );
});

