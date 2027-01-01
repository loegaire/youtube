// Short host-03-bypass — Host header authentication bypass: GET /admin with
// Host: localhost and the back end treats you as local.
// Vertical Shorts TEMPLATE v3 (1080x1920, final size): authored from the
// master's block 8 (scene-compiler-host, 217.467-251.050 s). D[id] durations
// come from the master caption cues; sum(D) === span (33.583 s).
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
  "0": 3.414,  // Routing is the second half of the story.
  "1": 10.243, // In the authentication bypass lab, robots.txt points at /admin ...
  "2": 6.402,  // Send the same request with Host localhost ...
  "3": 9.389,  // The access check was a string comparison against a header you control ...
  "4": 4.135,  // One GET to /admin/delete removes carlos.
};
const CAPS: Record<string, string> = {
  "0": "Routing is the second half of the story.",
  "1":
    "In the authentication bypass lab, robots dot txt points at slash admin, " +
    "and slash admin answers that the panel is for local users only.",
  "2": "Send the same request with Host localhost, and the back end treats you as local.",
  "3":
    "The access check was a string comparison against a header you control. " +
    "No password, no token, no exploit file, just a word.",
  "4": "One GET to slash admin slash delete removes carlos.",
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
      <ShortHeader text={"HOST HEADER · AUTH BYPASS"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-430}
        w={1020}
        h={190}
        title="HOST HEADER · AUTH BYPASS"
        tone={C.mint}
        lines={[{ t: "routing is the second half", c: C.amber }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-160}
        w={1020}
        h={190}
        title="WHAT ROUTES"
        tone={C.amber}
        lines={[{ t: "Host: <value you choose>", c: C.flaw }]}
        fs={40}
        titleFs={30}
      />
      <Stamp y={90} text="THE SECOND HALF" color={C.mint} size={42} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-520}
        w={1020}
        h={180}
        title="ROBOTS.TXT"
        tone={C.mint}
        lines={[{ t: "Disallow: /admin", c: C.data }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-220}
        w={1020}
        h={210}
        title="/ADMIN"
        tone={C.amber}
        lines={[
          { t: "the panel is for", c: C.ink },
          { t: "local users only", c: C.amber },
        ]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={40} text="LOCAL USERS ONLY" color={C.amber} size={44} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-500}
        w={1020}
        h={210}
        title="THE SAME REQUEST"
        tone={C.mint}
        lines={[
          { t: "GET /admin", c: C.data },
          { t: "Host: localhost", c: C.flaw },
        ]}
        fs={38}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-210}
        w={1020}
        h={180}
        title="THE BACK END SEES"
        tone={C.amber}
        lines={[{ t: "local", c: C.safe }]}
        fs={44}
        titleFs={30}
      />
      <Stamp y={20} text="TREATED AS LOCAL" color={C.safe} size={42} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-560}
        w={1020}
        h={210}
        title="THE ACCESS CHECK"
        tone={C.mint}
        lines={[
          { t: 'if (Host === "localhost")', c: C.data },
          { t: "a string comparison", c: C.muted },
        ]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-240}
        w={1020}
        h={250}
        title="NOT REQUIRED"
        tone={C.amber}
        lines={[
          { t: "no password", c: C.muted },
          { t: "no token", c: C.muted },
          { t: "no exploit file", c: C.muted },
        ]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={20} text="JUST A WORD" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-470}
        w={1020}
        h={210}
        title="ONE GET"
        tone={C.mint}
        lines={[
          { t: "GET /admin/delete", c: C.data },
          { t: "Host: localhost", c: C.flaw },
        ]}
        fs={38}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-180}
        w={1020}
        h={180}
        title="REMOVES"
        tone={C.amber}
        lines={[{ t: "carlos", c: C.flaw }]}
        fs={44}
        titleFs={30}
      />
      <Stamp y={40} text="CARLOS REMOVED" color={C.flaw} size={44} rotate={-4} />
    </Node>,
  );

  // ---------------- shot 0 — routing is the second half
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.3, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.36);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.64);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutCubic));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — robots.txt -> /admin, local users only
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.34);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.64);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — Host: localhost
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.36);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.66);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — a string comparison against a header you control
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.03);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.32);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.62);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutCubic));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — one GET to /admin/delete removes carlos
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.34);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.64);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
