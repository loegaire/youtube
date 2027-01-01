// Short gql-02-hidden — finding a hidden GraphQL endpoint, then reading the
// schema past an introspection regex with a single newline.
// Vertical Shorts TEMPLATE v2 (1080x1920, final size, S = 1.0): authored from
// the master's block 6 (Walkthrough: Finding a hidden GraphQL endpoint,
// 163.333-202.050 s). D[id] durations come from the master caption cues;
// sum(D) === span (38.717 s).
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
  "0": 3.554,  // Lab three is Finding a hidden GraphQL endpoint.
  "1": 12.087, // GET /api answers Query not present ... reply confirms GraphQL.
  "2": 5.181,  // Introspection is blocked by a regex matching __schema {.
  "3": 8.202,  // Insert a newline after the schema keyword ... regex misses.
  "4": 9.693,  // With the schema recovered, send deleteOrganizationUser id 3.
};
const CAPS: Record<string, string> = {
  "0": "Lab three is Finding a hidden GraphQL endpoint.",
  "1":
    "GET slash api answers Query not present, so append question mark query equals query open brace " +
    "underscore underscore typename close brace and the reply confirms a GraphQL endpoint.",
  "2": "Introspection is blocked by a regex matching underscore underscore schema open brace.",
  "3":
    "Insert a newline after the schema keyword, before the opening brace, and the regex misses " +
    "while GraphQL ignores it.",
  "4":
    "With the schema recovered, send the deleteOrganizationUser mutation with id three, the numeric " +
    "user id straight from that dump, to remove carlos.",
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
      <ShortHeader text={"GRAPHQL · HIDDEN ENDPOINT"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-560}
        w={1020}
        h={280}
        title="PORTSWIGGER · LAB 3"
        tone={C.mint}
        lines={[
          { t: "Finding a hidden", c: C.ink },
          { t: "GraphQL endpoint", c: C.ink },
        ]}
        fs={44}
        titleFs={32}
      />
      <Stamp y={-270} text="HIDDEN ENDPOINT" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-615}
        w={1020}
        h={170}
        title="THE PATH"
        tone={C.mint}
        lines={[{ t: "GET /api", c: C.data }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-430}
        w={1020}
        h={180}
        title="WHAT IT ANSWERS"
        tone={C.amber}
        lines={[{ t: "Query not present", c: C.amber }]}
        fs={38}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-235}
        w={1020}
        h={190}
        title="APPEND THE QUERY"
        tone={C.amber}
        lines={[{ t: "GET /api?query={__typename}", c: C.flaw }]}
        fs={34}
        titleFs={30}
      />
      <Stamp y={-60} text="GRAPHQL CONFIRMED" color={C.safe} size={44} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-560}
        w={1020}
        h={180}
        title="TRY INTROSPECTION"
        tone={C.mint}
        lines={[{ t: "__schema {", c: C.data }]}
        fs={44}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-350}
        w={1020}
        h={180}
        title="THE REGEX MATCHES"
        tone={C.amber}
        lines={[{ t: "__schema{", c: C.flaw }]}
        fs={40}
        titleFs={30}
      />
      <Stamp y={-130} text="INTROSPECTION BLOCKED" color={C.flaw} size={42} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-630}
        w={1020}
        h={180}
        title="WHAT THE FILTER EXPECTS"
        tone={C.amber}
        lines={[{ t: "__schema {", c: C.data }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-410}
        w={1020}
        h={240}
        title="THE TRICK · NEWLINE"
        tone={C.mint}
        lines={[
          { t: "__schema", c: C.data },
          { t: "{", c: C.flaw },
        ]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-190}
        w={1020}
        h={180}
        title="WHY IT WORKS"
        tone={C.mint}
        lines={[{ t: "GraphQL ignores the newline", c: C.safe }]}
        fs={34}
        titleFs={30}
      />
      <Stamp y={-30} text="REGEX MISSES" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-630}
        w={1020}
        h={220}
        title="RECOVERED · SEND IT"
        tone={C.mint}
        lines={[
          { t: "deleteOrganizationUser(", c: C.data },
          { t: "  id: 3)", c: C.flaw },
        ]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-410}
        w={1020}
        h={170}
        title="WHERE id 3 CAME FROM"
        tone={C.amber}
        lines={[{ t: "the schema dump", c: C.amber }]}
        fs={38}
        titleFs={30}
      />
      <Stamp y={-210} text="CARLOS REMOVED" color={C.safe} size={46} rotate={-4} />
    </Node>,
  );

  // ---------------- shot 0 — the lab hook
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.3, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.5);
      yield* all(k[1].opacity(1, 0.26, easeOutCubic), k[1].scale(1.08, 0.26, easeOutBack));
      yield* k[1].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — probe /api, append the query
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.18);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.4);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.7);
      yield* all(k[3].opacity(1, 0.28, easeOutCubic), k[3].scale(1.08, 0.28, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — introspection blocked by the regex
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.24);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.6);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutCubic));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — the newline that skips the regex
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.16);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.48);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.78);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — deleteOrganizationUser with id 3
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.05);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.36);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.78);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
