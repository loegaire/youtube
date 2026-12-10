// Scene 06 — recap: The Shell Pipeline with the shell bypassed, four callouts,
// then the closing title card.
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
  ShellPipeline,
  ShotRunner,
  pacer,
} from "../components";

const D: Record<string, number> = { "14": 32.333333333333336 };

const CAPS: Record<string, string> = {
  "14": "Hold The Shell Pipeline in mind and every lab clicks together. Concatenating input into a shell turns separators and inline substitution into extra OS processes, whether output reflects on the page, delays the response, writes to a static file, or exits over Collaborator DNS. Prefer native APIs, pass argument arrays with shell disabled, enforce strict allowlists, and user input stays plain data.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Recap · the Shell Pipeline" index="06" series="OS COMMAND INJECTION EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const w14 = createRef<Node>();
  const pipe14 = createRef<ShellPipeline>();
  const calls14 = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const end14 = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <ShellPipeline ref={pipe14} y={-286} />
      {[
        ["1", "shell helpers make one string into OS processes"],
        ["2", "separators and $() depend on quote context"],
        ["3", "blind proof: timing · redirection · DNS"],
        ["4", "native APIs, argv[], strict allowlists"],
      ].map(([n, t], i) => (
        <Node ref={calls14[i]} x={0} y={-46 + i * 86} opacity={0}>
          <Rect width={1280} height={72} fill={C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={n} fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={800} x={-600} />
            <Txt text={t} fill={C.ink} fontFamily={MONO} fontSize={21} x={-556} offsetX={-1} />
          </Rect>
        </Node>
      ))}
      <Node ref={end14} y={0} opacity={0}>
        <Rect width={1920} height={1080} fill={C.canvas} />
        <Txt text="OS COMMAND INJECTION" fill={C.ink} fontFamily={MONO} fontSize={92} fontWeight={800} letterSpacing={3} y={-40} />
        <Txt text="YOUR PUNCTUATION IS AN ORDER" fill={C.mint} fontFamily={MONO} fontSize={30} letterSpacing={5} y={62} />
        <Rect width={520} height={6} y={120} fill={C.mint} />
        <Txt text="PortSwigger Web Security Academy  ·  OS Command Injection" fill={C.muted} fontFamily={MONO} fontSize={21} y={184} />
      </Node>
    </Node>,
  );

  yield* shot(
    "14",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["14"]);
      const pipe = pipe14();
      yield* w14().opacity(1, 0.45, easeOutCubic);
      for (const b of pipe.boxes) b.opacity(0.5);
      yield* p.at(0.04);
      yield* pipe.sever(0.5);
      yield* pipe.bridgeIn(0.45);
      for (let i = 0; i < 4; i++) {
        yield* p.at(0.16 + i * 0.12);
        yield* all(calls14[i]().opacity(1, 0.3, easeOutCubic), calls14[i]().position.y(-46 + i * 86, 0.34, easeOutBack));
        yield* pipe.highlight(i, C.mint, 0.25);
      }
      yield* p.at(0.72);
      yield* all(
        pipe.opacity(0, 0.4),
        ...calls14.map((c) => c().opacity(0, 0.4)),
        end14().opacity(1, 0.5, easeOutCubic),
      );
      yield* p.end();
    })(),
    w14(),
  );
});
