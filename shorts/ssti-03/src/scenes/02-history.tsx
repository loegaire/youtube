// Scene 02 — WHY TEMPLATE ENGINES EXIST. PHP-spaghetti "before" panel with a
// line-by-line highlight sweep, then the "after": app hands data → template,
// engine timeline, the designer/engineer split.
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
  Backdrop,
  CaptionRail,
  C,
  Chip,
  CodeEditor,
  FA,
  MONO,
  cameraTravel,
  type Span,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "3": 28.5, "4": 35.86666666666667 };

const CAPS: Record<string, string> = {
  "3": "Early web pages were built by printing HTML straight out of the application code. A line of database logic, a line of HTML, another line of logic, over and over in the same file. Change the wording on a button and you're editing a file full of queries and business rules. That's the problem template engines were built to solve: separate what the page looks like from what the server computes.",
  "4": "Smarty did this for PHP starting in 2000. Then came Twig, FreeMarker, Velocity for Java, Jinja2 for Python, Handlebars for JavaScript. The idea is always the same — the application hands the template some data, the template has its own small language for inserting that data, looping over lists, and showing conditions, and it produces the final page. Designers edit templates, engineers edit code. That split is the whole point.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="WHY TEMPLATE ENGINES EXIST" index="02" />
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

  // ---------------- shot 3: before — HTML printed from code ------------------
  const w3 = createRef<Node>();
  const before = createRef<CodeEditor>();
  const pain = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <CodeEditor
        ref={before}
        x={-240}
        y={-60}
        w={1000}
        h={520}
        title="index.php — page + logic in one file"
        accent={C.coral}
        fs={24}
      />
      <Node ref={pain} x={600} y={-190} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  one file = markup + queries + rules`} color={C.coral} size={18} />
      </Node>
    </Node>,
  );

  before().setLines([
    [{ t: "<?php", c: C.dim }],
    [{ t: "  $rows = ", c: C.silver }, { t: "mysql_query", c: C.amber }, { t: "(", c: C.silver }, { t: "\"SELECT * FROM items\"", c: C.mintSoft }, { t: ");", c: C.silver }],
    [{ t: "  while ($row = mysql_fetch_assoc($rows)) {", c: C.silver }],
    [{ t: "?>", c: C.dim }],
    [{ t: "  <tr><td><?= $row['name'] ?></td>", c: C.mintSoft }],
    [{ t: "      <td><?= $row['price'] ?></td></tr>", c: C.mintSoft }],
    [{ t: "  <button>", c: C.mintSoft }, { t: "Buy now", c: C.coral }, { t: "</button>", c: C.mintSoft }],
    [{ t: "<?php } ?>", c: C.dim }],
    [{ t: "  log_visit(", c: C.silver }, { t: "$user_id", c: C.amber }, { t: ");", c: C.silver }],
  ]);

  // highlight bars over one line at a time (logic vs markup alternating)
  const hiLogic = before().highlight(1, 2, 46, C.amber);
  const hiMarkup = before().highlight(4, 0, 44, C.mintSoft);
  const hiMarkup2 = before().highlight(6, 0, 40, C.mintSoft);
  hiLogic.opacity(0);
  hiMarkup.opacity(0);
  hiMarkup2.opacity(0);

  yield* shot("3", (function* (): ThreadGenerator {
    const budget = D["3"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w3().opacity(1, 0.5, easeOutCubic);
    yield* before().revealLines(2.2);
    // highlight sweeps: logic line / markup line alternating, looping until the
    // narration reaches "change the wording on a button" (~78% of the budget)
    const bars: [Rect, "tilt-left" | "tilt-right"][] = [
      [hiLogic, "tilt-left"],
      [hiMarkup, "tilt-right"],
      [hiMarkup2, "tilt-left"],
      [hiLogic, "tilt-right"],
    ];
    let bi = 0;
    while (T() < budget * 0.62) {
      const [bar, move] = bars[bi % bars.length];
      const dur = Math.min(2.2, budget * 0.72 - T());
      if (dur < 0.6) break;
      yield* all(bar.opacity(1, 0.25), cameraTravel(stage(), move, 0.4));
      yield* waitFor(dur);
      yield* bar.opacity(0, 0.2);
      bi += 1;
    }
    yield* cameraTravel(stage(), "pull", 0.6);
    yield* pain().opacity(1, 0.35, easeOutBack);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w3());

  // ---------------- shot 4: after — app hands data to a template --------------
  const w4 = createRef<Node>();
  const appEd = createRef<CodeEditor>();
  const tplEd = createRef<CodeEditor>();
  const handoff = createRef<Line>();
  const engines = createRef<Node>();
  const split = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <CodeEditor
        ref={appEd}
        x={-520}
        y={-160}
        w={640}
        h={270}
        title="app.py — the application"
        accent={C.mint}
        fs={21}
      />
      <CodeEditor
        ref={tplEd}
        x={520}
        y={-160}
        w={640}
        h={270}
        title="announce.html — the template"
        accent={C.mintSoft}
        fs={21}
      />
      <Line
        ref={handoff}
        points={[[-190, -160], [190, -160]]}
        stroke={C.amber}
        lineWidth={4.5}
        endArrow
        arrowSize={16}
      />
      <Chip text="hands the template a data object" color={C.amber} size={17} y={-90} opacity={0} />
      <Node ref={engines} y={120}>
        <Txt text="TEMPLATE ENGINES" fill={C.muted} fontFamily={MONO} fontSize={17} fontWeight={800} letterSpacing={4} y={-52} opacity={0} />
      </Node>
      <Node ref={split} y={268} opacity={0}>
        <Chip text={`${FA.pen}  designers edit templates`} color={C.mint} size={19} x={-350} />
        <Chip text={`${FA.code}  engineers edit code`} color={C.amber} size={19} x={350} />
      </Node>
    </Node>,
  );

  handoff().end(0);
  appEd().setLines([
    [{ t: "data = {", c: C.silver }, { t: " \"user\": name }", c: C.amber }],
    [{ t: "return render(", c: C.silver }],
    [{ t: "  ", c: C.silver }, { t: "\"announce.html\"", c: C.mintSoft }, { t: ", data)", c: C.amber }],
  ]);
  tplEd().setLines([
    [{ t: "<h1>Announcement</h1>", c: C.mintSoft }],
    [{ t: "<p>Hello, ", c: C.mintSoft }, { t: "{{ user }}", c: C.coral }, { t: "</p>", c: C.mintSoft }],
    [{ t: "{% for item in items %} … {% endfor %}", c: C.mintSoft }],
  ]);

  // engine timeline chips, built imperatively (left → right by year)
  const engineChips: [string, string][] = [
    ["SMARTY · 2000 · PHP", C.mintSoft],
    ["TWIG · PHP", C.mintSoft],
    ["FREEMARKER · JAVA", C.mintSoft],
    ["VELOCITY · JAVA", C.mintSoft],
    ["JINJA2 · PYTHON", C.coral],
    ["HANDLEBARS · JS", C.mintSoft],
  ];
  const engineNodes: Node[] = [];
  const eXs = [-640, -390, -140, 110, 390, 650];
  for (let i = 0; i < engineChips.length; i++) {
    const n = new Node({ x: eXs[i], y: 0, opacity: 0 });
    n.add(<Chip text={engineChips[i][0]} color={engineChips[i][1]} size={17} />);
    engines().add(n);
    engineNodes.push(n);
  }

  yield* shot("4", (function* (): ThreadGenerator {
    const budget = D["4"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w4().opacity(1, 0.5, easeOutCubic);
    yield* all(appEd().revealLines(1.4), tplEd().revealLines(1.4));
    // the arrow draws and stays
    yield* handoff().end(1, 0.8, easeInOutCubic);
    yield* (w4().children()[3] as Rect).opacity(1, 0.3, easeOutBack);
    // engine timeline: header early, one chip per narration beat (~4-70% budget)
    yield* (engines().children()[0] as Txt).opacity(1, 0.3);
    const marks = [0.12, 0.22, 0.32, 0.42, 0.53, 0.63];
    for (let i = 0; i < engineNodes.length; i++) {
      const wait = budget * marks[i] - T();
      if (wait > 0.02) {
        yield* waitFor(wait);
      }
      yield* engineNodes[i].opacity(1, 0.28, easeOutBack);
    }
    yield* cameraTravel(stage(), "push", 0.8);
    const splitWait = budget * 0.88 - T();
    if (splitWait > 0.02) {
      yield* waitFor(splitWait);
    }
    yield* split().opacity(1, 0.4, easeOutBack);
    yield* cameraTravel(stage(), "pull", 0.6);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w4());
});
