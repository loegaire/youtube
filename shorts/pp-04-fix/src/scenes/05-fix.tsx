// Short re-stage (1080x1920, template v2): authored FOR vertical from this
// project's own narration, not cropped from the 1920 master scene.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { C, CaptionRail, MONO, ShotRunner } from "../components";

const D: Record<string, number> = { "0": 91.967 };

const CAPS: Record<string, string> = {
  "0": "Fixing prototype pollution hardens both data structures and merge boundaries. First, build key-value dictionaries with Object.create(null) or use a Map. Object.create(null) has no prototype link at all, severing The Lookup Chain before Object.prototype. Second, harden merges: check own keys with Object.hasOwn, block __proto__, constructor, and prototype at every depth, and keep libraries like Lodash patched. Third, validate inputs against strict JSON schemas with additionalProperties false, and always set explicit value fields in Object.defineProperty. Second check. A developer guards a recursive merge with if key equals __proto__ continue, while still merging untrusted JSON into a standard object without schema checks or frozen prototypes. Is the merge safe now? The answer is option two. Blocking __proto__ closes only one door. Input carrying constructor and prototype walks target.constructor.prototype right onto Object.prototype.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "NO PROTOTYPE\nTO WALK", detail: "Object.create(null)  \u00b7  new Map()", color: C.mint, share: 0.15 },
  { head: "HARDEN THE MERGE", detail: "hasOwn + blocked keys at every depth", color: C.amber, share: 0.15 },
  { head: "VALIDATE THE SHAPE", detail: "additionalProperties: false", color: C.ink, share: 0.14 },
  { head: "SET EXPLICIT\nvalue: FIELDS", detail: "never let defineProperty read the chain", color: C.ink, share: 0.14 },
  { head: "FREEZE THE\nMASTER BOOK", detail: "Object.freeze(Object.prototype)", color: C.mint, share: 0.14 },
  { head: "BLOCKING ONE KEY\nIS NOT ENOUGH", detail: "constructor.prototype walks the same path", color: C.coral, share: 0.28 },
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(210).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(860).textWrap(true).fontSize(32).lineHeight(40);
  cap.y(760);
  cap.set = (text: string) => {
    const n = text.trim().length;
    railTxt.fontSize(n > 84 ? 30 : 34);
    railTxt.lineHeight(n > 84 ? 38 : 42);
    railTxt.text(text.replace(/\s+/g, " ").trim());
  };

  const head = createRef<Txt>();
  const detail = createRef<Txt>();
  const rule = createRef<Rect>();
  const index = createRef<Txt>();
  const card = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node y={-820}>
        <Txt text="THE FIX" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
      </Node>
      <Node ref={card} y={-200} opacity={0}>
        <Txt
          ref={head}
          y={-90}
          width={900}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={62}
          lineHeight={74}
          fontWeight={800}
          textAlign="center"
        />
        <Rect ref={rule} y={96} width={260} height={8} fill={C.mint} />
        <Txt
          ref={detail}
          y={186}
          width={880}
          fill={C.muted}
          fontFamily={MONO}
          fontSize={34}
          lineHeight={44}
          textAlign="center"
        />
      </Node>
      <Node y={-560}>
        <Txt ref={index} text="" fill={C.dim} fontFamily={MONO} fontSize={28} letterSpacing={4} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const budget = D["0"] - 1.0;
      const T = () => clock() - 0.3;
      const marks: number[] = [];
      let acc = 0;
      for (const b of BEATS) {
        marks.push(acc * budget);
        acc += b.share;
      }

      for (let i = 0; i < BEATS.length; i++) {
        yield* waitFor(Math.max(0, marks[i] - T()));
        const beat = BEATS[i];
        head().text(beat.head);
        head().fill(beat.color);
        detail().text(beat.detail);
        rule().fill(beat.color);
        index().text(`${String(i + 1).padStart(2, "0")} / 0${BEATS.length}`);
        yield* card().opacity(1, 0.26, easeOutCubic);
        const next = i + 1 < marks.length ? marks[i + 1] : budget;
        yield* waitFor(Math.max(0.12, next - 0.14 - T()));
        if (i + 1 < BEATS.length) yield* card().opacity(0, 0.2, easeOutCubic);
      }

      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    card(),
  );
});
