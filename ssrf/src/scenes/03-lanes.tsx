// Scene 03 — How the browser fetches: the three-lane highway, then preflights.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via the `t` ledger.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  HttpCard,
  MONO,
  Packet,
  QuizTimer,
  SiteChip,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "6": 42.41, "7": 45.7 };

const CAPS: Record<string, string> = {
  "6": "Browsers treat embedding differently from reading. Classic <script> and <img> tags run cross-origin with no CORS — but you can't read the bytes. Modules, fonts and canvas need the gate. fetch() gets the full inspection booth.",
  "7": "Simple requests go straight through. Anything spicier — DELETE, JSON bodies, Authorization headers — fires an automatic OPTIONS preflight first. If the server doesn't say yes, the real request never leaves your machine.",
};

function Lane({
  y,
  title,
  icons,
  checkpoint,
  accent = C.mint,
}: {
  y: number;
  title: string;
  icons: string;
  checkpoint: string;
  accent?: string;
}) {
  return (
    <Node y={y}>
      <Rect width={1620} height={200} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
        <Line points={[[-760, 30], [700, 30]]} stroke={accent} lineWidth={3} lineDash={[26, 16]} endArrow arrowSize={18} />
        <Txt text={title} fill={C.ink} fontFamily={MONO} fontSize={25} fontWeight={700} x={-740} offsetX={-1} y={-56} />
        <Txt text={icons} fill={accent} fontFamily={MONO} fontSize={26} x={-740} offsetX={-1} y={-6} />
        <Rect width={430} height={54} x={480} y={-56} fill={C.canvas} stroke={accent} lineWidth={2} layout alignItems="center" justifyContent="center">
          <Txt text={checkpoint} fill={accent} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Rect>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="INSIDE THE BROWSER" index="03" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  function* shot(id: string, body: ThreadGenerator) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        yield* body;
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // --- shot 6: the three-lane highway ------------------------------------------
  const lanes = createRef<Node>();
  const lane1 = createRef<Node>();
  const lane2 = createRef<Node>();
  const lane3 = createRef<Node>();
  const pkt1 = createRef<Node>();
  const pkt2 = createRef<Node>();
  const pkt3 = createRef<Node>();
  const gate = createRef<Rect>();
  const booth = createRef<Node>();

  stage().add(
    <Node ref={lanes} opacity={0}>
      <Node ref={lane1} y={-230}>
        <Lane y={0} title="LANE 1 — EMBED:  <img> · <script src=cdn.com/lib.js>" icons={`${FA.image}  ${FA.fileCode}`} checkpoint="EXECUTE ONLY — CAN'T READ BYTES" accent={C.mintSoft} />
      </Node>
      <Node ref={lane2} y={0}>
        <Lane y={0} title="LANE 2 — MODULES · FONTS · CANVAS" icons={`${FA.font}  ${FA.image}`} checkpoint="CORS GATE — NEEDS ALLOW-ORIGIN" accent={C.amber} />
      </Node>
      <Node ref={lane3} y={230}>
        <Lane y={0} title="LANE 3 — fetch() · XMLHttpRequest" icons={FA.terminal} checkpoint="FULL CORS INSPECTION BOOTH" accent={C.mint} />
      </Node>
      {/* traveling packets, one per lane */}
      <Packet ref={pkt1} label="lib.js" w={250} x={-700} y={-230} opacity={0} />
      <Packet ref={pkt2} label="font.woff2" w={280} x={-700} y={0} color={C.amber} opacity={0} />
      <Packet ref={pkt3} label="GET /api/data" sub="Origin: app.company.com" w={430} x={-660} y={230} opacity={0} />
      {/* CORS gate barrier dropping on lane 2 */}
      <Rect ref={gate} width={140} height={120} x={140} y={-140} fill={C.amber} opacity={0}>
        <Txt text={FA.bolt} fill={C.canvas} fontFamily={MONO} fontSize={40} />
      </Rect>
      {/* inspection booth on lane 3 */}
      <Node ref={booth} x={140} y={230} opacity={0}>
        <Rect width={120} height={150} fill={C.panel} stroke={C.mint} lineWidth={3}>
          <Txt text={FA.userShield} fill={C.mint} fontFamily={MONO} fontSize={44} y={-20} />
          <Txt text="CORS" fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={800} y={40} />
        </Rect>
      </Node>
    </Node>,
  );

  // @shot 6 — three lanes
  yield* shot("6", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["6"] - 0.6;

    yield* all(lanes().opacity(1, 0.5, easeOutCubic), cameraTravel(stage(), "push", 0.8));
    t += 0.8;

    // lane 1 — free embedding, execute only
    yield* lane1().scale(1.03, 0.4, easeOutCubic);
    t += 0.4;
    yield* lane1().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* all(pkt1().opacity(1, 0.2), pkt1().x(620, 1.0, easeInOutCubic));
    t += 1.0;
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;

    // lane 2 — the gate drops
    yield* lane2().scale(1.03, 0.4, easeOutCubic);
    t += 0.4;
    yield* lane2().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* all(pkt2().opacity(1, 0.2), pkt2().x(150, 1.0, easeInOutCubic));
    t += 1.0;
    yield* all(gate().opacity(1, 0.2, easeInCubic), gate().y(-10, 0.45, easeInCubic));
    t += 0.45;
    yield* pkt2().opacity(0, 0.25);
    t += 0.25;
    yield* cameraTravel(stage(), "track-left", 0.8);
    t += 0.8;

    // lane 3 — full inspection booth
    yield* lane3().scale(1.03, 0.4, easeOutCubic);
    t += 0.4;
    yield* lane3().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* booth().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(pkt3().opacity(1, 0.2), pkt3().x(280, 1.1, easeInOutCubic));
    t += 1.1;
    yield* pkt3().opacity(0, 0.25);
    t += 0.25;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;

    // ambient: checkpoints breathe
    let idle = budget - t;
    while (idle > 1.2) {
      yield* all(booth().y(224, 0.6, easeInOutCubic), gate().y(-16, 0.6, easeInOutCubic));
      yield* all(booth().y(230, 0.6, easeInOutCubic), gate().y(-10, 0.6, easeInOutCubic));
      idle -= 1.2;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());

  // --- shot 7: simple vs preflighted ------------------------------------------
  const flow = createRef<Node>();
  const simpleChip = createRef<Rect>();
  const simpleArrow = createRef<Line>();
  const simpleOk = createRef<Rect>();
  const spicyChip = createRef<Rect>();
  const scout = createRef<Node>();
  const scoutCard = createRef<HttpCard>();
  const clearCard = createRef<HttpCard>();
  const cachedChip = createRef<Rect>();
  const realDelete = createRef<Node>();
  const blockedChip = createRef<Rect>();

  stage().add(
    <Node ref={flow} opacity={0}>
      {/* fork title */}
      <Txt text={`${FA.circleQuestion}  SIMPLE REQUEST?`} fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={3} y={-400} x={-560} offsetX={-1} />
      {/* TOP — simple path */}
      <Node y={-300}>
        <Rect
          ref={simpleChip}
          width={980}
          height={96}
          x={-470}
          fill={C.panel}
          stroke={C.mint}
          lineWidth={2.5}
        >
          <Txt text="GET · HEAD · POST  +  text/plain · form-urlencoded · multipart" fill={C.mintSoft} fontFamily={MONO} fontSize={22} />
        </Rect>
        <Line ref={simpleArrow} points={[[40, 0], [560, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={18} />
        <Rect ref={simpleOk} width={260} height={58} x={700} fill={C.panel} stroke={C.mint} lineWidth={2.5} layout alignItems="center" gap={12}>
          <Txt text={FA.circleCheck} fill={C.mint} fontFamily={MONO} fontSize={22} />
          <Txt text="SENT AS-IS" fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={700} />
        </Rect>
      </Node>
      {/* BOTTOM — preflight path */}
      <Node y={30}>
        <Rect
          ref={spicyChip}
          width={980}
          height={110}
          x={-470}
          y={40}
          fill={C.panel}
          stroke={C.coral}
          lineWidth={2.5}
        >
          <Txt text="DELETE /api/user/42" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} x={-440} offsetX={-1} y={-22} />
          <Txt text="Content-Type: application/json  ·  Authorization: Bearer ***" fill={C.muted} fontFamily={MONO} fontSize={20} x={-440} offsetX={-1} y={26} />
        </Rect>
        <Packet ref={scout} label="OPTIONS (scout)" sub="asks permission first" color={C.amber} w={440} x={-560} y={-60} opacity={0} />
        <HttpCard
          ref={scoutCard}
          title="PREFLIGHT REQUEST"
          titleColor={C.amber}
          lines={[
            ["Origin:", "app.company.com", C.mintSoft],
            ["A-C-Request-Method:", "DELETE", C.amber],
            ["A-C-Request-Headers:", "authorization", C.amber],
          ]}
          w={640}
          x={250}
          y={-190}
          opacity={0}
        />
        <HttpCard
          ref={clearCard}
          title="204 NO CONTENT"
          titleColor={C.mint}
          lines={[
            ["A-C-Allow-Methods:", "DELETE", C.mint],
            ["A-C-Max-Age:", "86400", C.mint],
          ]}
          w={640}
          x={250}
          y={175}
          opacity={0}
        />
        <Rect ref={cachedChip} width={320} height={50} x={250} y={340} fill={C.canvas} stroke={C.mint} lineWidth={2} layout alignItems="center" gap={12} opacity={0}>
          <Txt text={FA.clock} fill={C.mint} fontFamily={MONO} fontSize={20} />
          <Txt text="CACHED 24H" fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
        <Packet ref={realDelete} label="DELETE /api/user/42" color={C.mint} w={430} x={-560} y={175} opacity={0} />
        <Rect ref={blockedChip} width={640} height={54} x={-320} y={290} fill={C.panel} stroke={C.coral} lineWidth={2} layout alignItems="center" gap={14} opacity={0}>
          <Txt text={FA.ban} fill={C.coral} fontFamily={MONO} fontSize={22} />
          <Txt text="NO YES FROM SERVER → REQUEST NEVER LEAVES" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
    </Node>,
  );

  // @shot 7 — preflight flowchart
  yield* shot("7", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["7"] - 0.6;

    // clear the lanes set
    lanes().opacity(0);
    yield* all(flow().opacity(1, 0.5, easeOutCubic), cameraTravel(stage(), "push", 0.8));
    t += 0.8;

    // simple path draws through
    yield* all(simpleChip().opacity(1, 0.35), simpleChip().y(0, 0.35, easeOutCubic));
    t += 0.35;
    yield* simpleArrow().end(1, 0.6, easeInOutCubic);
    t += 0.6;
    yield* simpleOk().opacity(1, 0.3, easeOutCubic);
    t += 0.3;

    // spicy request appears below
    yield* spicyChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "track-right", 0.9);
    t += 0.9;

    // amber OPTIONS scout flies ahead with its question card
    yield* all(scout().opacity(1, 0.25), scout().x(-150, 1.0, easeInOutCubic));
    t += 1.0;
    yield* all(scoutCard().opacity(1, 0.4, easeOutCubic), scoutCard().y(-200, 0.4, easeOutCubic));
    t += 0.4;

    // server clears it
    yield* all(clearCard().opacity(1, 0.4, easeOutCubic), clearCard().y(140, 0.4, easeOutCubic));
    t += 0.4;
    yield* cachedChip().opacity(1, 0.3, easeOutCubic);
    t += 0.3;

    // only then the real DELETE launches
    yield* all(realDelete().opacity(1, 0.25), realDelete().x(-150, 1.0, easeInOutCubic));
    t += 1.0;
    yield* realDelete().opacity(0, 0.25);
    t += 0.25;
    yield* blockedChip().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;

    // ambient: scout + clear card breathe
    let idle = budget - t;
    while (idle > 1.2) {
      yield* all(scout().y(-66, 0.6, easeInOutCubic), clearCard().scale(1.015, 0.6, easeInOutCubic));
      yield* all(scout().y(-60, 0.6, easeInOutCubic), clearCard().scale(1, 0.6, easeInOutCubic));
      idle -= 1.2;
    }
    yield* waitFor(Math.max(0.02, idle));
  })());
});
