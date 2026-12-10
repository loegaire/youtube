// Scene 10 — IMPACT. What gets cached decides the damage; poisoning is not the
// same bug as cache deception (direction of the stolen content differs).
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  C,
  CacheBox,
  CaptionRail,
  Chip,
  Counter,
  FA,
  MONO,
  ResponseCard,
  ShotRunner,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "30": 8.433333333333334, "31": 10.133333333333333 };

const CAPS: Record<string, string> = {
  "30": "Damage depends on what gets cached: a script, a redirect or an error. Busier pages mean more victims.",
  "31": "Do not confuse it with web cache deception. There, the attacker tricks the cache into saving a victim's private page and then reads it.",
};

function ImpactCard({
  x,
  y,
  icon,
  text,
  color,
  w = 460,
}: {
  x: number;
  y: number;
  icon: string;
  text: string;
  color: string;
  w?: number;
}) {
  return (
    <Rect x={x} y={y} width={w} height={76} fill={C.panel} stroke={color} lineWidth={2.5} layout alignItems="center" paddingLeft={16} gap={14}>
      <Txt text={icon} fill={color} fontFamily={MONO} fontSize={26} />
      <Txt text={text} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} />
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="IMPACT" index="10" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 32: what got cached decides the damage -------------
  const w32 = createRef<Node>();
  const cache32 = createRef<CacheBox>();
  const card32 = createRef<Node>();
  const counter32 = createRef<Counter>();
  const labels = [createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w32} opacity={0}>
      <Txt text="DAMAGE FOLLOWS THE CACHED CONTENT" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <CacheBox ref={cache32} x={0} y={-90} w={340} h={330} />
      <Node ref={card32} x={0} y={-54} opacity={1}>
        <ResponseCard w={300} h={200} status="POISONED COPY" lines={["<script evil>", "or 302 → scam", "or 400 error"]} accent={C.coral} warn />
      </Node>
      <Counter ref={counter32} x={560} y={-300} label="VICTIMS" color={C.coral} value={1204} />
      <Node ref={labels[0]} x={-540} y={-200} opacity={0}>
        <ImpactCard x={0} y={0} icon={FA.code} text="SCRIPT INJECTION" color={C.coral} />
      </Node>
      <Node ref={labels[1]} x={540} y={-200} opacity={0}>
        <ImpactCard x={0} y={0} icon={FA.arrowRight} text="REDIRECTS" color={C.cache} />
      </Node>
      <Node ref={labels[2]} y={150} opacity={0}>
        <ImpactCard x={0} y={0} icon={FA.triangleExclamation} text="BROKEN PAGES" color={C.muted} />
      </Node>
    </Node>,
  );

  yield* shot(
    "30",
    (function* (): ThreadGenerator {
      const budget = D["30"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w32().opacity(1, 0.45, easeOutCubic);
      cache32().setBadge("HARMFUL", C.coral);
      yield* all(cache32().opacity(1, 0.4, easeOutCubic), card32().opacity(1, 0.4, easeOutCubic));
      for (let i = 0; i < 3; i++) {
        yield* all(labels[i]().opacity(1, 0.3, easeOutCubic), labels[i]().scale(1.03, 0.3, easeOutCubic));
        counter32().set(1204 + (i + 1) * 15600);
        counter32().scale(1.05, 0.12, easeOutCubic);
        yield* counter32().scale(1, 0.16, easeOutCubic);
      }
      yield* cameraTravel(stage(), "pull", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w32(),
  );

  // ---------------- shot 33: poisoning vs deception ------------------------
  const w33 = createRef<Node>();
  const left33 = createRef<Node>();
  const right33 = createRef<Node>();
  const note33 = createRef<Node>();

  stage().add(
    <Node ref={w33} opacity={0}>
      <Txt text="TWO DIFFERENT BUGS" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <Node ref={left33} x={-410} y={-50} opacity={0}>
        <Rect width={740} height={380} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text={`${FA.bug}  WEB CACHE POISONING`} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} y={-140} />
          <Chip text="attacker's content" color={C.coral} size={18} y={-60} />
          <Txt text="↓  cached  ↓" fill={C.muted} fontFamily={MONO} fontSize={16} y={-12} />
          <Chip text="served to every victim" color={C.coral} size={18} y={38} />
          <Txt text="bad copy goes OUT" fill={C.muted} fontFamily={MONO} fontSize={16} y={108} />
        </Rect>
      </Node>
      <Node ref={right33} x={410} y={-50} opacity={0}>
        <Rect width={740} height={380} fill={C.panel} stroke={C.cache} lineWidth={3}>
          <Txt text={`${FA.cookie}  WEB CACHE DECEPTION`} fill={C.cache} fontFamily={MONO} fontSize={24} fontWeight={800} y={-140} />
          <Chip text="victim's private page" color={C.cache} size={18} y={-60} />
          <Txt text="↓  cached  ↓" fill={C.muted} fontFamily={MONO} fontSize={16} y={-12} />
          <Chip text="attacker reads the copy" color={C.cache} size={18} y={38} />
          <Txt text="private data goes IN" fill={C.muted} fontFamily={MONO} fontSize={16} y={108} />
        </Rect>
      </Node>
      <Node ref={note33} y={222} opacity={0}>
        <Rect width={1120} height={58} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text="POISONING" fill={C.coral} fontFamily={MONO} fontSize={17} fontWeight={800} />
          <Txt text="sends the attack to users" fill={C.ink} fontFamily={MONO} fontSize={17} />
          <Txt text="·" fill={C.muted} fontFamily={MONO} fontSize={17} />
          <Txt text="DECEPTION" fill={C.cache} fontFamily={MONO} fontSize={17} fontWeight={800} />
          <Txt text="steals the user's page" fill={C.ink} fontFamily={MONO} fontSize={17} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "31",
    (function* (): ThreadGenerator {
      const budget = D["31"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w33().opacity(1, 0.45, easeOutCubic);
      yield* all(left33().opacity(1, 0.45, easeOutCubic), cameraTravel(stage(), "track-right", 0.8));
      yield* all(right33().opacity(1, 0.45, easeOutCubic), note33().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "pull", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w33(),
  );
});
