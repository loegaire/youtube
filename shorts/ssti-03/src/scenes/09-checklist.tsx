// Scene 09 — VERIFICATION CHECKLIST. Four items tick in with the narration,
// prior items stay visible and ticked, nothing scrolls off.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Node, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { Backdrop, CaptionRail, ChecklistRow, cameraTravel } from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "26": 29.333333333333332, "27": 18.666666666666668 };

const CAPS: Record<string, string> = {
  "26": "So what do you actually verify, every time, in an SSTI challenge or a real assessment? One: confirm execution, not just reflection — a math payload proves code is running, not just that your string shows up unescaped. Two: identify the exact engine, and its version, before you pick a payload, since a chain like globals doesn't exist the same way in every engine.",
  "27": "Three: check if there's a sandbox or a filter in front of it, and work out what it blocks by testing one character class at a time. Four: once you get execution, confirm it quietly — read a harmless file first, don't blow up the server.",
};

const ITEMS: [string, string][] = [
  ["Confirm execution, not just reflection", "a math payload ({{7*7}} → 49) proves code runs"],
  ["Identify the exact engine + version", "globals chains don't exist the same way in every engine"],
  ["Map the sandbox / filter, class by class", "test one character class at a time"],
  ["Confirm execution quietly", "read a harmless file first — don't blow up the server"],
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="VERIFY EVERY TIME" index="09" />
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

  // ---------------- shots 26-27: the checklist --------------------------------
  const w26 = createRef<Node>();
  const rows = createRef<Node>();

  stage().add(
    <Node ref={w26} opacity={0}>
      <Node ref={rows}>
        {ITEMS.map(([title, sub], i) => (
          <ChecklistRow
            key={String(i)}
            n={String(i + 1)}
            title={title}
            sub={sub}
            w={1500}
            x={0}
            y={-330 + i * 128}
            opacity={0}
          />
        ))}
      </Node>
    </Node>,
  );

  const rowNodes = rows().children() as ChecklistRow[];

  yield* shot("26", (function* (): ThreadGenerator {
    const budget = D["26"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    yield* w26().opacity(1, 0.4, easeOutCubic);
    // items 1-2 appear and tick with their dialogue lines
    for (let i = 0; i < 2; i++) {
      yield* all(
        rowNodes[i].opacity(1, 0.35, easeOutCubic),
        rowNodes[i].position.y(rowNodes[i].position.y() - 16, 0.35, easeOutCubic),
        cameraTravel(stage(), i === 0 ? "push" : "tilt-right", 0.5),
      );
      yield* waitFor(Math.max(0.3, budget * (i === 0 ? 0.22 : 0.42) - T()));
      yield* rowNodes[i].checkOff(0.45);
    }
    yield* cameraTravel(stage(), "pull", 0.5);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w26());

  yield* shot("27", (function* (): ThreadGenerator {
    const budget = D["27"] - 1.0;
    // body-relative elapsed time, straight from the shot clock
    const T = () => clock() - 0.3;
    // items 3-4 tick; prior items stay visible and ticked
    for (let i = 2; i < 4; i++) {
      yield* all(
        rowNodes[i].opacity(1, 0.35, easeOutCubic),
        rowNodes[i].position.y(rowNodes[i].position.y() - 16, 0.35, easeOutCubic),
        cameraTravel(stage(), i === 2 ? "tilt-left" : "push", 0.5),
      );
      yield* waitFor(Math.max(0.3, budget * (i === 2 ? 0.45 : 0.8) - T()));
      yield* rowNodes[i].checkOff(0.45);
    }
    yield* cameraTravel(stage(), "pull", 0.6);
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w26());
});
