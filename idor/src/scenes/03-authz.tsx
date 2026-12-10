// Scene 03 — AUTHENTICATION ≠ AUTHORIZATION: request-flow diagram, happy path,
// the 1043 switch, the cobwebbed podium, then the scripted scrape.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  Bouncer,
  CaptionRail,
  C,
  FA,
  MONO,
  DatabaseStack,
  InvoiceDoc,
  Packet,
  Person,
  ServerNode,
  Tag,
  AuthPodium,
  cameraTravel,
  cascadeIn,
  drawPaths,
} from "../components";
import { Line } from "@motion-canvas/2d";

const D: Record<string, number> = { "7": 6.54, "8": 9.9, "9": 8.78, "10": 17.26 };

const CAPS: Record<string, string> = {
  "7": "Here is where developers get tripped up: they confuse authentication with authorization.",
  "8": "When Alice logs in and requests her invoice, the server checks her session cookie. \u201cAre you logged in?\u201d Yes. Access granted.",
  "9": "When Alice changes 1042 to 1043, the server checks her cookie again. \u201cAre you still logged in?\u201d Yes!",
  "10": "The server never asks the second question — \u201cDoes Alice actually own invoice 1043?\u201d — so it hands over Bob's data. Scripted from 1 to 100,000, the whole database is gone in minutes.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const root = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="TWO QUESTIONS, ONE ASKED" index="03" />
      <Node ref={stage}>
        <Node ref={root} />
      </Node>
      {cap}
    </>,
  );

  function* shot(id: string, body: ThreadGenerator) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        yield* body;
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // --- persistent diagram ----------------------------------------------------
  const diagram = createRef<Node>();
  const alice = createRef<Node>();
  const server = createRef<Node>();
  const db = createRef<DatabaseStack>();
  const bouncer = createRef<Bouncer>();
  const podium = createRef<AuthPodium>();
  const linkLines = createRef<Node>();
  const invoiceFly = createRef<Node>();
  const docA = createRef<Node>();
  const docB = createRef<Node>();

  root().add(
    <Node ref={diagram} opacity={0}>
      {/* links */}
      <Node ref={linkLines}>
        <Line points={[[-560, -40], [-190, -40]]} stroke={C.rule} lineWidth={3} />
        <Line points={[[190, -40], [460, -40]]} stroke={C.rule} lineWidth={3} />
      </Node>
      {/* actors */}
      <Node ref={alice} x={-720} y={-40}>
        <Person name="ALICE" color={C.mint} scale={0.9} />
        <Tag text={`${FA.idBadge} ID 101`} color={C.mint} size={19} y={130} />
      </Node>
      <ServerNode ref={server} x={0} y={-40} />
      <DatabaseStack ref={db} x={690} y={-60} scale={0.92} />
      {/* stations */}
      <Bouncer ref={bouncer} x={-190} y={300} scale={0.88} opacity={0} />
      <AuthPodium ref={podium} x={330} y={250} scale={0.85} opacity={0} />
      {/* flying invoice (two prebuilt docs) */}
      <Node ref={invoiceFly} opacity={0}>
        <Node ref={docA}>
          <InvoiceDoc invId="#1042" owner="ALICE" ownerColor={C.mint} scale={0.62} />
        </Node>
        <Node ref={docB} opacity={0}>
          <InvoiceDoc invId="#1043" owner="BOB" ownerColor={C.amber} scale={0.62} />
        </Node>
      </Node>
    </Node>,
  );

  // @shot 7 — build the diagram
  yield* shot("7", (function* (): ThreadGenerator {
    let t = 0;
    yield* diagram().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cascadeIn([alice(), server(), db()], 0.14, 0.6);
    t += 0.6 + 2 * 0.14;
    yield* drawPaths(linkLines().children() as Line[], 0.15, 0.5);
    t += 0.8;
    yield* all(
      bouncer().opacity(1, 0.5, easeOutCubic),
      bouncer().y(260, 0.5, easeOutCubic),
      podium().opacity(1, 0.5, easeOutCubic),
      podium().y(220, 0.5, easeOutCubic),
      cameraTravel(stage(), "push", 0.8),
    );
    t += 0.8;
    yield* waitFor(Math.max(0.02, D["7"] - 0.6 - t));
  })());

  // helper: fly a packet from a to b
  function* flyPacket(pkt: Node, from: [number, number], to: [number, number], d: number): ThreadGenerator {
    pkt.position(from);
    pkt.opacity(1, 0.12);
    yield* pkt.position(to, d - 0.12, easeInOutCubic);
    yield* pkt.opacity(0, 0.12);
  }

  // @shot 8 — happy path: authenticated AND authorized (her own invoice)
  const pkt1 = createRef<Node>();
  diagram().add(
    <Node ref={pkt1} opacity={0}>
      <Packet label="GET /api/invoices/1042" sub="Cookie: session=alice…" color={C.mintSoft} w={520} />
    </Node>,
  );
  yield* shot("8", (function* (): ThreadGenerator {
    let t = 0;
    yield* flyPacket(pkt1(), [-620, -40], [-240, -40], 1.0);
    t += 1.0;
    yield* bouncer().verdict(true, "\u201cAre you logged in?\u201d — YES");
    t += 0.9;
    const reqArrow = linkLines().children()[1] as Line;
    yield* reqArrow.stroke(C.mint, 0.3);
    t += 0.3;
    yield* db().fetch("#1042", C.mint);
    t += 0.9;
    // invoice returns to Alice
    yield* all(
      invoiceFly().opacity(1, 0.2),
      invoiceFly().position([690, -60], 0),
    );
    t += 0.2;
    yield* all(invoiceFly().position([0, -40], 0.7, easeInOutCubic));
    t += 0.7;
    yield* all(invoiceFly().position([-620, -40], 0.7, easeInOutCubic));
    t += 0.7;
    yield* invoiceFly().opacity(0, 0.2);
    t += 0.2;
    yield* cameraTravel(stage(), "track-left", 0.9);
    t += 0.9;
    yield* waitFor(Math.max(0.02, D["8"] - 0.6 - t));
  })());

  // @shot 9 — the switch: 1042 → 1043
  const pkt2 = createRef<Node>();
  diagram().add(
    <Node ref={pkt2} opacity={0}>
      <Packet label="GET /api/invoices/1043" sub="Cookie: session=alice…" color={C.amber} w={520} />
    </Node>,
  );
  yield* shot("9", (function* (): ThreadGenerator {
    let t = 0;
    // the id flips in mid-air
    pkt2().position([-620, -40]);
    pkt2().opacity(1, 0.2);
    t += 0.2;
    yield* pkt2().position([-420, -40], 0.4, easeInOutCubic);
    t += 0.4;
    yield* all(
      pkt2().scale(1.08, 0.25, easeOutCubic),
      cameraTravel(stage(), "tilt-left", 0.8),
    );
    t += 0.4;
    yield* pkt2().scale(1, 0.2, easeInOutCubic);
    t += 0.2;
    yield* pkt2().position([-240, -40], 0.5, easeInOutCubic);
    t += 0.5;
    // bouncer: still logged in!
    yield* bouncer().verdict(true, "\u201cStill logged in?\u201d — YES");
    t += 0.9;
    // the podium stays cobwebbed and empty while the packet walks past it
    const webs = podium().webs();
    yield* all(
      webs.rotation(4, 0.3, easeInOutCubic),
      webs.rotation(-4, 0.3, easeInOutCubic),
    );
    t += 0.6;
    yield* pkt2().position([460, -40], 0.8, easeInOutCubic);
    t += 0.8;
    yield* db().fetch("#1043", C.coral);
    t += 0.9;
    // Bob's invoice flies straight back to Alice
    docA().opacity(0);
    docB().opacity(1);
    yield* all(
      invoiceFly().opacity(1, 0.2),
      invoiceFly().position([690, -60], 0),
    );
    t += 0.2;
    yield* all(invoiceFly().position([0, -40], 0.6, easeInOutCubic));
    t += 0.6;
    yield* all(invoiceFly().position([-620, -40], 0.6, easeInOutCubic));
    t += 0.6;
    yield* invoiceFly().opacity(0, 0.15);
    t += 0.15;
    yield* cameraTravel(stage(), "drop", 0.8);
    t += 0.8;
    yield* waitFor(Math.max(0.02, D["9"] - 0.6 - t));
  })());

  // @shot 10 — the second question + the scripted scrape
  const questionCard = createRef<Rect>();
  const attacker = createRef<Node>();
  const scraped = createSignal(0);
  const scrapeChip = createRef<Node>();
  const stream = createRef<Node>();

  root().add(
    <>
      <Rect
        ref={questionCard}
        width={900}
        height={190}
        y={-20}
        fill={C.panel}
        stroke={C.amber}
        lineWidth={3}
        opacity={0}
      >
        <Txt text="THE SECOND QUESTION — NEVER ASKED" fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={700} letterSpacing={2} y={-62} />
        <Txt text={"\u201cDoes Alice actually own invoice #1043?\u201d"} fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={700} y={4} />
        <Txt text={"AUTHENTICATION \u2260 AUTHORIZATION"} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} y={58} letterSpacing={2} />
      </Rect>
      <Node ref={attacker} x={-720} y={-40} opacity={0}>
        <Rect width={190} height={190} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text={FA.userSecret} fontFamily={MONO} fontSize={62} fill={C.coral} y={-20} />
          <Txt text="ATTACKER" fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} y={54} letterSpacing={2} />
        </Rect>
      </Node>
      <Node ref={stream} />
      <Node ref={scrapeChip} x={690} y={-330} opacity={0}>
        <Rect width={430} height={58} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt
            text={() => `INVOICES SCRAPED: ${Math.floor(scraped()).toLocaleString("en-US")}`}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={24}
            fontWeight={700}
          />
        </Rect>
      </Node>
    </>,
  );

  // pre-build the scrape packet stream
  const streamLabels = ["\u2026/1", "\u2026/2", "\u2026/3", "\u2026/10", "\u2026/500", "\u2026/9999", "\u2026/50000", "\u2026/100000"];
  const streamNodes: Node[] = [];
  for (const label of streamLabels) {
    const ref = createRef<Node>();
    stream().add(
      <Node ref={ref} opacity={0}>
        <Packet label={`GET /api/invoices${label}`} color={C.coral} w={470} />
      </Node>,
    );
    streamNodes.push(ref());
  }

  yield* shot("10", (function* (): ThreadGenerator {
    let t = 0;
    // the missing question
    yield* all(
      questionCard().opacity(1, 0.4, easeOutCubic),
      questionCard().scale(1.04, 0.4, easeOutCubic),
      cameraTravel(stage(), "pull", 0.8),
    );
    t += 0.8;
    yield* questionCard().scale(1, 0.25, easeInOutCubic);
    t += 0.25;
    yield* waitFor(1.2);
    t += 1.2;
    // dim the diagram, arm the attacker
    yield* all(
      questionCard().opacity(0, 0.35, easeInCubic),
      diagram().opacity(0.32, 0.5, easeInCubic),
      attacker().opacity(1, 0.5, easeOutCubic),
      podium().y(560, 0.5, easeInCubic),
      bouncer().y(560, 0.5, easeInCubic),
    );
    t += 0.5;
    yield* scrapeChip().opacity(1, 0.3);
    t += 0.3;
    // rapid-fire scrape + counter
    const fly = (function* (): ThreadGenerator {
      for (const node of streamNodes) {
        node.position([-560, -40]);
        node.opacity(1, 0.06);
        yield* node.position([460, -40], 0.26, easeInOutCubic);
        node.opacity(0, 0.06);
        yield* waitFor(0.05);
      }
    })();
    yield* all(fly, scraped(100000, 2.9, easeInOutCubic));
    t += 2.9;
    // verdict
    yield* cameraTravel(stage(), "push", 0.7);
    t += 0.7;
    yield* waitFor(Math.max(0.02, D["10"] - 0.6 - t));
  })());
});
