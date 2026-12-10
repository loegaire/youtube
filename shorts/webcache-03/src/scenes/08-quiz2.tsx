// Scene 08 — QUIZ 2. Three sites with different properties; only the one with
// effect + missing key + caching is poisonable.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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

const D: Record<string, number> = { "25": 15.466666666666667, "26": 15.066666666666666 };
const RING = 5;

const CAPS: Record<string, string> = {
  "25": "Three sites, each with the properties shown on its card. Read them. Which one can be poisoned? Pause here if you need to.",
  "26": "Only option 2. Option 1 is never stored, assuming the cache obeys that header. On option 3, the input changes nothing. You need the effect, the missing key and the caching together.",
};

function SiteCard({
  x,
  y,
  n,
  lines,
  accent,
  w = 360,
  h = 300,
}: {
  x: number;
  y: number;
  n: string;
  lines: { t: string; c: string; icon?: string }[];
  accent: string;
  w?: number;
  h?: number;
}) {
  return (
    <Rect x={x} y={y} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
      <Rect width={w} height={46} y={-h / 2 + 23} fill={C.raised}>
        <Txt text={`${FA.globe}  SITE ${n}`} fill={accent} fontFamily={MONO} fontSize={20} fontWeight={800} x={-w / 2 + 16} offsetX={-1} />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 46} fill={C.rule} />
      {lines.map((l, i) => (
        <Rect key={String(i)} y={-h / 2 + 82 + i * 68} width={w - 28} height={56} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={12} gap={10}>
          <Txt text={l.icon ?? FA.bolt} fill={l.c} fontFamily={MONO} fontSize={16} />
          <Txt text={l.t} fill={l.c} fontFamily={MONO} fontSize={17} fontWeight={700} />
        </Rect>
      ))}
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
      <Backdrop tag="QUIZ  ·  IS IT EXPLOITABLE?" index="08" />
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 26: three property cards + ring --------------------
  const w26 = createRef<Node>();
  const quiz26 = createRef<QuizCard>();
  const cards = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const ring26 = createRef<TimerRing>();

  stage().add(
    <Node ref={w26} opacity={0}>
      <Txt text="THREE SITES · ONLY ONE IS POISONABLE" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={5} y={-392} />
      <QuizCard ref={quiz26} x={-40} y={-300} opacity={0} n="2" question="Which site can be poisoned? Read the cards." w={980} />
      <Node ref={cards[0]} x={-430} y={-34} opacity={0}>
        <SiteCard
          x={0}
          y={0}
          n="1"
          accent={C.muted}
          lines={[
            { t: "header is reflected", c: C.ink, icon: FA.bell },
            { t: "Cache-Control: no-store", c: C.mint, icon: FA.ban },
          ]}
        />
      </Node>
      <Node ref={cards[1]} x={0} y={-34} opacity={0}>
        <SiteCard
          x={0}
          y={0}
          n="2"
          accent={C.mint}
          lines={[
            { t: "header is reflected", c: C.ink, icon: FA.bell },
            { t: "header is unkeyed", c: C.muted, icon: FA.key },
            { t: "response is cached", c: C.cache, icon: FA.database },
          ]}
        />
      </Node>
      <Node ref={cards[2]} x={430} y={-34} opacity={0}>
        <SiteCard
          x={0}
          y={0}
          n="3"
          accent={C.muted}
          lines={[
            { t: "header is unkeyed", c: C.muted, icon: FA.key },
            { t: "server never reads it", c: C.ink, icon: FA.eye },
          ]}
        />
      </Node>
      <TimerRing ref={ring26} x={760} y={-230} opacity={0} seconds={RING} />
    </Node>,
  );

  yield* shot(
    "25",
    (function* (): ThreadGenerator {
      const budget = D["25"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w26().opacity(1, 0.45, easeOutCubic);
      yield* quiz26().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      for (let i = 0; i < 3; i++) {
        yield* cards[i]().opacity(1, 0.35, easeOutCubic);
      }
      const ringAt = D["25"] - RING - 0.9;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      ring26().opacity(1);
      yield* ring26().run(RING);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w26(),
  );

  // ---------------- shot 27: only site 2 survives the cut -------------------
  const w27 = createRef<Node>();
  const cardA = createRef<Node>();
  const cardB = createRef<Node>();
  const cardC = createRef<Node>();
  const bad = [createRef<Node>(), createRef<Node>()];
  const good = createRef<Node>();
  const need = createRef<Node>();

  stage().add(
    <Node ref={w27} opacity={0}>
      <Txt text="ONLY EFFECT + MISSING KEY + CACHING WINS" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={5} y={-392} />
      <Node ref={cardA} x={-430} y={-90} opacity={1}>
        <SiteCard
          x={0}
          y={0}
          n="1"
          accent={C.muted}
          lines={[
            { t: "header is reflected", c: C.ink, icon: FA.bell },
            { t: "Cache-Control: no-store", c: C.mint, icon: FA.ban },
          ]}
        />
      </Node>
      <Node ref={cardB} x={0} y={-90} opacity={1}>
        <SiteCard
          x={0}
          y={0}
          n="2"
          accent={C.mint}
          lines={[
            { t: "header is reflected", c: C.ink, icon: FA.bell },
            { t: "header is unkeyed", c: C.muted, icon: FA.key },
            { t: "response is cached", c: C.cache, icon: FA.database },
          ]}
        />
      </Node>
      <Node ref={cardC} x={430} y={-90} opacity={1}>
        <SiteCard
          x={0}
          y={0}
          n="3"
          accent={C.muted}
          lines={[
            { t: "header is unkeyed", c: C.muted, icon: FA.key },
            { t: "server never reads it", c: C.ink, icon: FA.eye },
          ]}
        />
      </Node>
      <Node ref={bad[0]} x={-430} y={-90} rotation={-8} opacity={0}>
        <Rect height={54} paddingLeft={18} paddingRight={18} fill={C.canvas} stroke={C.coral} lineWidth={4} layout alignItems="center">
          <Txt text={`${FA.xmark}  NOT STORED`} fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
      <Node ref={bad[1]} x={430} y={-90} rotation={7} opacity={0}>
        <Rect height={54} paddingLeft={18} paddingRight={18} fill={C.canvas} stroke={C.coral} lineWidth={4} layout alignItems="center">
          <Txt text={`${FA.xmark}  NO EFFECT`} fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
      <Node ref={good} x={0} y={-90} rotation={-3} opacity={0}>
        <Rect height={60} paddingLeft={20} paddingRight={20} fill={C.canvas} stroke={C.mint} lineWidth={5} layout alignItems="center">
          <Txt text={`${FA.check}  POISONABLE`} fill={C.mint} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing={3} />
        </Rect>
      </Node>
      <Node ref={need} y={224} opacity={0}>
        <Chip text="need the effect  +  the missing key  +  the caching" color={C.cache} size={18} />
      </Node>
    </Node>,
  );

  yield* shot(
    "26",
    (function* (): ThreadGenerator {
      const budget = D["26"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w27().opacity(1, 0.45, easeOutCubic);
      cardA().opacity(0.28);
      cardC().opacity(0.28);
      yield* all(bad[0]().opacity(1, 0.35, easeOutCubic), bad[1]().opacity(1, 0.35, easeOutCubic));
      yield* all(cardB().scale(1.09, 0.4, easeOutCubic), good().opacity(1, 0.4, easeOutCubic));
      yield* all(good().scale(1.06, 0.2, easeOutCubic), need().opacity(1, 0.4, easeOutCubic));
      yield* good().scale(1, 0.2, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w27(),
  );
});
