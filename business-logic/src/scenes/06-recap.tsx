// Scene 06 — PART 6. Recap: every stage of The Trusted Flow locked, the
// bypass arc severed, four summary callouts anchored under the four nodes.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  CaptionRail,
  Chip,
  C,
  FA,
  MONO,
  ShotRunner,
  TrustedFlow,
  pacer,
} from "../components";

const D: Record<string, number> = { "27": 28.233333333333334 };

const CAPS: Record<string, string> = {
  "27": "Keep the Trusted Flow in mind whenever you build or test an application: never trust client prices, roles or unbounded quantities, isolate sensitive routes, deny by default at every step, and wrap financial updates in atomic, idempotent transactions.",
};

const CALLOUTS = [
  { n: "1", t: "Derive prices & roles server-side;\nbound positive quantities", c: C.mint },
  { n: "2", t: "Isolate dual-use routes;\ntest omitted parameters", c: C.mintSoft },
  { n: "3", t: "Deny by default; verify prior\nstep state before commit", c: C.amber },
  { n: "4", t: "Lock state updates with atomic\ntransactions & idempotency", c: C.amber },
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BUSINESS LOGIC · RECAP" index="06" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const w27 = createRef<Node>();
  const flow27 = createRef<TrustedFlow>();
  const arc27 = createRef<Line>();
  const cut27 = createRef<Node>();
  const callouts = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const shields27 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const finalTag = createRef<Node>();

  stage().add(
    <Node ref={w27} opacity={0}>
      <TrustedFlow ref={flow27} y={-210} w={340} h={134} gap={68} fs={19} />
      {CALLOUTS.map((c, i) => (
        <Node ref={callouts[i]} x={-612 + i * 408} y={110} opacity={0}>
          <Rect width={370} height={230} fill={C.panel} stroke={c.c} lineWidth={2.5}>
            <Txt text={c.n} x={-155} offsetX={-1} y={-92} fill={c.c} fontFamily={MONO} fontSize={26} fontWeight={800} />
            <Line points={[[-155, -58], [155, -58]]} stroke={C.rule} lineWidth={2} />
            <Txt text={c.t} width={330} y={14} fill={C.ink} fontFamily={MONO} fontSize={19} lineHeight={27} textAlign="center" />
          </Rect>
        </Node>
      ))}
      {shields27.map((r, i) => (
        <Node ref={r} x={-612 + (i + 1) * 408 + 118} y={-250} opacity={0}>
          <Txt text={FA.shieldHalved} fill={C.mint} fontFamily={MONO} fontSize={26} />
        </Node>
      ))}
      <Node ref={cut27} y={-352} opacity={0}>
        <Chip text={`${FA.scissors}  bypass arc severed`} color={C.mint} size={19} />
      </Node>
      <Line ref={arc27} points={[[-204, -290], [0, -390], [204, -290]]} stroke={C.coral} lineWidth={4} endArrow arrowSize={14} opacity={0} lineDash={[12, 8]} />
      <Node ref={finalTag} y={300} opacity={0}>
        <Chip text={`${FA.lock}  every stage verified · every transition gated`} color={C.mint} size={22} />
      </Node>
    </Node>,
  );

  yield* shot("27", (function* (): ThreadGenerator {
    const p = pacer(clock, D["27"]);
    const flow = flow27();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    yield* w27().opacity(1, 0.45, easeOutCubic);
    // the broken path, briefly recalled, then severed
    arc27().opacity(1, 0);
    yield* p.at(0.12);
    yield* cut27().opacity(1, 0.3, easeOutBack);
    arc27().opacity(0, 0.4);
    arc27().stroke(C.dim, 0);
    // walk each node with its callout
    for (let i = 0; i < 4; i++) {
      flow.lit(i, CALLOUTS[i].c);
      if (i < 3) flow.litLink(i, C.mint);
      callouts[i]().opacity(0);
      callouts[i]().position.y(170);
      yield* all(callouts[i]().opacity(1, 0.3, easeOutCubic), callouts[i]().position.y(110, 0.4, easeOutCubic));
      if (i < 3) {
        shields27[i]().opacity(0);
        yield* shields27[i]().opacity(1, 0.3, easeOutBack);
      }
      yield* p.at(0.26 + 0.15 * i);
    }
    yield* p.at(0.92);
    yield* all(finalTag().opacity(1, 0.35, easeOutCubic), finalTag().scale(1.04, 0.35, easeOutCubic));
    yield* finalTag().scale(1, 0.3, easeOutCubic);
    yield* p.end();
  })(), w27());
});
