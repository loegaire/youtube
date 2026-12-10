// Scene 05 — HOW THEY GET BROKEN: OBJECT TRAVERSAL. Dark terminal-style build:
// '' → __class__ → __mro__ → object → __subclasses__() → RCE verdict.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
  SubclassList,
  VerdictBadge,
  cameraTravel,
  type Span,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 27.266666666666666, "1": 19.3, "2": 11.766666666666667 };

const CAPS: Record<string, string> = {
  "0": "If the engine lets you reach outside its sandbox, this is usually how. Take Jinja2. Every Python object has a class attribute that points to its type. An empty string's class is the string type. From a type you can reach its method resolution order \u2014 the full chain of classes it inherits from. Somewhere in that chain sits the base object class.",
  "1": "And every class ever defined inherits from it, which means you can ask that base class for its subclasses and get a list of basically every class loaded in the running program. Scroll through that list far enough and you'll find things like subprocess launchers or file handlers.",
  "2": "Pick the right one, call it with a command, and you're no longer formatting text. You're executing code on the server, with whatever permissions that server process has.",
};

const ROW_H = 64;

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
          <Backdrop tag="HOW THE SANDBOX IS ESCAPED" index="05" />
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

  // ---------------- shots 11-13: the chain ------------------------------------
  const w11 = createRef<Node>();
  const chain = createRef<Node>();
  const subclasses = createRef<SubclassList>();
  const verdict = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      {/* chain stack: rows top→bottom in chain order, labels in a right column */}
      <Node ref={chain} x={-350} y={-220} />
      <SubclassList ref={subclasses} x={0} y={150} w={1240} h={380} opacity={0} />
      <Node ref={verdict} y={-20} opacity={0}>
        <VerdictBadge text="RCE" color={C.coral} sub="code execution on the server" w={620} y={-60} />
        <Chip text="with the server process's permissions" color={C.amber} size={20} y={110} />
      </Node>
    </Node>,
  );

  // chain rows: expression spans + fixed-column label, built imperatively
  const ROWS: [Span[], string, string][] = [
    [[{ t: "''", c: C.code }], "an empty string", C.muted],
    [[{ t: "''", c: C.code }, { t: ".__class__", c: C.coral }], "→ its type", C.muted],
    [[{ t: "''", c: C.code }, { t: ".__class__", c: C.coral }, { t: ".__mro__", c: C.coral }], "→ its inheritance chain", C.muted],
    [[{ t: "''", c: C.code }, { t: ".__class__", c: C.coral }, { t: ".__mro__[1]", c: C.amber }], "→ the base object class", C.amber],
    [[{ t: "''", c: C.code }, { t: ".__class__", c: C.coral }, { t: ".__mro__[1]", c: C.amber }, { t: ".__subclasses__()", c: C.coral }], "→ every loaded class", C.coral],
  ];
  const rowNodes: Node[] = [];
  const labelNodes: Node[] = [];
  for (let i = 0; i < ROWS.length; i++) {
    const [expr, label, lcolor] = ROWS[i];
    const row = new Node({ x: 0, y: i * ROW_H, opacity: 0 });
    let cursor = 0;
    for (const span of expr) {
      const t = new Txt({
        text: span.t,
        fill: span.c,
        fontFamily: MONO,
        fontSize: 30,
        fontWeight: 700,
        x: cursor,
        offsetX: -1,
      });
      row.add(t);
      cursor += span.t.length * 30 * 0.604;
    }
    chain().add(row);
    rowNodes.push(row);
    const lab = new Node({ x: 970, y: i * ROW_H, opacity: 0 });
    lab.add(<Chip text={label} color={lcolor} size={17} />);
    chain().add(lab);
    labelNodes.push(lab);
  }

  // subclass list rows (real classes from a Jinja2 sink list)
  const subRows: [Span[], string][] = [
    [[{ t: "[3] ", c: C.dim }, { t: "_frozen_importlib.BuiltinImporter", c: C.muted }], ""],
    [[{ t: "[4] ", c: C.dim }, { t: "zipimport.zipimporter", c: C.muted }], ""],
    [[{ t: "[12] ", c: C.dim }, { t: "codecs.IncrementalEncoder", c: C.muted }], ""],
    [[{ t: "[31] ", c: C.dim }, { t: "warnings.catch_warnings", c: C.muted }], ""],
    [[{ t: "[38] ", c: C.dim }, { t: "_sitebuiltins.Quitter", c: C.muted }], ""],
    [[{ t: "[132] ", c: C.dim }, { t: "subprocess.Popen", c: C.coral }], "runs commands"],
    [[{ t: "[173] ", c: C.dim }, { t: "os._wrap_close", c: C.amber }], "wraps os functions"],
    [[{ t: "[201] ", c: C.dim }, { t: "tempfile._TemporaryFileCloser", c: C.muted }], "file handler"],
  ];

  yield* shot("0", (function* (): ThreadGenerator {
    const budget = D["0"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w11().opacity(1, 0.4, easeOutCubic);
    // rows 0-3 type on at budget fractions (one dialogue beat per hop)
    const rowMarks = [0.12, 0.36, 0.6, 0.8];
    for (let i = 0; i < 4; i++) {
      const wait = budget * rowMarks[i] - T();
      if (wait > 0.02) {
        yield* waitFor(wait);
      }
      const row = rowNodes[i];
      const lab = labelNodes[i];
      const spans = row.children() as Txt[];
      for (const sp of spans) sp.opacity(0);
      yield* row.opacity(1, 0.1);
      for (const sp of spans) {
        yield* sp.opacity(1, 0.12);
      }
      yield* lab.opacity(1, 0.2, easeOutBack);
    }
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w11());

  yield* shot("1", (function* (): ThreadGenerator {
    const budget = D["1"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // the whole stack shifts up to make room; old annotations fade with the move
    yield* all(
      chain().position.y(-380, 0.7, easeOutCubic),
      labelNodes[0].opacity(0, 0.4),
      labelNodes[1].opacity(0, 0.4),
      labelNodes[2].opacity(0, 0.4),
      cameraTravel(stage(), "push", 0.7),
    );
    yield* labelNodes[3].opacity(1, 0.2);
    // row 4: the __subclasses__() call types on
    const row4 = rowNodes[4];
    const spans4 = row4.children() as Txt[];
    for (const s of spans4) s.opacity(0);
    yield* row4.opacity(1, 0.1);
    for (const s of spans4) {
      yield* s.opacity(1, 0.12);
    }
    yield* labelNodes[4].opacity(1, 0.2, easeOutBack);
    // the terminal scrolls the subclass list
    yield* subclasses().opacity(1, 0.4, easeOutCubic);
    const listEnd = budget * 0.8;
    const per = Math.max(0.3, (listEnd - T()) / subRows.length);
    for (const [spans, note] of subRows) {
      const row = subclasses().addRow(spans, 19);
      if (note) {
        row.add(new Txt({ text: note, fill: C.muted, fontFamily: MONO, fontSize: 16, x: 400, offsetX: -1 }));
      }
      yield* row.opacity(1, per * 0.6);
      yield* waitFor(per * 0.4);
    }
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w11());

  yield* shot("2", (function* (): ThreadGenerator {
    const budget = D["2"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // Popen row pulses, then the RCE verdict stamps in
    const rows = subclasses().body().children();
    const popen = rows[5];
    yield* all(popen.scale(1.12, 0.3, easeOutBack), cameraTravel(stage(), "push", 0.5));
    yield* popen.scale(1, 0.2, easeOutCubic);
    yield* all(
      subclasses().opacity(0.25, 0.4),
      chain().opacity(0.25, 0.4),
    );
    yield* all(
      verdict().opacity(1, 0.4, easeOutBack),
      verdict().scale(1.1, 0.4, easeOutBack),
      cameraTravel(stage(), "pull", 0.6),
    );
    yield* verdict().scale(1, 0.25, easeOutCubic);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w11());
});
