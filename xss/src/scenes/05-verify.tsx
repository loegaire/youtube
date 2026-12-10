// Scene 05 — THE VERIFICATION PROTOCOL: four-step dashboard + live DevTools.
// Canary & live DOM, prove the origin, CSP & HttpOnly, QUIZ #3 + the fetch
// answer, clean reproducibility in incognito.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// quiz shots run their countdown at body-time QT[id] (rewritten by retime.py).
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
  Packet,
  QuizCard,
  TimerRing,
  VerdictBadge,
  cameraTravel,
  makeFragments,
  type Span,
} from "../components";
import {
  AlertBox,
  Browser,
  CheckPanel,
  Chip,
  CodeEditor,
  DevTools,
  FAX,
  IncognitoBadge,
} from "../components";

const D: Record<string, number> = { "13": 30.46, "14": 43.91, "15": 37.26, "16": 31.3, "17": 29.48, "18": 34.58, "19": 25.38 };
const QT: Record<string, number> = { "17": 23.13 };

const CAPS: Record<string, string> = {
  "13": "Whether you are working through a security challenge, auditing a production application, or triaging a bug bounty report, firing random payloads from a copy-pasted list is the slowest way to find or verify XSS. Instead, you want to run a disciplined four step verification protocol that confirms exactly how the browser is parsing your input, and proves whether the vulnerability carries real security impact.",
  "14": "First, always start by injecting a harmless, uniquely identifiable canary string paired with key boundary characters, such as xss7391 followed by single quotes, double quotes, angle brackets, and a forward slash, and inspect where it lands using the DevTools Elements panel rather than relying on View Source. View Source only shows you the raw HTML text that the server transmitted, whereas the Elements panel reveals the live DOM after client-side JavaScript has manipulated the page, letting you see at a glance which characters survived unencoded, and which exact context you need to escape.",
  "15": "Second, never treat a bare alert(1) popup as final proof of impact, because you must always verify the exact execution origin using alert(document.domain) or console.log(window.origin). If your payload executes inside a sandboxed iframe with a null origin, or on a segregated static file domain like usercontent.target.com, the Same-Origin Policy prevents your script from touching the main application's session, meaning you have to confirm the domain to prove the exploit actually reaches the target.",
  "16": "Third, if your payload lands cleanly in the DOM yet refuses to fire, immediately inspect the DevTools Console for a Content Security Policy error that may be blocking inline scripts, or restricting which external domains can load code. At the same time, check the Application tab to see whether the session cookies carry the HttpOnly flag, which deliberately hides those cookies from document.cookie, so JavaScript cannot read them directly.",
  "17": "Here is your final verification check. Your script is running freely on bank.example.com, but document.cookie comes back completely empty because the developers enabled HttpOnly on every session cookie. Take five seconds to decide whether HttpOnly has neutralized your exploit.",
  "18": "HttpOnly does not neutralize XSS at all, because you never actually need to read the session cookie in order to hijack the victim's account. Because your JavaScript is already running inside the victim's authenticated browser session, any fetch() request you send to the same origin automatically attaches those HttpOnly cookies behind the scenes, allowing you to scrape private dashboard data, change the victim's email address, or trigger privileged actions directly as that user.",
  "19": "Fourth, finish your verification by testing clean reproducibility inside a fresh incognito window with no browser extensions enabled, confirming that a Reflected or DOM-Based payload triggers directly from the crafted URL alone rather than requiring the victim to manually type code into a form field, which would merely be unexploitable Self-XSS.",
};

const jsKey = (t: string): Span => ({ t, c: C.silver });
const jsFn = (t: string): Span => ({ t, c: C.mint });
const jsStr = (t: string): Span => ({ t, c: C.gold });
const jsBad = (t: string): Span => ({ t, c: C.coral });

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="VERIFICATION PROTOCOL" index="05" />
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

  // shared dashboard checklist (one instance, carried across the scene)
  const panel = createRef<CheckPanel>();
  stage().add(
    <CheckPanel
      ref={panel}
      x={-660}
      y={-20}
      w={540}
      items={[
        ["CANARY & LIVE DOM", "Elements panel, not View Source"],
        ["PROVE THE ORIGIN", "alert(document.domain)"],
        ["CSP & HTTPONLY", "Console + Application tabs"],
        ["CLEAN REPRO", "Incognito, URL-only trigger"],
      ]}
    />,
  );

  // ---------------- shot 13: protocol intro ----------------------------------
  const w13 = createRef<Node>();
  const tools13 = createRef<DevTools>();
  const slowChip = createRef<Node>();
  const fastChip = createRef<Node>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <DevTools ref={tools13} x={260} y={-20} w={1160} h={560} host="app.example.com" />
      <Node ref={slowChip} x={260} y={-330} opacity={0}>
        <Chip text={`${FA.circleXmark}  RANDOM PAYLOAD LISTS — SLOW`} color={C.coral} size={20} />
      </Node>
      <Node ref={fastChip} x={260} y={-260} opacity={0}>
        <Chip text={`${FA.circleCheck}  DISCIPLINED 4-STEP PROTOCOL — PROOF`} color={C.safe} size={20} />
      </Node>
    </Node>,
  );

  yield* shot("13", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["13"] - 0.6;

    yield* all(w13().opacity(1, 0.4, easeOutCubic), panel().opacity(0.35, 0.4));
    t += 0.4;
    yield* slowChip().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* all(slowChip().position.y(-310, 0.25), slowChip().opacity(0, 0.3));
    t += 0.3;
    yield* all(fastChip().opacity(1, 0.35, easeOutCubic), fastChip().scale(1.1, 0.35, easeOutBack));
    t += 0.7;
    yield* fastChip().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    // activate the checklist rows one by one
    for (let i = 0; i < 4; i++) {
      panel().setActive(i);
      yield* waitFor(0.5);
      t += 0.5;
    }
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
    yield* panel().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
  })(), w13());

  // ---------------- shot 14: check 1 — canary & live DOM ---------------------
  const w14 = createRef<Node>();
  const browser14 = createRef<Browser>();
  const tools14 = createRef<DevTools>();
  const vsBadge = createRef<Node>();
  const canaryInDom = createRef<Txt>();
  const survived = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <Browser ref={browser14} x={-450} y={-80} w={800} h={470} url="https://app.example.com/search" />
      <DevTools ref={tools14} x={470} y={-80} w={860} h={470} host="app.example.com" />
      <Node ref={vsBadge} x={-450} y={-360} opacity={0}>
        <Rect width={420} height={54} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.eyeSlash} fill={C.coral} fontFamily={MONO} fontSize={20} />
          <Txt text="VIEW SOURCE — RAW SERVER HTML" fill={C.coral} fontFamily={MONO} fontSize={17} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={survived} x={470} y={290} opacity={0}>
        <Chip text={`SURVIVED UNENCODED:  '  "  <  >  /`} color={C.amber} size={19} />
      </Node>
    </Node>,
  );

  // elements tree inside devtools with the canary highlighted
  const tree14 = new Node({ x: 470 - 320, y: -220 });
  const treeLines14: [string, string][] = [
    ["<div class=\"results\">", C.dim],
    ["  <p>", C.dim],
    ["    xss7391'\"<>/", C.amber],
    ["  </p>", C.dim],
    ["  <input value=\"xss7391'\\\"<>/\">", C.mintSoft],
  ];
  for (let i = 0; i < treeLines14.length; i++) {
    tree14.add(
      new Txt({
        text: treeLines14[i][0],
        fill: treeLines14[i][1],
        fontFamily: MONO,
        fontSize: 21,
        y: i * 44,
      }),
    );
  }
  const canaryRect = new Rect({
    width: 330,
    height: 36,
    x: 470 - 320 + 150,
    y: -220 + 2 * 44,
    stroke: C.amber,
    lineWidth: 2.5,
    opacity: 0,
  });
  w14().add(tree14);
  w14().add(canaryRect);
  // search field content inside the browser viewport
  const searchBox = new Node({ x: -450, y: -120 });
  searchBox.add(
    <Rect width={700} height={54} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={16}>
      <Txt text={FAX.magnifier} fill={C.dim} fontFamily={MONO} fontSize={20} />
      <Txt text={"xss7391'\"<>/"} fill={C.ink} fontFamily={MONO} fontSize={21} fontWeight={700} />
    </Rect>,
  );
  w14().add(searchBox);

  yield* shot("14", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["14"] - 0.6;

    yield* w14().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    panel().setActive(0);
    // canary goes into the search field
    yield* all(searchBox.scale(1.04, 0.3, easeOutBack), searchBox.scale(1, 0.3, easeOutCubic));
    t += 0.6;
    // View Source crossed out, Elements tab active
    tools14().activate(0);
    yield* all(vsBadge().opacity(1, 0.3), cameraTravel(stage(), "push", 0.7));
    t += 1.0;
    yield* all(
      vsBadge().position.y(-348, 0.3),
      vsBadge().opacity(0.4, 0.3),
    );
    t += 0.3;
    // the live DOM reveals where the canary actually landed
    yield* canaryRect.opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(canaryRect.scale(1.06, 0.2, easeOutCubic), canaryRect.scale(1, 0.2, easeOutCubic));
    t += 0.4;
    yield* survived().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;
    panel().checkOff(0);
    yield* waitFor(0.3);
    t += 0.3;
    let idle = budget - t;
    if (idle > 0.4) yield* waitFor(idle - 0.2);
  })(), w14());

  // ---------------- shot 15: check 2 — prove the origin ----------------------
  const w15 = createRef<Node>();
  const alertBare = createRef<AlertBox>();
  const alertOrigin = createRef<AlertBox>();
  const sandboxBox = createRef<Node>();
  const sopWall = createRef<Node>();

  stage().add(
    <Node ref={w15} opacity={0}>
      <AlertBox ref={alertBare} x={-380} y={-190} w={560} origin="app.target.com" message="1" />
      <AlertBox ref={alertOrigin} x={380} y={-190} w={620} origin="app.target.com" message="alert(document.domain)" opacity={0} />
      {/* sandboxed iframe diagram */}
      <Node ref={sandboxBox} x={-380} y={120} opacity={0}>
        <Rect width={640} height={220} fill={C.panel} stroke={C.mintSoft} lineWidth={2.5}>
          <Txt text={`${FA.globe}  MAIN APP — app.target.com`} fill={C.mintSoft} fontFamily={MONO} fontSize={20} fontWeight={700} x={-640 / 2 + 20} y={-110 + 34} offsetX={-1} />
          <Rect width={520} height={110} y={26} fill={C.canvas} stroke={C.amber} lineWidth={2}>
            <Txt text={`${FA.box}  sandboxed iframe — usercontent.target.com`} fill={C.amber} fontFamily={MONO} fontSize={18} y={-30} />
            <Txt text="origin: null" fill={C.coral} fontFamily={MONO} fontSize={17} fontWeight={700} y={10} />
          </Rect>
        </Rect>
      </Node>
      <Node ref={sopWall} x={430} y={120} opacity={0}>
        <Rect width={480} height={150} fill={C.panel} stroke={C.coral} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={10}>
          <Txt text={`${FA.shieldHalved}  SAME-ORIGIN POLICY`} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} />
          <Txt text="null / static-file origin ≠ app session" fill={C.muted} fontFamily={MONO} fontSize={18} />
        </Rect>
      </Node>
    </Node>,
  );

  let fragments15: Node[] = [];

  yield* shot("15", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["15"] - 0.6;

    yield* w15().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    panel().setActive(1);
    // the bare alert(1) shatters
    fragments15 = makeFragments(w15(), -380, -190, 12);
    yield* all(alertBare().opacity(0, 0.15), ...fragments15.map((f) => f.opacity(1, 0.1)));
    t += 0.25;
    const fmeta = fragments15.map((f) => f as Node & { vx: number; vy: number });
    yield* all(
      ...fmeta.map((f) => f.position([f.x() + f.vx, f.y() + f.vy + 100], 0.7, easeOutCubic)),
      ...fmeta.map((f) => f.opacity(0, 0.7, easeInCubic)),
    );
    t += 0.7;
    // the real proof: alert(document.domain)
    yield* all(alertOrigin().opacity(1, 0.35, easeOutCubic), alertOrigin().scale(1.07, 0.35, easeOutBack));
    t += 0.7;
    yield* alertOrigin().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // sandbox diagram + SOP wall
    yield* sandboxBox().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* sopWall().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    panel().checkOff(1);
    let idle = budget - t;
    if (idle > 0.4) yield* waitFor(idle - 0.2);
  })(), w15());

  // ---------------- shot 16: check 3 — CSP & HttpOnly ------------------------
  const w16 = createRef<Node>();
  const tools16 = createRef<DevTools>();
  const cspLines: Node[] = [];
  const cookieTable = createRef<Node>();
  const cookieEmpty = createRef<Node>();

  stage().add(
    <Node ref={w16} opacity={0}>
      <DevTools ref={tools16} x={0} y={-60} w={1240} h={560} host="bank.example.com" />
      <Node ref={cookieEmpty} x={0} y={300} opacity={0}>
        <Chip text={`document.cookie  →  ""   (hidden by HttpOnly)`} color={C.amber} size={21} />
      </Node>
    </Node>,
  );

  // console tab content: CSP violation
  const cspTexts: [string, string][] = [
    ["[CSP] Refused to execute inline script:", C.coral],
    ["  directive \"script-src 'self'\" violated", C.coral],
    ["[CSP] Refused to load https://evil.sh/x.js", C.coral],
    ["  (external domain not allowed)", C.muted],
  ];
  for (let i = 0; i < cspTexts.length; i++) {
    const row = new Node({ x: 0 - 460, y: -220 + i * 52, opacity: 0 });
    row.add(
      new Txt({
        text: cspTexts[i][0],
        fill: cspTexts[i][1],
        fontFamily: MONO,
        fontSize: 21,
      }),
    );
    w16().add(row);
    cspLines.push(row);
  }
  // application tab content: cookies table with HttpOnly check
  const cookieNode = new Node({ x: 60, y: -120 });
  cookieNode.add(
    <Rect width={560} height={190} fill={C.panel} stroke={C.rule} lineWidth={2}>
      <Rect width={560} height={44} y={-73} fill={C.raised}>
        <Txt text={`${FA.database}  COOKIES — bank.example.com`} fill={C.mint} fontFamily={MONO} fontSize={18} fontWeight={700} x={-250} offsetX={-1} y={-73} />
      </Rect>
      <Txt text="session_id" fill={C.ink} fontFamily={MONO} fontSize={20} x={-180} y={-20} />
      <Txt text="HttpOnly" fill={C.silver} fontFamily={MONO} fontSize={17} x={40} y={-20} />
      <Txt text={FA.lock} fill={C.amber} fontFamily={MONO} fontSize={20} x={160} y={-20} />
      <Txt text={FA.circleCheck} fill={C.safe} fontFamily={MONO} fontSize={22} x={230} y={-20} />
      <Txt text="JS CANNOT READ IT" fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={700} x={-120} y={40} />
    </Rect>,
  );
  w16().add(cookieNode);

  yield* shot("16", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["16"] - 0.6;

    yield* w16().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    panel().setActive(2);
    tools16().activate(1); // console
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    for (const row of cspLines) {
      yield* row.opacity(1, 0.25, easeOutCubic);
      t += 0.25;
    }
    // switch to the Application tab: cookies
    yield* all(...cspLines.map((r) => r.opacity(0, 0.3)));
    tools16().activate(2);
    t += 0.3;
    cookieNode.opacity(0);
    yield* cookieNode.opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* cookieEmpty().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    panel().checkOff(2);
    let idle = budget - t;
    if (idle > 0.4) yield* waitFor(idle - 0.2);
  })(), w16());

  // ---------------- shot 17: QUIZ #3 (5s countdown) --------------------------
  const w17 = createRef<Node>();
  const quiz3 = createRef<QuizCard>();
  const timer3 = createRef<TimerRing>();
  const bankAlert = createRef<AlertBox>();
  const cookieProbe = createRef<Node>();

  stage().add(
    <Node ref={w17} opacity={0}>
      <AlertBox ref={bankAlert} x={-380} y={-250} w={620} origin="bank.example.com" message="payload executing" opacity={0} />
      <Node ref={cookieProbe} x={380} y={-250} opacity={0}>
        <Rect width={620} height={150} fill={C.canvas} stroke={C.rule} lineWidth={2.5} layout direction="column" alignItems="center" justifyContent="center" gap={12}>
          <Txt text={"> console.log(document.cookie)"} fill={C.mintSoft} fontFamily={MONO} fontSize={22} />
          <Txt text={`""`} fill={C.coral} fontFamily={MONO} fontSize={40} fontWeight={800} />
        </Rect>
      </Node>
      <QuizCard
        ref={quiz3}
        n="3"
        y={40}
        question="Your JS executes on bank.example.com, but every session cookie is HttpOnly so document.cookie is empty. Does HttpOnly neutralize this XSS?"
      />
      <TimerRing ref={timer3} x={790} y={-330} seconds={5} opacity={0} />
    </Node>,
  );

  yield* shot("17", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["17"] - 0.6;

    yield* w17().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(bankAlert().opacity(1, 0.3, easeOutCubic), bankAlert().scale(1.05, 0.3, easeOutBack));
    t += 0.6;
    yield* bankAlert().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* cookieProbe().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* all(quiz3().chip().scale(1.08, 0.35, easeOutBack), quiz3().chip().scale(1, 0.2, easeOutCubic));
    t += 0.55;
    yield* all(timer3().opacity(1, 0.35, easeOutCubic), timer3().scale(1.15, 0.35, easeOutCubic));
    t += 0.35;
    yield* timer3().scale(1, 0.25);
    t += 0.25;
    yield* waitFor(Math.max(0.02, QT["17"] - t));
    t = QT["17"];
    yield* timer3().run(5);
    t += 5;
    yield* all(timer3().scale(1.12, 0.1), timer3().scale(1, 0.1));
    t += 0.2;
  })(), w17());

  // ---------------- shot 18: answer — HttpOnly ≠ protection ------------------
  const w18 = createRef<Node>();
  const verdict18 = createRef<Node>();
  const fetchCode = createRef<CodeEditor>();
  const reqPkt = createRef<Node>();
  const cookieChip = createRef<Node>();
  const impacts: Node[] = [];

  stage().add(
    <Node ref={w18} opacity={0}>
      <Node ref={verdict18} x={-520} y={-320} opacity={0}>
        <VerdictBadge text="NO" color={C.coral} sub="HTTPONLY ≠ XSS PROTECTION" w={420} />
      </Node>
      <CodeEditor ref={fetchCode} x={120} y={-300} w={1160} h={230} title="SAME-ORIGIN FETCH — COOKIES ATTACHED AUTOMATICALLY" accent={C.mint} fs={24} />
      <Node ref={reqPkt} x={120} y={-60} opacity={0}>
        <Packet label="POST /api/account/email" sub="runs with the victim's session" color={C.amber} w={620} />
      </Node>
      <Node ref={cookieChip} x={120} y={60} opacity={0}>
        <Chip text={`${FA.lock}  HttpOnly cookies attached behind the scenes`} color={C.mint} size={19} />
      </Node>
    </Node>,
  );

  fetchCode().setLines([
    [jsFn("fetch"), jsKey("("), jsStr("'/api/account/email'"), jsKey(", {")],
    [jsKey("  method: "), jsStr("'POST'"), jsKey(",")],
    [jsKey("  body: "), jsFn("JSON.stringify"), jsKey("({ email: "), jsBad("'attacker@evil.com'"), jsKey(" })")],
    [jsKey("});")],
  ]);

  const impactLabels = ["SCRAPE PRIVATE DASHBOARDS", "CHANGE THE VICTIM'S EMAIL", "TRIGGER PRIVILEGED ACTIONS"];
  for (let i = 0; i < impactLabels.length; i++) {
    const chip = new Node({ x: -520, y: -60 + i * 84, opacity: 0 });
    chip.add(
      <Rect width={560} height={62} fill={C.panel} stroke={C.coral} lineWidth={2} layout alignItems="center" paddingLeft={16} gap={12}>
        <Txt text={FA.bolt} fill={C.coral} fontFamily={MONO} fontSize={20} />
        <Txt text={impactLabels[i]} fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Rect>,
    );
    w18().add(chip);
    impacts.push(chip);
  }

  yield* shot("18", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["18"] - 0.6;

    yield* w18().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(verdict18().opacity(1, 0.3, easeOutCubic), verdict18().scale(1.1, 0.3, easeOutBack));
    t += 0.6;
    yield* verdict18().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* all(fetchCode().box().opacity(1, 0.3), fetchCode().revealLines(1.0));
    t += 1.3;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // the request fires with cookies attached
    yield* reqPkt().opacity(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* all(reqPkt().position.y(-130, 0.6, easeInOutCubic), reqPkt().scale(0.9, 0.6));
    t += 0.6;
    yield* cookieChip().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    for (const chip of impacts) {
      yield* chip.opacity(1, 0.28, easeOutCubic);
      t += 0.28;
    }
    let idle = budget - t;
    if (idle > 0.4) yield* waitFor(idle - 0.2);
  })(), w18());

  // ---------------- shot 19: check 4 — clean reproducibility -----------------
  const w19 = createRef<Node>();
  const badge19 = createRef<Node>();
  const browser19 = createRef<Browser>();
  const urlDone = createRef<Node>();
  const selfXss = createRef<Node>();

  stage().add(
    <Node ref={w19} opacity={0}>
      <IncognitoBadge ref={badge19} x={0} y={-330} w={620} />
      <Browser ref={browser19} x={0} y={40} w={1240} h={430} url="https://bank.example.com/" />
      <Node ref={urlDone} x={0} y={210} opacity={0}>
        <Chip text={`${FA.circleCheck}  TRIGGERS FROM THE CRAFTED URL ALONE`} color={C.safe} size={20} />
      </Node>
      <Node ref={selfXss} x={0} y={300} opacity={0}>
        <Chip text={`${FA.circleXmark}  TYPED-IN CODE = SELF-XSS — NOT EXPLOITABLE`} color={C.dim} size={19} />
      </Node>
    </Node>,
  );

  const crafted = "bank.example.com/search?q=<svg onload=alert(document.domain)>";
  browser19().setUrl("https://", crafted);

  yield* shot("19", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["19"] - 0.6;

    yield* w19().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    panel().setActive(3);
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // paste the crafted URL — payload fires from the URL alone
    yield* browser19().flash().opacity(0.25, 0.2);
    t += 0.2;
    yield* browser19().flash().opacity(0, 0.3);
    t += 0.3;
    yield* all(urlDone().opacity(1, 0.3, easeOutCubic));
    t += 0.3;
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    yield* selfXss().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    panel().checkOff(3);
    let idle = budget - t;
    if (idle > 0.4) yield* waitFor(idle - 0.2);
  })(), w19());
});
