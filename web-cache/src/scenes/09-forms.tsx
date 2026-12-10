// Scene 09 — OTHER FORMS. Denial of service via an oversized header, and
// CVE-2025-49005 in Next.js where one URL could cache HTML or RSC data.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  HeaderChip,
  LongHeader,
  MONO,
  ResponseCard,
  ServerChassis,
  ShotRunner,
  arrow,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "27": 12.233333333333333, "28": 18.733333333333334, "29": 9.666666666666666 };

const CAPS: Record<string, string> = {
  "27": "Poisoning does not need a script. If an oversized header causes an error and the cache saves it, everyone gets a broken page. That is denial of service.",
  "28": "A real case is CVE-2025-49005 in Next.js. Under certain conditions, one address could return either a normal HTML page or internal React Server Component data, and the cache could mix them up.",
  "29": "Visitors could get raw data instead of a page. A Vary header, which tells caches how to separate versions, was missing.",
};

function Column({
  x,
  title,
  sub,
  accent,
  w = 860,
  h = 470,
  opacity = 1,
  children,
}: {
  x: number;
  title: string;
  sub: string;
  accent: string;
  w?: number;
  h?: number;
  opacity?: number;
  children?: any;
}) {
  return (
    <Rect x={x} y={-40} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} opacity={opacity} clip>
      <Rect width={w} height={48} y={-h / 2 + 24} fill={C.raised}>
        <Txt text={title} fill={accent} fontFamily={MONO} fontSize={20} fontWeight={800} letterSpacing={2} x={-w / 2 + 18} offsetX={-1} />
        <Txt text={sub} fill={C.muted} fontFamily={MONO} fontSize={13} letterSpacing={2} x={w / 2 - 18} offsetX={1} />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 48} fill={C.rule} />
      {children}
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="OTHER FORMS" index="09" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 29: oversized header → 400 → cached → everyone ----
  const w29 = createRef<Node>();
  const long29 = createRef<Node>();
  const origin29 = createRef<Node>();
  const err29 = createRef<Node>();
  const cache29 = createRef<CacheBox>();
  const users29 = createRef<Node>();
  const rightDim = createRef<Node>();

  stage().add(
    <Node ref={w29} opacity={0}>
      <Txt text="POISONING WITHOUT A SCRIPT" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <Column x={-460} title={`${FA.fire}  DENIAL OF SERVICE`} sub="OVERSIZED HEADER" accent={C.coral}>
        <Node ref={long29} x={-80} y={-160} opacity={0}>
          <LongHeader w={680} />
        </Node>
        <ServerChassis ref={origin29} x={-80} y={-52} opacity={0} w={340} h={100} title="ORIGIN" accent={C.coral} slots={["rejects the request"]} slotH={30} />
        {arrow(-80, -112, -80, -104, C.rule, 3)}
        <Node ref={err29} x={-80} y={30} opacity={0}>
          <ResponseCard w={340} h={90} status="400 Bad Request" lines={["header too large"]} accent={C.coral} warn />
        </Node>
        {arrow(-80, -2, -80, 0, C.rule, 3)}
        <CacheBox ref={cache29} x={-80} y={135} w={580} h={110} />
        <Node ref={users29} x={-80} y={135} opacity={0}>
          <Chip text={`${FA.users}  every visitor: broken page`} color={C.coral} size={18} />
        </Node>
      </Column>
      <Node ref={rightDim} opacity={0.3}>
        <Column x={460} title={`${FA.code}  REAL CASE`} sub="NEXT.JS" accent={C.rule}>
          <Txt text="CVE-2025-49005" fill={C.muted} fontFamily={MONO} fontSize={26} fontWeight={800} y={-40} />
        </Column>
      </Node>
    </Node>,
  );

  yield* shot(
    "27",
    (function* (): ThreadGenerator {
      const budget = D["27"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w29().opacity(1, 0.45, easeOutCubic);
      yield* all(long29().opacity(1, 0.4, easeOutCubic), cameraTravel(stage(), "track-left", 0.9));
      yield* all(origin29().opacity(1, 0.35, easeOutCubic), err29().opacity(1, 0.35, easeOutCubic));
      cache29().setBadge("STORED", C.coral);
      yield* all(cache29().opacity(1, 0.4, easeOutCubic), cache29().y(135, 0.4, easeOutCubic), users29().opacity(1, 0.4, easeOutCubic));
      cache29().scale(1.03, 0.2, easeOutCubic);
      yield* cache29().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w29(),
  );

  // ---------------- shot 30: one URL, two possible responses ---------------
  const w30 = createRef<Node>();
  const url30 = createRef<Node>();
  const html30 = createRef<Node>();
  const rsc30 = createRef<Node>();
  const cache30 = createRef<CacheBox>();
  const wrong30 = createRef<Node>();
  const leftDim = createRef<Node>();

  stage().add(
    <Node ref={w30} opacity={0}>
      <Txt text="ONE URL · TWO INTERPRETATIONS" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <Node ref={leftDim} opacity={0.3}>
        <Column x={-460} title={`${FA.fire}  DENIAL OF SERVICE`} sub="ALREADY SEEN" accent={C.coral}>
          <Txt text="400 cached → users broken" fill={C.muted} fontFamily={MONO} fontSize={22} y={-40} />
        </Column>
      </Node>
      <Column x={460} title={`${FA.code}  REAL CASE · CVE-2025-49005`} sub="NEXT.JS 15.3.x" accent={C.cache}>
        <Node ref={url30} x={0} y={-166} opacity={0}>
          <Rect width={700} height={62} fill={C.canvas} stroke={C.cache} lineWidth={2.5} layout alignItems="center" paddingLeft={16} gap={10}>
            <Txt text={FA.globe} fill={C.cache} fontFamily={MONO} fontSize={20} />
            <Txt text="GET /page" fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} />
            <Txt text="one address" fill={C.muted} fontFamily={MONO} fontSize={15} />
          </Rect>
        </Node>
        <Node ref={html30} x={-160} y={-22} opacity={0}>
          <ResponseCard w={300} h={150} status="text/html" lines={["<html>", "  normal page", "</html>"]} accent={C.origin} />
        </Node>
        <Node ref={rsc30} x={160} y={-22} opacity={0}>
          <ResponseCard w={300} h={150} status="RSC DATA" lines={["1:I[", '"page",', "{...}"]} accent={C.cache} />
        </Node>
        {arrow(0, -108, -160, -78, C.rule, 2.5, true)}
        {arrow(0, -108, 160, -78, C.rule, 2.5, true)}
        <CacheBox ref={cache30} x={0} y={120} w={620} h={130} />
        <Node ref={wrong30} x={0} y={120} opacity={0}>
          <Rect width={560} height={78} fill={C.canvas} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center" gap={10}>
            <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={20} />
            <Txt text="cached: RSC DATA under the HTML key" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} />
          </Rect>
        </Node>
      </Column>
    </Node>,
  );

  yield* shot(
    "28",
    (function* (): ThreadGenerator {
      const budget = D["28"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w30().opacity(1, 0.45, easeOutCubic);
      yield* cameraTravel(stage(), "track-right", 0.9);
      yield* all(url30().opacity(1, 0.4, easeOutCubic), html30().opacity(1, 0.4, easeOutCubic), rsc30().opacity(1, 0.4, easeOutCubic));
      cache30().setBadge("WRONG", C.coral);
      yield* all(rsc30().position([0, 60], 0.8, easeInOutCubic), rsc30().opacity(0.3, 0.8, easeOutCubic));
      yield* all(cache30().opacity(1, 0.4, easeOutCubic), wrong30().opacity(1, 0.4, easeOutCubic), wrong30().scale(1.03, 0.4, easeOutCubic));
      yield* wrong30().scale(1, 0.2, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w30(),
  );

  // ---------------- shot 31: visitors get raw data; Vary was missing --------
  const w31 = createRef<Node>();
  const browser31 = createRef<Node>();
  const rise31 = createRef<Node>();
  const vary31 = createRef<Node>();
  const fixed31 = createRef<Node>();

  stage().add(
    <Node ref={w31} opacity={0}>
      <Txt text="RAW DATA IN A BROWSER" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      <Node ref={browser31} x={250} y={-60} opacity={0}>
        <Rect width={980} height={430} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
          <Rect width={980} height={44} y={-193} fill={C.raised}>
            <Rect x={-466} width={11} height={11} fill={C.dim} />
            <Rect x={-446} width={11} height={11} fill={C.dim} />
            <Rect x={-426} width={11} height={11} fill={C.dim} />
            <Rect x={20} width={840} height={28} y={-193} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={12}>
              <Txt text="https://shop.example/page" fill={C.silver} fontFamily={MONO} fontSize={15} />
            </Rect>
          </Rect>
          <Txt text="1:I[48271,[&quot;page&quot;],&quot;default&quot;]" fill={C.cache} fontFamily={MONO} fontSize={22} x={-450} y={-110} offsetX={-1} />
          <Txt text='{"type":"div","props":{"children":[' fill={C.cache} fontFamily={MONO} fontSize={22} x={-450} y={-64} offsetX={-1} />
          <Txt text='{"hero":"Fresh finds"},{"products":[' fill={C.cache} fontFamily={MONO} fontSize={22} x={-450} y={-18} offsetX={-1} />
          <Txt text="... internal React Server Component data ..." fill={C.muted} fontFamily={MONO} fontSize={18} x={-450} y={36} offsetX={-1} />
          <Rect x={0} y={120} width={620} height={54} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
            <Txt text={FA.triangleExclamation} fill={C.coral} fontFamily={MONO} fontSize={18} />
            <Txt text="NO PAGE. RAW DATA." fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} letterSpacing={2} />
          </Rect>
        </Rect>
      </Node>
      <Node ref={rise31} x={-600} y={-220} opacity={0}>
        <Chip text={`${FA.layerGroup}  HTML and RSC share one URL`} color={C.coral} size={16} />
      </Node>
      <Node ref={vary31} x={-600} y={-100} opacity={0}>
        <Rect width={420} height={130} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt text="VARY" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} letterSpacing={3} y={-40} />
          <Txt text="missing" fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={800} y={0} />
          <Txt text="cache cannot tell versions apart" fill={C.muted} fontFamily={MONO} fontSize={13} y={38} />
        </Rect>
      </Node>
      <Node ref={fixed31} x={-600} y={70} opacity={0}>
        <Chip text="affected 15.3.0 → fixed 15.3.3" color={C.mint} size={16} />
      </Node>
    </Node>,
  );

  yield* shot(
    "29",
    (function* (): ThreadGenerator {
      const budget = D["29"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w31().opacity(1, 0.45, easeOutCubic);
      yield* all(browser31().opacity(1, 0.45, easeOutCubic), cameraTravel(stage(), "track-right", 0.9));
      yield* all(rise31().opacity(1, 0.35, easeOutCubic), vary31().opacity(1, 0.4, easeOutCubic), fixed31().opacity(1, 0.4, easeOutCubic));
      yield* cameraTravel(stage(), "tilt-right", 1.0);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w31(),
  );
});
