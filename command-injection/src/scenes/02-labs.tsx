// Scene 02 — separators and chaining, quote contexts, then quiz 1.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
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
  Stamp,
  MONO,
  QuizCard,
  QuizOption,
  ShellPipeline,
  ShotRunner,
  TimerRing,
  pacer,
} from "../components";

const D: Record<string, number> = { "7": 27.433333333333334, "8": 17.866666666666667, "9": 22.333333333333332, "10": 28.866666666666667, "11": 16.366666666666667, "12": 10.966666666666667, "13": 20.1, "14": 11.133333333333333 };

const CAPS: Record<string, string> = {
  "7": "Each separator in stage three solves a distinct problem. On Unix, a semicolon runs command A, then runs command B whether A succeeded or failed, though Windows cmd ignores semicolons. A single ampersand backgrounds command A on Unix so B starts immediately without waiting, and runs A then B sequentially on Windows.",
  "8": "Double ampersand is logical and: B runs only when A exits zero, which fails if your input broke command A. Double pipe is logical or: B runs only when A fails, ideal when dummy input triggers an error.",
  "9": "A single pipe starts both commands and feeds A's output into B's input; tools like whoami ignore standard input and print their own output. Finally, a U.R.L.-encoded newline, %0a, starts a fresh command line on both systems, slipping past punctuation filters.",
  "10": "Separators only fire when you match the surrounding quote context. If input sits unquoted, any separator splits the command right away. Inside double quotes, Bash treats semicolons and pipes as plain text, yet still evaluates inline command substitution: ` or $( ) run your inner command first and splice its output into the string.",
  "11": "Or inject a double quote to close the string, add a separator, and comment out the leftover quote with a hash. Inside single quotes, Bash treats every character, even $( ), as literal text.",
  "12": "There, inject a single quote first to exit the string, chain your command, and close or comment out the trailing quote so the line still parses.",
  "13": "Quick check. A Linux app wraps your input in double quotes inside a shell call and strips double quotes and backslashes, leaving dollar signs, parentheses, semicolons, and pipes intact. Which input runs the id command? Take six seconds. The answer is option two.",
  "14": "Without closing the double quotes, semicolons and ||s stay literal text, whereas $( ) still execute inside Bash double quotes.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Separators & quote contexts" index="02" series="OS COMMAND INJECTION EXPLAINED" />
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

  // ===================== shot 4: the six separators =======================
  const w4 = createRef<Node>();
  const pipe4 = createRef<ShellPipeline>();
  const rows4 = [
    createRef<Node>(),
    createRef<Node>(),
    createRef<Node>(),
    createRef<Node>(),
    createRef<Node>(),
    createRef<Node>(),
  ];
  const tl4 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];

  const SEPARATORS: [string, string, string][] = [
    [";", "Unix only · A then B, either way", C.mint],
    ["&", "Unix: background A · Windows: A then B", C.amber],
    ["&&", "A and B only if A exits 0", C.mint],
    ["||", "A or B only if A fails", C.coral],
    ["|", "A's stdout becomes B's stdin", C.amber],
  ];

  stage().add(
    <Node ref={w4} opacity={0}>
      <ShellPipeline ref={pipe4} y={-318} />
      {SEPARATORS.map(([sym, why, color], i) => (
        <Node ref={rows4[i]} x={-440} y={-186 + i * 66} opacity={0}>
          <Rect width={700} height={62} fill={C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={sym} fill={color} fontFamily={MONO} fontSize={30} fontWeight={800} x={-300} />
            <Txt text={why} fill={C.muted} fontFamily={MONO} fontSize={15} x={-262} offsetX={-1} width={470} />
          </Rect>
        </Node>
      ))}
      {[
        ["A", "exit 0", C.mint],
        ["A", "exit != 0", C.coral],
        ["B", "runs when allowed", C.amber],
      ].map(([sym, why, color], i) => (
        <Node ref={tl4[i]} x={430} y={-120 + i * 110} opacity={0}>
          <Rect width={520} height={92} fill={C.canvas} stroke={color} lineWidth={2.5}>
            <Txt text={`Command ${sym}`} fill={color} fontFamily={MONO} fontSize={24} fontWeight={800} y={-18} />
            <Txt text={why} fill={C.muted} fontFamily={MONO} fontSize={17} y={22} />
          </Rect>
        </Node>
      ))}
      <Node ref={rows4[5]} x={-440} y={186} opacity={0}>
        <Rect width={700} height={62} fill={C.panel} stroke={C.coral} lineWidth={2}>
          <Txt text="\n" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} x={-296} />
          <Txt text="/ %0a" fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} x={-296} y={20} />
          <Txt text="fresh command line, both systems" fill={C.muted} fontFamily={MONO} fontSize={15} x={-236} offsetX={-1} width={440} />
        </Rect>
      </Node>
      <Node y={300}>
        <Chip text={`${FA.terminal}  every separator is a control character, not data`} color={C.shell} size={19} />
      </Node>
    </Node>,
  );


  // ===================== shot 5: quote contexts ===========================
  const w5 = createRef<Node>();
  const tmpl5 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const verdict10 = createRef<Node>();
  const token5 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const note5 = createRef<Node>();

  stage().add(
    <Node ref={w5} opacity={0}>
      {[
        ["1 · UNQUOTED", "ping -c 1 INPUT", "any separator splits now", C.coral],
        ["2 · DOUBLE QUOTED", "mail -s \"Feedback\" \"INPUT\"", "$( ) and ` ` still expand", C.amber],
        ["3 · SINGLE QUOTED", "grep 'INPUT' access.log", "literal until you inject '", C.mint],
      ].map(([title, code, verdict, color], i) => (
        <Node ref={tmpl5[i]} x={-470} y={-196 + i * 128} opacity={0}>
          <Rect width={760} height={108} fill={C.panel} stroke={color} lineWidth={2.5}>
            <Txt text={title as string} fill={color as string} fontFamily={MONO} fontSize={17} letterSpacing={2} x={-360} offsetX={-1} y={-30} />
            <Txt text={code as string} fill={C.ink} fontFamily={MONO} fontSize={19} x={-360} offsetX={-1} y={10} />
            <Txt text={verdict as string} fill={C.muted} fontFamily={MONO} fontSize={15} x={-360} offsetX={-1} y={40} />
          </Rect>
        </Node>
      ))}
      {[
        [";  |  &   stay literal text", "but  $(whoami)  runs first", C.amber],
        ["' closes the string", "# comments the orphan quote", C.mint],
        ["$( ) is literal here", "so you must break out with '", C.mint],
      ].map(([a, b, color], i) => (
        <Node ref={token5[i]} x={430} y={-160 + i * 128} opacity={0}>
          <Rect width={620} height={100} fill={C.canvas} stroke={color} lineWidth={2}>
            <Txt text={a} fill={C.ink} fontFamily={MONO} fontSize={18} y={-18} />
            <Txt text={b} fill={C.muted} fontFamily={MONO} fontSize={18} y={20} />
          </Rect>
        </Node>
      ))}
      <Node ref={verdict10} y={214} opacity={0}>
        <Chip text="unquoted input: the first separator ends the intended command" color={C.coral} size={19} />
      </Node>
      <Node ref={note5} y={300} opacity={0}>
        <Chip text="match the quote context first — the separator is only half the trick" color={C.coral} size={20} />
      </Node>
    </Node>,
  );


  // ===================== shot 6: QUIZ 1 ===================================
  const w6 = createRef<Node>();
  const card6 = createRef<Node>();
  const opts6 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring6 = createRef<TimerRing>();
  const check6 = createRef<Txt>();
  const verdict6 = createRef<Node>();
  const note6 = createRef<Node>();
  const flash6 = createRef<Rect>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <Node ref={card6} y={-352}>
        <QuizCard
          n="1"
          question={
            "A Linux endpoint runs /bin/sh -c 'nslookup \"USER_INPUT\"' after stripping double quotes and backslashes, leaving $ ( ) ; | untouched. Which input runs the id command?"
          }
          w={1400}
        />
      </Node>
      <QuizOption ref={opts6[0]} n="1" text="example.com; id" w={1260} x={-60} y={-150} />
      <QuizOption ref={opts6[1]} n="2" text="$(id).example.com" w={1260} x={-60} y={-40} />
      <QuizOption ref={opts6[2]} n="3" text="example.com || id" w={1260} x={-60} y={90} />
      <Txt ref={check6} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={36} x={552} y={-40} opacity={0} />
      <TimerRing ref={ring6} seconds={6} x={700} y={-40} />
      <Node ref={verdict6} x={540} y={150} opacity={0}>
        <Stamp text="CORRECT" color={C.mint} size={26} rotate={-8} />
      </Node>
      <Node ref={note6} y={216} opacity={0}>
        <Chip text="semicolons and pipes stay literal inside quotes · $( ) still executes" color={C.amber} size={20} />
      </Node>
      <Rect ref={flash6} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot(
    "7",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["7"]);
      const pipe = pipe4();
      resetCamera();
      yield* w4().opacity(1,0.45,easeOutCubic);
      yield* p.at(0.03);
      yield* pipe.highlight(2, C.shell, 0.4);
      yield* p.at(0.16);
      yield* all(rows4[0]().opacity(1,0.28,easeOutCubic), rows4[0]().position.x(-440,0.34,easeOutBack));
      yield* p.at(0.4);
      yield* all(rows4[1]().opacity(1,0.28,easeOutCubic), rows4[1]().position.x(-440,0.34,easeOutBack));
      yield* p.at(0.66);
      yield* all(tl4[0]().opacity(1,0.3,easeOutCubic), tl4[0]().position.x(430,0.36,easeOutBack));
      yield* p.end();
    })(),
    w4(),
  );
  yield* shot(
    "8",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["8"]);
      resetCamera();
      yield* p.at(0.06);
      yield* all(rows4[2]().opacity(1,0.28,easeOutCubic), rows4[2]().position.x(-440,0.34,easeOutBack));
      yield* p.at(0.24);
      yield* all(tl4[1]().opacity(1,0.3,easeOutCubic), tl4[1]().position.x(430,0.36,easeOutBack));
      yield* p.at(0.52);
      yield* all(rows4[3]().opacity(1,0.28,easeOutCubic), rows4[3]().position.x(-440,0.34,easeOutBack));
      yield* p.at(0.76);
      yield* all(tl4[2]().opacity(1,0.3,easeOutCubic), tl4[2]().position.x(430,0.36,easeOutBack));
      yield* p.end();
    })(),
    w4(),
  );
  yield* shot(
    "9",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["9"]);
      const pipe = pipe4();
      resetCamera();
      yield* p.at(0.05);
      yield* all(rows4[4]().opacity(1,0.28,easeOutCubic), rows4[4]().position.x(-440,0.34,easeOutBack));
      yield* p.at(0.3);
      yield* all(rows4[5]().opacity(1,0.28,easeOutCubic), rows4[5]().position.x(-440,0.34,easeOutBack));
      yield* p.at(0.56);
      yield* all(tl4[2]().opacity(0.25,0.45,easeOutCubic), tl4[1]().scale(1.05,0.4,easeOutCubic));
      yield* p.at(0.76);
      yield* tl4[1]().scale(1,0.25,easeOutCubic);
      yield* pipe.pulse(2, 0.5);
      yield* p.end();
    })(),
    w4(),
  );
  yield* shot(
    "10",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["10"]);
      resetCamera();
      yield* w5().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.06);
      yield* all(tmpl5[0]().opacity(1,0.34,easeOutCubic), tmpl5[0]().position.x(-470,0.38,easeOutBack));
      yield* p.at(0.46);
      yield* all(token5[0]().opacity(1,0.34,easeOutCubic), token5[0]().position.x(430,0.38,easeOutBack));
      yield* p.at(0.5);
      // re-stage: pull the tokenizer panel to centre and enlarge it (a large,
      // metric-visible move — chips and pushes both failed to fill this window)
      yield* all(
        tmpl5[0]().opacity(0.25, 0.4, easeOutCubic),
        token5[0]().position([0, -40], 0.6, easeInOutCubic),
        token5[0]().scale(1.3, 0.6, easeInOutCubic),
      );
      yield* p.at(0.66);
      yield* verdict10().opacity(1,0.34,easeOutCubic);
      yield* p.at(0.82);
      yield* token5[0]().scale(1.42, 0.6, easeInOutCubic);
      yield* p.end();
    })(),
    w5(),
  );
  yield* shot(
    "11",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["11"]);
      resetCamera();
      yield* p.at(0.06);
      yield* all(tmpl5[1]().opacity(1,0.34,easeOutCubic), tmpl5[1]().position.x(-470,0.38,easeOutBack));
      yield* p.at(0.46);
      yield* all(token5[1]().opacity(1,0.34,easeOutCubic), token5[1]().position.x(430,0.38,easeOutBack));
      yield* p.end();
    })(),
    w5(),
  );
  yield* shot(
    "12",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["12"]);
      resetCamera();
      yield* p.at(0.06);
      yield* all(tmpl5[2]().opacity(1,0.34,easeOutCubic), tmpl5[2]().position.x(-470,0.38,easeOutBack));
      yield* p.at(0.42);
      yield* all(token5[2]().opacity(1,0.34,easeOutCubic), token5[2]().position.x(430,0.38,easeOutBack));
      yield* p.at(0.72);
      yield* note5().opacity(1,0.36,easeOutCubic);
      yield* p.end();
    })(),
    w5(),
  );
  yield* shot(
    "13",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["13"]);
      resetCamera();
      yield* w6().opacity(1,0.45,easeOutCubic);
      yield* p.at(0.04);
      yield* all(card6().opacity(1,0.4,easeOutCubic), card6().position.y(-352,0.45,easeOutBack));
      for (let i=0;i<3;i++) { opts6[i]().opacity(0); opts6[i]().position.x(-160); }
      for (let i=0;i<3;i++) { yield* p.at(0.36+i*0.16); yield* all(opts6[i]().opacity(1,0.26,easeOutCubic), opts6[i]().position.x(-60,0.3,easeOutBack)); }
      yield* p.end();
    })(),
    w6(),
  );
  yield* shot(
    "14",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["14"]);
      resetCamera();
      yield* waitFor(0.2);
      yield* ring6().run(6);
      opts6[1]().highlight(true);
      opts6[0]().highlight(false);
      opts6[2]().highlight(false);
      yield* all(check6().opacity(1,0.2,easeOutBack), flash6().opacity(0.16,0.12), flash6().opacity(0,0.25), verdict6().opacity(1,0.25,easeOutBack));
      yield* note6().opacity(1,0.4,easeOutCubic);
      yield* p.end();
    })(),
    w6(),
  );
});
