// Scene 01 — THE HOOK. JWT-style opening title card (the thumbnail frame),
// then the live {{7*7}} demo: announce form left, server terminal right.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// the wrapper adds two 0.3s caption fades, so scene duration === sum(D).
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
  FA,
  MONO,
  ServerChassis,
  cameraTravel,
} from "../components";
import { Browser, FormApp, TerminalWindow } from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 4.0, "1": 23.766666666666666, "2": 19.733333333333334 };

const CAPS: Record<string, string> = {
  "1": "This is a web app. One input box. You type a message, it gets announced back to you. Simple. Now watch what happens when I type this instead: {{7*7}}. I click submit. The page doesn't show me my text back. It shows me 49.",
  "2": "The server did math on what I typed. That means the server isn't just displaying my input — it's running it. That's server-side template injection, SSTI, and in the next eight minutes you'll see where it came from, how it gets broken, and how to confirm one properly.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail({ y: 660 });
  // bigger subtitle treatment for Shorts: re-style the rail's panel + text
  const railPanel = cap.children()[0] as Rect;
  railPanel.width(1000).height(330).y(0).fill("#111713B8").lineWidth(0);
  (railPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(920).fontSize(52).lineHeight(66);
  railTxt.opacity(0.95);
  const stage = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node scale={0.5625} y={-260}>
        <Backdrop tag="SERVER-SIDE TEMPLATE INJECTION" index="01" />
        <Node ref={stage}>
          <Node ref={titleWrap}>
            <Txt text="SSTI" fill={C.ink} fontFamily={MONO} fontSize={210} fontWeight={800} letterSpacing={14} y={-90} opacity={0} />
            <Rect width={640} height={10} y={30} opacity={0}>
              <Rect width={200} height={10} x={-220} fill={C.coral} />
              <Rect width={200} height={10} x={0} fill={C.mint} />
              <Rect width={200} height={10} x={220} fill={C.amber} />
            </Rect>
            <Txt text="Server-Side Template Injection — Explained" fill={C.silver} fontFamily={MONO} fontSize={38} fontWeight={700} y={92} opacity={0} />
            <Txt text="LIVE DEMO · HISTORY · SANDBOX ESCAPE · DETECT · CTF WALKTHROUGH" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={5} y={152} opacity={0} />
          </Node>
        </Node>
      </Node>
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

  // @shot 0 — title card (JWT opening-card style; this frame is the thumbnail)
  yield* shot("0", (function* (): ThreadGenerator {
    const kids = titleWrap().children();
    yield* all(kids[0].opacity(1, 0.6, easeOutCubic), kids[0].scale(1.05, 0.6, easeOutCubic));
    yield* all(kids[1].opacity(1, 0.4, easeOutCubic), kids[2].opacity(1, 0.4, easeOutCubic), kids[3].opacity(1, 0.4, easeOutCubic));
    yield* cameraTravel(stage(), "push", 0.9);
    let idle = D["0"] - 0.6 - (clock() - 0.3);
    const underline = kids[1].children()[0] as Rect;
    while (idle > 0.7) {
      yield* all(underline.width(230, 0.6, easeInOutCubic));
      yield* all(underline.width(200, 0.6, easeInOutCubic));
      idle -= 1.2;
    }
    yield* all(titleWrap().opacity(0, 0.3, easeInCubic), titleWrap().scale(0.95, 0.3, easeInCubic));
  })(), titleWrap());

  // ---------------- shot 1: type {{7*7}}, submit, 49 -------------------------
  const w1 = createRef<Node>();
  const browser = createRef<Browser>();
  const form = createRef<FormApp>();
  const term = createRef<TerminalWindow>();
  const reload = createRef<Rect>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Browser ref={browser} x={-420} y={-30} w={900} h={560} url="http://announce.example/" />
      <Node x={-420} y={-30}>
        <FormApp ref={form} w={840} />
      </Node>
      <ServerChassis
        x={560}
        y={-160}
        w={420}
        h={130}
        title="FLASK APP"
        icon={FA.server}
        accent={C.mint}
        slots={["POST /announce"]}
      />
      <TerminalWindow ref={term} x={560} y={110} w={560} h={300} title="server console" />
      {/* page-reload flash over the browser */}
      <Rect ref={reload} width={900} height={560} x={-420} y={-30} fill={C.mintSoft} opacity={0} />
    </Node>,
  );

  const prompt0 = term().addLine([
    { t: "announcer@flask:~$ ", c: C.mint },
    { t: "waiting for input…", c: C.dim },
  ], 20);
  prompt0.opacity(1);

  yield* shot("1", (function* (): ThreadGenerator {
    const budget = D["1"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // static hold of the empty form while the intro sentence plays (~35%)
    yield* w1().opacity(1, 0.5, easeOutCubic);
    const holdWait = budget * 0.35 - T()
    if (holdWait > 0.02) {
      yield* waitFor(holdWait);
    }
    // type the payload character by character
    yield* form().typeInto("{{7*7}}", 9); // 7 chars ≈ 0.78s, readable pace
    // click Ok; the page reloads and the server renders 49
    yield* form().press();
    yield* reload().opacity(0.55, 0.18, easeOutCubic);
    yield* reload().opacity(0, 0.35, easeInCubic);
    form().clearInput();
    form().setResponse([{ t: "49", c: C.amber }], 30);
    const p0 = prompt0.children()[1] as Txt;
    p0.text("render announce → 49");
    p0.fill(C.amber, 0);
    yield* cameraTravel(stage(), "push", 0.8);
    yield* term().addLine([
      { t: "render announce → ", c: C.dim },
      { t: "49", c: C.amber },
    ], 20).opacity(1, 0.3);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w1());

  // ---------------- shot 2: 49 close-up + name it ----------------------------
  const w2 = createRef<Node>();
  const big = createRef<Node>();
  const name = createRef<Node>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <Node ref={big}>
        <Txt text="49" fill={C.amber} fontFamily={MONO} fontSize={300} fontWeight={800} y={-40} opacity={0} />
        <Chip
          text="the server executed your input"
          color={C.coral}
          size={24}
          y={170}
          opacity={0}
        />
      </Node>
      <Node ref={name} opacity={0}>
        <Txt text="Server-Side Template Injection" fill={C.ink} fontFamily={MONO} fontSize={64} fontWeight={800} y={-70} />
        <Rect width={760} height={8} y={-10} fill={C.coral} opacity={0} />
        <Txt text="SSTI" fill={C.mint} fontFamily={MONO} fontSize={34} fontWeight={800} letterSpacing={8} y={50} />
        <Node y={140}>
          <Chip text="where it came from" color={C.mint} size={19} x={-480} />
          <Chip text="how it gets broken" color={C.amber} size={19} x={0} />
          <Chip text="how to confirm one properly" color={C.mintSoft} size={19} x={500} />
        </Node>
      </Node>
    </Node>,
  );

  yield* shot("2", (function* (): ThreadGenerator {
    const budget = D["2"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w2().opacity(1, 0.4, easeOutCubic);
    // close-up push-in on 49, held through the first two sentences
    yield* big().opacity(1, 0.3, easeOutCubic);
    yield* all(big().scale(1.35, 1.2, easeInOutCubic), cameraTravel(stage(), "push", 1.2));
    yield* (big().children()[1] as Rect).opacity(1, 0.35, easeOutBack);
    yield* waitFor(Math.max(0.2, budget * 0.38 - T()));
    // name it
    yield* big().opacity(0, 0.4, easeInCubic);
    yield* name().opacity(1, 0.5, easeOutCubic);
    const kids = name().children();
    yield* all(kids[1].opacity(1, 0.4, easeOutCubic), (kids[1] as Rect).width(760, 0.4, easeOutCubic));
    const chips = (kids[3] as Node).children();
    for (const chip of chips) {
      yield* chip.opacity(1, 0.3, easeOutBack);
    }
    yield* cameraTravel(stage(), "pull", 0.7);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w2());
});
