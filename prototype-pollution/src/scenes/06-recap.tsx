// Scene 06 — recap: one model for both sides, then the closing title card.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  C,
  CaptionRail,
  LookupChain,
  MONO,
  ShotRunner,
  pacer,
} from "../components";

const D: Record<string, number> = { "14": 28.633333333333333 };

const CAPS: Record<string, string> = {
  "14": "Keep The Lookup Chain in mind and client and server prototype pollution unite into one model. Unsafe merges carry __proto__ or constructor.prototype into JavaScript's shared recipe book, where gadgets feed inherited keys into browser or Node sinks. Use Object.create(null) or Map, enforce schemas, guard merges, and freeze Object.prototype.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Recap · one model" index="06" series="PROTOTYPE POLLUTION EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const w14 = createRef<Node>();
  const chain14 = createRef<LookupChain>();
  const fixes14 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const end14 = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <LookupChain ref={chain14} y={-254} />
      {[
        ["NO PROTOTYPE", "Object.create(null)  ·  Map"],
        ["GUARD MERGES", "hasOwn at every depth"],
        ["FREEZE", "Object.freeze(Object.prototype)"],
      ].map(([k, v], i) => (
        <Node ref={fixes14[i]} x={-520 + i * 520} y={78} opacity={0}>
          <Rect width={480} height={110} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
            <Rect x={-234} width={12} height={110} fill={C.mint} />
            <Txt text={k} fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} y={-22} />
            <Txt text={v} fill={C.muted} fontFamily={MONO} fontSize={16} width={440} textAlign="center" y={24} />
          </Rect>
        </Node>
      ))}
      <Node ref={end14} y={0} opacity={0}>
        <Rect width={1920} height={1080} fill={C.canvas} />
        <Txt text="PROTOTYPE POLLUTION" fill={C.ink} fontFamily={MONO} fontSize={104} fontWeight={800} letterSpacing={4} y={-40} />
        <Txt text="ONE BAD KEY REWRITES EVERY OBJECT" fill={C.mint} fontFamily={MONO} fontSize={30} letterSpacing={5} y={72} />
        <Rect width={520} height={6} y={132} fill={C.mint} />
        <Txt text="PortSwigger Web Security Academy  ·  Prototype Pollution" fill={C.muted} fontFamily={MONO} fontSize={21} y={196} />
      </Node>
    </Node>,
  );

  yield* shot(
    "14",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["14"]);
      const chain = chain14();
      yield* w14().opacity(1, 0.45, easeOutCubic);
      for (const b of chain.boxes) b.opacity(0.45);
      yield* p.at(0.06);
      yield* chain.highlightMany([2], C.injected, 0.4);
      yield* p.at(0.16);
      yield* chain.inject('inherited key  ->  sink', C.injected, 0.4);
      for (let i = 0; i < 3; i++) {
        yield* p.at(0.3 + i * 0.12);
        yield* all(fixes14[i]().opacity(1, 0.34, easeOutCubic), fixes14[i]().position.y(78, 0.36, easeOutBack));
      }
      yield* p.at(0.74);
      yield* all(
        chain.opacity(0, 0.4),
        ...fixes14.map((f) => f().opacity(0, 0.4)),
        end14().opacity(1, 0.5, easeOutCubic),
      );
      yield* p.end();
    })(),
    w14(),
  );
});
