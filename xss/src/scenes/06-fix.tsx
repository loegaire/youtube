// Scene 06 — RESTORING THE BOUNDARY: the palace gate returns with context-aware
// encoding glass cases, safe sinks checkpoint, strict nonce CSP seal, and the
// malicious payload rendering as inert text.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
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
  MONO,
  Tag,
  cameraTravel,
  type Span,
} from "../components";
import {
  Browser,
  Chip,
  CodeEditor,
  FAX,
  GlassCase,
  NonceSeal,
  PalaceGate,
  ScrollDecree,
} from "../components";

const D: Record<string, number> = { "20": 35.97, "21": 24.74 };

const CAPS: Record<string, string> = {
  "20": "Eliminating XSS permanently means restoring the strict boundary between developer instructions and untrusted user data across every layer of the application. On the server and in modern frontend frameworks, that starts with context-aware output encoding that converts special characters like angle brackets and quotes into harmless HTML entities before they ever enter the document, combined with using safe client-side sinks like element.textContent instead of innerHTML whenever you write text to the DOM.",
  "21": "Finally, layering a strict, nonce-based Content Security Policy over the application ensures that even if an encoding mistake slips into production, the browser refuses to execute any script tag that does not carry the server's unique, unpredictable cryptographic seal, leaving the palace guard immune to forged decrees.",
};

const htmlKey = (t: string): Span => ({ t, c: C.silver });
const htmlTag = (t: string): Span => ({ t, c: C.mint });
const htmlEnt = (t: string): Span => ({ t, c: C.amber });

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE REAL FIX" index="06" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  let lastWorlds: Node[] = [];
  function* shot(id: string, body: ThreadGenerator, world?: Node) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    clock(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        for (const w of lastWorlds) {
          if (w !== world) yield* w.opacity(0, 0.4);
        }
        lastWorlds = world ? [world] : [];
        yield* body;
        const spent = clock() - 0.3;
        const remain = d - 0.6 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // ---------------- shot 20: encoding + safe sinks ---------------------------
  const w20 = createRef<Node>();
  const gate20 = createRef<PalaceGate>();
  const caseA = createRef<Node>();
  const caseB = createRef<Node>();
  const sinkTag = createRef<Node>();
  const browser20 = createRef<Browser>();
  const inert = createRef<Node>();
  const encCode = createRef<CodeEditor>();

  stage().add(
    <Node ref={w20} opacity={0}>
      <PalaceGate ref={gate20} x={-560} y={-40} w={520} h={480} label="THE BROWSER" />
      {/* every decree now travels sealed in a glass case */}
      <Node ref={caseA} x={60} y={-160} opacity={0}>
        <GlassCase w={430} h={210} label="CONTEXT-AWARE ENCODING" />
        <Node y={-10}>
          <ScrollDecree w={280} />
        </Node>
      </Node>
      <Node ref={caseB} x={60} y={120} opacity={0}>
        <GlassCase w={430} h={120} label="SAFE SINKS: textContent" />
      </Node>
      <Node ref={sinkTag} x={330} y={120} opacity={0}>
        <Chip text={`${FA.circleCheck}  element.textContent, not innerHTML`} color={C.safe} size={18} />
      </Node>
      {/* the payload enters one last time — and renders as inert text */}
      <Browser ref={browser20} x={560} y={-80} w={680} h={380} url="https://search.example.com/search?q=<script>" />
      <CodeEditor ref={encCode} x={560} y={200} w={680} h={150} title="OUTPUT ENCODING" accent={C.amber} fs={22} />
      <Node ref={inert} x={560} y={-40} opacity={0}>
        <Rect width={600} height={64} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={`&lt;script&gt;alert(1)&lt;/script&gt;`} fill={C.muted} fontFamily={MONO} fontSize={22} />
          <Txt text="INERT TEXT" fill={C.safe} fontFamily={MONO} fontSize={15} fontWeight={800} />
        </Rect>
      </Node>
    </Node>,
  );

  encCode().setLines([
    [htmlKey("encode: "), htmlTag("<"), htmlKey(" → "), htmlEnt("&lt;"), htmlKey("   "), htmlTag(">"), htmlKey(" → "), htmlEnt("&gt;")],
    [htmlKey("quotes: "), htmlTag("\""), htmlKey(" → "), htmlEnt("&quot;"), htmlKey("  "), htmlTag("'"), htmlKey(" → "), htmlEnt("&#39;")],
  ]);

  yield* shot("20", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["20"] - 0.6;

    // the gate returns — the guard has learned
    yield* w20().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
    // sealed decrees pass through
    yield* caseA().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(caseA().position.x(-280, 1.0, easeInOutCubic), caseA().opacity(0.4, 1.0));
    t += 1.0;
    yield* caseB().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* sinkTag().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;
    // encoding table
    yield* encCode().box().opacity(1, 0.3);
    t += 0.3;
    yield* encCode().revealLines(1.0);
    t += 1.0;
    // the malicious payload renders harmlessly
    yield* browser20().flash().opacity(0.15, 0.2);
    t += 0.2;
    yield* browser20().flash().opacity(0, 0.3);
    t += 0.3;
    yield* inert().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(inert().scale(1.06, 0.3, easeOutBack), inert().scale(1, 0.3, easeOutCubic));
    t += 0.6;
    let idle = budget - t;
    while (idle > 0.9) {
      yield* all(inert().scale(1.01, 0.4, easeInOutCubic));
      yield* all(inert().scale(1, 0.4, easeInOutCubic));
      idle -= 0.8;
    }
  })(), w20());

  // ---------------- shot 21: nonce CSP seal + end card -----------------------
  const w21 = createRef<Node>();
  const seal = createRef<NonceSeal>();
  const noNonce = createRef<Node>();
  const withNonce = createRef<Node>();
  const endWrap = createRef<Node>();

  stage().add(
    <Node ref={w21} opacity={0}>
      <NonceSeal ref={seal} x={0} y={-210} opacity={0} />
      <Node ref={noNonce} x={-440} y={90} opacity={0}>
        <Rect width={520} height={86} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={`<script>alert(1)</script>`} fill={C.coral} fontFamily={MONO} fontSize={22} />
          <Txt text={`${FA.circleXmark}  NO SEAL — REFUSED`} fill={C.coral} fontFamily={MONO} fontSize={17} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={withNonce} x={440} y={90} opacity={0}>
        <Rect width={520} height={86} fill={C.panel} stroke={C.safe} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
          <Txt text={`<script nonce="r4nd0m">app()</script>`} fill={C.mint} fontFamily={MONO} fontSize={20} />
          <Txt text={`${FA.circleCheck}  SERVER'S SEAL — EXECUTES`} fill={C.safe} fontFamily={MONO} fontSize={17} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={endWrap} y={280} opacity={0}>
        <Rect width={1000} height={80} fill={C.panel} stroke={C.mint} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={16}>
          <Txt text={`${FAX.crown}  THE PALACE GUARD IS IMMUNE`} fill={C.ink} fontFamily={MONO} fontSize={28} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot("21", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["21"] - 0.6;

    yield* w21().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    // the cryptographic seal locks into place overhead
    yield* all(seal().opacity(1, 0.4, easeOutCubic), seal().scale(1.15, 0.4, easeOutBack));
    t += 0.8;
    yield* seal().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    // verdicts: unsealed scripts refused, sealed app scripts run
    yield* noNonce().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* withNonce().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;
    yield* endWrap().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* endWrap().scale(1.05, 0.3, easeOutBack);
    t += 0.3;
    yield* endWrap().scale(1, 0.25, easeOutCubic);
    t += 0.25;
    // rotating seal ring until the shot budget is spent
    let idle = budget - t;
    while (idle > 0.5) {
      yield* seal().ring().rotation(30, 0.5, linear);
      idle -= 0.5;
    }
  })(), w21());
});
