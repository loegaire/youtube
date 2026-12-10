// Scene 01 — THE BUG THE SERVER NEVER SEES. 50/50 split: browser (typed
// URL, hash fragment) left; server + WAF gate + request log right. The
// request that leaves contains nothing after the hash; the payload runs
// locally; name the class.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// the wrapper adds two 0.3s caption fades, so scene duration === sum(D).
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
  MONO,
  Packet,
  RequestLog,
  WafGate,
  cameraTravel,
  type Span,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 7.2, "1": 16.066666666666666, "2": 17.733333333333334, "3": 9.7 };

const CAPS: Record<string, string> = {
  "1": "Open this URL in a browser. Everything after the hash symbol stays on the user's machine. The server gets a request for slash search and nothing else. The firewall sees a normal request and logs a 200 OK.",
  "2": "The server returns a page with a small script. The script reads the hash from the address bar and writes it into the page. The payload runs inside the visitor's browser. The server never saw it, so the logs and the firewall have nothing to show.",
  "3": "This is a DOM-based vulnerability. The flaw is in client-side JavaScript, not in the server's templates or database.",
};

const PAYLOAD = "<img src=x onerror=alert(document.domain)>";

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail({ y: 490 });
  // Shorts caption treatment (from shorts/ssti-01): full-width translucent panel
  // under the content band; per-caption text size so no line clips the panel.
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(330).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(52).lineHeight(66);
  railTxt.opacity(0.95);
  const capLineCount = (text: string) => {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      if ((line + " " + w).trim().length > 30) {
        lines.push(line.trim());
        line = w;
      } else {
        line += " " + w;
      }
    }
    if (line.trim()) lines.push(line.trim());
    return Math.max(1, lines.length);
  };
  const fitCap = (text: string) => {
    const n = capLineCount(text);
    const lh = Math.min(66, Math.floor(820 / n));
    railTxt.fontSize(Math.min(52, Math.round(lh / 1.27))).lineHeight(lh);
    const h = Math.max(330, n * lh + 36);
    railPanel.height(h);
    cap.y(910 - h / 2);
  };
  const stage = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
          <Backdrop tag="THE SERVER NEVER SEES IT" index="01" series="DOM EXPLAINED" />
          <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  let lastWorlds: Node[] = [];
  function* shot(id: string, body: ThreadGenerator, world?: Node) {
    const d = D[id];
    const capText = CAPS[id] ?? "";
    fitCap(capText);
    cap.set(capText);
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

  // ---------------- shot 0: type the URL ------------------------------------
  const w0 = createRef<Node>();
  const typed0 = createRef<Txt>();
  const caret0 = createRef<Rect>();
  const hashCut0 = createRef<Rect>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <Txt
        text={`${FA.globe}  shop.example — live address bar`}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={22}
        fontWeight={700}
        y={-260}
      />
      <Rect
        width={980}
        height={64}
        y={-180}
        fill={C.canvas}
        stroke={C.rule}
        lineWidth={2}
        layout
        alignItems="center"
        paddingLeft={18}
        clip
      >
        <Txt text={"https://shop.example/search"} fill={C.silver} fontFamily={MONO} fontSize={24} />
        <Txt text={"#"} fill={C.amber} fontFamily={MONO} fontSize={24} fontWeight={800} />
        <Txt ref={typed0} text={""} fill={C.coral} fontFamily={MONO} fontSize={24} />
        <Rect ref={caret0} width={3} height={28} fill={C.ink} marginLeft={3} />
      </Rect>
      {/* thin marker line drawn through the hash symbol */}
      <Rect
        ref={hashCut0}
        x={-74}
        y={-180}
        width={26}
        height={3}
        fill={C.coral}
        opacity={0}
      />
    </Node>,
  );

  yield* shot("0", (function* (): ThreadGenerator {
    yield* w0().opacity(1, 0.4, easeOutCubic);
    yield* caret0().opacity(0.2, 0.25);
    yield* caret0().opacity(1, 0.25);
    // type the fragment one character at a time (~44 chars at 14 cps ≈ 3.1s)
    const frag = PAYLOAD;
    const cps = 14;
    for (let i = 1; i <= frag.length; i++) {
      typed0().text(frag.slice(0, i));
      yield* waitFor(1 / cps);
    }
    // caret blinks half a second at the end
    yield* caret0().opacity(0.15, 0.25);
    yield* caret0().opacity(1, 0.25);
    // on Enter: unsafe chars flip to percent-encoded form (setup for scene 5)
    const enc = frag.replaceAll(" ", "%20").replaceAll("<", "%3C").replaceAll(">", "%3E");
    const steps = 22;
    for (let i = 1; i <= steps; i++) {
      const cutB = Math.floor(enc.length * (i / steps));
      const cutA = Math.min(frag.length, cutB);
      typed0().text(enc.slice(0, cutB) + frag.slice(cutA));
      yield* waitFor(0.8 / steps);
    }
    typed0().text(enc);
    // the hash symbol gets a thin marker line drawn through it
    yield* hashCut0().opacity(1, 0.3, easeOutCubic);
    yield* waitFor(0.4);
  })(), w0());

  // ---------------- shot 1: the request that leaves --------------------------
  const w1 = createRef<Node>();
  const bar1 = createRef<Rect>();
  const fragTxt = createRef<Txt>();
  const cutPin = createRef<Node>();
  const pkt = createRef<Node>();
  const gate = createRef<WafGate>();
  const server = createRef<Rect>();
  const log = createRef<RequestLog>();

  stage().add(
    <Node ref={w1} opacity={0}>
      {/* LEFT — browser */}
      <Rect width={880} height={620} x={-500} y={-20} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={880} height={58} y={-281} fill={C.raised}>
          <Rect width={12} height={12} x={-410} fill={C.dim} />
          <Rect width={12} height={12} x={-384} fill={C.dim} />
          <Rect width={12} height={12} x={-358} fill={C.dim} />
          <Rect ref={bar1} width={760} height={40} x={40} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} clip>
            <Txt text={"https://shop.example/search"} fill={C.silver} fontFamily={MONO} fontSize={21} />
            <Txt text={"#"} fill={C.amber} fontFamily={MONO} fontSize={21} fontWeight={800} />
            <Txt ref={fragTxt} text={enc(PAYLOAD)} fill={C.coral} fontFamily={MONO} fontSize={21} />
          </Rect>
        </Rect>
        <Rect width={876} height={556} y={32} fill={C.canvas} stroke={C.rule} lineWidth={1} />
        <Txt text={"about:blank — waiting for the response…"} fill={C.dim} fontFamily={MONO} fontSize={21} y={60} />
      </Rect>
      {/* hash cut marker + cut fragment pinned in the bar */}
      <Node ref={cutPin} x={-500} y={-281} opacity={0}>
        <Chip text={`${FAX.scissors}  CUT AT #`} color={C.coral} size={17} />
      </Node>
      {/* RIGHT — server stack */}
      <Node x={500} y={0}>
        <WafGate ref={gate} x={0} y={-180} w={560} h={150} label="WEB APPLICATION FIREWALL" />
        <Rect ref={server} width={560} height={170} y={-10} fill={C.panel} stroke={C.silver} lineWidth={2.5}>
          <Rect width={560} height={42} y={-63} fill={C.raised}>
            <Txt text={`${FA.server}  WEB SERVER`} fill={C.silver} fontFamily={MONO} fontSize={20} fontWeight={700} x={-258} offsetX={-1} />
          </Rect>
          <Txt text={"GET /search → renders page"} fill={C.mintSoft} fontFamily={MONO} fontSize={20} y={8} />
        </Rect>
        <RequestLog ref={log} x={0} y={170} w={560} h={190} />
      </Node>
      {/* packet that actually travels */}
      <Node ref={pkt} x={-60} y={-180} opacity={0}>
        <Packet label={"GET /search"} sub={"nothing after the hash"} color={C.mint} w={430} />
      </Node>
    </Node>,
  );

  function enc(s: string): string {
    return s.replaceAll(" ", "%20").replaceAll("<", "%3C").replaceAll(">", "%3E");
  }

  // dashed "never travels" line under the bar
  const neverLine = new Line({
    points: [[-500 + 120, -200], [-500 + 420, -200]],
    stroke: C.coral,
    lineWidth: 3,
    lineDash: [10, 8],
    endArrow: true,
    arrowSize: 12,
  }) as Line;
  neverLine.end(0);
  neverLine.opacity(0);
  w1().add(neverLine);
  const neverTxt = new Txt({
    text: "stays in the browser — never sent",
    fill: C.coral,
    fontFamily: MONO,
    fontSize: 18,
    fontWeight: 700,
    x: -790,
    y: -168,
    opacity: 0,
  });
  w1().add(neverTxt);

  yield* shot("1", (function* (): ThreadGenerator {
    yield* w1().opacity(1, 0.45, easeOutCubic);
    yield* cutPin().opacity(1, 0.3, easeOutBack);
    // cut line slices the URL at the hash; fragment stays pinned in the bar
    yield* neverLine.end(1, 0.5, easeInOutCubic);
    yield* all(neverTxt.opacity(1, 0.3), cameraTravel(stage(), "push", 0.7));
    // only GET /search travels right through the WAF gate
    yield* pkt().opacity(1, 0.25, easeOutCubic);
    yield* all(pkt().position.x(300, 0.9, easeInOutCubic), cameraTravel(stage(), "track-right", 0.9));
    yield* pkt().opacity(0, 0.2);
    // gate scanner sweeps once and returns a pass mark
    yield* gate().sweep(0.8);
    gate().setVerdict(`${FA.check}  PASS — NO PAYLOAD IN REQUEST`);
    // the request log adds its single line
    const line = log().addLine([
      { t: "GET /search", c: C.mint },
      { t: "  ", c: C.dim },
      { t: "200 OK", c: C.mint },
    ]);
    yield* line.opacity(1, 0.35);
  })(), w1());

  // ---------------- shot 2: the script runs locally --------------------------
  const w2 = createRef<Node>();
  const resp = createRef<Node>();
  const page = createRef<CodeEditor>();
  const flow = createRef<Line>();
  const imgNode = createRef<Node>();
  const alertBox = createRef<AlertBox>();
  const zoomed = createRef<Node>();

  stage().add(
    <Node ref={w2} opacity={0}>
      {/* response packet */}
      <Node ref={resp} x={420} y={-160} opacity={0}>
        <Packet label={"HTTP 200"} sub={"static HTML — no payload inside"} color={C.mintSoft} w={520} />
      </Node>
      {/* zoom wrapper: browser fills the frame after the push */}
      <Node ref={zoomed} x={0} y={0}>
        {/* the returned page script */}
        <CodeEditor
          ref={page}
          x={0}
          y={-170}
          w={900}
          h={270}
          title={"shop.example — /search (returned page)"}
          accent={C.mintSoft}
          fs={23}
        />
        {/* flow line from pinned fragment into the code */}
        <Line
          ref={flow}
          points={[
            [-500, -110],
            [-380, -40],
            [-150, -60],
            [60, -90],
          ]}
          stroke={C.amber}
          lineWidth={4}
          endArrow
          arrowSize={14}
        />
        {/* img node lands in the page */}
        <Node ref={imgNode} x={240} y={150} opacity={0}>
          <Rect width={420} height={54} fill={C.canvas} stroke={C.coral} lineWidth={2.5} layout alignItems="center" paddingLeft={14} gap={10}>
            <Txt text={FAX.image} fill={C.coral} fontFamily={MONO} fontSize={22} />
            <Txt text={"img — broken image icon flashes"} fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
          </Rect>
        </Node>
        <AlertBox ref={alertBox} x={-260} y={230} w={560} origin={"shop.example"} message={"shop.example"} />
      </Node>
    </Node>,
  );

  page().setLines([
    [{ t: '<div id="out"></div>', c: C.mintSoft }],
    [{ t: "<script>", c: C.mintSoft }],
    [{ t: "  const raw = ", c: C.silver }, { t: "decodeURIComponent", c: C.amber }, { t: "(", c: C.silver }, { t: "location.hash", c: C.coral }, { t: ".slice(1));", c: C.silver }],
    [{ t: '  document.getElementById("out")', c: C.silver }, { t: ".innerHTML", c: C.coral }, { t: " = raw;", c: C.silver }],
    [{ t: "</script>", c: C.mintSoft }],
  ]);

  // source → sink annotation chips (built imperatively; stacked at the right
  // so they never overlap each other)
  const annotations: Node[] = [];
  const annLabels: [string, string][] = [
    [`${FAX.magnifier}  location.hash — reads the bar`, C.coral],
    [`${FAX.gear}  decodeURIComponent — decodes it`, C.amber],
    [`${FA.bolt}  innerHTML — parses it as HTML`, C.coral],
  ];
  for (const [text, color] of annLabels) {
    const n = new Node({ x: 430, y: -60 + annotations.length * 62, opacity: 0 });
    n.add(<Chip text={text} color={color} size={17} />);
    zoomed().add(n);
    annotations.push(n);
  }

  yield* shot("2", (function* (): ThreadGenerator {
    yield* w2().opacity(1, 0.4, easeOutCubic);
    // response packet returns from the server
    yield* all(resp().opacity(1, 0.25), resp().position.x(-120, 0.8, easeInOutCubic));
    yield* resp().opacity(0, 0.2);
    // page renders, script block appears over it
    yield* page().revealLines(1.6);
    // zoom into the browser half; the server slides out of view
    yield* all(
      zoomed().scale(1.28, 1.0, easeInOutCubic),
      cameraTravel(stage(), "push", 1.0),
    );
    // the hash feeds location.hash → decodeURIComponent → innerHTML
    yield* flow().end(1, 1.2, easeInOutCubic);
    for (const a of annotations) {
      yield* a.opacity(1, 0.3, easeOutCubic);
    }
    // the img node appears; broken icon flashes; alert modal opens
    yield* imgNode().opacity(1, 0.35, easeOutBack);
    yield* all(imgNode().scale(1.08, 0.2, easeOutBack), imgNode().scale(1, 0.2, easeOutCubic));
    yield* all(alertBox().opacity(1, 0.3, easeOutBack), alertBox().scale(1.12, 0.3, easeOutBack));
    yield* alertBox().scale(1, 0.25, easeOutCubic);
  })(), w2());

  // ---------------- shot 3: name it ------------------------------------------
  const w3 = createRef<Node>();
  const title = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      {/* pulled-back server, log still one line */}
      <WafGate x={620} y={-190} w={470} h={130} label="WEB APPLICATION FIREWALL" />
      <Rect width={470} height={140} x={620} y={-60} fill={C.panel} stroke={C.silver} lineWidth={2.5}>
        <Rect width={470} height={40} y={-50} fill={C.raised}>
          <Txt text={`${FA.server}  WEB SERVER`} fill={C.silver} fontFamily={MONO} fontSize={19} fontWeight={700} x={-215} offsetX={-1} />
        </Rect>
        <Txt text={"GET /search → renders page"} fill={C.mintSoft} fontFamily={MONO} fontSize={18} y={6} />
      </Rect>
      <RequestLog x={620} y={110} w={470} h={170} />
      {/* center label */}
      <Node ref={title}>
        <Txt text={"DOM-Based Vulnerability"} fill={C.ink} fontFamily={MONO} fontSize={78} fontWeight={800} y={-40} opacity={0} />
        <Rect width={720} height={8} y={30} fill={C.mint} opacity={0} />
        <Txt
          text={"Client-side JavaScript reads attacker-controlled input and passes it to a dangerous browser API."}
          fill={C.silver}
          fontFamily={MONO}
          fontSize={26}
          width={980}
          textAlign="center"
          y={92}
          opacity={0}
        />
      </Node>
    </Node>,
  );

  // one log line in the pulled-back server (matches shot 1)
  const log3 = w3().children().filter((n) => n instanceof RequestLog)[0] as RequestLog;
  const line3 = log3.addLine([
    { t: "GET /search", c: C.mint },
    { t: "  ", c: C.dim },
    { t: "200 OK", c: C.mint },
  ]);
  line3.opacity(1);

  yield* shot("3", (function* (): ThreadGenerator {
    yield* w3().opacity(1, 0.5, easeOutCubic);
    const kids = title().children() as Rect[];
    yield* all(kids[0].opacity(1, 0.5, easeOutCubic), kids[0].scale(1.06, 0.5, easeOutCubic), cameraTravel(stage(), "pull", 0.8));
    yield* kids[0].scale(1, 0.25, easeOutCubic);
    yield* all(kids[1].opacity(1, 0.4, easeOutCubic), kids[1].width(720, 0.4, easeOutCubic));
    yield* kids[2].opacity(1, 0.4, easeOutCubic);
    yield* waitFor(0.4);
  })(), w3());
});
