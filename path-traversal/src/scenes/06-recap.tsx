// Scene 06 — Part 6: recap — The Path Walk with every hop blocked, four
// anchored callouts, then the closing title card.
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
  MONO,
  PathWalk,
  ShotRunner,
  pacer,
} from "../components";

const D: Record<string, number> = { "32": 13.0, "33": 8.0 };

const CAPS: Record<string, string> = {
  "32": "Keep The Path Walk in mind and every variant clicks together. Raw input joined onto a path lets parent hops and leading slashes escape the folder on both reads and uploads.",
  "33": "Serve files by indirect IDs, canonicalize before boundary checks, isolate permissions by default, and user input stays inside its box.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Recap · The Path Walk" index="06" />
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

  const w32 = createRef<Node>();
  const walk32 = createRef<PathWalk>();
  const calls32 = [0, 1, 2, 3].map(() => createRef<Node>());
  const end32 = createRef<Node>();

  stage().add(
    <Node ref={w32} opacity={0}>
      <PathWalk ref={walk32} y={-262} />
      {[
        ["1", "Unchecked path joins turn ../ and leading / into directory escapes"],
        ["2", "Single-pass strips, double decodes, and upload filenames bypass string filters"],
        ["3", "Probe quietly with ./ pairs, root clamping, and /etc/passwd or win.ini"],
        ["4", "Serve by UUID, canonicalize before boundary checks, isolate permissions"],
      ].map(([n, t], i) => (
        <Node ref={calls32[i]} x={0} y={-30 + i * 78} opacity={0}>
          <Rect width={1520} height={66} fill={C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={n} fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={800} x={-720} />
            <Txt text={t} fill={C.ink} fontFamily={MONO} fontSize={20} x={-676} offsetX={-1} />
          </Rect>
        </Node>
      ))}
      <Node ref={end32} y={0} opacity={0}>
        <Rect width={1920} height={1080} fill={C.canvas} />
        <Txt text="PATH TRAVERSAL" fill={C.ink} fontFamily={MONO} fontSize={96} fontWeight={800} letterSpacing={4} y={-46} />
        <Txt text="YOUR FILENAME IS NOT A PATH" fill={C.mint} fontFamily={MONO} fontSize={30} letterSpacing={5} y={54} />
        <Rect width={520} height={6} y={112} fill={C.mint} />
        <Txt text="PortSwigger Web Security Academy  ·  Path Traversal" fill={C.muted} fontFamily={MONO} fontSize={21} y={176} />
      </Node>
    </Node>,
  );

  yield* shot(
    "32",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["32"]);
      const walk = walk32();
      resetCamera();
      yield* w32().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.5);
      walk.clearHops();
      walk.barrier.opacity(0);
      yield* p.at(0.06);
      yield* walk.hopAll(0.22);
      yield* p.at(0.24);
      yield* walk.barrierIn(0.5);
      for (let i = 0; i < 4; i++) {
        yield* p.at(0.32 + i * 0.15);
        yield* all(
          calls32[i]().opacity(1, 0.28, easeOutCubic),
          calls32[i]().position([0, -30 + i * 78], 0.32, easeOutBack),
        );
      }
      yield* p.at(0.94);
      yield* all(
        stage().scale(1.04, 0.6, easeOutCubic),
        stage().position([0, -20], 0.6, easeOutCubic),
      );
      yield* p.end();
    })(),
    w32(),
  );

  yield* shot(
    "33",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["33"]);
      resetCamera();
      yield* p.at(0.1);
      yield* all(
        walk32().opacity(0, 0.4),
        ...calls32.map((c) => c().opacity(0, 0.4)),
        end32().opacity(1, 0.5, easeOutCubic),
      );
      yield* p.at(0.8);
      yield* stage().scale(1.02, 0.5, easeOutCubic);
      yield* p.end();
    })(),
    w32(),
  );
});
