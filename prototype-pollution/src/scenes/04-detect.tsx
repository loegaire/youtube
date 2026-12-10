// Scene 04 — safe detection: a canary that proves inheritance on the client,
// three reversible Express probes on the server, then the four report checks.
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
  typeText,
} from "../components";

const D: Record<string, number> = { "10": 50.46666666666667, "11": 39.7 };

const CAPS: Record<string, string> = {
  "10": "Safe detection avoids crashing anything. On the client, inject a unique canary like ppCanary via query and hash strings, then test an empty object in Console: in returns true while Object.hasOwn returns false, proving inheritance, a check automated by Burp's DOM Invader. On the server, polluted keys rarely reflect directly. Use PortSwigger's three non-destructive Express probes: set json spaces to ten and check the raw response for wide indentation, set status to 555 in the four hundred to five hundred ninety-nine range and send malformed JSON to see status 555 return, or test a UTF-7 charset override.",
  "11": "Before filing a report, run four verification checks. One, probe strictly with unique canary names or reversible framework settings, never touching built-ins like toString. Two, test both __proto__ and constructor.prototype across URL strings, hashes, and JSON bodies. Three, confirm true inheritance with Object.hasOwn on the client or a paired toggle on the server. Four, restore any changed server setting like json spaces right away, and identify a concrete gadget before claiming critical impact.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Safe detection" index="04" series="PROTOTYPE POLLUTION EXPLAINED" />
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

  // ===================== shot 10: canary + server probes ==================
  const w10 = createRef<Node>();
  const client10 = createRef<Node>();
  const canaryChip10 = createRef<Node>();
  const console10 = createRef<Txt>();
  const invader10 = createRef<Node>();
  const server10 = createRef<Node>();
  const probes10 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w10} opacity={0}>
      <Node ref={client10} x={-460} y={-176} opacity={0}>
        <Rect width={820} height={300} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Txt text="CLIENT · CANARY" fill={C.mint} fontFamily={MONO} fontSize={18} letterSpacing={3} x={-380} offsetX={-1} y={-124} />
          <Txt
            ref={console10}
            text=""
            x={-380}
            y={-74}
            width={740}
            offsetX={-1}
            textAlign="left"
            fill={C.mintSoft}
            fontFamily={MONO}
            fontSize={20}
            lineHeight={30}
          />
        </Rect>
      </Node>
      <Node ref={canaryChip10} y={12} opacity={0}>
        <Chip text={`${FA.flask}  ?__proto__[ppCanary]=1   ·   #__proto__[ppCanary]=1`} color={C.amber} size={22} />
      </Node>
      <Node ref={invader10} y={78} opacity={0}>
        <Chip text="automated by Burp DOM Invader" color={C.muted} size={20} />
      </Node>
      <Node ref={server10} y={236} opacity={0}>
        <Rect width={1560} height={150} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt text="SERVER · THREE REVERSIBLE EXPRESS PROBES" fill={C.amber} fontFamily={MONO} fontSize={17} letterSpacing={2} x={-740} offsetX={-1} y={-52} />
        </Rect>
      </Node>
      {[
        ["json spaces", "= 10  ->  wide indentation in the raw response"],
        ["status", "= 555 + malformed JSON  ->  555 comes back"],
        ["charset override", "= UTF-7  ->  response re-encoded"],
      ].map(([k, v], i) => (
        <Node ref={probes10[i]} x={-260 + i * 520} y={276} opacity={0}>
          <Rect width={480} height={84} fill={C.canvas} stroke={C.amber} lineWidth={2}>
            <Txt text={k} fill={C.amber} fontFamily={MONO} fontSize={20} fontWeight={800} y={-18} />
            <Txt text={v} fill={C.muted} fontFamily={MONO} fontSize={15} width={440} textAlign="center" y={18} />
          </Rect>
        </Node>
      ))}
    </Node>,
  );

  yield* shot(
    "10",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["10"]);
      resetCamera();
      yield* w10().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.06);
      yield* client10().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.18);
      console10().text("");
      yield* typeText(console10(), "({}).ppCanary            ->  1\n'ppCanary' in {}          ->  true\nObject.hasOwn({}, 'ppCanary')  ->  false", 54);
      yield* p.at(0.4);
      yield* canaryChip10().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.5);
      yield* invader10().opacity(1, 0.35, easeOutCubic);
      yield* p.at(0.58);
      yield* server10().opacity(1, 0.42, easeOutCubic);
      for (let i = 0; i < 3; i++) {
        yield* p.at(0.64 + i * 0.1);
        yield* all(probes10[i]().opacity(1, 0.32, easeOutCubic), probes10[i]().position.y(276, 0.34, easeOutBack));
      }
      yield* p.end();
    })(),
    w10(),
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
        ["1", "Unique canaries only", "never touch built-ins like toString"],
        ["2", "__proto__ AND constructor.prototype", "across URL strings, hashes, JSON bodies"],
        ["3", "Prove inheritance", "Object.hasOwn on the client, paired toggle on the server"],
        ["4", "Restore and prove impact", "revert json spaces, name a concrete gadget"],
      ].map(([n, title, sub], i) => (
        <CheckItem ref={checks11[i]} n={n} title={title} sub={sub} w={1520} y={-230 + i * 122} />
      ))}
      <Node ref={note11} y={300} opacity={0}>
        <Chip text="no gadget named  =  no critical severity, whatever the pollution" color={C.amber} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "11",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["11"]);
      resetCamera();
      yield* w11().opacity(1, 0.45, easeOutCubic);
      for (let i = 0; i < 4; i++) {
        yield* p.at(0.08 + i * 0.12);
        checks11[i]().opacity(0);
        checks11[i]().position.x(-90);
        yield* all(checks11[i]().opacity(1, 0.3, easeOutCubic), checks11[i]().position.x(0, 0.36, easeOutBack));
        yield* p.at(0.12 + i * 0.12);
        yield* checks11[i]().tick(0.4);
      }
      yield* p.at(0.78);
      yield* note11().opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    w11(),
  );
});
