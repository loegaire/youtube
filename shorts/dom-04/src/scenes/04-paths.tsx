// Scene 04 — THREE EXPLOIT PATHS. Stacked split: vulnerable JS on top (40%),
// address bar + live DOM + browser behavior below (60%), reused across cases.
// Case 1 innerHTML (script node refused, img onerror fires), case 2 navigation
// sinks (open redirect vs javascript:), case 3 broken postMessage origin check.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  AlertBox,
  Backdrop,
  CaptionRail,
  C,
  Chip,
  CodeEditor,
  FA,
  FAX,
  MessageEnvelope,
  MONO,
  cameraTravel,
  type Span,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "14": 21.066666666666666, "15": 13.833333333333334, "16": 23.333333333333332, "17": 22.466666666666665 };

const CAPS: Record<string, string> = {
  "14": "Case one: innerHTML. This script takes the q parameter and writes it into the results container. Send a script tag and the node lands in the DOM, but it does not run. The HTML spec says script elements inserted through innerHTML are not executed.",
  "15": "Send an image with a broken source and an onerror handler instead. The browser parses the element, fails to load the image, fires onerror, and your JavaScript runs in the page's origin.",
  "16": "Case two: navigation sinks. This login page reads a next parameter and assigns it to window dot location dot href. Pass an external HTTPS address and the visitor lands on the attacker's page: a DOM-based open redirect. Pass a javascript: URL and the browser runs your code in the site's origin.",
  "17": "Case three: postMessage. Pages use it to talk across windows and iframes. This listener checks the sender with origin dot includes. That only tests for a substring, so a page hosted on app dot example dot attacker dot net passes the check, and its message goes straight into innerHTML.",
};

// shared bottom-panel geometry: address bar at y=-60, DOM tree at y=90
const BAR = { x: -420, y: -70, w: 980, h: 56 };

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THREE EXPLOIT PATHS" index="04" series="DOM EXPLAINED" />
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

  // reusable bottom piece: a static live-DOM tree (text form, fully visible)
  function makeTree(lines: Span[][], x: number, y: number, fs = 20): Node {
    const node = new Node({ x, y });
    lines.forEach((spans, i) => {
      const row = new Node({ y: i * (fs + 12) });
      let cursor = 0;
      for (const span of spans) {
        const t = new Txt({ text: span.t, fill: span.c, fontFamily: MONO, fontSize: fs, x: cursor, offsetX: -1 });
        cursor += span.t.length * fs * 0.604;
        row.add(t);
      }
      node.add(row);
    });
    return node;
  }

  // ---------------- shot 14: innerHTML — a script tag that lands but never runs
  const w14 = createRef<Node>();
  const code = createRef<CodeEditor>();
  const barWrap = createRef<Node>();
  const barVal = createRef<Txt>();
  const treeWrap = createRef<Node>();
  const callout = createRef<Node>();
  const decodeChip = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <CodeEditor
        ref={code}
        x={0}
        y={-300}
        w={1560}
        h={300}
        title={"shop.example — /search (client-side)"}
        accent={C.mintSoft}
        fs={26}
      />
      <Node ref={barWrap} x={BAR.x} y={BAR.y}>
        <Rect width={BAR.w} height={BAR.h} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} clip>
          <Txt text={"https://shop.example/search?q="} fill={C.silver} fontFamily={MONO} fontSize={21} />
          <Txt ref={barVal} text={"<script>alert(1)</script>"} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={treeWrap} x={-620} y={60}>
        {makeTree(
          [
            [{ t: "<body>", c: C.dim }],
            [{ t: "  <div id=\"results\">", c: C.mintSoft }],
            [{ t: "  </div>", c: C.dim }],
          ],
          0,
          0,
          22,
        )}
      </Node>
      <Node ref={decodeChip} x={330} y={-70} opacity={0}>
        <Chip text={"URLSearchParams.get() decodes %3C back to <"} color={C.amber} size={17} />
      </Node>
      <Node ref={callout} x={430} y={120} opacity={0}>
        <Chip text={"HTML spec: script elements inserted through innerHTML do not execute"} color={C.mint} size={18} />
      </Node>
    </Node>,
  );

  code().setLines([
    [{ t: "const params = new URLSearchParams(location.search);", c: C.silver }],
    [{ t: 'const query = params.get("q");', c: C.silver }],
    [{ t: 'document.getElementById("results")', c: C.silver }, { t: ".innerHTML", c: C.coral }, { t: ' = "Results for: " + query;', c: C.silver }],
  ]);

  // script node + refused gear, built imperatively under div#results
  const runGlyph = createRef<Txt>();
  const scriptNode = new Node({ x: 60, y: 116, opacity: 0 });
  scriptNode.add(
    <Rect width={520} height={52} fill={C.canvas} stroke={C.coral} lineWidth={2.5} layout alignItems="center" paddingLeft={14} gap={10}>
      <Txt text={FA.code} fill={C.coral} fontFamily={MONO} fontSize={20} />
      <Txt text={"<script>alert(1)</script> — node in the DOM"} fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
    </Rect>,
  );
  w14().add(scriptNode);
  const runGear = new Node({ x: 640, y: 116, opacity: 0 });
  runGear.add(
    <Rect width={220} height={52} fill={C.panel} stroke={C.mint} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={10}>
      <Txt ref={runGlyph} text={FAX.gear} fill={C.mint} fontFamily={MONO} fontSize={24} />
      <Txt text={"Run"} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} />
    </Rect>,
  );
  w14().add(runGear);
  const runStrike = new Line({
    points: [[560, 116], [720, 116]],
    stroke: C.coral,
    lineWidth: 5,
    opacity: 0,
  }) as Line;
  w14().add(runStrike);

  yield* shot("14", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["14"] - 1.0;
    yield* w14().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* code().revealLines(1.2);
    t += 1.2;
    // on Enter the bar re-renders percent-encoded; get() decodes it back
    yield* cameraTravel(stage(), "push", 0.6);
    t += 0.6;
    const from = "<script>alert(1)</script>";
    const enc = from.replaceAll("<", "%3C").replaceAll(">", "%3E");
    for (let i = 0; i <= 20; i++) {
      const cutB = Math.floor(enc.length * (i / 20));
      const cutA = Math.min(from.length, cutB);
      barVal().text(enc.slice(0, cutB) + from.slice(cutA));
      yield* waitFor(0.02);
    }
    barVal().text(enc);
    t += 0.45;
    // URLSearchParams.get() hands the sink real tags again
    barVal().text(from);
    yield* decodeChip().opacity(1, 0.3);
    t += 0.3;
    // the script node lands in the DOM…
    yield* scriptNode.opacity(1, 0.35, easeOutBack);
    t += 0.35;
    // …but the Run gear gets a strike-through
    yield* runGear.opacity(1, 0.25);
    t += 0.25;
    runGlyph().fill(C.dim, 0);
    (runGear.children()[0] as Rect).stroke(C.dim, 0);
    yield* runStrike.opacity(1, 0.3);
    t += 0.3;
    yield* callout().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w14());

  // ---------------- shot 15: img onerror runs ---------------------------------
  const w15 = createRef<Node>();
  const code15 = createRef<CodeEditor>();
  const barVal15 = createRef<Txt>();
  const imgNode = createRef<Node>();
  const errIcon = createRef<Node>();
  const errAttr = createRef<Node>();
  const execBox = createRef<Node>();
  const alert15 = createRef<AlertBox>();
  const footnote = createRef<Node>();

  stage().add(
    <Node ref={w15} opacity={0}>
      <CodeEditor
        ref={code15}
        x={0}
        y={-300}
        w={1560}
        h={300}
        title={"shop.example — /search (client-side)"}
        accent={C.mintSoft}
        fs={26}
      />
      <Node x={BAR.x} y={BAR.y}>
        <Rect width={BAR.w} height={BAR.h} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} clip>
          <Txt text={"https://shop.example/search?q="} fill={C.silver} fontFamily={MONO} fontSize={21} />
          <Txt ref={barVal15} text={"<img src=x onerror=alert(document.domain)>"} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
      </Node>
      <Node x={-620} y={60}>
        <Txt text={"<body>"} fill={C.dim} fontFamily={MONO} fontSize={22} />
        <Txt text={'  <div id="results">'} fill={C.mintSoft} fontFamily={MONO} fontSize={22} y={34} />
        <Txt text={"  </div>"} fill={C.dim} fontFamily={MONO} fontSize={22} y={158} />
      </Node>
      <Node ref={imgNode} x={60} y={116} opacity={0}>
        <Rect width={560} height={52} fill={C.canvas} stroke={C.coral} lineWidth={2.5} layout alignItems="center" paddingLeft={14} gap={10}>
          <Txt text={FAX.image} fill={C.coral} fontFamily={MONO} fontSize={20} />
          <Txt text={"<img src=x onerror=alert(document.domain)>"} fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={errIcon} x={700} y={116} opacity={0}>
        <Chip text={`404`} color={C.coral} size={18} />
      </Node>
      <Node ref={errAttr} x={60} y={195} opacity={0}>
        <Chip text={"onerror fires"} color={C.coral} size={18} />
      </Node>
      <Node ref={execBox} x={430} y={195} opacity={0}>
        <Rect height={52} paddingLeft={16} paddingRight={16} fill={C.panel} stroke={C.amber} lineWidth={2.5} layout alignItems="center" gap={10}>
          <Txt text={FA.bolt} fill={C.amber} fontFamily={MONO} fontSize={20} />
          <Txt text={"JS executes — page origin"} fill={C.amber} fontFamily={MONO} fontSize={18} fontWeight={800} />
        </Rect>
      </Node>
      <AlertBox ref={alert15} x={-500} y={265} w={520} origin={"shop.example"} message={"shop.example"} />
      <Node ref={footnote} x={620} y={280} opacity={0}>
        <Chip text={"same idea: <svg onload=…>"} color={C.muted} size={17} />
      </Node>
    </Node>,
  );

  code15().setLines([
    [{ t: "const params = new URLSearchParams(location.search);", c: C.silver }],
    [{ t: 'const query = params.get("q");', c: C.silver }],
    [{ t: 'document.getElementById("results")', c: C.silver }, { t: ".innerHTML", c: C.coral }, { t: ' = "Results for: " + query;', c: C.silver }],
  ]);

  yield* shot("15", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["15"] - 1.0;
    yield* w15().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* cameraTravel(stage(), "push", 0.5);
    t += 0.5;
    // the img node attaches under div#results
    yield* imgNode().opacity(1, 0.35, easeOutBack);
    t += 0.35;
    // the browser tries to load x; a 404 flashes
    yield* errIcon().opacity(1, 0.25, easeOutBack);
    t += 0.25;
    yield* errIcon().opacity(0.4, 0.25);
    t += 0.25;
    // the onerror attribute lights up; a JS-execution box fires
    yield* errAttr().opacity(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* all(execBox().opacity(1, 0.3, easeOutBack), cameraTravel(stage(), "track-right", 0.6));
    t += 0.6;
    // alert modal opens showing the page's domain
    yield* all(alert15().opacity(1, 0.3, easeOutBack), alert15().scale(1.12, 0.3, easeOutBack));
    t += 0.3;
    yield* alert15().scale(1, 0.22, easeOutCubic);
    t += 0.22;
    yield* all(footnote().opacity(1, 0.3), cameraTravel(stage(), "pull", 0.6));
    t += 0.6;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w15());

  // ---------------- shot 16: navigation sinks ---------------------------------
  const w16 = createRef<Node>();
  const code16 = createRef<CodeEditor>();
  const track1 = createRef<Node>();
  const track2 = createRef<Node>();
  const alert16 = createRef<AlertBox>();
  const phish = createRef<Node>();

  stage().add(
    <Node ref={w16} opacity={0}>
      <CodeEditor
        ref={code16}
        x={0}
        y={-300}
        w={1560}
        h={280}
        title={"shop.example — /login (client-side)"}
        accent={C.mintSoft}
        fs={25}
      />
      {/* two parallel tracks */}
      <Node ref={track1} x={-470} y={110}>
        <Txt text={"?next=https://phish.example"} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} y={-150} />
        <Rect width={880} height={300} y={40} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={880} height={44} y={-128} fill={C.raised}>
            <Txt text={"https://phish.example — Sign in"} fill={C.coral} fontFamily={MONO} fontSize={19} x={-410} offsetX={-1} />
          </Rect>
          <Rect width={640} height={48} y={-40} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14}>
            <Txt text={"password"} fill={C.muted} fontFamily={MONO} fontSize={19} />
          </Rect>
          <Rect width={200} height={46} y={30} fill={C.raised} stroke={C.coral} lineWidth={2}>
            <Txt text={"SIGN IN"} fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={800} />
          </Rect>
        </Rect>
        <Node ref={phish} y={220} opacity={0}>
          <Chip text={"DOM open redirect"} color={C.coral} size={19} />
        </Node>
      </Node>
      <Node ref={track2} x={470} y={110}>
        <Txt text={"?next=javascript:alert(document.domain)"} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} y={-150} />
        <Rect width={880} height={300} y={40} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={880} height={44} y={-128} fill={C.raised}>
            <Txt text={"https://shop.example — origin unchanged"} fill={C.mint} fontFamily={MONO} fontSize={19} x={-410} offsetX={-1} />
          </Rect>
          <Txt text={"javascript: URL"} fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} y={-40} />
          <Txt text={"runs in the site's origin"} fill={C.mintSoft} fontFamily={MONO} fontSize={19} y={-4} />
        </Rect>
        <Node y={220}>
          <Chip text={"DOM XSS through a URL sink"} color={C.coral} size={19} />
        </Node>
      </Node>
      <AlertBox ref={alert16} x={470} y={195} w={520} origin={"shop.example"} message={"shop.example"} />
    </Node>,
  );

  code16().setLines([
    [{ t: 'const next = new URLSearchParams(location.search).get("next");', c: C.silver }],
    [{ t: "if (next) {", c: C.silver }],
    [{ t: "  window.location.href", c: C.coral }, { t: " = next;", c: C.silver }],
    [{ t: "}", c: C.silver }],
  ]);

  yield* shot("16", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["16"] - 1.0;
    yield* w16().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* code16().revealLines(1.2);
    t += 1.2;
    yield* cameraTravel(stage(), "push", 0.6);
    t += 0.6;
    // track 1: external https → the visitor lands on the attacker's page
    yield* cameraTravel(stage(), "track-left", 0.8);
    t += 0.8;
    yield* phish().opacity(1, 0.3);
    t += 0.3;
    // track 2: javascript: URL → alert on the original page
    yield* cameraTravel(stage(), "track-right", 0.8);
    t += 0.8;
    yield* all(alert16().opacity(1, 0.3, easeOutBack), alert16().scale(1.1, 0.3, easeOutBack));
    t += 0.3;
    yield* alert16().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;
    const idle = budget - t;
    if (idle > 0) yield* waitFor(idle);
  })(), w16());

  // ---------------- shot 17: broken postMessage origin check -------------------
  const w17 = createRef<Node>();
  const code17 = createRef<CodeEditor>();
  const winL = createRef<Rect>();
  const winR = createRef<Rect>();
  const envelope = createRef<Node>();
  const ifLine = createRef<Node>();
  const strict = createRef<Node>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <CodeEditor
        ref={code17}
        x={0}
        y={-300}
        w={1560}
        h={280}
        title={"app.example — widget.js (client-side)"}
        accent={C.mintSoft}
        fs={25}
      />
      {/* two browser windows: attacker frame holder left, real app right */}
      <Rect ref={winL} width={640} height={330} x={-480} y={130} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
        <Rect width={640} height={40} y={-145} fill={C.raised}>
          <Txt text={"https://app.example.attacker.net"} fill={C.coral} fontFamily={MONO} fontSize={19} x={-290} offsetX={-1} />
        </Rect>
        <Txt text={"attacker page"} fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} y={-100} />
        <Rect width={520} height={190} y={40} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text={FAX.windowRestore} fill={C.dim} fontFamily={MONO} fontSize={30} y={-60} />
          <Txt text={"frames  https://app.example"} fill={C.muted} fontFamily={MONO} fontSize={17} y={70} />
        </Rect>
      </Rect>
      <Rect ref={winR} width={640} height={330} x={480} y={130} fill={C.panel} stroke={C.mint} lineWidth={2.5} clip>
        <Rect width={640} height={40} y={-145} fill={C.raised}>
          <Txt text={"https://app.example"} fill={C.mint} fontFamily={MONO} fontSize={19} x={-290} offsetX={-1} />
        </Rect>
        <Txt text={"widget"} fill={C.mintSoft} fontFamily={MONO} fontSize={18} fontWeight={700} y={-100} />
        <Rect width={520} height={190} y={40} fill={C.canvas} stroke={C.rule} lineWidth={2} />
      </Rect>
      {/* envelope flying left → right */}
      <Node ref={envelope} x={-480} y={-60} opacity={0}>
        <MessageEnvelope payload={"<img src=x onerror=alert(1)>"} color={C.coral} w={560} />
      </Node>
      {/* the if-line zoom (sub caption inside the panel) */}
      <Node ref={ifLine} x={0} y={-95} opacity={0}>
        <Rect width={1240} height={170} fill={C.panel} stroke={C.amber} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt
            text={"if (event.origin.includes(\"app.example\"))"}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={24}
            y={-14}
          />
        </Rect>
        <Txt
          text={"https://app.example.attacker.net  →  substring found → TRUE"}
          fill={C.coral}
          fontFamily={MONO}
          fontSize={19}
          fontWeight={700}
          y={62}
        />
      </Node>
      <Node ref={strict} x={0} y={315} opacity={0}>
        <Chip text={'strict check: event.origin === "https://app.example"'} color={C.mint} size={19} />
      </Node>
    </Node>,
  );

  code17().setLines([
    [{ t: 'window.addEventListener("message", (event) => {', c: C.silver }],
    [{ t: "  if (event.origin.", c: C.silver }, { t: "includes", c: C.coral }, { t: '("app.example")) {', c: C.silver }],
    [{ t: '    document.getElementById("widget")', c: C.silver }, { t: ".innerHTML", c: C.coral }, { t: " = event.data;", c: C.silver }],
    [{ t: "  }", c: C.silver }, { t: "});", c: C.silver }],
  ]);

  const widgetImg = new Txt({
    text: "<img src=x onerror=alert(1)>",
    fill: C.coral,
    fontFamily: MONO,
    fontSize: 20,
    fontWeight: 700,
    opacity: 0,
  });
  widgetImg.position([0, -10]);
  winR().add(widgetImg);

  yield* shot("17", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["17"] - 1.0;
    yield* w17().opacity(1, 0.45, easeOutCubic);
    t += 0.45;
    yield* code17().revealLines(1.2);
    t += 1.2;
    // envelope flies from the attacker window to the framed app
    yield* envelope().opacity(1, 0.25, easeOutCubic);
    yield* all(envelope().position.x(300, 1.0, easeInOutCubic), cameraTravel(stage(), "push", 1.0));
    t += 1.25;
    yield* envelope().opacity(0, 0.2);
    t += 0.2;
    // zoom into the if line: substring matches, condition flips to TRUE
    yield* ifLine().opacity(1, 0.35, easeOutBack);
    t += 0.35;
    yield* all(ifLine().scale(1.06, 0.4, easeInOutCubic), cameraTravel(stage(), "track-right", 0.7));
    t += 0.7;
    // contents travel into the widget node through innerHTML
    yield* widgetImg.opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* strict().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;
    const idle = budget - t;
    // hold the final frame
    if (idle > 0) yield* waitFor(idle);
  })(), w17());
});
