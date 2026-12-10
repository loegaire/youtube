// Scene 05 — THE FIX: split code, the diagram returns, the podium goes on duty,
// the firewall gate bounces 1043 with a 403 stamp.
import { Node, NodeProps, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  AuthPodium,
  CodePanel,
  DatabaseStack,
  FirewallGate,
  Packet,
  Person,
  ServerNode,
  Stamp,
  Tag,
  cameraTravel,
  type Span,
} from "../components";
import { Line } from "@motion-canvas/2d";

const D: Record<string, number> = { "14": 4.14, "15": 12.62, "16": 10.7 };

const CAPS: Record<string, string> = {
  "14": "The real fix is simple, and it must happen on the server.",
  "15": "Never trust an ID from the client. On every fetch, edit, or delete, verify the authenticated user actually has permission to touch that object.",
  "16": "Even better, scope queries to the logged-in user's session ID. No match? Reject with 403 Forbidden.",
};

const M = C.muted;

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const root = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE FIX" index="05" />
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

  const vLine: Span[][] = [
    [
      { t: "invoice ", c: C.ink },
      { t: "= ", c: M },
      { t: "db.get(", c: C.mint },
      { t: "Invoice", c: C.amber },
      { t: ", ", c: M },
      { t: "invoice_id", c: C.mintSoft },
      { t: ")", c: M },
    ],
    [
      { t: "return ", c: C.mint },
      { t: "invoice", c: C.ink },
    ],
  ];
  const sLine: Span[][] = [
    vLine[0],
    [
      { t: "if ", c: C.mint },
      { t: "invoice.owner_id", c: C.ink },
      { t: " != ", c: M },
      { t: "current_user.id", c: C.mintSoft },
      { t: ":", c: M },
    ],
    [
      { t: "    return ", c: C.mint },
      { t: "403", c: C.coral },
      { t: "  ", c: M },
      { t: "# Forbidden", c: M },
    ],
    [
      { t: "return ", c: C.mint },
      { t: "invoice", c: C.ink },
    ],
  ];

  // --- shot 14: split code -----------------------------------------------------
  const codeWrap = createRef<Node>();
  const vuln = createRef<CodePanel>();
  const secure = createRef<CodePanel>();

  root().add(
    <Node ref={codeWrap} opacity={0}>
      <CodePanel ref={vuln} x={-440} y={-20} w={780} h={260} title="VULNERABLE — TRUSTS THE CLIENT" accent={C.coral} opacity={0} />
      <CodePanel ref={secure} x={440} y={-20} w={780} h={400} title="SECURE — VERIFIES OWNERSHIP" accent={C.mint} opacity={0} />
      <Tag text={`${FA.server} THE FIX — SERVER SIDE, EVERY TIME`} color={C.mint} size={24} y={-330} opacity={0} />
    </Node>,
  );
  vuln().setLines(vLine);
  secure().setLines(sLine);
  const headline = codeWrap().children()[2];

  // @shot 14
  yield* shot("14", (function* (): ThreadGenerator {
    let t = 0;
    yield* codeWrap().opacity(1, 0.3);
    t += 0.3;
    yield* all(
      vuln().opacity(1, 0.5, easeOutCubic),
      vuln().x(-540, 0.5, easeOutCubic),
      secure().opacity(1, 0.5, easeOutCubic),
      secure().x(540, 0.5, easeOutCubic),
    );
    t += 0.5;
    yield* vuln().revealLines(0.6);
    t += 0.6;
    yield* secure().revealLines(1.2);
    t += 1.2;
    yield* headline.opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* waitFor(Math.max(0.02, D["14"] - 0.6 - t));
  })());

  // --- shot 15: diagram returns, podium on duty, gate builds --------------------
  const mini = createRef<Node>();
  const alice2 = createRef<Node>();
  const server2 = createRef<Node>();
  const db3 = createRef<DatabaseStack>();
  const bouncer2 = createRef<Bouncer>();
  const podium2 = createRef<AuthPodium>();
  const gate = createRef<Node>();
  const gateRef = createRef<FirewallGate>();
  const scopeChip = createRef<Node>();

  root().add(
    <Node ref={mini} opacity={0}>
      <Line points={[[-470, 150], [-190, 150]]} stroke={C.rule} lineWidth={3} />
      <Line points={[[190, 150], [450, 150]]} stroke={C.rule} lineWidth={3} />
      <Node ref={alice2} x={-640} y={150} scale={0.72}>
        <Person name="ALICE" color={C.mint} />
      </Node>
      <ServerNode ref={server2} x={0} y={150} scale={0.75} />
      <DatabaseStack ref={db3} x={660} y={130} scale={0.66} />
      <Bouncer ref={bouncer2} x={-190} y={330} scale={0.62} />
      <AuthPodium ref={podium2} x={240} y={300} scale={0.62} />
      <Node ref={gate} x={240} y={250} opacity={0}>
        <FirewallGate ref={gateRef} w={420} h={300} scale={0.8} />
      </Node>
      <Node ref={scopeChip} x={440} y={250} opacity={0}>
        <Rect width={560} height={58} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Txt
            text={`${FA.database} scope: WHERE owner = session.user.id`}
            fill={C.amber}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={700}
          />
        </Rect>
      </Node>
    </Node>,
  );

  // @shot 15
  yield* shot("15", (function* (): ThreadGenerator {
    let t = 0;
    // code steps up and back
    yield* all(
      vuln().scale(0.6, 0.7, easeInOutCubic),
      vuln().y(-330, 0.7, easeInOutCubic),
      secure().scale(0.6, 0.7, easeInOutCubic),
      secure().y(-330, 0.7, easeInOutCubic),
      headline.opacity(0, 0.4, easeInCubic),
    );
    t += 0.7;
    // diagram returns below
    yield* all(mini().opacity(1, 0.4, easeOutCubic), cameraTravel(stage(), "drop", 0.8));
    t += 0.8;
    // cobwebs vanish — the podium goes on duty
    yield* podium2().sweep(0.8);
    t += 0.8;
    // the gate slams down
    gate().y(-500);
    gate().opacity(1, 0);
    yield* gate().y(0, 0.45, easeInCubic);
    t += 0.45;
    yield* stage().x(7, 0.07, easeInOutCubic);
    yield* stage().x(-7, 0.07, easeInOutCubic);
    yield* stage().x(0, 0.08, easeInOutCubic);
    t += 0.22;
    yield* scopeChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* waitFor(Math.max(0.02, D["15"] - 0.6 - t));
  })());

  // --- shot 16: 1043 hits the gate ----------------------------------------------
  const pkt = createRef<Node>();
  const stamp403 = createRef<Node>();

  mini().add(
    <>
      <Node ref={pkt} opacity={0}>
        <Packet label="GET /api/invoices/1043" sub="Cookie: session=alice…" color={C.amber} w={520} scale={0.9} y={150} />
      </Node>
      <Node ref={stamp403} x={0} y={-40} opacity={0}>
        <Stamp text="403 FORBIDDEN" w={480} />
      </Node>
    </>,
  );

  // @shot 16
  yield* shot("16", (function* (): ThreadGenerator {
    let t = 0;
    // packet heads for the server
    pkt().position([-470, 150]);
    pkt().opacity(1, 0.15);
    t += 0.15;
    yield* pkt().position([30, 150], 0.7, easeInOutCubic);
    t += 0.7;
    // the gate bounces it back, coral
    yield* all(
      pkt().position([120, 150], 0.15, easeInCubic),
      cameraTravel(stage(), "push", 0.6),
    );
    t += 0.15;
    (pkt().children()[0].children()[0] as Rect).stroke(C.coral, 0);
    yield* pkt().position([-470, 150], 0.55, easeOutCubic);
    t += 0.55;
    yield* pkt().opacity(0, 0.2);
    t += 0.2;
    // the stamp lands
    stamp403().scale(2.4, 0);
    stamp403().opacity(0, 0);
    stamp403().rotation(-10, 0);
    yield* all(
      stamp403().opacity(1, 0.14, easeOutCubic),
      stamp403().scale(1, 0.14, easeOutCubic),
      stamp403().rotation(-3, 0.14, easeOutCubic),
    );
    t += 0.14;
    yield* waitFor(0.5);
    t += 0.5;
    yield* stamp403().opacity(0, 0.35, easeInCubic);
    t += 0.35;
    // secure panel pulses — ownership verified
    yield* secure().box().lineWidth(5, 0.3, easeOutCubic);
    t += 0.3;
    yield* secure().box().lineWidth(2.5, 0.4, easeInOutCubic);
    t += 0.4;
    yield* cameraTravel(stage(), "pull", 0.8);
    t += 0.8;
    yield* waitFor(Math.max(0.02, D["16"] - 0.6 - t));
  })());
});
