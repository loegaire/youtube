// Scene 04 — systematic detection: where shells hide, the probe ladder, and the
// four verification checks.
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
  CheckItem,
  Chip,
  FA,
  MONO,
  ShotRunner,
  pacer,
} from "../components";

const D: Record<string, number> = { "23": 34.03333333333333, "24": 10.966666666666667, "25": 22.633333333333333, "26": 16.433333333333334 };

const CAPS: Record<string, string> = {
  "23": "On an authorized test, target features where developers shell out to command-line utilities: media and PDF converters, legacy mailers, archive helpers, git hooks, and appliance diagnostics. Walk a quiet four-step ladder across parameters, filenames, and headers. Start with inline Collaborator substitution, which works both unquoted and inside double quotes. Next, test single-quote and double-quote closures with comment markers.",
  "24": "If egress DNS is blocked, run paired loopback pings using Linux -c and Windows -n, plus encoded newlines.",
  "25": "Before filing a report, run four verification checks. One, tag each parameter, filename, and header with its own Collaborator subdomain so delayed worker callbacks identify the exact sink. Two, test quote closures and both Linux and Windows ping flags before ruling an endpoint clean.",
  "26": "Three, never report one network hiccup; demonstrate repeatable, proportional delays across one, five, and ten packets. Four, prove execution strictly with harmless metadata like whoami or hostname.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Detection" index="04" series="OS COMMAND INJECTION EXPLAINED" />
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

  // ===================== shot 10: features + probe ladder =================
  const w10 = createRef<Node>();
  const feats10 = [
    createRef<Node>(),
    createRef<Node>(),
    createRef<Node>(),
    createRef<Node>(),
    createRef<Node>(),
  ];
  const ladder10 = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w10} opacity={0}>
      <Txt text="SHELL-PRONE FEATURES" x={-500} y={-404} fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={3} />
      {[
        ["MAILERS", "feedback forms", FA.envelope],
        ["CONVERTERS", "PDF · image · media", FA.file],
        ["DIAGNOSTICS", "ping · DNS · traceroute", FA.terminal],
        ["ARCHIVE / GIT", "hooks, helpers", FA.folder],
        ["APPLIANCE APIs", "router admin", FA.server],
      ].map(([k, v, icon], i) => (
        <Node ref={feats10[i]} x={-500} y={-336 + i * 108} opacity={0}>
          <Rect width={760} height={92} fill={C.panel} stroke={C.shell} lineWidth={2}>
            <Txt text={`${icon}  ${k}`} fill={C.amber} fontFamily={MONO} fontSize={21} fontWeight={700} x={-350} offsetX={-1} y={-14} />
            <Txt text={v as string} fill={C.muted} fontFamily={MONO} fontSize={16} x={-350} offsetX={-1} y={24} />
          </Rect>
        </Node>
      ))}
      <Txt text="CONTEXT-AWARE PROBE LADDER" x={430} y={-404} fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={3} />
      {[
        ["1", "inline OAST", "$(nslookup <collab>)", C.mint],
        ["2", "quote break OAST", "' || nslookup <collab> #", C.amber],
        ["3", "paired timing", "ping -c 1  vs  ping -c 10 / -n", C.coral],
        ["4", "newline separator", "%0anslookup+<collab>%0a", C.mint],
      ].map(([n, k, v, color], i) => (
        <Node ref={ladder10[i]} x={430} y={-336 + i * 108} opacity={0}>
          <Rect width={760} height={92} fill={C.canvas} stroke={color as string} lineWidth={2}>
            <Txt text={n as string} fill={color as string} fontFamily={MONO} fontSize={26} fontWeight={800} x={-346} />
            <Txt text={k as string} fill={C.ink} fontFamily={MONO} fontSize={19} x={-300} offsetX={-1} y={-14} />
            <Txt text={v as string} fill={C.muted} fontFamily={MONO} fontSize={16} x={-300} offsetX={-1} y={22} />
          </Rect>
        </Node>
      ))}
    </Node>,
  );


  // ===================== shot 11: four verification checks ================
  const w11 = createRef<Node>();
  const checks11 = [
    createRef<CheckItem>(),
    createRef<CheckItem>(),
    createRef<CheckItem>(),
    createRef<CheckItem>(),
  ];
  const note11 = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      {[
        ["1", "Per-field OAST subdomains", "each parameter, filename, header gets its own tag"],
        ["2", "Quote closures + both OS flags", "Linux -c and Windows -n before ruling it clean"],
        ["3", "Repeatable paired deltas", "1 s vs 5 s vs 10 s, never one lag spike"],
        ["4", "Harmless metadata only", "whoami / hostname, never a state change"],
      ].map(([n, title, sub], i) => (
        <CheckItem ref={checks11[i]} n={n} title={title} sub={sub} w={1520} y={-230 + i * 122} />
      ))}
      <Node ref={note11} y={300} opacity={0}>
        <Chip text="one timing blip is not a finding  ·  show the ladder, then prove impact" color={C.amber} size={21} />
      </Node>
    </Node>,
  );

  yield* shot(
    "23",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["23"]);
      resetCamera();
      yield* w10().opacity(1,0.45,easeOutCubic);
      for (let i=0;i<5;i++) { yield* p.at(0.05+i*0.1); yield* all(feats10[i]().opacity(1,0.26,easeOutCubic), feats10[i]().position.x(-500,0.32,easeOutBack)); }
      yield* p.at(0.64);
      yield* all(ladder10[0]().opacity(1,0.28,easeOutCubic), ladder10[0]().position.x(430,0.32,easeOutBack));
      yield* p.at(0.8);
      yield* all(ladder10[1]().opacity(1,0.28,easeOutCubic), ladder10[1]().position.x(430,0.32,easeOutBack));
      yield* p.end();
    })(),
    w10(),
  );
  yield* shot(
    "24",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["24"]);
      resetCamera();
      yield* p.at(0.1);
      yield* all(ladder10[2]().opacity(1,0.28,easeOutCubic), ladder10[2]().position.x(430,0.32,easeOutBack));
      yield* p.at(0.48);
      yield* all(ladder10[3]().opacity(1,0.28,easeOutCubic), ladder10[3]().position.x(430,0.32,easeOutBack));
      yield* p.end();
    })(),
    w10(),
  );
  yield* shot(
    "25",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["25"]);
      resetCamera();
      yield* w11().opacity(1,0.45,easeOutCubic);
      for (let i=0;i<2;i++) { yield* p.at(0.08+i*0.22); checks11[i]().opacity(0); checks11[i]().position.x(-90);
      yield* all(checks11[i]().opacity(1,0.3,easeOutCubic), checks11[i]().position.x(0,0.36,easeOutBack));
      yield* checks11[i]().tick(0.4); }
      yield* p.end();
    })(),
    w11(),
  );
  yield* shot(
    "26",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["26"]);
      resetCamera();
      for (let i=2;i<4;i++) { yield* p.at(0.06+(i-2)*0.24); checks11[i]().opacity(0); checks11[i]().position.x(-90);
      yield* all(checks11[i]().opacity(1,0.3,easeOutCubic), checks11[i]().position.x(0,0.36,easeOutBack));
      yield* checks11[i]().tick(0.4); }
      yield* p.at(0.76);
      yield* note11().opacity(1,0.4,easeOutCubic);
      yield* p.end();
    })(),
    w11(),
  );
});
