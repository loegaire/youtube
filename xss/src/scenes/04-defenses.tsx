// Scene 04 — HOW DEFENSES SHATTER: the blacklist gate, three injection
// contexts, QUIZ #2 (attribute escape) and the autofocus/onfocus answer.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot();
// quiz shots run their countdown at body-time QT[id] (rewritten by retime.py).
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
  QuizCard,
  Tag,
  TimerRing,
  cameraTravel,
  makeFragments,
  type Span,
} from "../components";
import {
  AlertBox,
  Chip,
  CodeEditor,
  FilterGate,
  Packet,
} from "../components";

const D: Record<string, number> = { "9": 37.31, "10": 33.5, "11": 31.96, "12": 33.27 };
const QT: Record<string, number> = { "11": 23.61 };

const CAPS: Record<string, string> = {
  "9": "When developers first encounter XSS, their instinct is almost always to build a blacklist that strips out the <script> tag, yet that defense collapses within seconds because HTML provides dozens of alternative ways to trigger JavaScript execution. An image tag pointing to a nonexistent file immediately fires its onerror event handler, an inline SVG element fires onload the instant it parses, and interactive elements like <details> can trigger ontoggle without requiring a single click from the user.",
  "10": "The deeper reason naive defenses break is that developers forget about injection context, which means the exact syntactic location where untrusted data lands inside the document completely changes which characters are dangerous. When your input lands inside the HTML body, you typically need angle brackets to open a brand-new tag, whereas input landing inside a JavaScript string literal only needs a matching quotation mark and a semicolon to escape the string and execute arbitrary logic.",
  "11": "Put yourself in the middle of a live test where your input lands inside an input element's value attribute, and the server reliably strips every angle bracket you send, making it impossible to open a new tag. Take seven seconds to figure out how you can still break out of this attribute and execute JavaScript the moment the page finishes loading.",
  "12": "Because you are already standing inside an open HTML tag, you do not need angle brackets at all. You simply inject a double quote to close the value attribute early, followed by the autofocus attribute, and an onfocus event handler. As soon as the browser finishes rendering the page, autofocus automatically places the cursor inside that input field, which immediately fires the onfocus handler and runs your JavaScript, without a single angle bracket ever crossing the wire.",
};

const htmlKey = (t: string): Span => ({ t, c: C.silver });
const htmlTag = (t: string): Span => ({ t, c: C.mint });
const htmlDanger = (t: string): Span => ({ t, c: C.coral });
const htmlAttr = (t: string): Span => ({ t, c: C.gold });

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BREAKING DEFENSES" index="04" />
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

  // ---------------- shot 9: the blacklist gate -------------------------------
  const w9 = createRef<Node>();
  const gate9 = createRef<FilterGate>();
  const scriptPkt = createRef<Node>();
  const verdict9 = createRef<Node>();
  const rows9: { chip: Node; name: string; verdict: Txt }[] = [];
  const altPkts: Node[] = [];

  stage().add(
    <Node ref={w9} opacity={0}>
      <FilterGate ref={gate9} x={0} y={-360} w={820} label="FILTER: BLOCK <script>" />
      <Node x={0} y={-470}>
        <Chip text={`${FA.shieldHalved}  THE NAIVE BLACKLIST`} color={C.silver} size={20} />
      </Node>
      {/* stream line the payloads travel along */}
      <Line points={[[-880, 40], [880, 40]]} stroke={C.rule} lineWidth={3} lineDash={[14, 12]} />
      <Node ref={scriptPkt} x={-820} y={40} opacity={0}>
        <Packet label="<script>alert(1)</script>" color={C.coral} w={520} />
      </Node>
      <Node ref={verdict9} x={0} y={250} opacity={0}>
        <Chip text={`${FA.circleXmark}  BLOCKED — AND SO EASILY BYPASSED`} color={C.coral} size={21} />
      </Node>
      {/* bypass scoreboard on the right */}
      <Node x={700} y={-140}>
        <Rect width={420} height={310} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Txt text={`${FA.listCheck}  BYPASS BOARD`} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={700} y={-125} />
        </Rect>
      </Node>
    </Node>,
  );

  // three alternative payloads glide under the gate
  const altPayloads = ["<img src=x onerror=alert(1)>", "<svg onload=alert(1)>", "<details open ontoggle=alert(1)>"];
  for (let i = 0; i < 3; i++) {
    const p = new Node({ x: -820, y: 40, opacity: 0 });
    p.add(<Packet label={altPayloads[i]} color={C.coral} w={520} />);
    w9().add(p);
    altPkts.push(p);
    const row = new Node({ x: 700, y: -60 + i * 80 });
    const verdict = new Txt({
      text: FA.circleXmark,
      fill: C.coral,
      fontFamily: MONO,
      fontSize: 34,
      x: 150,
    });
    row.add(
      <Rect width={380} height={62} fill={C.canvas} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={10}>
        <Txt text={altPayloads[i].slice(1, 14) + "…"} fill={C.ink} fontFamily={MONO} fontSize={18} fontWeight={700} />
        <Txt text="FIRES" fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={800} />
      </Rect>,
    );
    row.add(verdict);
    row.opacity(0);
    w9().add(row);
    rows9.push({ chip: row, name: altPayloads[i], verdict });
  }

  let fragments9: Node[] = [];

  yield* shot("9", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["9"] - 0.6;

    // the iron gate slams down
    yield* w9().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(gate9().position.y(0, 0.55, easeInCubic), gate9().rotation(0, 0.55));
    t += 0.55;
    yield* gate9().rotation(-0.6, 0.08, easeOutCubic);
    yield* gate9().rotation(0.6, 0.08, easeInOutCubic);
    t += 0.16;
    yield* gate9().rotation(0, 0.12, easeOutCubic);
    t += 0.12;
    // script payload hits the gate and shatters into dust
    yield* scriptPkt().opacity(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* scriptPkt().position.x(-60, 0.7, easeInOutCubic);
    t += 0.7;
    fragments9 = makeFragments(w9(), -60, 10, 14);
    yield* all(scriptPkt().opacity(0, 0.12), ...fragments9.map((f) => f.opacity(1, 0.08)));
    t += 0.2;
    const fmeta = fragments9.map((f) => f as Node & { vx: number; vy: number });
    yield* all(
      ...fmeta.map((f) => f.position([f.x() + f.vx, f.y() + f.vy + 120], 0.8, easeOutCubic)),
      ...fmeta.map((f) => f.opacity(0, 0.8, easeInCubic)),
    );
    t += 0.8;
    yield* verdict9().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    // three alternative payloads glide underneath and execute
    for (let i = 0; i < altPkts.length; i++) {
      const p = altPkts[i];
      const arc: [number, number][] = [[-820, 40], [-300, 120], [240, 120], [760, 40]];
      yield* all(
        p.opacity(1, 0.15),
        p.position.x(arc[1][0], 0.55, easeInOutCubic),
        p.position.y(arc[1][1], 0.55, easeInOutCubic),
      );
      t += 0.7;
      yield* all(
        p.position.x(arc[3][0], 0.8, easeInOutCubic),
        p.position.y(arc[3][1], 0.8, easeInOutCubic),
        cameraTravel(stage(), "track-right", 0.8),
      );
      t += 0.8;
      yield* all(p.opacity(0, 0.2), rows9[i].chip.opacity(1, 0.25, easeOutCubic));
      t += 0.45;
    }
    let idle = budget - t;
    if (idle > 0.4) {
      yield* waitFor(Math.min(idle - 0.2, 1.2));
      t += Math.min(idle - 0.2, 1.2);
    }
  })(), w9());

  // ---------------- shot 10: three injection contexts ------------------------
  const w10 = createRef<Node>();
  const ctxCode = createRef<CodeEditor>();
  const ctxTags: Node[] = [];
  const needChips: Node[] = [];

  stage().add(
    <Node ref={w10} opacity={0}>
      <Node y={-400}>
        <Chip text={`${FA.sitemap}  INJECTION CONTEXT — WHERE INPUT LANDS DECIDES WHAT'S DANGEROUS`} color={C.mint} size={20} />
      </Node>
      <CodeEditor ref={ctxCode} x={-160} y={-20} w={1100} h={520} title="THREE CONTEXTS, ONE INPUT" accent={C.mintSoft} fs={25} />
    </Node>,
  );

  ctxCode().setLines([
    [htmlTag("<div>"), htmlDanger("USER_INPUT"), htmlTag("</div>")],
    [htmlKey(""),
    ],
    [htmlTag("<input "), htmlAttr("type=\"text\" "), htmlAttr("value=\""), htmlDanger("USER_INPUT"), htmlAttr("\">")],
    [htmlKey(""),
    ],
    [htmlTag("<script>"), htmlKey("const username = "), htmlDanger("'"), htmlAttr("USER_INPUT"), htmlDanger("';"), htmlTag("</script>")],
  ]);

  // per-context labels, built imperatively beside each blueprint row
  const ctxMeta: [string, string, string][] = [
    ["1 · HTML BODY", "needs angle brackets < >", C.coral],
    ["2 · ATTRIBUTE", "needs a quote \" to escape", C.gold],
    ["3 · JS STRING", "needs ' and ; to break out", C.gold],
  ];
  for (let i = 0; i < 3; i++) {
    const [name, need, color] = ctxMeta[i];
    const rowY = -194 + i * 94;
    const tagRow = new Node({ x: -880, y: rowY, opacity: 0 });
    tagRow.add(<Tag text={name} color={color} />);
    w10().add(tagRow);
    ctxTags.push(tagRow);
    const needChip = new Node({ x: 540, y: rowY, opacity: 0 });
    needChip.add(<Chip text={need} color={color} size={19} />);
    w10().add(needChip);
    needChips.push(needChip);
  }

  yield* shot("10", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["10"] - 0.6;

    yield* w10().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* ctxCode().revealLines(1.4);
    t += 1.4;
    for (let i = 0; i < 3; i++) {
      yield* all(
        ctxTags[i].opacity(1, 0.3, easeOutCubic),
        needChips[i].opacity(1, 0.3, easeOutCubic),
        cameraTravel(stage(), i === 0 ? "push" : i === 1 ? "tilt-left" : "tilt-right", 0.7),
      );
      t += 1.0;
      // the dangerous characters stamp themselves
      yield* needChips[i].scale(1.1, 0.2, easeOutBack);
      yield* needChips[i].scale(1, 0.2, easeOutCubic);
      t += 0.4;
    }
    yield* cameraTravel(stage(), "pull", 0.7);
    t += 0.7;
    let idle = budget - t;
    if (idle > 0.4) {
      yield* waitFor(idle - 0.2);
    }
  })(), w10());

  // ---------------- shot 11: QUIZ #2 (7s countdown) --------------------------
  const w11 = createRef<Node>();
  const quiz2 = createRef<QuizCard>();
  const timer2 = createRef<TimerRing>();
  const attrCode = createRef<CodeEditor>();
  const stripStamp = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <CodeEditor ref={attrCode} x={0} y={-300} w={1100} h={150} title="LIVE TEST — YOUR INPUT LANDS HERE" accent={C.gold} fs={30} />
      <Node ref={stripStamp} x={0} y={-160} opacity={0}>
        <Rect width={760} height={62} fill={C.panel} stroke={C.coral} lineWidth={3} layout alignItems="center" justifyContent="center" gap={12}>
          <Txt text={FA.ban} fill={C.coral} fontFamily={MONO} fontSize={22} />
          <Txt text="SERVER STRIPS ALL < AND > CHARACTERS" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} />
        </Rect>
      </Node>
      <QuizCard
        ref={quiz2}
        n="2"
        y={40}
        question="Angle brackets are stripped, yet your input still lands inside this value attribute. How do you force JavaScript to execute automatically when the page loads?"
      />
      <TimerRing ref={timer2} x={790} y={-330} seconds={7} opacity={0} />
    </Node>,
  );

  attrCode().setLines([
    [htmlTag("<input "), htmlAttr("type=\"text\" "), htmlAttr("value=\""), htmlDanger("USER_INPUT"), htmlAttr("\">")],
  ]);

  yield* shot("11", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["11"] - 0.6;

    yield* w11().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* all(attrCode().box().opacity(1, 0.3), attrCode().revealLines(0.8));
    t += 1.2;
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    // the heavy stamp slams down
    yield* all(stripStamp().opacity(1, 0.18, easeOutCubic), stripStamp().scale(1.5, 0.18, easeOutCubic), stripStamp().rotation(-3, 0.18));
    t += 0.18;
    yield* all(stripStamp().scale(1, 0.22, easeOutBack), stripStamp().rotation(0, 0.22));
    t += 0.22;
    yield* all(quiz2().chip().scale(1.08, 0.35, easeOutBack), quiz2().chip().scale(1, 0.2, easeOutCubic));
    t += 0.55;
    yield* all(timer2().opacity(1, 0.35, easeOutCubic), timer2().scale(1.15, 0.35, easeOutCubic));
    t += 0.35;
    yield* timer2().scale(1, 0.25);
    t += 0.25;
    yield* waitFor(Math.max(0.02, QT["11"] - t));
    t = QT["11"];
    yield* timer2().run(7);
    t += 7;
    yield* all(timer2().scale(1.12, 0.1), timer2().scale(1, 0.1));
    t += 0.2;
  })(), w11());

  // ---------------- shot 12: answer — autofocus / onfocus --------------------
  const w12 = createRef<Node>();
  const breakCode = createRef<CodeEditor>();
  const payloadIn = createRef<Node>();
  const inputBox = createRef<Node>();
  const focusRing = createRef<Rect>();
  const alert12 = createRef<AlertBox>();
  const noAngle = createRef<Node>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <CodeEditor ref={breakCode} x={0} y={-280} w={1300} h={160} title="ATTRIBUTE BREAKOUT — NO ANGLE BRACKETS" accent={C.coral} fs={26} />
      <Node ref={payloadIn} x={0} y={-130} opacity={0}>
        <Packet label={`" autofocus onfocus="alert(document.domain)`} color={C.coral} w={900} />
      </Node>
      {/* rendered input with a focus ring */}
      <Node ref={inputBox} x={-260} y={60}>
        <Rect width={560} height={86} fill={C.canvas} stroke={C.rule} lineWidth={2.5} layout alignItems="center" paddingLeft={18}>
          <Txt text={FA.pen} fill={C.dim} fontFamily={MONO} fontSize={22} />
          <Txt text="rendered <input> — autofocus" fill={C.silver} fontFamily={MONO} fontSize={20} />
        </Rect>
        <Rect
          ref={focusRing}
          width={600}
          height={120}
          stroke={C.coral}
          lineWidth={4}
          lineDash={[16, 12]}
          opacity={0}
        />
      </Node>
      <AlertBox ref={alert12} x={430} y={60} w={560} origin="app.example.com" message="alert(document.domain)" opacity={0} />
      <Node ref={noAngle} x={0} y={250} opacity={0}>
        <Chip text={`${FA.circleCheck}  ZERO ANGLE BRACKETS CROSSED THE WIRE`} color={C.safe} size={21} />
      </Node>
    </Node>,
  );

  breakCode().setLines([
    [
      htmlTag("<input "),
      htmlAttr("type=\"text\" "),
      htmlAttr("value=\""),
      htmlDanger("USER_INPUT"),
      htmlAttr("\">"),
    ],
  ]);

  yield* shot("12", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["12"] - 0.6;

    yield* w12().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* breakCode().revealLines(0.8);
    t += 0.8;
    // the payload slides into place between the quotes
    yield* payloadIn().opacity(1, 0.25, easeOutCubic);
    t += 0.25;
    yield* all(
      payloadIn().position.y(-195, 0.8, easeInOutCubic),
      payloadIn().scale(0.82, 0.8, easeInOutCubic),
      cameraTravel(stage(), "push", 0.8),
    );
    t += 0.8;
    // rewrite the line: value="" autofocus onfocus="alert(document.domain)"
    breakCode().setSpan(0, 3, ``, C.coral);
    breakCode().setSpan(0, 4, `" autofocus onfocus="alert(document.domain)">`, C.coral);
    yield* waitFor(0.4);
    t += 0.4;
    yield* payloadIn().opacity(0, 0.25);
    t += 0.25;
    yield* cameraTravel(stage(), "pull", 0.6);
    t += 0.6;
    // autofocus places the cursor — the focus ring snaps on and fires
    yield* all(focusRing().opacity(1, 0.3, easeOutCubic), focusRing().scale(1.08, 0.3, easeOutBack));
    t += 0.3;
    yield* focusRing().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* all(alert12().opacity(1, 0.3, easeOutCubic), alert12().scale(1.08, 0.3, easeOutBack));
    t += 0.55;
    yield* alert12().scale(1, 0.2, easeOutCubic);
    t += 0.2;
    yield* noAngle().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    let idle = budget - t;
    while (idle > 0.9) {
      yield* all(focusRing().rotation(4, 0.4, easeInOutCubic));
      yield* all(focusRing().rotation(-4, 0.4, easeInOutCubic));
      idle -= 0.8;
    }
    focusRing().rotation(0);
  })(), w12());
});
