// Short gql-05-fix — the detection checklist and the fix (block 18 of the
// GraphQL master, 535.567-563.467 s). Vertical Shorts TEMPLATE v2.
// D[id] durations come from the master caption cues; sum(D) === span (27.9 s).
import { Node, Rect, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  C,
  CaptionRail,
  ShortHeader,
  ShotRunner,
  Stamp,
  VCard,
  pacer,
} from "../components";

const D: Record<string, number> = {
  "0": 5.816, // Verify four things before you report: the endpoint with a universal query,
  "1": 7.859, // the schema through introspection or suggestions, the field list through error text, and a hundred aliased attempts against the limiter.
  "2": 6.158, // Then fix configuration and resolvers together: JSON POST only with a validated content type,
  "3": 4.25,  // introspection and suggestions off, depth and alias caps, per-operation rate limits,
  "4": 3.817, // and authorization plus parameterized queries in every resolver.
};
const CAPS: Record<string, string> = {
  "0": "Verify four things before you report: the endpoint with a universal query,",
  "1":
    "the schema through introspection or suggestions, the field list through error text, " +
    "and a hundred aliased attempts against the limiter.",
  "2":
    "Then fix configuration and resolvers together: JSON POST only with a validated content type,",
  "3": "introspection and suggestions off, depth and alias caps, per-operation rate limits,",
  "4": "and authorization plus parameterized queries in every resolver.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const w0 = createRef<Node>();
  const w1 = createRef<Node>();
  const w2 = createRef<Node>();
  const w3 = createRef<Node>();
  const w4 = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"GRAPHQL · DETECT + FIX"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-500}
        w={1020}
        h={290}
        title="REPORT CHECKLIST"
        tone={C.mint}
        lines={[
          { t: "1  endpoint · universal query", c: C.data },
          { t: "2  schema · introspection or suggestions", c: C.muted },
          { t: "3  field list · error text", c: C.muted },
          { t: "4  100 aliased attempts · limiter", c: C.muted },
        ]}
        fs={32}
        titleFs={32}
      />
      <Stamp y={-210} text="VERIFY 4 THINGS" color={C.flaw} size={48} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-630}
        w={1020}
        h={170}
        title="2 · SCHEMA"
        tone={C.amber}
        lines={[{ t: "introspection or suggestions", c: C.data }]}
        fs={34}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-455}
        w={1020}
        h={160}
        title="3 · FIELD LIST"
        tone={C.amber}
        lines={[{ t: "leaked through error text", c: C.data }]}
        fs={34}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-285}
        w={1020}
        h={160}
        title="4 · ALIASED ATTEMPTS"
        tone={C.flaw}
        lines={[{ t: "100 aliases vs the limiter", c: C.flaw }]}
        fs={34}
        titleFs={32}
      />
      <Stamp y={-120} text="THREE MORE CHECKS" color={C.flaw} size={44} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-620}
        w={1020}
        h={234}
        title="THE FIX"
        tone={C.mint}
        lines={[
          { t: "configuration", c: C.ink },
          { t: "+ resolvers", c: C.ink },
          { t: "together", c: C.muted },
        ]}
        fs={34}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-385}
        w={1020}
        h={170}
        title="JSON POST ONLY"
        tone={C.safe}
        lines={[{ t: "validated content type", c: C.data }]}
        fs={34}
        titleFs={32}
      />
      <Stamp y={-200} text="BOTH LAYERS" color={C.safe} size={52} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-590}
        w={1020}
        h={190}
        title="SCHEMA · OFF"
        tone={C.safe}
        lines={[
          { t: "introspection off", c: C.data },
          { t: "suggestions off", c: C.data },
        ]}
        fs={34}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-380}
        w={1020}
        h={190}
        title="QUERY · CAPPED"
        tone={C.safe}
        lines={[
          { t: "depth + alias caps", c: C.data },
          { t: "per-operation rate limits", c: C.data },
        ]}
        fs={34}
        titleFs={32}
      />
      <Stamp y={-190} text="CAPS + LIMITS" color={C.safe} size={50} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-520}
        w={1020}
        h={210}
        title="EVERY RESOLVER"
        tone={C.safe}
        lines={[
          { t: "authorization", c: C.data },
          { t: "parameterized queries", c: C.data },
        ]}
        fs={38}
        titleFs={32}
      />
      <Stamp y={-300} text="AUTHZ + PARAMETERIZED" color={C.safe} size={42} rotate={-4} />
    </Node>,
  );

  // ---------------- shot 0 — the four checks to verify before reporting
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.3, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.56);
      yield* all(k[1].opacity(1, 0.26, easeOutCubic), k[1].scale(1.06, 0.26, easeOutBack));
      yield* k[1].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — schema, field list, aliased attempts
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.3);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.64);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.86);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.06, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — the fix: config and resolvers together
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.4);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.7);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — introspection off, caps, rate limits
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.36);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.62);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — authorization + parameterized queries
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.5);
      yield* all(k[1].opacity(1, 0.26, easeOutCubic), k[1].scale(1.06, 0.26, easeOutBack));
      yield* k[1].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
