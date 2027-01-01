// Short host-01-cold — cold open: resetting carlos's password with one Host
// header (block 1 of the host-header master, 0.000-26.317 s). Vertical Shorts
// TEMPLATE v2. D[id] from the master caption cues; sum(D) === span (26.317 s).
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
  "0": 3.495, // A password reset form takes one field, the username.
  "1": 5.05,  // Send it for carlos, but change one header, Host, to the attacker's domain.
  "2": 4.66,  // The app builds the reset link from that header and mails it.
  "3": 6.603, // Carlos clicks, the token lands in the attacker's access log, and the attacker sets a new password.
  "4": 6.509, // The server did nothing wrong by its own logic. It believed a header the client wrote.
};
const CAPS: Record<string, string> = {
  "0": "A password reset form takes one field, the username.",
  "1": "Send it for carlos, but change one header, Host, to the attacker's domain.",
  "2": "The app builds the reset link from that header and mails it.",
  "3":
    "Carlos clicks, the token lands in the attacker's access log, " +
    "and the attacker sets a new password.",
  "4": "The server did nothing wrong by its own logic. It believed a header the client wrote.",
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
      <ShortHeader text={"PASSWORD RESET · HOST HEADER"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-470}
        w={1000}
        h={240}
        title="PASSWORD RESET FORM"
        tone={C.mint}
        lines={[{ t: "username:  ______", c: C.data }]}
        fs={44}
        titleFs={32}
      />
      <Stamp y={-220} text="ONE FIELD · USERNAME" color={C.amber} size={44} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-610}
        w={1020}
        h={170}
        title="SEND IT FOR CARLOS"
        tone={C.mint}
        lines={[{ t: "username: carlos", c: C.data }]}
        fs={38}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-405}
        w={1020}
        h={170}
        title="CHANGE ONE HEADER"
        tone={C.flaw}
        lines={[{ t: "Host: attacker's domain", c: C.flaw }]}
        fs={38}
        titleFs={32}
      />
      <Stamp y={-215} text="HOST = ATTACKER DOMAIN" color={C.flaw} size={44} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-580}
        w={1020}
        h={180}
        title="THE APP BUILDS THE LINK"
        tone={C.mint}
        lines={[{ t: "from the Host header", c: C.data }]}
        fs={38}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-380}
        w={1020}
        h={170}
        title="AND MAILS IT"
        tone={C.amber}
        lines={[{ t: "to carlos", c: C.data }]}
        fs={38}
        titleFs={32}
      />
      <Stamp y={-180} text="LINK POINTS AT ATTACKER" color={C.flaw} size={42} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-660}
        w={1020}
        h={160}
        title="1 · CARLOS CLICKS"
        tone={C.mint}
        lines={[{ t: "opens the reset link", c: C.data }]}
        fs={36}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-480}
        w={1020}
        h={160}
        title="2 · ATTACKER'S LOG"
        tone={C.flaw}
        lines={[{ t: "the token lands here", c: C.flaw }]}
        fs={36}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-300}
        w={1020}
        h={170}
        title="3 · NEW PASSWORD"
        tone={C.flaw}
        lines={[{ t: "set by the attacker", c: C.flaw }]}
        fs={36}
        titleFs={32}
      />
      <Stamp y={-130} text="ACCOUNT TAKEN OVER" color={C.flaw} size={48} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-600}
        w={1020}
        h={210}
        title="THE SERVER"
        tone={C.mint}
        lines={[
          { t: "did nothing wrong", c: C.ink },
          { t: "by its own logic", c: C.muted },
        ]}
        fs={36}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-350}
        w={1020}
        h={170}
        title="IT BELIEVED"
        tone={C.flaw}
        lines={[{ t: "a header the client wrote", c: C.flaw }]}
        fs={36}
        titleFs={32}
      />
      <Stamp y={-160} text="TRUSTED THE CLIENT HEADER" color={C.flaw} size={40} rotate={-4} />
    </Node>,
  );

  // ---------------- shot 0 — the reset form takes one field
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.3, easeOutCubic);
      const k = w0().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.52);
      yield* all(k[1].opacity(1, 0.26, easeOutCubic), k[1].scale(1.06, 0.26, easeOutBack));
      yield* k[1].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — one header changed: Host
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.38);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.74);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — the link is built from the header, then mailed
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.44);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.76);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — click, token in the log, new password
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.26);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.62);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.84);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.06, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — the server trusted the client's header
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.5);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.78);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
