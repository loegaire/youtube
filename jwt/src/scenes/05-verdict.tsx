// Scene 05 — PART 5: JWTS VS SESSIONS + END CARD. Comparison table, then the
// four checks end card with the three-color token graphic.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via shot().
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  linear,
  useTime,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  MONO,
  cameraTravel,
} from "../components";
import { CompareTable, TokenBar } from "../components";

const D: Record<string, number> = { "22": 43.85, "23": 13.86 };

const CAPS: Record<string, string> = {
  "22": "Because of that revocation tradeoff, JWTs only make sense when you actually need what they give you. They shine when multiple independent services or domains need to verify user identity without hammering a single central database, or when you are implementing standards like OAuth 2.0 and OpenID Connect. If you are building a single-backend web application where instant logout and simple session control matter more than horizontal statelessness, a standard HttpOnly session cookie backed by Redis or Postgres is easier to manage and gives you far fewer ways to introduce subtle security bugs.",
  "23": "Keep those four checks in mind—verify the signature, pin the algorithm, validate your claims, and keep tokens short-lived—and you will avoid almost every JWT mistake in production.",
};

// real values (HS256, secret "secret123" — as cracked in Part 3)
const B64_HDR = "eyJhbG...VCJ9";
const B64_PL = "eyJzdW...AwfQ";
const B64_SIG = "SWcp-tEdX3RFkqi8b78Ao_fQ4KR_FU0ZgJ1WIuXeEy8";

function EndChip({
  icon,
  text,
  color,
  x,
  y,
}: {
  icon: string;
  text: string;
  color: string;
  x: number;
  y: number;
}) {
  return (
    <Node x={x} y={y}>
      <Rect width={420} height={150} fill={C.panel} stroke={color} lineWidth={3}>
        <Txt text={icon} fill={color} fontFamily={MONO} fontSize={44} y={-34} />
        <Txt text={text} fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={800} y={38} letterSpacing={1} />
      </Rect>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="JWTS VS SESSIONS" index="05" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  let lastWorlds: Node[] = [];
  function* shot(id: string, body: ThreadGenerator, world?: Node) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    clock(0); // per-shot reset so clock() reads scene time 1:1 inside the body
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        // clear the previous shot's stage nodes — nothing is cleared automatically
        for (const w of lastWorlds) {
          if (w !== world) yield* w.opacity(0, 0.4);
        }
        lastWorlds = world ? [world] : [];
        yield* body;
        // top off to the exact budget — measured from the clock, not the t ledger
        const spent = clock() - 0.3;
        const remain = d - 0.6 - spent;
        if (remain > 0.02) yield* waitFor(remain);
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // ---------------- shot 22: comparison table -------------------------------
  const w22 = createRef<Node>();
  const table = createRef<CompareTable>();

  stage().add(
    <Node ref={w22} opacity={0}>
      <CompareTable
        ref={table}
        left={[
          "Microservices verifying identity without a central DB",
          "OAuth 2.0 / OpenID Connect standards",
          "Cross-domain APIs",
          "Short-lived authorization",
        ]}
        right={[
          "Single monolithic backends",
          "Banking / high-security apps — instant forced logout",
          "Simpler state management",
        ]}
      />
    </Node>,
  );

  yield* shot("22", (function* (): ThreadGenerator {
    yield* w22().opacity(1, 0.5, easeOutCubic);
    for (const row of table().rows) {
      yield* row.opacity(1, 0.4, easeOutCubic);
    }
    yield* cameraTravel(stage(), "push", 0.9);
    let idle = D["22"] - 0.6 - 0.5 - 0.9 - 4 * 0.4 - 0.2;
    while (idle > 0.9) {
      yield* table().y(7, 0.45, easeInOutCubic);
      yield* table().y(0, 0.45, easeInOutCubic);
      idle -= 0.9;
    }
    if (idle > 0.02) yield* waitFor(idle);
  })(), w22());

  // ---------------- shot 23: end card ---------------------------------------
  const w23 = createRef<Node>();
  const miniBar = createRef<Node>();
  const chips = createRef<Node>();

  stage().add(
    <Node ref={w23} opacity={0}>
      <Node ref={miniBar} y={-330}>
        <TokenBar parts={[B64_HDR, B64_PL, B64_SIG]} fs={17} gap={12} />
      </Node>
      <Txt text="FOUR CHECKS — NO JWT MISTAKES" fill={C.ink} fontFamily={MONO} fontSize={54} fontWeight={800} letterSpacing={4} y={-190} />
      <Node ref={chips}>
        <EndChip icon={FA.pen} text="VERIFY SIGNATURE" color={C.sig} x={-450} y={-30} />
        <EndChip icon={FA.listCheck} text="PIN THE ALGORITHM" color={C.header} x={450} y={-30} />
        <EndChip icon={FA.clipboardCheck} text="VALIDATE CLAIMS" color={C.payload} x={-450} y={160} />
        <EndChip icon={FA.hourglass} text="KEEP SHORT-LIVED" color={C.warn} x={450} y={160} />
      </Node>
    </Node>,
  );

  yield* shot("23", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["23"] - 0.6;

    yield* w23().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    const chipNodes = chips().children();
    for (const chip of chipNodes) {
      chip.opacity(0, 0);
      yield* all(chip.opacity(1, 0.3, easeOutCubic), chip.scale(1.08, 0.3, easeOutCubic));
      yield* chip.scale(1, 0.2);
      t += 0.5;
    }
    yield* cameraTravel(stage(), "push", 0.9);
    t += 0.9;
    let idle = budget - t;
    while (idle > 1.0) {
      yield* all((miniBar().children()[0] as Node).scale(1.04, 0.45, easeInOutCubic));
      yield* all((miniBar().children()[0] as Node).scale(1, 0.45, easeInOutCubic));
      idle -= 0.9;
    }
  })(), w23());
});
