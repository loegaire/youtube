// Short gql-04-csrf — lab five: form-urlencoded GraphQL skips the preflight,
// so a self-submitting HTML form runs changeEmail with the victim's cookie.
// Vertical Shorts TEMPLATE v2 (1080x1920, final size, S = 1.0): authored from
// the master's block 15 (Lab five: form encoding reopens CSRF,
// 450.500-487.667 s). D[id] durations come from the master caption cues;
// sum(D) === span (37.167 s).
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
  "0": 4.542,  // Lab five is Performing CSRF exploits over GraphQL.
  "1": 13.403, // Email change is a mutation ... accepts x-www-form-urlencoded ... no preflight.
  "2": 11.242, // Build an HTML form posting to /graphql ... auto submit from the exploit server.
  "3": 7.98,   // Victim's cookie rides along ... response echoes the new address in session.
};
const CAPS: Record<string, string> = {
  "0": "Lab five is Performing CSRF exploits over GraphQL.",
  "1":
    "The email change is a mutation, and the endpoint also accepts content type x dash w w w dash " +
    "form dash urlencoded, which a browser can send cross-site without a preflight.",
  "2":
    "Build an HTML form posting to slash graphql with query, operationName changeEmail, and " +
    "variables holding the new email, then auto submit it from the exploit server.",
  "3":
    "The victim's cookie rides along, their email changes, and the response echoes the new " +
    "address inside their session.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const w0 = createRef<Node>();
  const w1 = createRef<Node>();
  const w2 = createRef<Node>();
  const w3 = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"GRAPHQL · CSRF"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  stage().add(
    <Node ref={w0} opacity={0}>
      <VCard
        opacity={0}
        y={-620}
        w={1020}
        h={230}
        title="PORTSWIGGER · LAB 5"
        tone={C.mint}
        lines={[
          { t: "Performing CSRF exploits", c: C.ink },
          { t: "over GraphQL", c: C.ink },
        ]}
        fs={40}
        titleFs={32}
      />
      <VCard
        opacity={0}
        y={-380}
        w={1020}
        h={170}
        title="THE MUTATION"
        tone={C.amber}
        lines={[{ t: "changeEmail", c: C.data }]}
        fs={40}
        titleFs={30}
      />
      <Stamp y={-180} text="CSRF OVER GRAPHQL" color={C.flaw} size={46} rotate={-4} />
    </Node>,
  );

  stage().add(
    <Node ref={w1} opacity={0}>
      <VCard
        opacity={0}
        y={-650}
        w={1020}
        h={180}
        title="THE EMAIL CHANGE"
        tone={C.mint}
        lines={[{ t: "mutation · changeEmail", c: C.data }]}
        fs={34}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-440}
        w={1020}
        h={180}
        title="ALSO ACCEPTS"
        tone={C.amber}
        lines={[{ t: "x-www-form-urlencoded", c: C.flaw }]}
        fs={38}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-220}
        w={1020}
        h={210}
        title="WHAT A BROWSER CAN DO"
        tone={C.mint}
        lines={[
          { t: "send it cross-site", c: C.ink },
          { t: "no preflight", c: C.safe },
        ]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={-30} text="CROSS-SITE · NO PREFLIGHT" color={C.flaw} size={42} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w2} opacity={0}>
      <VCard
        opacity={0}
        y={-655}
        w={1020}
        h={190}
        title="HTML FORM"
        tone={C.mint}
        lines={[
          { t: '<form action="/graphql"', c: C.data },
          { t: '      method="POST">', c: C.data },
        ]}
        fs={34}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-420}
        w={1020}
        h={240}
        title="THE FIELDS"
        tone={C.mint}
        lines={[
          { t: "query", c: C.data },
          { t: "operationName=changeEmail", c: C.data },
          { t: "variables · new email", c: C.flaw },
        ]}
        fs={34}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-185}
        w={1020}
        h={190}
        title="THEN"
        tone={C.amber}
        lines={[
          { t: "auto submit it", c: C.ink },
          { t: "from the exploit server", c: C.amber },
        ]}
        fs={34}
        titleFs={30}
      />
      <Stamp y={-30} text="AUTO-SUBMIT FROM EXPLOIT SERVER" color={C.flaw} size={38} rotate={-3} />
    </Node>,
  );

  stage().add(
    <Node ref={w3} opacity={0}>
      <VCard
        opacity={0}
        y={-640}
        w={1020}
        h={180}
        title="THE VICTIM'S COOKIE"
        tone={C.amber}
        lines={[{ t: "rides along", c: C.flaw }]}
        fs={40}
        titleFs={30}
      />
      <VCard
        opacity={0}
        y={-420}
        w={1020}
        h={200}
        title="THE RESPONSE"
        tone={C.mint}
        lines={[
          { t: "echoes the new address", c: C.data },
          { t: "inside their session", c: C.muted },
        ]}
        fs={36}
        titleFs={30}
      />
      <Stamp y={-190} text="EMAIL CHANGED IN SESSION" color={C.safe} size={42} rotate={-4} />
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
      yield* p.at(0.42);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.72);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w0(),
  );

  // ---------------- shot 1 — form-urlencoded skips the preflight
  yield* shots.run(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      yield* w1().opacity(1, 0.3, easeOutCubic);
      const k = w1().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.22);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.6);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.82);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  // ---------------- shot 2 — build the self-submitting HTML form
  yield* shots.run(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      yield* w2().opacity(1, 0.3, easeOutCubic);
      const k = w2().children() as Node[];
      yield* p.at(0.03);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.24);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.62);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.84);
      yield* all(k[3].opacity(1, 0.26, easeOutCubic), k[3].scale(1.08, 0.26, easeOutBack));
      yield* k[3].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );

  // ---------------- shot 3 — the cookie rides along, the email changes
  yield* shots.run(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      yield* w3().opacity(1, 0.3, easeOutCubic);
      const k = w3().children() as Node[];
      yield* p.at(0.05);
      yield* k[0].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.46);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.78);
      yield* all(k[2].opacity(1, 0.26, easeOutCubic), k[2].scale(1.08, 0.26, easeOutBack));
      yield* k[2].scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w3(),
  );
});
