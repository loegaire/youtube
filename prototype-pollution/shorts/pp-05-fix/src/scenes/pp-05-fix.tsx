// SHORT 05 — KILLING THE PROTOTYPE CHAIN (the fix).
// Vertical re-stage of master scene 05 / shot 12 (span 542.867 + 55.300 s).
// TEMPLATE v2: compact vertical chain + four hardening moves, 30px+ type.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { C, CaptionRail, FA, MONO, ShortBackdrop, ShotRunner, pacer } from "../components";

const D: Record<string, number> = { "0": 55.3 };

const CAPS: Record<string, string> = {
  "0": "Fixing prototype pollution hardens both data structures and merge boundaries. First, build key-value dictionaries with Object.create(null) or use a Map. Object.create(null) has no prototype link at all, severing The Lookup Chain before Object.prototype. Second, harden merges: check own keys with Object.hasOwn, block __proto__, constructor, and prototype at every depth, and keep libraries like Lodash patched. Third, validate inputs against strict JSON schemas with additionalProperties false, and always set explicit value fields in Object.defineProperty. Finally, add defense in depth by freezing Object.prototype at startup or running Node with --disable-proto=delete.",
};

const CHAIN = [
  { label: "Object", sub: "your own keys", color: C.obj },
  { label: "Prototype", sub: "custom prototype", color: C.proto },
  { label: "Object.prototype", sub: "shared master book", color: C.proto },
  { label: "null", sub: "hard end stop", color: C.muted },
];
const ROW_Y = [-740, -644, -548, -452];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const w0 = createRef<Node>();
  const rows = CHAIN.map(() => createRef<Node>());
  const boxes = CHAIN.map(() => createRef<Rect>());
  const cut0 = createRef<Node>();
  const dict0 = createRef<Node>();
  const merge0 = createRef<Node>();
  const smalls = [createRef<Node>(), createRef<Node>()];
  const freeze0 = createRef<Node>();
  const lock0 = createRef<Node>();

  view.add(
    <>
      <ShortBackdrop tag="The fix" index="05 / 05" />
      <Node ref={w0} opacity={0}>
        {CHAIN.map((n, i) => (
          <Node ref={rows[i]} y={ROW_Y[i]} opacity={0}>
            <Rect ref={boxes[i]} width={940} height={86} fill={n.label === "null" ? C.canvas : C.panel} stroke={n.color} lineWidth={2.5}>
              <Txt text={n.label} fill={n.color} fontFamily={MONO} fontSize={36} fontWeight={700} x={-450} offsetX={-1} />
              <Txt text={n.sub} fill={C.muted} fontFamily={MONO} fontSize={30} x={450} offsetX={1} />
            </Rect>
          </Node>
        ))}
        <Node ref={cut0} y={-596} opacity={0}>
          <Line points={[[-34, -30], [34, 30]]} stroke={C.mint} lineWidth={8} />
          <Line points={[[-34, 30], [34, -30]]} stroke={C.mint} lineWidth={8} />
        </Node>

        <Node ref={dict0} y={-230} opacity={0}>
          <Rect width={960} height={230} fill={C.panel} stroke={C.mint} lineWidth={3}>
            <Txt text={`${FA.scissors}  PROTOTYPE-LESS DICTIONARIES`} fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={2} x={-440} offsetX={-1} y={-88} />
            <Txt text="const dict = Object.create(null);" fill={C.mintSoft} fontFamily={MONO} fontSize={32} x={-440} offsetX={-1} y={-38} />
            <Txt text="const dict = new Map();" fill={C.mintSoft} fontFamily={MONO} fontSize={32} x={-440} offsetX={-1} y={8} />
            <Txt text="no [[Prototype]] link to walk" fill={C.muted} fontFamily={MONO} fontSize={30} x={-440} offsetX={-1} y={62} />
          </Rect>
        </Node>

        <Node ref={merge0} y={30} opacity={0}>
          <Rect width={960} height={230} fill={C.panel} stroke={C.amber} lineWidth={3}>
            <Txt text={`${FA.filter}  HARDENED MERGE`} fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={2} x={-440} offsetX={-1} y={-88} />
            <Txt text="if (!Object.hasOwn(src, k)) continue;" fill={C.ink} fontFamily={MONO} fontSize={30} x={-440} offsetX={-1} y={-34} />
            <Txt text="if (BLOCKED.has(k)) continue;" fill={C.coral} fontFamily={MONO} fontSize={30} x={-440} offsetX={-1} y={10} />
            <Txt text="block keys at every depth · Lodash patched" fill={C.muted} fontFamily={MONO} fontSize={30} x={-440} offsetX={-1} y={60} />
          </Rect>
        </Node>

        {[
          { t: `${FA.listCheck}  JSON SCHEMA`, l1: "additionalProperties:", l2: "false" },
          { t: `${FA.code}  DEFINE PROPERTY`, l1: "explicit value field", l2: "on every descriptor" },
        ].map((c, i) => (
          <Node ref={smalls[i]} x={i === 0 ? -240 : 240} y={300} opacity={0}>
            <Rect width={460} height={170} fill={C.canvas} stroke={C.mint} lineWidth={2.5}>
              <Txt text={c.t} fill={C.mint} fontFamily={MONO} fontSize={28} fontWeight={800} y={-52} />
              <Txt text={c.l1} fill={C.ink} fontFamily={MONO} fontSize={30} y={2} />
              <Txt text={c.l2} fill={C.muted} fontFamily={MONO} fontSize={30} y={44} />
            </Rect>
          </Node>
        ))}

        <Node ref={freeze0} y={480} opacity={0}>
          <Rect width={960} height={120} fill={C.panel} stroke={C.coral} lineWidth={3}>
            <Txt text="Object.freeze(Object.prototype)" fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={700} x={-400} offsetX={-1} y={-26} />
            <Txt text="node --disable-proto=delete" fill={C.muted} fontFamily={MONO} fontSize={30} x={-400} offsetX={-1} y={22} />
            <Node ref={lock0} x={370} y={0} opacity={0}>
              <Rect width={200} height={64} fill={C.raised} stroke={C.coral} lineWidth={2.5}>
                <Txt text={`${FA.lock}  FROZEN`} fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={2} />
              </Rect>
            </Node>
          </Rect>
        </Node>
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.45, easeOutCubic);
      dict0().opacity(0);
      merge0().opacity(0);
      freeze0().opacity(0);
      lock0().opacity(0);
      cut0().opacity(0);

      for (let i = 0; i < 4; i++) {
        rows[i]().opacity(0);
        rows[i]().position.x(-30);
      }
      for (let i = 0; i < 4; i++) {
        yield* all(rows[i]().opacity(1, 0.26, easeOutCubic), rows[i]().position.x(0, 0.3, easeOutCubic));
      }

      // 1 — prototype-less dictionaries sever the chain
      yield* p.at(0.06);
      yield* all(dict0().opacity(1, 0.4, easeOutCubic), dict0().position.y(-250, 0.4, easeOutCubic).to(-230, 0.15));
      yield* p.at(0.14);
      yield* all(cut0().opacity(1, 0.3, easeOutBack), cut0().scale(1.15, 0.3, easeOutBack));
      yield* cut0().scale(1, 0.2);

      // 2 — hardened merges
      yield* p.at(0.26);
      yield* all(merge0().opacity(1, 0.4, easeOutCubic), merge0().position.y(50, 0.4, easeOutCubic).to(30, 0.15));

      // 3 — schema + explicit descriptor values
      yield* p.at(0.44);
      for (const s of smalls) {
        yield* all(s().opacity(1, 0.3, easeOutCubic), s().scale(1.05, 0.3, easeOutCubic).to(1, 0.1));
      }

      // 4 — defense in depth: freeze the master book
      yield* p.at(0.58);
      yield* all(freeze0().opacity(1, 0.4, easeOutCubic), freeze0().position.y(500, 0.4, easeOutCubic).to(480, 0.15));
      yield* p.at(0.68);
      yield* all(lock0().opacity(1, 0.3, easeOutBack), lock0().scale(1.1, 0.3, easeOutBack));
      yield* lock0().scale(1, 0.2);

      yield* p.at(0.78);
      yield* all(boxes[0]().stroke(C.mint, 0.3), boxes[1]().stroke(C.mint, 0.3), boxes[2]().stroke(C.mint, 0.3));
      rows[2]().scale(1.02, 0.4, easeOutCubic).to(1, 0.3);
      yield* p.end();
    })(),
    w0(),
  );
});
