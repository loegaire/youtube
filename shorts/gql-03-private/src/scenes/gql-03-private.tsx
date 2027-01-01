// Short gql-03-private — lab two: a getUser resolver that returns username and
// password for any small integer id, with no field-level authorization.
// Vertical Shorts TEMPLATE v2 (1080x1920, final size, S = 1.0): authored from
// the master's block 10 (Lab two: credentials in a resolver nobody guarded,
// 298.500-331.733 s). D[id] durations come from the master caption cues;
// sum(D) === span (33.233 s).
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
  "0": 7.255, // Lab two ... login is a GraphQL mutation carrying username and password.
  "1": 4.759, // Run introspection, save the queries to Burp's site map, and read them.
  "2": 5.552, // A getUser query returns username and password and takes a direct id.
  "3": 8.725, // Send it with id zero, then id one ... never guarded ...
  "4": 6.942, // Administrator's credentials ... log in and delete carlos ... no field-level auth.
};
const CAPS: Record<string, string> = {
  "0":
    "Lab two is Accidental exposure of private GraphQL fields. " +
    "Login is a GraphQL mutation carrying username and password.",
  "1": "Run introspection, save the queries to Burp's site map, and read them.",
  "2": "A getUser query returns a user's username and password and takes a direct id.",
  "3":
    "Send it with id zero, then id one, a small integer the resolver never guarded, " +
    "the same weakness as the private-post lab.",
  "4":
    "The response is the administrator's credentials. Log in and delete carlos. " +
    "The resolver had no field-level authorization.",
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
      <ShortHeader text={"GRAPHQL · PRIVATE FIELDS"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-600}
        w={1020}
        h={260}
        title="PORTSWIGGER · LAB 2"
        tone={C.mint}
        lines={[
          { t: "Accidental exposure", c: C.ink },
          { t: "of private GraphQL fields", c: C.ink },
        ]}
        fs={40}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-350}
        w={1020}
        h={200}
        title="LOGIN · ONE MUTATION"
        tone={C.amber}
        lines={[
          { t: "mutation {", c: C.data },
          { t: "  login(username, password)", c: C.data },
        ]}
        fs={34}
        titleFs={30}
      />
      <Stamp y={-150} text="ACCIDENTAL EXPOSURE" color={C.flaw} size={44} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-570}
        w={1020}
        h={180}
        title="STEP 1 · INTROSPECTION"
        tone={C.mint}
        lines={[{ t: "__schema", c: C.data }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-360}
        w={1020}
        h={200}
        title="STEP 2 · BURP SITE MAP"
        tone={C.amber}
        lines={[
          { t: "save the queries", c: C.data },
          { t: "read them", c: C.ink },
        ]}
        fs={34}
        titleFs={30}
      />
      <Stamp y={-160} text="QUERIES IN SITE MAP" color={C.mint} size={42} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-600}
        w={1020}
        h={290}
        title="THE QUERY · getUser"
        tone={C.mint}
        lines={[
          { t: "getUser(id: ...) {", c: C.data },
          { t: "  username", c: C.data },
          { t: "  password", c: C.flaw },
          { t: "}", c: C.data },
        ]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-290}
        w={1020}
        h={170}
        title="WHAT IT TAKES"
        tone={C.amber}
        lines={[{ t: "a direct id", c: C.amber }]}
        fs={38}
        titleFs={30}
      />
      <Stamp y={-100} text="USERNAME + PASSWORD" color={C.flaw} size={44} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-630}
        w={1020}
        h={170}
        title="FIRST · id 0"
        tone={C.amber}
        lines={[{ t: "getUser(id: 0)", c: C.flaw }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-450}
        w={1020}
        h={170}
        title="THEN · id 1"
        tone={C.amber}
        lines={[{ t: "getUser(id: 1)", c: C.flaw }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-250}
        w={1020}
        h={180}
        title="THE RESOLVER"
        tone={C.mint}
        lines={[{ t: "never guarded the id", c: C.amber }]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={-50} text="SAME AS PRIVATE-POST LAB" color={C.flaw} size={40} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-630}
        w={1020}
        h={220}
        title="THE RESPONSE"
        tone={C.mint}
        lines={[
          { t: "administrator's", c: C.safe },
          { t: "username + password", c: C.flaw },
        ]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-390}
        w={1020}
        h={170}
        title="THEN"
        tone={C.amber}
        lines={[{ t: "log in · delete carlos", c: C.ink }]}
        fs={38}
        titleFs={30}
      />
      <Stamp y={-190} text="NO FIELD-LEVEL AUTHORIZATION" color={C.flaw} size={40} rotate={-3} />
    </Node>,
  );

  // ---------------- shot 0 — lab two and its login mutation
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.3, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.03);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.5);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.82);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — introspection into the site map
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.05);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.42);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.72);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutCubic));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — getUser returns username and password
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
      yield* p.at(0.68);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — id 0, then id 1, never guarded
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.22);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.5);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.78);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — administrator credentials, delete carlos
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.05);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.45);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.76);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
