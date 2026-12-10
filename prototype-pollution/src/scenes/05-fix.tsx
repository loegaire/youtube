// Scene 05 — the fix: prototype-less dictionaries, hardened merges, schema
// validation, explicit descriptors, then freezing the master book.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  C,
  CaptionRail,
  Chip,
  FA,
  LookupChain,
  MONO,
  QuizCard,
  QuizOption,
  ShotRunner,
  TimerRing,
  VerdictBadge,
  pacer,
} from "../components";

const D: Record<string, number> = { "12": 55.3, "13": 36.666666666666664 };

const CAPS: Record<string, string> = {
  "12": "Fixing prototype pollution hardens both data structures and merge boundaries. First, build key-value dictionaries with Object.create(null) or use a Map. Object.create(null) has no prototype link at all, severing The Lookup Chain before Object.prototype. Second, harden merges: check own keys with Object.hasOwn, block __proto__, constructor, and prototype at every depth, and keep libraries like Lodash patched. Third, validate inputs against strict JSON schemas with additionalProperties false, and always set explicit value fields in Object.defineProperty. Finally, add defense in depth by freezing Object.prototype at startup or running Node with --disable-proto=delete.",
  "13": "Second check. A developer guards a recursive merge with if key equals __proto__ continue, while still merging untrusted JSON into a standard object without schema checks or frozen prototypes. Is the merge safe now? Take six seconds. The answer is option two. Blocking __proto__ closes only one door. Input carrying constructor and prototype walks target.constructor.prototype right onto Object.prototype.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="The fix" index="05" series="PROTOTYPE POLLUTION EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);
  const resetCamera = () => {
    stage().position([0, 0]);
    stage().scale(1);
    stage().rotation(0);
  };

  // ===================== shot 12: four hardening moves ====================
  const w12 = createRef<Node>();
  const chain12 = createRef<LookupChain>();
  const dict12 = createRef<Node>();
  const merge12 = createRef<Node>();
  const chips12 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const severTxt12 = createRef<Node>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <LookupChain ref={chain12} y={-330} />
      <Node ref={dict12} x={-450} y={-96} opacity={0}>
        <Rect width={820} height={184} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Txt text="PROTOTYPE-LESS DICTIONARIES" fill={C.mint} fontFamily={MONO} fontSize={17} letterSpacing={2} x={-380} offsetX={-1} y={-68} />
          <Txt text="const dict = Object.create(null);" fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={-380} offsetX={-1} y={-26} />
          <Txt text="const dict = new Map();" fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={-380} offsetX={-1} y={8} />
          <Txt text="no [[Prototype]] link to walk" fill={C.muted} fontFamily={MONO} fontSize={17} x={-380} offsetX={-1} y={52} />
        </Rect>
      </Node>
      <Node ref={merge12} x={450} y={-96} opacity={0}>
        <Rect width={820} height={184} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Txt text="HARDENED MERGE" fill={C.amber} fontFamily={MONO} fontSize={17} letterSpacing={2} x={-380} offsetX={-1} y={-68} />
          <Txt text="if (!Object.hasOwn(src, k)) continue;" fill={C.ink} fontFamily={MONO} fontSize={19} x={-380} offsetX={-1} y={-24} />
          <Txt text="if (BLOCKED.has(k)) continue;  // proto · constructor · prototype" fill={C.coral} fontFamily={MONO} fontSize={15} x={-380} offsetX={-1} y={10} />
          <Txt text="at EVERY depth  ·  Lodash patched" fill={C.muted} fontFamily={MONO} fontSize={17} x={-380} offsetX={-1} y={52} />
        </Rect>
      </Node>
      {[
        ["JSON schema", "additionalProperties: false"],
        ["defineProperty", "explicit value: field"],
        ["defense in depth", "Object.freeze(Object.prototype)"],
      ].map(([k, v], i) => (
        <Node ref={chips12[i]} x={-500 + i * 500} y={150} opacity={0}>
          <Rect width={460} height={96} fill={C.canvas} stroke={C.mint} lineWidth={2}>
            <Txt text={k} fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={800} y={-20} />
            <Txt text={v} fill={C.muted} fontFamily={MONO} fontSize={15} width={420} textAlign="center" y={20} />
          </Rect>
        </Node>
      ))}
      <Node ref={severTxt12} y={282} opacity={0}>
        <Chip text={`${FA.scissors}  no prototype  ->  nothing to pollute`} color={C.mint} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "12",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["12"]);
      const chain = chain12();
      resetCamera();
      yield* w12().opacity(1, 0.45, easeOutCubic);
      for (const b of chain.boxes) b.opacity(0.5);
      yield* p.at(0.06);
      yield* dict12().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.2);
      yield* chain.sever(0.55);
      yield* severTxt12().opacity(1, 0.38, easeOutCubic);
      yield* p.at(0.36);
      yield* merge12().opacity(1, 0.42, easeOutCubic);
      for (let i = 0; i < 3; i++) {
        yield* p.at(0.52 + i * 0.12);
        yield* all(chips12[i]().opacity(1, 0.32, easeOutCubic), chips12[i]().position.y(150, 0.34, easeOutBack));
      }
      yield* p.end();
    })(),
    w12(),
  );

  // ===================== shot 13: QUIZ 2 ==================================
  const w13 = createRef<Node>();
  const card13 = createRef<Node>();
  const opts13 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring13 = createRef<TimerRing>();
  const check13 = createRef<Txt>();
  const verdict13 = createRef<Node>();
  const note13 = createRef<Node>();
  const flash13 = createRef<Rect>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <Node ref={card13} y={-356}>
        <QuizCard
          n="2"
          question={
            "A developer guards a recursive merge with if (key === '__proto__') continue, while still merging untrusted JSON into a standard object without schema checks or frozen prototypes. Is the merge safe now?"
          }
          w={1400}
        />
      </Node>
      <QuizOption ref={opts13[0]} n="1" text="Yes — __proto__ is the only path to Object.prototype" w={1260} x={-60} y={-150} />
      <QuizOption
        ref={opts13[1]}
        n="2"
        text="No — JSON carrying constructor and prototype walks target.constructor.prototype onto the same master object"
        w={1260}
        x={-60}
        y={-40}
      />
      <QuizOption ref={opts13[2]} n="3" text="Yes — unless the JSON nests the key more than one level deep" w={1260} x={-60} y={90} />
      <Txt ref={check13} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={36} x={552} y={-40} opacity={0} />
      <TimerRing ref={ring13} seconds={6} x={700} y={-40} />
      <Node ref={verdict13} x={700} y={146} opacity={0}>
        <VerdictBadge text="CORRECT" color={C.mint} />
      </Node>
      <Node ref={note13} y={216} opacity={0}>
        <Chip text="one blocked key  ·  three ways in  ·  guard every depth" color={C.amber} size={21} />
      </Node>
      <Rect ref={flash13} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot(
    "13",
    (function* (): ThreadGenerator {
      const budget = D["13"] - 1.0;
      const T = () => clock() - 0.3;
      resetCamera();
      yield* w13().opacity(1, 0.45, easeOutCubic);
      card13().opacity(0);
      card13().position.y(-416);
      yield* all(card13().opacity(1, 0.4, easeOutCubic), card13().position.y(-356, 0.45, easeOutBack));
      for (const o of opts13) {
        o().opacity(0);
        o().position.x(-160);
      }
      for (const o of opts13) {
        yield* all(o().opacity(1, 0.25, easeOutCubic), o().position.x(-60, 0.3, easeOutBack));
      }
      const ringAt = budget * 0.2;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      yield* ring13().run(6);
      opts13[1]().highlight(true);
      opts13[0]().highlight(false);
      opts13[2]().highlight(false);
      yield* all(
        check13().opacity(1, 0.2, easeOutBack),
        flash13().opacity(0.16, 0.12),
        flash13().opacity(0, 0.25),
        verdict13().opacity(1, 0.25, easeOutBack),
      );
      yield* note13().opacity(1, 0.4, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w13(),
  );
});
