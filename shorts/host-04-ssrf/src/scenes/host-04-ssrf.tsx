// Short host-04-ssrf — routing-based SSRF into the intranet: Host: 192.168.0.1
// and a Collaborator domain make the middleware fetch outbound.
// Vertical Shorts TEMPLATE v3 (1080x1920, final size): authored from the
// master's block 9 (scene-compiler-host, 251.050-281.950 s). D[id] durations
// come from the master caption cues; sum(D) === span (30.900 s).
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
  "0": 1.937, // Push the same trick inward.
  "1": 7.747, // Replace Host with a Collaborator domain and watch the middleware fetch it ...
  "2": 8.134, // Then fuzz the last octet of 192.168.0 from 0 through 255.
  "3": 8.522, // One address answers with a 302 to /admin ...
  "4": 4.560, // That is routing-based SSRF, and the only input was Host.
};
const CAPS: Record<string, string> = {
  "0": "Push the same trick inward.",
  "1":
    "Replace Host with a Collaborator domain and watch the middleware fetch it, " +
    "which proves the header drives an outbound request.",
  "2":
    "Then fuzz the last octet of one nine two dot one six eight dot zero " +
    "from zero through two five five.",
  "3":
    "One address answers with a three zero two to slash admin, an intranet panel " +
    "that was never meant to face the internet.",
  "4": "That is routing based SSRF, and the only input was Host.",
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
      <ShortHeader text={"HOST HEADER · ROUTING SSRF"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-420}
        w={1020}
        h={190}
        title="SAME TRICK"
        tone={C.amber}
        lines={[{ t: "push it inward", c: C.ink }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-160}
        w={1020}
        h={190}
        title="TARGET"
        tone={C.mint}
        lines={[{ t: "the intranet", c: C.mint }]}
        fs={40}
        titleFs={30}
      />
      <Stamp y={80} text="SSRF · INWARD" color={C.amber} size={44} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-570}
        w={1020}
        h={180}
        title="REPLACE HOST"
        tone={C.amber}
        lines={[{ t: "Host: <collaborator domain>", c: C.flaw }]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-310}
        w={1020}
        h={180}
        title="COLLABORATOR"
        tone={C.mint}
        lines={[{ t: "the middleware fetched it", c: C.safe }]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-40}
        w={1020}
        h={220}
        title="WHAT IT PROVES"
        tone={C.amber}
        lines={[
          { t: "the header drives", c: C.ink },
          { t: "an outbound request", c: C.amber },
        ]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={180} text="HEADER -> OUTBOUND" color={C.flaw} size={40} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-570}
        w={1020}
        h={190}
        title="FUZZ THE LAST OCTET"
        tone={C.mint}
        lines={[{ t: "192.168.0.x", c: C.data }]}
        fs={42}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-310}
        w={1020}
        h={180}
        title="SWEEP"
        tone={C.amber}
        lines={[{ t: "0 through 255", c: C.amber }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-50}
        w={1020}
        h={210}
        title="IN THE HOST HEADER"
        tone={C.amber}
        lines={[{ t: "Host: 192.168.0.1", c: C.flaw }]}
        fs={38}
        titleFs={30}
      />
      <Stamp y={170} text="0 -> 255" color={C.flaw} size={46} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-560}
        w={1020}
        h={190}
        title="ONE ADDRESS ANSWERS"
        tone={C.mint}
        lines={[{ t: "302 -> /admin", c: C.safe }]}
        fs={42}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-270}
        w={1020}
        h={220}
        title="INTRANET PANEL"
        tone={C.amber}
        lines={[
          { t: "/admin", c: C.data },
          { t: "never meant to face the internet", c: C.ink },
        ]}
        fs={34}
        titleFs={30}
      />
      <Stamp y={20} text="302 -> /ADMIN" color={C.safe} size={44} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-470}
        w={1020}
        h={220}
        title="ROUTING-BASED SSRF"
        tone={C.mint}
        lines={[
          { t: "Host: 192.168.0.1", c: C.flaw },
          { t: "-> intranet /admin", c: C.safe },
        ]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-180}
        w={1020}
        h={190}
        title="ONLY INPUT"
        tone={C.amber}
        lines={[{ t: "Host", c: C.flaw }]}
        fs={48}
        titleFs={30}
      />
      <Stamp y={50} text="ROUTING SSRF" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  // ---------------- shot 0 — push the same trick inward
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.26, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.02);
      yield* k[0].opacity(1, 0.16, easeOutCubic);
      yield* p.at(0.3);
      yield* k[1].opacity(1, 0.16, easeOutCubic);
      yield* p.at(0.56);
      yield* all(k[2].opacity(1, 0.16, easeOutCubic), k[2].scale(1.06, 0.16, easeOutCubic));
      yield* k[2].scale(1, 0.14, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — Collaborator domain proves the outbound fetch
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.24);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.5);
      yield* k[2].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.72);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — fuzz the last octet 0..255
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.03);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.24);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.5);
      yield* k[2].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.72);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — one address answers 302 to /admin
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.32);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.64);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — routing-based SSRF, the only input was Host
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.32);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.64);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
