// Scene 04 — PART 4. Detection intuition (four probing passes mapped onto the
// Trusted Flow) and the four-item verification checklist.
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
  ChecklistRow,
  Chip,
  C,
  FA,
  MONO,
  ShotRunner,
  TrustedFlow,
  pacer,
} from "../components";

const D: Record<string, number> = { "20": 48.0, "21": 38.43333333333333 };

const CAPS: Record<string, string> = {
  "20": "Assume nothing is validated until proven otherwise. Walk every feature and record the chain. Push domain boundaries one field at a time. Delete parameters completely, not just blank. Then permute the steps: skip ahead, drop redirects, replay, swap mid-flow.",
  "21": "Before filing: record a clean baseline on your own accounts, prove the server committed the invalid state, test full parameter removal alongside empty values, and stop at non-destructive proof before goods ship.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="BUSINESS LOGIC · PART 4" index="04" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 20: four probing passes on the flow --------------
  const w20 = createRef<Node>();
  const flow20 = createRef<TrustedFlow>();
  const cols = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const leads = [createRef<Line>(), createRef<Line>(), createRef<Line>(), createRef<Line>()];

  const PASSES = [
    { n: "1", title: "MAP THE\nHAPPY PATH", sub: "capture the full proxy\nsequence, hidden fields,\ncookies", color: C.mint },
    { n: "2", title: "PUSH DOMAIN\nBOUNDARIES", sub: "negative, zero, MAX_INT,\nunexpected email domains", color: C.amber },
    { n: "3", title: "DELETE\nPARAMETERS", sub: "remove key=value entirely\nvs sending it empty", color: C.coral },
    { n: "4", title: "PERMUTE\nWORKFLOW STEPS", sub: "skip, drop redirects,\nreplay, mid-flow swap", color: C.coral },
  ];

  stage().add(
    <Node ref={w20} opacity={0}>
      <TrustedFlow ref={flow20} y={-330} w={340} h={130} gap={68} fs={19} />
      {PASSES.map((p, i) => (
        <Node ref={cols[i]} y={70} opacity={0}>
          <Rect x={0} width={380} height={310} fill={C.panel} stroke={p.color} lineWidth={2.5}>
            <Txt text={p.n} x={-160} offsetX={-1} y={-126} fill={p.color} fontFamily={MONO} fontSize={26} fontWeight={800} />
            <Txt text={p.title} x={-118} offsetX={-1} y={-132} fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={700} lineHeight={26} />
            <Line points={[[-160, -66], [160, -66]]} stroke={C.rule} lineWidth={2} />
            <Txt text={p.sub} x={0} width={340} y={32} fill={C.muted} fontFamily={MONO} fontSize={17} lineHeight={26} textAlign="center" />
          </Rect>
        </Node>
      ))}
      {leads.map((r, i) => (
        <Line
          ref={r}
          points={[[-612 + i * 408, -262], [-612 + i * 408, -90]]}
          stroke={C.rule}
          lineWidth={2.5}
          endArrow
          arrowSize={12}
        />
      ))}
    </Node>,
  );

  yield* shot("20", (function* (): ThreadGenerator {
    const p = pacer(clock, D["20"]);
    const flow = flow20();
    for (const l of flow.links) l.end(1);
    for (let i = 0; i < 4; i++) flow.dimStage(i);
    yield* w20().opacity(1, 0.45, easeOutCubic);
    for (const l of leads) l().end(0);
    // pass by pass: column lights, then its node on the flow
    for (let i = 0; i < 4; i++) {
      cols[i]().opacity(0);
      cols[i]().position.y(140);
      yield* all(cols[i]().opacity(1, 0.3, easeOutCubic), cols[i]().position.y(70, 0.4, easeOutCubic));
      flow.lit(i, PASSES[i].color);
      leads[i]().stroke(PASSES[i].color);
      yield* leads[i]().end(1, 0.3);
      if (i < 3) yield* p.at(0.2 + 0.18 * (i + 1));
    }
    yield* p.end();
  })(), w20());

  // ---------------- shot 21: verification checklist -----------------------
  const w21 = createRef<Node>();
  const title21 = createRef<Node>();
  const rows = [createRef<ChecklistRow>(), createRef<ChecklistRow>(), createRef<ChecklistRow>(), createRef<ChecklistRow>()];
  const seal21 = createRef<Node>();

  stage().add(
    <Node ref={w21} opacity={0}>
      <Node ref={title21} y={-360} opacity={0}>
        <Txt text="BUSINESS LOGIC VERIFICATION CHECKLIST" fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={800} letterSpacing={3} />
        <Line points={[[-420, 34], [420, 34]]} stroke={C.mint} lineWidth={3} />
      </Node>
      <ChecklistRow ref={rows[0]} n="1" title="Capture a complete baseline happy-path transcript" sub="on owned test accounts — every state diff stays undeniable" y={-208} opacity={0} />
      <ChecklistRow ref={rows[1]} n="2" title="Prove authoritative commit state" sub="a glitched cart total in JavaScript means nothing if checkout recalculates" y={-72} opacity={0} />
      <ChecklistRow ref={rows[2]} n="3" title="Test full parameter removal separately" sub="remove the key entirely as well as sending it empty or null" y={64} opacity={0} />
      <ChecklistRow ref={rows[3]} n="4" title="Stop at safe, non-destructive proof" sub="cancel or notify before physical goods ship or live ledgers move" y={200} opacity={0} />
      <Node ref={seal21} y={310} opacity={0}>
        <Chip text={`${FA.listCheck}  four checks · then write the report`} color={C.mint} size={21} />
      </Node>
    </Node>,
  );

  yield* shot("21", (function* (): ThreadGenerator {
    const p = pacer(clock, D["21"]);
    yield* w21().opacity(1, 0.45, easeOutCubic);
    yield* title21().opacity(1, 0.35, easeOutCubic);
    for (let i = 0; i < 4; i++) {
      rows[i]().opacity(0);
      rows[i]().position.x(-80);
      yield* all(rows[i]().opacity(1, 0.28, easeOutCubic), rows[i]().position.x(0, 0.34, easeOutCubic));
      yield* p.at(0.3 + 0.14 * i);
    }
    yield* p.at(0.5);
    for (let i = 0; i < 4; i++) {
      yield* rows[i]().checkOff(0.5);
      yield* p.at(0.62 + 0.09 * i);
    }
    yield* p.at(0.94);
    yield* seal21().opacity(1, 0.3, easeOutBack);
    yield* p.end();
  })(), w21());
});
