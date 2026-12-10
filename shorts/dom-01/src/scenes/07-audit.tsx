// Scene 07 — QUIZ 4: AUDIT THE DEVELOPER'S FIX. Full-frame code-review panel:
// a patch that looks right and is only half right (textContent = safe;
// startsWith("http") = open redirect remains), then the URL-constructor fix
// with a three-row test table.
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
  Chip,
  CodeEditor,
  FA,
  FAX,
  MONO,
  QuizOption,
  TestTable,
  TimerRing,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "29": 13.233333333333333, "30": 7.5, "31": 33.46666666666667 };

const CAPS: Record<string, string> = {
  "29": "Final quiz. A developer patched this page. The greeting uses textContent, and the redirect checks that the value starts with http. Is it safe, or did something slip through?",
  "31": "Option 3. Fix one is solid, because textContent never parses HTML. Fix two blocks javascript: URLs, so the XSS is closed. But https colon slash slash attacker dot example starts with http, so the open redirect remains. Parse the value with the URL constructor against your own origin and compare origins, or check the host against an allowlist.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ — AUDIT THE FIX" index="07" series="DOM EXPLAINED" />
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
        // caption fade-in and the previous shot's world fade run in parallel
        const fades: ThreadGenerator[] = [];
        if (CAPS[id]) fades.push(cap.opacity(1, 0.3));
        for (const w of lastWorlds) {
          if (w !== world) fades.push(w.opacity(0, 0.4));
        }
        lastWorlds = world ? [world] : [];
        if (fades.length) yield* all(...fades);
        yield* body;
        // body must fit D - 1.0 (0.3 caption in + 0.4 world fade + 0.3 caption out)
        const spent = clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // ---------------- shots 29-31: the review panel ------------------------------
  const w29 = createRef<Node>();
  const quiz4 = createRef<Node>();
  const code = createRef<CodeEditor>();
  const timer4 = createRef<TimerRing>();
  const opts = createRef<Node>();
  const fix1Check = createRef<Node>();
  const inset = createRef<Node>();
  const insetVal = createRef<Txt>();
  const fix2Demo = createRef<Node>();
  const fix2Out = createRef<CodeEditor>();
  const table = createRef<TestTable>();
  const allowNote = createRef<Node>();

  stage().add(
    <Node ref={w29} opacity={0}>
      <Node ref={quiz4} y={-392}>
        <Rect width={560} height={64} fill={C.warn} layout alignItems="center" justifyContent="center" gap={14}>
          <Txt text={`${FA.circleQuestion}  QUIZ 4: IS THIS FIX SAFE?`} fill={C.canvas} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing={2} />
        </Rect>
      </Node>
      <CodeEditor
        ref={code}
        x={-390}
        y={-60}
        w={1000}
        h={430}
        title={"shop.example — patched page.js"}
        accent={C.mintSoft}
        fs={23}
      />
      <TimerRing ref={timer4} seconds={6} x={790} y={-330} opacity={0} />
      <Node ref={opts} x={430} y={-120}>
        <QuizOption letter={"1"} text={"Both fixes are secure."} w={780} y={0} />
        <QuizOption letter={"2"} text={"Fix 1 still allows DOM XSS; Fix 2 is safe."} w={780} y={74} />
        <QuizOption letter={"3"} text={"Fix 1 is safe, but Fix 2 still allows a DOM-based open redirect."} w={780} y={148} />
      </Node>
      {/* checkmark beside Fix 1 */}
      <Node ref={fix1Check} x={-390} y={190} opacity={0}>
        <Chip text={`${FA.circleCheck}  Fix 1 — safe (textContent never parses HTML)`} color={C.mint} size={17} />
      </Node>
      {/* Fix 2 demo: the string enters startsWith("http") */}
      <Node ref={fix2Demo} x={430} y={60} opacity={0}>
        <Rect width={840} height={110} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt
            text={'next = "https://attacker.example"  →  startsWith("http")  →  TRUE'}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={700}
            y={-16}
          />
          <Txt text={"the open redirect survives the patch"} fill={C.ink} fontFamily={MONO} fontSize={18} y={22} />
        </Rect>
      </Node>
      {/* small inset address bar leaving the site */}
      <Node ref={inset} x={430} y={170} opacity={0}>
        <Rect width={840} height={52} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={16} clip>
          <Txt text={"https://shop.example/next?user=…"} fill={C.silver} fontFamily={MONO} fontSize={19} />
          <Txt text={"  →  "} fill={C.muted} fontFamily={MONO} fontSize={19} />
          <Txt ref={insetVal} text={"https://attacker.example"} fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      </Node>
      {/* corrected block + test table (shot 31) */}
      <CodeEditor
        ref={fix2Out}
        x={-390}
        y={-60}
        w={1000}
        h={430}
        title={"safe URL validation"}
        accent={C.mint}
        fs={23}
        opacity={0}
      />
      <TestTable
        ref={table}
        rows={[
          ["/account", "same origin", "allowed"],
          ["//attacker.example", "attacker.example", "blocked"],
          ["javascript:alert(1)", "null", "blocked"],
        ]}
        w={840}
        x={430}
        y={235}
        opacity={0}
      />
      <Node ref={allowNote} x={-390} y={250} opacity={0}>
        <Chip text={"or compare parsed.host against an allowlist of trusted hosts"} color={C.muted} size={16} />
      </Node>
    </Node>,
  );

  code().setLines([
    [{ t: "const params = new URLSearchParams(location.search);", c: C.silver }],
    [{ t: 'const user = params.get("user");', c: C.silver }],
    [{ t: 'const next = params.get("next");', c: C.silver }],
    [{ t: "// Fix 1", c: C.dim }],
    [{ t: 'greeting.', c: C.silver }, { t: "textContent", c: C.mint }, { t: ' = "Welcome, " + user;', c: C.silver }],
    [{ t: "// Fix 2", c: C.dim }],
    [{ t: 'if (next && next.', c: C.silver }, { t: "startsWith", c: C.coral }, { t: '("http")) {', c: C.silver }],
    [{ t: "  window.location.href", c: C.coral }, { t: " = next;", c: C.silver }],
    [{ t: "}", c: C.silver }],
  ]);

  fix2Out().setLines([
    [{ t: "// Safe URL validation", c: C.dim }],
    [{ t: "const parsed = new URL(next, location.origin);", c: C.silver }],
    [{ t: "if (parsed.origin === location.origin) {", c: C.mint }],
    [{ t: "  window.location.href = parsed.href;", c: C.silver }],
    [{ t: "}", c: C.silver }],
  ]);

  const opt4s = opts().children() as QuizOption[];

  yield* shot("29", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["29"] - 1.0;
    yield* w29().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* quiz4().opacity(1, 0.3, easeOutBack);
    t += 0.3;
    // the patched code builds in line by line
    yield* code().revealLines(1.6);
    t += 1.6;
    for (const opt of opt4s) {
      yield* all(opt.opacity(1, 0.25, easeOutCubic), opt.position.y(opt.position.y() - 5, 0.25, easeOutCubic));
      t += 0.25;
    }
    yield* timer4().opacity(1, 0.3);
    t += 0.3;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w29());

  yield* shot("30", (function* (): ThreadGenerator {
    // pure 6-second radial countdown — silent
    yield* timer4().run(6);
  })(), w29());

  yield* shot("31", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["31"] - 1.0;
    // the countdown ring leaves with the question
    yield* timer4().opacity(0, 0.3);
    t += 0.3;
    // A and B dim; 3 gets the check; a checkmark lands beside Fix 1
    (opt4s[0].rowRect() as Rect).stroke(C.dim, 0);
    (opt4s[1].rowRect() as Rect).stroke(C.dim, 0);
    (opt4s[2].rowRect() as Rect).stroke(C.mint, 0);
    (opt4s[2].rowRect() as Rect).lineWidth(3.5, 0);
    yield* all(opt4s[0].opacity(0.4, 0.35), opt4s[1].opacity(0.4, 0.35), opt4s[2].opacity(1, 0.35), fix1Check().opacity(1, 0.35, easeOutBack));
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.5);
    t += 0.5;
    // the answered options leave the frame before the demo starts
    yield* opts().opacity(0, 0.3);
    t += 0.3;
    // Fix 2 demo: the attacker string passes startsWith("http")
    yield* fix2Demo().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* inset().opacity(1, 0.3);
    t += 0.3;
    // the address bar leaves the site for attacker.example
    insetVal().fill(C.coral, 0);
    yield* inset().position.x(370, 0.6, easeInOutCubic);
    t += 0.6;
    yield* inset().position.x(430, 0.4, easeInOutCubic);
    t += 0.4;
    // the demo fades; Fix 2 block slides out; the corrected block slides in
    yield* all(fix2Demo().opacity(0, 0.3), inset().opacity(0, 0.3));
    t += 0.3;
    yield* all(code().opacity(0, 0.4), code().position.x(-520, 0.4, easeInCubic));
    t += 0.4;
    yield* all(fix2Out().opacity(1, 0.4, easeOutCubic), fix2Out().position.x(-390, 0.4, easeOutCubic));
    t += 0.4;
    yield* fix2Out().revealLines(1.2);
    t += 1.2;
    // the three test strings run through it
    yield* table().opacity(1, 0.3);
    t += 0.3;
    for (const row of table().rows) {
      yield* all(row.opacity(1, 0.28, easeOutCubic), row.position.y(row.position.y() + 14, 0.28, easeOutCubic));
      t += 0.28;
      yield* row.position.y(row.position.y() - 14, 0.18, easeOutCubic);
      t += 0.18;
    }
    yield* allowNote().opacity(1, 0.3);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w29());
});
