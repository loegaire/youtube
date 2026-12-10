// Scene 01 — COLD OPEN: the forged royal decree. Palace gate + guard inspecting
// scrolls, dissolve into browser + DevTools, malicious JS settles into the DOM
// and branches out to session cookies, localStorage and an authenticated call.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// the wrapper adds two 0.3s caption fades, so scene duration === sum(D).
import { Circle, Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  Person,
  Tag,
  cameraTravel,
} from "../components";
import { Browser, Packet } from "../components";
import {
  Chip,
  CookieJar,
  DevTools,
  FAX,
  PalaceGate,
  ScrollDecree,
  StorageVault,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 3.6, "1": 58.49 };

const CAPS: Record<string, string> = {
  "1": "Cross-Site Scripting, universally known as XSS, is a vulnerability that allows an attacker to slip their own executable JavaScript into a website that a victim already trusts, effectively turning the victim's own browser into an unwitting accomplice. Think of the web browser as a fiercely loyal palace guard who is trained to obey any order written on official royal parchment, without ever questioning whether a spy managed to scribble a forged command into the margins before the document left the castle. Because the injected script arrives inside the website's own response, the browser's Same-Origin Policy treats that malicious code as a legitimate citizen of the domain, handing it unrestricted authority to read sensitive page contents, harvest accessible tokens, rewrite the visible interface, and fire off fully authenticated requests while wearing the victim's identity.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="COLD OPEN" index="01" />
      <Node ref={stage}>
        <Node ref={titleWrap}>
          <Txt
            text="XSS"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={210}
            fontWeight={800}
            letterSpacing={14}
            y={-90}
            opacity={0}
          />
          <Rect width={640} height={10} y={30} opacity={0}>
            <Rect width={200} height={10} x={-220} fill={C.mint} />
            <Rect width={200} height={10} x={0} fill={C.coral} />
            <Rect width={200} height={10} x={220} fill={C.amber} />
          </Rect>
          <Txt
            text="Cross-Site Scripting — When Data Becomes Code"
            fill={C.silver}
            fontFamily={MONO}
            fontSize={38}
            fontWeight={700}
            y={92}
            opacity={0}
          />
          <Txt
            text="SMUGGLING ROUTES · INJECTION CONTEXTS · VERIFICATION · THE FIX"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={20}
            letterSpacing={5}
            y={152}
            opacity={0}
          />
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
    clock(0); // per-shot reset so clock() reads scene time 1:1 inside the body
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        // clear the previous shot's stage nodes — nothing is cleared automatically
        for (const w of lastWorlds) {
          if (w !== world) yield* w.opacity(0, 0.4);
        }
        lastWorlds = world ? [world] : [];
        yield* body;
        // top off to the exact budget — measured from the clock, not the t ledger
        const spent = clock() - 0.3;
        const remain = d - 0.6 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // @shot 0 — title card
  yield* shot("0", (function* (): ThreadGenerator {
    let t = 0;
    const kids = titleWrap().children();
    yield* all(kids[0].opacity(1, 0.6, easeOutCubic), kids[0].scale(1.05, 0.6, easeOutCubic));
    t += 0.6;
    yield* all(kids[1].opacity(1, 0.4, easeOutCubic), kids[2].opacity(1, 0.4, easeOutCubic), kids[3].opacity(1, 0.4, easeOutCubic));
    t += 0.4;
    yield* cameraTravel(stage(), "push", 0.9);
    t += 0.9;
    let idle = D["0"] - 0.6 - t;
    const underline = kids[1].children()[0] as Rect;
    while (idle > 0.7) {
      yield* all(underline.width(230, 0.6, easeInOutCubic));
      yield* all(underline.width(200, 0.6, easeInOutCubic));
      idle -= 1.2;
    }
    yield* all(titleWrap().opacity(0, 0.3, easeInCubic), titleWrap().scale(0.95, 0.3, easeInCubic));
  })(), titleWrap());

  // ---------------- shot 1: gate, browser, DOM takeover ---------------------
  const gateWorld = createRef<Node>();
  const gate = createRef<PalaceGate>();
  const guard = createRef<Node>();
  const scrolls: Node[] = [];
  const guardNote = createRef<Node>();

  stage().add(
    <Node ref={gateWorld} opacity={0}>
      <PalaceGate ref={gate} x={-140} y={-30} w={620} h={560} />
      <Person ref={guard} name="THE GUARD" color={C.mint} scale={1.15} x={420} y={-40} />
      <Node ref={guardNote} x={420} y={190} opacity={0}>
        <Chip text={`${FA.shieldHalved}  OBEYS ANY SEALED ORDER`} color={C.mint} size={19} />
      </Node>
    </Node>,
  );

  // incoming scrolls, built imperatively so we can animate each
  const scrollTexts = ["OPEN THE GATE", "RAISE THE BRIDGE", "…and one forged note"];
  for (let i = 0; i < 3; i++) {
    const s = new Node({ x: 900, y: -60, opacity: 0 });
    s.add(<ScrollDecree w={300} />);
    s.add(
      new Txt({
        text: scrollTexts[i],
        fill: i === 2 ? C.coral : C.mintSoft,
        fontFamily: MONO,
        fontSize: 17,
        y: 120,
      }),
    );
    gateWorld().add(s);
    scrolls.push(s);
  }

  // browser world: browser + devtools + injected script + three tendrils
  const webWorld = createRef<Node>();
  const browser = createRef<Browser>();
  const tools = createRef<DevTools>();
  const scriptStrip = createRef<Node>();
  const domRow = createRef<Node>();
  const padlock = createRef<Node>();
  const jar = createRef<CookieJar>();
  const vault = createRef<StorageVault>();
  const transfer = createRef<Node>();
  const tendrils: Line[] = [];
  const powers: Node[] = [];

  stage().add(
    <Node ref={webWorld} opacity={0}>
      <Browser
        ref={browser}
        x={-470}
        y={-60}
        w={830}
        h={480}
        url="https://search.example.com/search?q=<svg onload=alert(1)>"
      />
      <Node x={-470} y={-20}>
        <Rect width={700} height={54} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
          <Txt text={FAX.magnifier} fill={C.dim} fontFamily={MONO} fontSize={20} />
          <Txt text="search box" fill={C.silver} fontFamily={MONO} fontSize={20} />
          <Rect width={220} height={34} fill={C.raised} stroke={C.coral} lineWidth={2} layout alignItems="center" justifyContent="center">
            <Txt text="<svg onload=…>" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
          </Rect>
        </Rect>
      </Node>
      <DevTools ref={tools} x={480} y={-60} w={780} h={480} host="search.example.com" />
      {/* malicious script strip traveling from search box into the DOM tree */}
      <Node ref={scriptStrip} x={-470} y={-160} opacity={0}>
        <Rect width={360} height={52} fill={C.panel} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center">
          <Txt text="<svg onload=alert(1)>" fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
      </Node>
      {/* DOM tree row inside devtools content where the script lands */}
      <Node ref={domRow} x={540} y={-26} opacity={0}>
        <Txt text="└ <svg onload=alert(1)>" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} />
      </Node>
      <Node ref={padlock} x={-470} y={172} opacity={0}>
        <Chip text={`${FA.lock}  HTTPS — PADLOCK STILL LOCKED`} color={C.mint} size={18} />
      </Node>
      <CookieJar ref={jar} x={-700} y={175} scale={0.72} />
      <StorageVault ref={vault} x={-30} y={185} scale={0.72} />
      <Node ref={transfer} x={640} y={195} scale={0.9} opacity={0}>
        <Packet label="POST /api/transfer" sub="authenticated request" color={C.amber} w={430} />
      </Node>
    </Node>,
  );

  // powers chips inside devtools content (authority list), built imperatively
  const powerLabels = ["READ PAGE CONTENTS", "HARVEST TOKENS", "REWRITE THE UI", "SEND AUTHENTICATED REQUESTS"];
  for (let i = 0; i < powerLabels.length; i++) {
    const p = new Node({
      x: 530,
      y: -80 + i * 58,
      opacity: 0,
    });
    p.add(
      <Rect width={470} height={48} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
        <Txt text={FA.bolt} fill={C.coral} fontFamily={MONO} fontSize={18} />
        <Txt text={powerLabels[i]} fill={C.ink} fontFamily={MONO} fontSize={17} fontWeight={700} />
      </Rect>,
    );
    webWorld().add(p);
    powers.push(p);
  }

  // DOM tree skeleton inside devtools (elements tab content)
  const tree = new Node({ x: 480 + 40, y: -190 });
  const treeLines = [
    "<html>",
    "  <body>",
    "    <div id=\"app\">",
    "      <h1>Search</h1>",
  ];
  for (let i = 0; i < treeLines.length; i++) {
    tree.add(
      new Txt({
        text: treeLines[i],
        fill: C.dim,
        fontFamily: MONO,
        fontSize: 20,
        y: i * 40,
      }),
    );
  }
  webWorld().add(tree);

  // tendril lines from the DOM row to the three assets — imperative build
  const tendrilTargets: [number, number][] = [
    [-700, 105],
    [-30, 115],
    [560, 175],
  ];
  for (const [tx, ty] of tendrilTargets) {
    const line = new Line({
      points: [
        [560, -26],
        [(560 + tx) / 2 + 80, (-26 + ty) / 2 - 70],
        [tx, ty],
      ],
      stroke: C.coral,
      lineWidth: 5,
      endArrow: true,
      arrowSize: 14,
    }) as Line;
    line.end(0);
    webWorld().add(line);
    tendrils.push(line);
  }

  yield* shot("1", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["1"] - 0.6;

    // -- beat A: the palace guard obeys sealed scrolls -----------------------
    yield* gateWorld().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
    for (let i = 0; i < 3; i++) {
      const s = scrolls[i];
      yield* all(s.opacity(1, 0.25), s.position.x(180, 0.8, easeInOutCubic));
      t += 1.05;
      // guard inspects and snaps to attention
      yield* all(
        guard().scale(1.24, 0.22, easeOutBack),
        guardNote().opacity(i === 2 ? 1 : 0.9, 0.22),
      );
      t += 0.25;
      yield* guard().scale(1.15, 0.25, easeOutCubic);
      t += 0.3;
      if (i === 2) {
        yield* all(s.position.x(230, 0.3, easeInCubic), s.rotation(6, 0.3));
        t += 0.3;
      } else {
        yield* s.opacity(0, 0.3);
        t += 0.3;
      }
    }
    yield* all(gate().portcullis().opacity(0.4, 0.4), cameraTravel(stage(), "pull", 0.7));
    t += 0.7;

    // -- beat B: the decree becomes a browser; the script enters the DOM -----
    yield* all(gateWorld().opacity(0, 0.45, easeInCubic), webWorld().opacity(1, 0.45, easeOutCubic));
    t += 0.45;
    yield* browser().flash().opacity(0.16, 0.25);
    t += 0.25;
    yield* browser().flash().opacity(0, 0.35);
    t += 0.35;
    // script slides from the search bar into the live DOM tree
    yield* scriptStrip().opacity(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* all(
      scriptStrip().position.x(300, 1.0, easeInOutCubic),
      scriptStrip().position.y(-120, 1.0, easeInOutCubic),
      cameraTravel(stage(), "track-right", 1.0),
    );
    t += 1.0;
    yield* domRow().opacity(1, 0.3, easeOutCubic);
    yield* scriptStrip().opacity(0, 0.3);
    t += 0.6;

    // -- beat C: three glowing tendrils wrap the victim's assets -------------
    for (const line of tendrils) {
      yield* line.end(1, 0.55, easeInOutCubic);
      t += 0.55;
    }
    yield* all(jar().opacity(1, 0.3), vault().opacity(1, 0.3), transfer().opacity(1, 0.3), padlock().opacity(1, 0.3));
    t += 0.3;
    yield* all(transfer().position.y(185, 0.35, easeOutBack));
    t += 0.35;
    // padlock pulses peacefully — the browser never suspects a thing
    yield* padlock().scale(1.07, 0.5, easeInOutCubic);
    yield* padlock().scale(1, 0.5, easeInOutCubic);
    t += 1.0;
    // authority chips: what the script may now do as a "legitimate citizen"
    for (const p of powers) {
      yield* p.opacity(1, 0.28, easeOutCubic);
      t += 0.28;
    }
    yield* cameraTravel(stage(), "push", 0.8);
    t += 0.8;
  })(), webWorld());
});
