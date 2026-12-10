// Scene 03 — HOW A TEMPLATE ENGINE ACTUALLY WORKS. Five-stage pipeline left to
// right: source → parser → compiled code → run with data → HTML out. Compiled
// code gets the engine-language label; then the "mini language" zoom and the
// attacker writing into the template source.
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
  MONO,
  StageBox,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "5": 29.3, "6": 27.1 };

const CAPS: Record<string, string> = {
  "5": "Here's the part most explanations skip. A template isn't just a string with blanks to fill in. The engine parses the template text and compiles it down to real, executable code in whatever language the engine itself is written in — Python for Jinja2, PHP for Twig and Smarty, Java for FreeMarker and Velocity. Then it runs that generated code with your variables plugged in.",
  "6": "So when a template says show the user's name, what actually executes is a small program that fetches that variable and writes it to the output. The engine is a mini programming language sitting inside your application. And a mini programming language that runs real expressions is exactly where things go wrong, if an attacker gets to write part of that template instead of just filling in a blank.",
};

const STAGES: [string, string, string][] = [
  ["1", "TEMPLATE", "source text"],
  ["2", "PARSER", "reads the syntax"],
  ["3", "COMPILED CODE", "executable"],
  ["4", "RUNS", "with your data"],
  ["5", "HTML OUTPUT", "the page"],
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="HOW A TEMPLATE ENGINE WORKS" index="03" />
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
        const fades: ThreadGenerator[] = [];
        if (CAPS[id]) fades.push(cap.opacity(1, 0.3));
        for (const w of lastWorlds) {
          if (w !== world) fades.push(w.opacity(0, 0.4));
        }
        lastWorlds = world ? [world] : [];
        if (fades.length) yield* all(...fades);
        yield* body;
        const spent = clock();
        const remain = d - 0.3 - spent;
        if (remain < -0.05) console.warn(`shot ${id} overrun ${(-remain).toFixed(2)}s`);
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // ---------------- shots 5-6: the five-stage pipeline ------------------------
  const w5 = createRef<Node>();
  const stages = createRef<Node>();
  const langLabel = createRef<Node>();
  const connectors = createRef<Node>();
  const compiled = createRef<CodeEditor>();
  const mini = createRef<Node>();
  const attacker = createRef<Node>();

  const stageXs = [-680, -340, 0, 340, 680];
  const stageNodes: StageBox[] = [];

  stage().add(
    <Node ref={w5} opacity={0}>
      <Node ref={stages}>
        {STAGES.map(([n, title, sub], i) => (
          <StageBox
            key={String(i)}
            n={n}
            title={title}
            sub={sub}
            w={300}
            h={140}
            x={stageXs[i]}
            y={-220}
            color={C.mint}
          />
        ))}
      </Node>
      <Node ref={connectors} y={-220} opacity={0}>
        <Line points={[[-530, 0], [-490, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={13} />
        <Line points={[[-190, 0], [-150, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={13} />
        <Line points={[[150, 0], [190, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={13} />
        <Line points={[[490, 0], [530, 0]]} stroke={C.mint} lineWidth={4} endArrow arrowSize={13} />
      </Node>
      <Node ref={langLabel} y={-100} opacity={0}>
        <Chip text="compiled to:  Python · PHP · Java" color={C.amber} size={18} />
      </Node>
      <CodeEditor
        ref={compiled}
        x={-520}
        y={100}
        w={880}
        h={250}
        title="compiled template (Jinja2 → Python)"
        accent={C.mintSoft}
        fs={20}
      />
      <Node ref={mini} x={620} y={30} opacity={0}>
        <Chip text={`${FA.gear}  a mini programming language`} color={C.mint} size={19} />
      </Node>
      <Node ref={attacker} x={0} y={-60} opacity={0}>
        <Chip text={`${FA.userSecret}  attacker writes part of the template`} color={C.coral} size={22} fill={C.canvas} />
      </Node>
    </Node>,
  );

  // stage 0 ref trick: collect the real boxes imperatively (refs in .map are null)
  const boxes = stages().children() as StageBox[];
  for (const b of boxes) b.opacity(0);
  const arrowLines = connectors().children() as Line[];

  compiled().setLines([
    [{ t: "def render_announce(", c: C.mintSoft }, { t: "user", c: C.amber }, { t: "):", c: C.mintSoft }],
    [{ t: "  buf.write(", c: C.silver }, { t: "\"<p>Hello, \"", c: C.mintSoft }],
    [{ t: "  buf.write(", c: C.silver }, { t: "str(user)", c: C.amber }, { t: ")", c: C.silver }],
    [{ t: "  buf.write(", c: C.silver }, { t: "\"</p>\"", c: C.mintSoft }, { t: ")", c: C.silver }],
  ]);

  yield* shot("5", (function* (): ThreadGenerator {
    const budget = D["5"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w5().opacity(1, 0.4, easeOutCubic);
    // stages land on budget fractions so the pipeline fills the narration:
    // 1/2/3 as the engine's flow is described, 4-5 as "runs with your data"
    const stageMarks = [0.06, 0.2, 0.34];
    for (let i = 0; i < 3; i++) {
      const wait = budget * stageMarks[i] - T();
      if (wait > 0.02) {
        yield* waitFor(wait);
      }
      if (i > 0) {
        yield* all(
          boxes[i].opacity(1, 0.35, easeOutBack),
          arrowLines[i - 1].end(1, 0.3, easeInOutCubic),
          cameraTravel(stage(), "track-right", 0.4),
        );
      } else {
        yield* all(boxes[i].opacity(1, 0.35, easeOutBack), cameraTravel(stage(), "track-right", 0.4));
      }
      if (i > 0) boxes[i - 1].dim();
    }
    // compiled-code label + the generated code itself (~46-60% budget)
    const labelWait = budget * 0.46 - T();
    if (labelWait > 0.02) {
      yield* waitFor(labelWait);
    }
    yield* langLabel().opacity(1, 0.35, easeOutBack);
    boxes[2].brighten(C.amber);
    yield* all(compiled().revealLines(2.0), cameraTravel(stage(), "drop", 0.8));
    // stages 4-5 (~66% / ~78% budget)
    boxes[2].dim();
    yield* connectors().opacity(1, 0.25);
    const lateMarks = [0.66, 0.78];
    for (let k = 0; k < 2; k++) {
      const i = 3 + k;
      const wait = budget * lateMarks[k] - T();
      if (wait > 0.02) {
        yield* waitFor(wait);
      }
      yield* all(
        boxes[i].opacity(1, 0.35, easeOutBack),
        arrowLines[i - 1].end(1, 0.3, easeInOutCubic),
      );
      if (i > 3) boxes[i - 1].dim();
    }
    yield* cameraTravel(stage(), "pull", 0.7);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w5());

  yield* shot("6", (function* (): ThreadGenerator {
    const budget = D["6"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w5().opacity(1, 0.4, easeOutCubic);
    // "what actually executes is a small program" — zoom the compiled code
    yield* all(
      compiled().scale(1.12, 0.8, easeInOutCubic),
      compiled().position.x(120, 0.8, easeInOutCubic),
      cameraTravel(stage(), "push", 0.8),
    );
    yield* mini().opacity(1, 0.4, easeOutBack);
    const holdWait = budget * 0.55 - T()
    if (holdWait > 0.02) {
      yield* waitFor(holdWait);
    }
    yield* waitFor(Math.max(0.2, budget * 0.34 - T()));
    // the attacker writes into stage 1 — everything else falls back
    yield* all(
      compiled().opacity(0.25, 0.5),
      mini().opacity(0.3, 0.5),
      cameraTravel(stage(), "pull", 0.6),
    );
    boxes[0].brighten(C.coral);
    yield* all(
      boxes[0].scale(1.1, 0.5, easeOutBack),
      attacker().opacity(1, 0.5, easeOutBack),
      cameraTravel(stage(), "push", 0.6),
    );
    yield* boxes[0].scale(1, 0.2, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w5());
});
