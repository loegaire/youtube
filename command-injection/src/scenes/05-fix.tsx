// Scene 05 — the fix: sever the shell, pass argv[], allowlist the shape, then
// quiz 2 on shell=True.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  MONO,
  QuizCard,
  QuizOption,
  ShellPipeline,
  ShotRunner,
  Snippet,
  Stamp,
  TimerRing,
  pacer,
} from "../components";

const D: Record<string, number> = { "27": 24.066666666666666, "28": 23.333333333333332, "29": 14.033333333333333, "30": 19.5, "31": 17.533333333333335 };

const CAPS: Record<string, string> = {
  "27": "The best fix is avoiding OS commands altogether. Sending mail, compressing archives, fetching U.R.L.s, and resizing images all have language-native libraries that never touch a shell. When you genuinely must run an external binary, cut stage three out of The Shell Pipeline: never concatenate input into a shell string.",
  "28": "Call argument-array APIs like Node's execFile, Java's ProcessBuilder, or Python's subprocess.run with shell=False. Those pass discrete arguments straight to OS execve with zero shell parsing, and -- stops leading hyphens from acting as option flags.",
  "29": "Pair that with strict allowlists, such as integer parsing, fixed lookup maps, or alphanumeric-only patterns, instead of brittle shell-escaping functions or character blocklists.",
  "30": "Second check. A developer replaces os system with Python's subprocess.run using an f-string and shell=True, while blocking semicolons and |s. Is this endpoint safe? Take six seconds. The answer is option two.",
  "31": "Leaving shell=True invokes /bin/sh on a concatenated string, so $( ), ampersands, ||s, and newlines still run. Pass an argument list with shell=False plus an allowlist.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="The fix" index="05" series="OS COMMAND INJECTION EXPLAINED" />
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

  // ===================== shot 12: sever the shell =========================
  const w12 = createRef<Node>();
  const pipe12 = createRef<ShellPipeline>();
  const unsafe12 = createRef<Node>();
  const safe12 = createRef<Node>();
  const allow12 = createRef<Node>();
  const block12 = createRef<Node>();
  const strike12 = createRef<Line>();
  const strikeUnsafe = createRef<Line>();
  const whyUnsafe = createRef<Node>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <ShellPipeline ref={pipe12} y={-330} />
      <Node ref={unsafe12} x={-450} y={-110} opacity={0}>
        <Snippet
          w={800}
          h={140}
          title="UNSAFE · concatenated string"
          accent={C.coral}
          lines={[{ t: 'exec("ping -c 1 " + host)', c: C.coral }]}
        />
      </Node>
      <Node ref={safe12} x={450} y={-110} opacity={0}>
        <Snippet
          w={800}
          h={140}
          title="SAFE · argv array, no shell"
          accent={C.mint}
          lines={[
            { t: 'execFile("ping", ["-c", "1", "--", host])', c: C.mintSoft },
            { t: 'subprocess.run([..., "--", host], shell=False)', c: C.mintSoft },
          ]}
        />
      </Node>
      <Line ref={strikeUnsafe} points={[[-830, -110], [-70, -86]]} stroke={C.coral} lineWidth={5} end={0} />
      <Node ref={whyUnsafe} x={-450} y={-6} opacity={0}>
        <Chip text="concatenation is the bug, not the payload" color={C.coral} size={19} />
      </Node>
      <Node ref={allow12} x={-450} y={116} opacity={0}>
        <Rect width={800} height={150} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Txt text="STRICT ALLOWLIST" fill={C.mint} fontFamily={MONO} fontSize={17} letterSpacing={2} x={-370} offsetX={-1} y={-54} />
          <Txt text='new Set(["29", "30"])   ·   ^[a-zA-Z0-9.-]+$' fill={C.mintSoft} fontFamily={MONO} fontSize={18} x={-370} offsetX={-1} y={-12} />
          <Txt text="integer parse, fixed lookup map" fill={C.muted} fontFamily={MONO} fontSize={16} x={-370} offsetX={-1} y={30} />
          <Txt text={`${FA.check}  shape, not sanitation`} fill={C.mint} fontFamily={MONO} fontSize={17} x={-370} offsetX={-1} y={66} />
        </Rect>
      </Node>
      <Node ref={block12} x={450} y={116} opacity={0}>
        <Rect width={800} height={150} fill={C.canvas} stroke={C.coral} lineWidth={2}>
          <Txt text="BRITTLE BLOCKLIST" fill={C.coral} fontFamily={MONO} fontSize={17} letterSpacing={2} x={-370} offsetX={-1} y={-54} />
          <Txt text="escapeshellcmd($input)" fill={C.muted} fontFamily={MONO} fontSize={19} x={-370} offsetX={-1} y={-8} />
          <Txt text='str_replace([";", "|"], "", $input)' fill={C.muted} fontFamily={MONO} fontSize={17} x={-370} offsetX={-1} y={30} />
          <Line ref={strike12} points={[[-370, 12], [330, 24]]} stroke={C.coral} lineWidth={5} end={0} />
        </Rect>
      </Node>
    </Node>,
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
  const why13 = createRef<Node>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <Node ref={card13} y={-356}>
        <QuizCard
          n="2"
          question={
            'A Python developer replaces os.system() with subprocess.run(f"ping -c 1 {host}", shell=True) and rejects inputs containing ; or |. Is this endpoint now safe from OS command injection?'
          }
          w={1400}
        />
      </Node>
      <QuizOption ref={opts13[0]} n="1" text="Yes — subprocess.run isolates user arguments automatically" w={1260} x={-60} y={-150} />
      <QuizOption
        ref={opts13[1]}
        n="2"
        text="No — shell=True still hands a concatenated string to /bin/sh, leaving $( ), &, || and newlines active"
        w={1260}
        x={-60}
        y={-40}
      />
      <QuizOption ref={opts13[2]} n="3" text="Yes — blocking ; and | stops every separator on Linux" w={1260} x={-60} y={90} />
      <Txt ref={check13} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={36} x={552} y={-40} opacity={0} />
      <TimerRing ref={ring13} seconds={6} x={700} y={-40} />
      <Node ref={verdict13} x={540} y={150} opacity={0}>
        <Stamp text="CORRECT" color={C.mint} size={26} rotate={-8} />
      </Node>
      <Node ref={note13} y={216} opacity={0}>
        <Chip text="shell=True  ·  string, not argv  ·  the shell is still there" color={C.amber} size={21} />
      </Node>
      <Node ref={why13} y={286} opacity={0}>
        <Chip text="the shell never left  ·  only the separator list changed" color={C.coral} size={20} />
      </Node>
      <Rect ref={flash13} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot(
    "27",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["27"]);
      const pipe = pipe12();
      resetCamera();
      yield* w12().opacity(1,0.45,easeOutCubic);
      for (const b of pipe.boxes) b.opacity(0.5);
      yield* p.at(0.06);
      yield* pipe.highlight(2, C.coral, 0.35);
      yield* unsafe12().opacity(1,0.42,easeOutCubic);
      yield* p.at(0.5);
      yield* whyUnsafe().opacity(1,0.36,easeOutCubic);
      yield* p.at(0.76);
      yield* strikeUnsafe().end(1,0.5,easeOutCubic);
      yield* p.end();
    })(),
    w12(),
  );
  yield* shot(
    "28",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["28"]);
      const pipe = pipe12();
      resetCamera();
      yield* p.at(0.06);
      yield* pipe.sever(0.6);
      yield* p.at(0.32);
      yield* pipe.bridgeIn(0.55);
      yield* p.at(0.54);
      yield* safe12().opacity(1,0.42,easeOutCubic);
      yield* p.end();
    })(),
    w12(),
  );
  yield* shot(
    "29",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["29"]);
      resetCamera();
      yield* p.at(0.08);
      yield* allow12().opacity(1,0.42,easeOutCubic);
      yield* p.at(0.46);
      yield* block12().opacity(1,0.4,easeOutCubic);
      yield* p.at(0.64);
      yield* strike12().end(1,0.5,easeOutCubic);
      yield* p.end();
    })(),
    w12(),
  );
  yield* shot(
    "30",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["30"]);
      resetCamera();
      yield* w13().opacity(1,0.45,easeOutCubic);
      yield* p.at(0.04);
      yield* all(card13().opacity(1,0.4,easeOutCubic), card13().position.y(-356,0.45,easeOutBack));
      for (let i=0;i<3;i++) { opts13[i]().opacity(0); opts13[i]().position.x(-160); }
      for (let i=0;i<3;i++) { yield* p.at(0.36+i*0.16); yield* all(opts13[i]().opacity(1,0.26,easeOutCubic), opts13[i]().position.x(-60,0.3,easeOutBack)); }
      yield* p.end();
    })(),
    w13(),
  );
  yield* shot(
    "31",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["31"]);
      resetCamera();
      yield* waitFor(0.2);
      yield* ring13().run(6);
      opts13[1]().highlight(true);
      opts13[0]().highlight(false);
      opts13[2]().highlight(false);
      yield* all(check13().opacity(1,0.2,easeOutBack), flash13().opacity(0.16,0.12), flash13().opacity(0,0.25), verdict13().opacity(1,0.25,easeOutBack));
      yield* note13().opacity(1,0.4,easeOutCubic);
      yield* p.end();
    })(),
    w13(),
  );
});
