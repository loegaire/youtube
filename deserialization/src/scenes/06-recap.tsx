// Scene 06 — PART 6. Recap: the whole Serialization Loop returns with four
// anchored callouts, the deserialize arrow gets severed and replaced with
// schema-validated JSON, then a clean cut to the end card (also the thumbnail).
// Timing rule: every shot body consumes exactly (D[id] - 1.0) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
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
  FA,
  LoopStrip,
  MONO,
  ShotRunner,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "16": 39.1 };

const CAPS: Record<string, string> = {
  "16": "Hold the Serialization Loop in mind and every variant connects. Native PHP, Java, Ruby Marshal, and Python pickle blobs rebuild live objects, not passive text. Unsigned state invites field and type tampering, while magic hooks like __wakeup, __destruct, and readObject launch library gadget chains, even via phar paths. Keep state server-side, parse schema-checked JSON, and untrusted bytes never wake up as code.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="RECAP — THE SERIALIZATION LOOP" index="06" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 16: recap + end card -----------------------------
  const w16 = createRef<Node>();
  const recap = createRef<Node>();
  const loop16 = createRef<LoopStrip>();
  const cards: Node[] = [];
  const anchors: Line[] = [];
  const shield = createRef<Node>();
  const slash = createRef<Line>();
  const endCard = createRef<Node>();

  stage().add(
    <Node ref={w16} opacity={0}>
      <Node ref={recap}>
        <LoopStrip ref={loop16} y={-306} opacity={0} scale={0.94} />
        <Line
          ref={slash}
          points={[[-318, -330], [-262, -282]]}
          stroke={C.coral}
          lineWidth={7}
          opacity={0}
        />
      </Node>
      <Node ref={shield} x={-290} y={-306} opacity={0}>
        <Rect width={214} height={54} fill={C.canvas} stroke={C.fix} lineWidth={3}>
          <Txt text={`${FA.shieldHalved}  JSON + SCHEMA`} fill={C.fix} fontFamily={MONO} fontSize={19} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={endCard} opacity={0}>
        <Txt text="AND THE ONE RULE THAT KILLS IT" fill={C.muted} fontFamily={MONO} fontSize={28} letterSpacing={8} y={-222} />
        <Txt text="UNTRUSTED BYTES" fill={C.silver} fontFamily={MONO} fontSize={96} fontWeight={800} letterSpacing={6} y={-96} />
        <Txt text="NEVER WAKE UP AS CODE" fill={C.ink} fontFamily={MONO} fontSize={112} fontWeight={800} letterSpacing={4} y={44} />
        <Rect width={1000} height={14} y={126}>
          <Rect width={318} height={14} x={-340} fill={C.coral} />
          <Rect width={318} height={14} x={0} fill={C.mint} />
          <Rect width={318} height={14} x={340} fill={C.amber} />
        </Rect>
        <Txt
          text="INSECURE DESERIALIZATION — EXPLAINED"
          fill={C.amber}
          fontFamily={MONO}
          fontSize={30}
          fontWeight={700}
          letterSpacing={7}
          y={222}
        />
        <Txt
          text="SERIALIZE · DESERIALIZE · MAGIC METHODS · GADGET CHAINS · PHAR"
          fill={C.muted}
          fontFamily={MONO}
          fontSize={22}
          letterSpacing={3}
          y={276}
        />
      </Node>
    </Node>,
  );

  const RECAP = [
    { n: "1", head: "SPOT THE PREFIX", body: 'a:2: / O:4:  ·  rO0AB  ·  BAh  ·  gASV', color: C.ser },
    { n: "2", head: "UNSIGNED = EDITABLE", body: "fields and byte counters, no re-signing needed", color: C.amber },
    { n: "3", head: "HOOKS LAUNCH CHAINS", body: "__wakeup · __destruct · readObject · phar metadata", color: C.coral },
    { n: "4", head: "DATA, NOT OBJECTS", body: "server-side state + schema-checked JSON", color: C.fix },
  ];
  RECAP.forEach((r, i) => {
    const x = -600 + i * 400;
    const card = new Node({ x, y: 40, opacity: 0 });
    card.add(
      <Rect width={392} height={224} fill={C.panel} stroke={r.color} lineWidth={2.5}>
        <Rect width={392} height={44} y={-90} fill={C.raised}>
          <Txt
            text={`${r.n}  ${r.head}`}
            fill={r.color}
            fontFamily={MONO}
            fontSize={19}
            fontWeight={800}
            letterSpacing={1}
            textWrap
          />
        </Rect>
        <Txt text={r.body} fill={C.blob} fontFamily={MONO} fontSize={18} width={356} textAlign="center" textWrap y={16} />
      </Rect>,
    );
    w16().add(card);
    cards.push(card);
    const a = new Line({ points: [[x, -240], [x, -72]], stroke: C.rule, lineWidth: 2 });
    a.end(0);
    w16().add(a);
    anchors.push(a);
  });

  yield* shot(
    "16",
    (function* (): ThreadGenerator {
      const budget = D["16"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w16().opacity(1, 0.5, easeOutCubic);
      yield* recap().opacity(1, 0.4, easeOutCubic);
      yield* loop16().opacity(1, 0.3);
      for (const l of loop16().links) l.end(1);
      loop16().dimAll();
      for (let i = 0; i < 5; i++) {
        loop16().lit(i, C.mint);
        yield* waitFor(0.22);
      }
      // callouts light left to right with the narration
      for (let i = 0; i < cards.length; i++) {
        yield* all(
          cards[i].opacity(1, 0.26, easeOutCubic),
          cards[i].position.y(26, 0.3, easeOutBack),
          anchors[i].end(1, 0.24, easeOutCubic),
        );
        loop16().lit(i === 3 ? 1 : i === 2 ? 4 : i, RECAP[i].color);
        yield* waitFor(0.18);
      }
      // sever the deserialize arrow, drop the shield in
      const untilSever = budget * 0.66;
      if (T() < untilSever) yield* waitFor(untilSever - T());
      yield* all(slash().opacity(1, 0.2), shield().opacity(1, 0.35, easeOutBack));
      loop16().dead(3, "schema-checked JSON");
      yield* waitFor(0.9);
      // clean cut to the end card (and hide the caption rail so the card is clean)
      yield* all(
        recap().opacity(0, 0.45, easeInCubic),
        shield().opacity(0, 0.35),
        ...cards.map((c) => c.opacity(0, 0.35)),
        ...anchors.map((a) => a.opacity(0, 0.35)),
        cap.opacity(0, 0.4),
      );
      yield* endCard().opacity(1, 0.55, easeOutCubic);
      yield* all(
        endCard().scale(1.012, 1.6, easeInOutCubic),
        cameraTravel(stage(), "push", 2.2),
      );
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w16(),
  );
});
