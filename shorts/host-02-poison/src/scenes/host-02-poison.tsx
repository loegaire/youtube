// Short host-02-poison — walkthrough: basic password reset poisoning via Burp
// Repeater (block 6 of the host-header master, 153.383-186.600 s). Vertical
// Shorts TEMPLATE v2. D[id] from the master caption cues; sum(D) === span (33.217 s).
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
  "0": 4.765, // PortSwigger's basic password reset poisoning lab walks it end to end.
  "1": 7.797, // Request a reset for your own account and read the mail. The link carries temp forgot password token.
  "2": 6.064, // In Repeater, swap Host for your exploit server, change username to carlos, and send.
  "3": 7.363, // Carlos clicks, your access log records the token, and you paste it into the genuine reset URL.
  "4": 7.228, // The mail was never forged. Only the domain inside it moved. One header from account takeover.
};
const CAPS: Record<string, string> = {
  "0": "PortSwigger's basic password reset poisoning lab walks it end to end.",
  "1":
    "Request a reset for your own account and read the mail. " +
    "The link carries temp forgot password token.",
  "2":
    "In Repeater, swap Host for your exploit server, change username to carlos, and send.",
  "3":
    "Carlos clicks, your access log records the token, " +
    "and you paste it into the genuine reset URL.",
  "4":
    "The mail was never forged. Only the domain inside it moved. " +
    "One header from account takeover.",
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
      <ShortHeader text={"PASSWORD RESET · POISONING"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-520}
        w={1020}
        h={270}
        title="PORTSWIGGER LAB"
        tone={C.mint}
        lines={[
          { t: "Basic password reset", c: C.ink },
          { t: "poisoning", c: C.ink },
          { t: "walkthrough", c: C.muted },
        ]}
        fs={40}
        titleFs={32}
      />
      <Stamp y={-260} text="END TO END" color={C.amber} size={54} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-630}
        w={1020}
        h={160}
        title="1 · YOUR OWN ACCOUNT"
        tone={C.mint}
        lines={[{ t: "request a reset · read the mail", c: C.data }]}
        fs={34}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-440}
        w={1020}
        h={180}
        title="2 · THE RESET LINK"
        tone={C.amber}
        lines={[{ t: "temp forgot password token", c: C.data }]}
        fs={36}
        titleFs={32}
      />
      <Stamp y={-245} text="TOKEN IN THE LINK" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-610}
        w={1020}
        h={170}
        title="REPEATER · SWAP HOST"
        tone={C.flaw}
        lines={[{ t: "Host: your exploit server", c: C.flaw }]}
        fs={36}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-410}
        w={1020}
        h={170}
        title="REPEATER · CHANGE USERNAME"
        tone={C.mint}
        lines={[{ t: "username: carlos", c: C.data }]}
        fs={36}
        titleFs={32}
      />
      <Stamp y={-220} text="THEN SEND" color={C.amber} size={56} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-650}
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
        y={-470}
        w={1020}
        h={160}
        title="2 · YOUR ACCESS LOG"
        tone={C.flaw}
        lines={[{ t: "records the token", c: C.flaw }]}
        fs={36}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-290}
        w={1020}
        h={170}
        title="3 · GENUINE RESET URL"
        tone={C.safe}
        lines={[{ t: "paste the token in", c: C.safe }]}
        fs={36}
        titleFs={32}
      />
      <Stamp y={-130} text="STOLEN TOKEN · REAL URL" color={C.flaw} size={42} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w4} opacity={0}>
      <VCard
        opacity={0}
        y={-610}
        w={1020}
        h={180}
        title="THE MAIL"
        tone={C.mint}
        lines={[{ t: "was never forged", c: C.safe }]}
        fs={38}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-405}
        w={1020}
        h={180}
        title="ONLY THE DOMAIN"
        tone={C.amber}
        lines={[{ t: "inside it moved", c: C.data }]}
        fs={38}
        titleFs={32}
      />
      <Stamp y={-200} text="ONE HEADER -> TAKEOVER" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  // ---------------- shot 0 — the lab, walked end to end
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

  // ---------------- shot 1 — your own reset, then the token in the link
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.62);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.86);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — Repeater: swap Host, change username, send
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.42);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.72);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — click, token in the log, paste into the real URL
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.28);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.56);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.84);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.06, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );

  // ---------------- shot 4 — nothing forged; only the domain moved
  yield* shots.run(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      yield* w4().opacity(1, 0.3, easeOutCubic);
      const k = w4().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.34);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.76);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.06, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w4(),
  );
});
