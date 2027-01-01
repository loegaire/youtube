// Short gql-01-cold — ONE request, 100 password guesses (GraphQL alias batching).
// Vertical Shorts TEMPLATE v2 (1080x1920, final size, S = 1.0): authored from
// the master's block 1 (scene-compiler-graphql, 0.000-30.917 s).
// D[id] durations come from the master caption cues; sum(D) === span (30.917 s).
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
  FlowArrow,
  ShortHeader,
  ShotRunner,
  Stamp,
  VCard,
  pacer,
} from "../components";

const D: Record<string, number> = {
  "0": 4.802,   // One HTTP request opens this login form one hundred times.
  "1": 11.526,  // The body is a single GraphQL mutation with aliases ...
  "2": 4.802,   // The response lists every attempt, and one returns success true.
  "3": 5.283,   // No rate limiter fired, because the limiter counted requests, not operations.
  "4": 4.504,   // That is PortSwigger's Bypassing GraphQL brute force protections lab.
};
const CAPS: Record<string, string> = {
  "0": "One HTTP request opens this login form one hundred times.",
  "1":
    "The body is a single GraphQL mutation with aliases, bruteforce zero through ninety-nine, " +
    "each trying a different password for carlos from PortSwigger's authentication wordlist.",
  "2": "The response lists every attempt, and one returns success true.",
  "3": "No rate limiter fired, because the limiter counted requests, not operations.",
  "4": "That is PortSwigger's Bypassing GraphQL brute force protections lab.",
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
      <ShortHeader text={"GRAPHQL · ALIAS BATCHING"} />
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
        w={1000}
        h={210}
        title="ONE HTTP REQUEST"
        tone={C.mint}
        lines={[{ t: "POST /graphql", c: C.data }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-210}
        w={1000}
        h={250}
        title="ONE LOGIN FORM"
        tone={C.amber}
        lines={[
          { t: "username: carlos", c: C.data },
          { t: "password: ????", c: C.flaw },
        ]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={110} text="x 100 ATTEMPTS" color={C.flaw} size={48} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-585}
        w={1020}
        h={230}
        title="THE BODY · ALIASES"
        tone={C.mint}
        lines={[
          { t: 'bruteforce0:  login(pw:"123456")', c: C.data },
          { t: 'bruteforce1:  login(pw:"password")', c: C.data },
        ]}
        fs={33}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-350}
        w={1020}
        h={104}
        title=""
        tone={C.dim}
        lines={[{ t: "...  100 aliases in one mutation  ...", c: C.muted }]}
        fs={32}
      />
      <VCard
        opacity={0}
        y={-155}
        w={1020}
        h={210}
        title="EACH ALIAS = ONE GUESS"
        tone={C.amber}
        lines={[
          { t: "carlos · PortSwigger wordlist", c: C.ink },
          { t: "one password per alias", c: C.muted },
        ]}
        fs={32}
        titleFs={30}
      />
      <Stamp y={95} text="ONE REQUEST -> 100 GUESSES" color={C.flaw} size={38} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-500}
        w={1020}
        h={330}
        title="RESPONSE · EVERY ATTEMPT LISTED"
        tone={C.mint}
        lines={[
          { t: "bruteforce0    success: false", c: C.muted },
          { t: "bruteforce25   success: false", c: C.muted },
          { t: "bruteforce42   success: TRUE", c: C.safe },
          { t: "bruteforce99   success: false", c: C.muted },
        ]}
        fs={33}
        titleFs={29}
      />
      <Stamp y={-90} text="SUCCESS: TRUE" color={C.safe} size={46} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-520}
        w={1020}
        h={200}
        title="WHAT THE LIMITER COUNTED"
        tone={C.amber}
        lines={[{ t: "requests seen:       1", c: C.data }]}
        fs={36}
        titleFs={28}
      />
      <VCard
        opacity={0}
        y={-290}
        w={1020}
        h={200}
        title="WHAT ACTUALLY RAN"
        tone={C.amber}
        lines={[{ t: "login operations:  100", c: C.flaw }]}
        fs={36}
        titleFs={28}
      />
      <Stamp y={-30} text="NO LIMITER FIRED" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-480}
        w={1020}
        h={300}
        title="PORTSWIGGER LAB"
        tone={C.mint}
        lines={[
          { t: "Bypassing GraphQL", c: C.ink },
          { t: "brute force protections", c: C.ink },
          { t: "APPRENTICE · 5 labs", c: C.muted },
        ]}
        fs={36}
        titleFs={30}
      />
      <FlowArrow y={-230} color={C.rule} />
      <VCard
        opacity={0}
        y={-50}
        w={1020}
        h={180}
        title="GOAL"
        tone={C.amber}
        lines={[{ t: "access carlos's account", c: C.data }]}
        fs={34}
        titleFs={28}
      />
    </Node>,
  );

  // ---------------- shot 0 — the hook
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.3, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.24);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.5);
      yield* all(k[2].opacity(1, 0.28, easeOutCubic), k[2].scale(1.06, 0.28, easeOutCubic));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — the aliased mutation
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.03);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.22);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.4);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.66);
      yield* all(k[3].opacity(1, 0.3, easeOutCubic), k[3].scale(1.06, 0.3, easeOutCubic));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — the response list
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.5);
      yield* all(k[1].opacity(1, 0.26, easeOutCubic), k[1].scale(1.08, 0.26, easeOutBack));
      yield* k[1].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — the limiter counted requests
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.3);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.56);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutCubic));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — the lab card
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.36);
      yield* k[1].opacity(1, 0.24, easeOutCubic);
      yield* p.at(0.5);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
