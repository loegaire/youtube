// Short host-05-check — Host header verification checklist: six probes, from
// Collaborator swap to a password reset with a forged Host every time.
// Vertical Shorts TEMPLATE v3 (1080x1920, final size): authored from the
// master's block 15 (scene-compiler-host, 440.833-471.550 s). D[id] durations
// come from the master caption cues; sum(D) === span (30.717 s).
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
  "0": 6.578, // Audit with six probes. Swap Host for a Collaborator domain ...
  "1": 4.934, // Send an absolute URI in the request line with a different Host.
  "2": 6.166, // Duplicate the Host header, then add X-Forwarded-Host, X-Host, X-Original-URL.
  "3": 8.223, // Fuzz the last octet of 192.168.0 from 0 through 255.
  "4": 4.816, // And request a password reset with a forged Host every time.
};
const CAPS: Record<string, string> = {
  "0":
    "Audit with six probes. Swap Host for a Collaborator domain and watch for " +
    "an outbound fetch.",
  "1": "Send an absolute URI in the request line with a different Host.",
  "2":
    "Duplicate the Host header, then add X Forwarded Host, X Host, and X " +
    "Original URL.",
  "3":
    "Fuzz the last octet of one nine two dot one six eight dot zero from zero " +
    "through two five five.",
  "4": "And request a password reset with a forged Host every time.",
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
      <ShortHeader text={"HOST HEADER · AUDIT CHECKLIST"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-580}
        w={1020}
        h={190}
        title="HOST HEADER AUDIT"
        tone={C.mint}
        lines={[{ t: "six probes", c: C.amber }]}
        fs={42}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-320}
        w={1020}
        h={180}
        title="PROBE 1 · SWAP HOST"
        tone={C.amber}
        lines={[{ t: "Host: <collaborator domain>", c: C.flaw }]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-60}
        w={1020}
        h={180}
        title="WATCH FOR"
        tone={C.mint}
        lines={[{ t: "an outbound fetch", c: C.safe }]}
        fs={40}
        titleFs={30}
      />
      <Stamp y={140} text="PROBE 1 / 6" color={C.mint} size={44} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-560}
        w={1020}
        h={180}
        title="REQUEST LINE"
        tone={C.mint}
        lines={[{ t: "GET http://<other-host>/ HTTP/1.1", c: C.data }]}
        fs={34}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-300}
        w={1020}
        h={180}
        title="HOST HEADER"
        tone={C.amber}
        lines={[{ t: "Host: <expected-host>", c: C.amber }]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-40}
        w={1020}
        h={180}
        title="THE PROBE"
        tone={C.amber}
        lines={[{ t: "the two disagree", c: C.flaw }]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={160} text="PROBE 2 / 6" color={C.amber} size={44} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-560}
        w={1020}
        h={210}
        title="DUPLICATE THE HOST"
        tone={C.amber}
        lines={[
          { t: "Host: expected-host", c: C.amber },
          { t: "Host: forged-host", c: C.flaw },
        ]}
        fs={34}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-220}
        w={1020}
        h={260}
        title="ADD THREE HEADERS"
        tone={C.amber}
        lines={[
          { t: "X-Forwarded-Host: forged-host", c: C.flaw },
          { t: "X-Host: forged-host", c: C.flaw },
          { t: "X-Original-URL: /admin", c: C.flaw },
        ]}
        fs={34}
        titleFs={30}
      />
      <Stamp y={50} text="PROBE 3 + 4 / 6" color={C.flaw} size={42} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-570}
        w={1020}
        h={210}
        title="FUZZ THE LAST OCTET"
        tone={C.mint}
        lines={[
          { t: "192.168.0.0", c: C.data },
          { t: "192.168.0.255", c: C.data },
        ]}
        fs={38}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-320}
        w={1020}
        h={180}
        title="RANGE"
        tone={C.amber}
        lines={[{ t: "0 through 255", c: C.amber }]}
        fs={38}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-70}
        w={1020}
        h={200}
        title="IN THE HOST HEADER"
        tone={C.amber}
        lines={[{ t: "Host: 192.168.0.1", c: C.flaw }]}
        fs={38}
        titleFs={30}
      />
      <Stamp y={120} text="PROBE 5 / 6" color={C.flaw} size={44} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-420}
        w={1020}
        h={180}
        title="PASSWORD RESET"
        tone={C.mint}
        lines={[{ t: "request a password reset", c: C.ink }]}
        fs={36}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-170}
        w={1020}
        h={190}
        title="EVERY TIME"
        tone={C.amber}
        lines={[{ t: "Host: <forged-host>", c: C.flaw }]}
        fs={38}
        titleFs={30}
      />
      <Stamp y={80} text="PROBE 6 / 6" color={C.flaw} size={44} rotate={-3} />
    </Node>,
  );

  // ---------------- shot 0 — audit with six probes, probe 1: Collaborator
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.3, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.22);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.48);
      yield* k[2].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.72);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — probe 2: absolute URI, different Host
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.26);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.5);
      yield* k[2].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.74);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — probes 3 + 4: duplicate Host, override headers
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.3);
      yield* k[1].opacity(1, 0.28, easeOutCubic);
      yield* p.at(0.64);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — probe 5: fuzz the last octet 0..255
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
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
    w3(),
  );

  // ---------------- shot 4 — probe 6: password reset with a forged Host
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
