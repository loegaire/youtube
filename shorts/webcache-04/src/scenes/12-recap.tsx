// Scene 12 — FINAL QUIZ + RECAP. Fix the trust boundary, then the three
// conditions of poisoning in one closing card.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  C,
  CaptionRail,
  Chip,
  FA,
  MONO,
  QuizCard,
  ShotRunner,
  TimerRing,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "36": 11.166666666666666, "37": 4.733333333333333, "38": 12.1 };
const RING = 3;

const CAPS: Record<string, string> = {
  "36": "Last question. Your app builds links from an unkeyed header. Which of these changes fixes it?",
  "37": "Option 2. The attacker's value never reaches your app.",
  "38": "To recap: poisoning needs an input that changes the response, a cache key that ignores it and a response that gets saved. Break any one of these and the attack fails. Thanks for watching.",
};

function Opt({
  x,
  y,
  n,
  text,
  w = 900,
  color = C.rule,
}: {
  x: number;
  y: number;
  n: string;
  text: string;
  w?: number;
  color?: string;
}) {
  return (
    <Rect x={x} y={y} width={w} height={84} fill={C.panel} stroke={color} lineWidth={2.5} layout alignItems="center" paddingLeft={18} gap={16}>
      <Rect width={52} height={52} fill={C.canvas} stroke={color === C.rule ? C.muted : color} lineWidth={2} layout alignItems="center" justifyContent="center">
        <Txt text={n} fill={color === C.rule ? C.muted : color} fontFamily={MONO} fontSize={26} fontWeight={800} />
      </Rect>
      <Txt text={text} fill={C.ink} fontFamily={MONO} fontSize={24} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail({ y: 660 });
  // bigger subtitle treatment for Shorts: re-style the rail's panel + text
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(560).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(48).lineHeight(60);
  railTxt.opacity(0.95);
  const stage = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
      <Backdrop tag="FINAL QUIZ" index="12" />
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 38: the question + 3-second ring -------------------
  const w38 = createRef<Node>();
  const quiz38 = createRef<QuizCard>();
  const opts38 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const ring38 = createRef<TimerRing>();

  stage().add(
    <Node ref={w38} opacity={0}>
      <Txt text="ONE CHANGE FIXES IT" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <QuizCard ref={quiz38} x={-60} y={-300} opacity={0} n="3" question="Your app builds links from an unkeyed header. Which change fixes it?" w={1000} />
      {[
        { n: "1", t: "Longer cache time" },
        { n: "2", t: "Overwrite the header at the proxy" },
        { n: "3", t: "Use HTTPS" },
      ].map((o, i) => (
        <Node ref={opts38[i]} key={String(i)} x={-60} y={-140 + i * 106} opacity={0}>
          <Opt x={0} y={0} n={o.n} text={o.t} />
        </Node>
      ))}
      <TimerRing ref={ring38} x={740} y={-300} opacity={0} seconds={RING} />
    </Node>,
  );

  yield* shot(
    "36",
    (function* (): ThreadGenerator {
      const budget = D["36"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w38().opacity(1, 0.45, easeOutCubic);
      yield* quiz38().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      for (let i = 0; i < 3; i++) {
        yield* opts38[i]().opacity(1, 0.3, easeOutCubic);
      }
      const ringAt = D["36"] - RING - 0.9;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      ring38().opacity(1);
      yield* ring38().run(RING);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w38(),
  );

  // ---------------- shot 39: option 2 wins ---------------------------------
  const w39 = createRef<Node>();
  const quiz39 = createRef<Node>();
  const pick39 = createRef<Node>();
  const others = [createRef<Node>(), createRef<Node>()];
  const proof39 = createRef<Node>();

  stage().add(
    <Node ref={w39} opacity={0}>
      <Txt text="THE TRUST BOUNDARY MOVES" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <Node ref={quiz39} x={-60} y={-330}>
        <QuizCard n="3" question="Your app builds links from an unkeyed header. Which change fixes it?" w={1000} />
      </Node>
      <Node ref={pick39} x={-60} y={-100}>
        <Opt x={0} y={0} n="2" text="Overwrite the header at the proxy" color={C.mint} />
        <Txt text={FA.check} fill={C.mint} fontFamily={MONO} fontSize={34} x={410} />
      </Node>
      <Node ref={others[0]} x={-60} y={-196} opacity={0.3}>
        <Opt x={0} y={0} n="1" text="Longer cache time" w={760} />
      </Node>
      <Node ref={others[1]} x={-60} y={16} opacity={0.3}>
        <Opt x={0} y={0} n="3" text="Use HTTPS" w={760} />
      </Node>
      <Node ref={proof39} y={110} opacity={0}>
        <Rect width={1040} height={78} fill={C.canvas} stroke={C.origin} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={FA.shield} fill={C.origin} fontFamily={MONO} fontSize={24} />
          <Txt text="the attacker's value never reaches your app" fill={C.origin} fontFamily={MONO} fontSize={22} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "37",
    (function* (): ThreadGenerator {
      const budget = D["37"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w39().opacity(1, 0.45, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      yield* all(pick39().scale(1.05, 0.35, easeOutCubic), proof39().opacity(1, 0.4, easeOutCubic));
      yield* pick39().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w39(),
  );

  // ---------------- shot 40: recap + closing card --------------------------
  const w40 = createRef<Node>();
  const title40 = createRef<Node>();
  const cards40 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const end40 = createRef<Node>();
  const line40 = createRef<Node>();

  stage().add(
    <Node ref={w40} opacity={0}>
      <Txt text="RECAP" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={8} y={-392} />
      <Node ref={title40} y={-250} opacity={0}>
        <Txt text="WEB CACHE POISONING" fill={C.ink} fontFamily={MONO} fontSize={62} fontWeight={800} letterSpacing={4} />
        <Rect width={520} height={7} y={54} fill={C.coral} />
      </Node>
      {[
        { t: "INPUT CHANGES\nTHE RESPONSE", c: C.mint, icon: FA.shuffle },
        { t: "CACHE IGNORES\nTHAT INPUT", c: C.coral, icon: FA.key },
        { t: "RESPONSE\nGETS CACHED", c: C.cache, icon: FA.database },
      ].map((c, i) => (
        <Node ref={cards40[i]} key={String(i)} x={-500 + i * 500} y={40} opacity={0}>
          <Rect width={410} height={210} fill={C.panel} stroke={c.c} lineWidth={3}>
            <Txt text={c.icon} fill={c.c} fontFamily={MONO} fontSize={42} y={-56} />
            <Txt text={c.t} fill={C.ink} fontFamily={MONO} fontSize={23} fontWeight={700} y={26} textAlign="center" />
          </Rect>
        </Node>
      ))}
      <Node ref={line40} y={222} opacity={0}>
        <Chip text={`${FA.ban}  break any one of the three — the attack fails`} color={C.coral} size={19} />
      </Node>
      <Node ref={end40} y={306} opacity={0}>
        <Txt text="THANKS FOR WATCHING" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={8} />
      </Node>
    </Node>,
  );

  yield* shot(
    "38",
    (function* (): ThreadGenerator {
      const budget = D["38"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w40().opacity(1, 0.45, easeOutCubic);
      yield* all(title40().opacity(1, 0.5, easeOutCubic), title40().y(-250, 0.5, easeOutCubic));
      yield* cameraTravel(stage(), "pull", 0.9);
      for (let i = 0; i < 3; i++) {
        yield* all(cards40[i]().opacity(1, 0.35, easeOutCubic), cards40[i]().y(40, 0.35, easeOutCubic));
      }
      yield* all(line40().opacity(1, 0.4, easeOutCubic), end40().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "push", 1.0);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w40(),
  );
});
