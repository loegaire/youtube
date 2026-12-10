// Scene 05 — WHAT POISONING IS AND WHY IT HAPPENS. A harmful copy is served to
// everyone; two conditions must be true together; the overlap is "poisonable".
import { Circle, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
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
  FA,
  MONO,
  Packet,
  ResponseCard,
  ShotRunner,
  UserFigure,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "14": 10.933333333333334, "15": 13.433333333333334, "16": 12.7 };

const CAPS: Record<string, string> = {
  "14": "A wrong theme is harmless. But if an ignored part can change something dangerous, an attacker gets a harmful page saved and served to everyone.",
  "15": "It happens when two things are true together. First, some part of the request changes what the server sends back. Second, the cache does not include that part in the key.",
  "16": "The cache and the server disagree about what matters. The server thinks the input is important. The cache thinks it is not. If that response can also be cached, you have a poisoning bug.",
};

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
      <Backdrop tag="WHY IT HAPPENS" index="05" />
      <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 15: harmful copy served to everyone ----------------
  const w15 = createRef<Node>();
  const cache15 = createRef<CacheBox>();
  const benign = createRef<Node>();
  const harm = createRef<Node>();
  const users = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const flying = [createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w15} opacity={0}>
      <Txt text="ONE HARMFUL COPY · EVERY VISITOR" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <CacheBox ref={cache15} x={0} y={-120} w={340} h={360} />
      <Node ref={benign} x={0} y={-80} opacity={1}>
        <ResponseCard w={300} h={170} status="200 OK" lines={["<html> shop home", "theme: dark"]} accent={C.cache} />
      </Node>
      <Node ref={harm} x={0} y={-80} opacity={0}>
        <ResponseCard w={300} h={170} status="SAVED COPY" lines={["<script src=", "https://evil.example", "/app.js>"]} accent={C.coral} warn />
      </Node>
      {[-520, 0, 520].map((x, i) => (
        <Node ref={users[i]} key={String(i)} x={x} y={212} opacity={0}>
          <UserFigure label={`VISITOR ${i + 1}`} sub="GETS THE COPY" color={C.user} />
        </Node>
      ))}
      {[-520, 0, 520].map((x, i) => (
        <Node ref={flying[i]} key={String(i)} x={0} y={20} opacity={0}>
          <Packet label="POISONED" color={C.coral} w={230} />
        </Node>
      ))}
    </Node>,
  );

  yield* shot(
    "14",
    (function* (): ThreadGenerator {
      const budget = D["14"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w15().opacity(1, 0.45, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      yield* all(harm().opacity(1, 0.45, easeOutCubic), benign().opacity(0.25, 0.45, easeOutCubic));
      cache15().setBadge("HARMFUL", C.coral);
      cache15().scale(1.04, 0.2, easeOutCubic);
      yield* cache15().scale(1, 0.2, easeOutCubic);
      for (let i = 0; i < 3; i++) {
        const at = 0.9 + i * 1.0;
        if (T() < at) yield* waitFor(at - T());
        yield* all(
          flying[i]().opacity(1, 0.25, easeOutCubic),
          users[i]().opacity(1, 0.3, easeOutCubic),
        );
        yield* flying[i]().position([[-520, 0, 520][i], 150], 0.8, easeInOutCubic);
        flying[i]().opacity(0);
      }
      yield* cameraTravel(stage(), "pull", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w15(),
  );

  // ---------------- shot 16: the two conditions appear ----------------------
  const w16 = createRef<Node>();
  const left16 = createRef<Node>();
  const right16 = createRef<Node>();

  const CircleLabel = ({ text, color }: { text: string; color: string }) => (
    <Txt text={text} fill={color} fontFamily={MONO} fontSize={27} fontWeight={700} textAlign="center" />
  );

  stage().add(
    <Node ref={w16} opacity={0}>
      <Txt text="TWO CONDITIONS, TOGETHER" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <Node ref={left16} x={-400} y={-40} opacity={0}>
        <Circle width={460} height={460} stroke={C.mint} lineWidth={3} />
        <Node y={-20}>
          <CircleLabel text={"INPUT CHANGES\nTHE RESPONSE"} color={C.mint} />
        </Node>
        <Node y={86}>
          <Chip text="server reads it" color={C.origin} size={16} />
        </Node>
      </Node>
      <Node ref={right16} x={400} y={-40} opacity={0}>
        <Circle width={460} height={460} stroke={C.coral} lineWidth={3} />
        <Node y={-20}>
          <CircleLabel text={"INPUT IS NOT IN\nTHE CACHE KEY"} color={C.coral} />
        </Node>
        <Node y={86}>
          <Chip text="cache ignores it" color={C.cache} size={16} />
        </Node>
      </Node>
      <Txt text="+" fill={C.ink} fontFamily={MONO} fontSize={54} fontWeight={800} y={-180} opacity={0} />
    </Node>,
  );

  yield* shot(
    "15",
    (function* (): ThreadGenerator {
      const budget = D["15"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w16().opacity(1, 0.45, easeOutCubic);
      yield* all(left16().opacity(1, 0.5, easeOutCubic), left16().scale(1.03, 0.5, easeOutCubic));
      yield* cameraTravel(stage(), "track-right", 0.9);
      yield* all(right16().opacity(1, 0.5, easeOutCubic), right16().scale(1.03, 0.5, easeOutCubic));
      yield* cameraTravel(stage(), "pull", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w16(),
  );

  // ---------------- shot 17: overlap = poisonable; needs cacheability -------
  const w17 = createRef<Node>();
  const left17 = createRef<Node>();
  const right17 = createRef<Node>();
  const overlap = createRef<Node>();
  const cacheable = createRef<Node>();
  const formula = createRef<Node>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <Txt text="THE OVERLAP IS THE BUG" fill={C.muted} fontFamily={MONO} fontSize={19} letterSpacing={6} y={-392} />
      <Node ref={left17} x={-400} y={-100} opacity={0}>
        <Circle width={460} height={460} stroke={C.mint} lineWidth={3} />
        <Txt text={"INPUT CHANGES\nTHE RESPONSE"} fill={C.mint} fontFamily={MONO} fontSize={25} fontWeight={700} y={-56} textAlign="center" />
      </Node>
      <Node ref={right17} x={400} y={-100} opacity={0}>
        <Circle width={460} height={460} stroke={C.coral} lineWidth={3} />
        <Txt text={"INPUT NOT IN\nTHE CACHE KEY"} fill={C.coral} fontFamily={MONO} fontSize={25} fontWeight={700} y={-56} textAlign="center" />
      </Node>
      <Node ref={overlap} x={0} y={-6} opacity={0}>
        <Rect width={300} height={86} fill={C.panel} stroke={C.coral} lineWidth={4}>
          <Txt text="POISONABLE" fill={C.coral} fontFamily={MONO} fontSize={27} fontWeight={800} letterSpacing={3} y={-14} />
          <Txt text="both true at once" fill={C.muted} fontFamily={MONO} fontSize={14} letterSpacing={2} y={22} />
        </Rect>
      </Node>
      <Node ref={cacheable} y={206} opacity={0}>
        <Chip text={`${FA.database}  +  RESPONSE IS CACHEABLE`} color={C.cache} size={20} />
      </Node>
      <Node ref={formula} y={282} opacity={0}>
        <Rect width={1040} height={54} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text="SERVER READS IT" fill={C.origin} fontFamily={MONO} fontSize={16} fontWeight={800} />
          <Txt text="+" fill={C.muted} fontFamily={MONO} fontSize={18} />
          <Txt text="CACHE IGNORES IT" fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={800} />
          <Txt text="+" fill={C.muted} fontFamily={MONO} fontSize={18} />
          <Txt text="RESPONSE IS STORED" fill={C.cache} fontFamily={MONO} fontSize={16} fontWeight={800} />
          <Txt text="=" fill={C.muted} fontFamily={MONO} fontSize={18} />
          <Txt text="POISONING" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "16",
    (function* (): ThreadGenerator {
      const budget = D["16"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w17().opacity(1, 0.45, easeOutCubic);
      yield* all(left17().opacity(1, 0.4, easeOutCubic), right17().opacity(1, 0.4, easeOutCubic));
      yield* all(
        left17().position([-205, -100], 1.0, easeInOutCubic),
        right17().position([205, -100], 1.0, easeInOutCubic),
        cameraTravel(stage(), "push", 1.0),
      );
      yield* all(overlap().opacity(1, 0.4, easeOutCubic), overlap().scale(1.05, 0.4, easeOutCubic));
      yield* overlap().scale(1, 0.2, easeOutCubic);
      yield* all(cacheable().opacity(1, 0.35, easeOutCubic), formula().opacity(1, 0.4, easeOutCubic));
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w17(),
  );
});
