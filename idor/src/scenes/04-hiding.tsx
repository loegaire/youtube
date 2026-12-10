// Scene 04 — WHERE ELSE IT HIDES + THE UUID MYTH: three surfaces, shield
// deflects guesses, a leaked UUID still unlocks the object.
import { Layout, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  Browser,
  CaptionRail,
  C,
  FA,
  MONO,
  DatabaseStack,
  LeakPipe,
  Packet,
  ShieldBadge,
  Stamp,
  Tag,
  cameraTravel,
  cascadeIn,
} from "../components";

const D: Record<string, number> = { "11": 13.9, "12": 8.46, "13": 18.86 };

const CAPS: Record<string, string> = {
  "11": "IDOR doesn't just live in URLs. It hides in JSON request bodies, hidden form fields, and file downloads — read, overwrite, delete.",
  "12": "A common misconception: swap sequential numbers for random UUIDs and IDOR is fixed. It isn't.",
  "13": "UUIDs are defense-in-depth — but if one leaks through a shared link, a log, or an API response, a server without an authorization check still hands over the object.",
};

const UUID = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d";

/** one mono line built from colored spans */
function codeLine(spans: [string, string][]) {
  return (
    <Layout direction="row" gap={0} alignItems="center">
      {spans.map(([t, c]) => (
        <Txt text={t} fill={c} fontFamily={MONO} fontSize={22} />
      ))}
    </Layout>
  );
}

function SurfacePanel({
  x,
  title,
  icon,
  children,
}: {
  x: number;
  title: string;
  icon: string;
  children: any;
}) {
  return (
    <Node x={x} y={170}>
      <Rect width={520} height={300} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={520} height={46} y={-127} fill={C.raised}>
          <Txt text={`${icon}  ${title}`} fill={C.mintSoft} fontFamily={MONO} fontSize={21} fontWeight={700} x={-242} offsetX={-1} />
        </Rect>
        <Rect width={520} height={2} y={-104} fill={C.rule} />
        <Layout direction="column" gap={12} x={-230} y={-64} alignItems="start">
          {children}
        </Layout>
      </Rect>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const root = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="IT HIDES EVERYWHERE" index="04" />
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

  // --- shot 11: three surfaces -----------------------------------------------
  const world = createRef<Node>();
  const browser = createRef<Browser>();
  const jsonPanel = createRef<Node>();
  const filePanel = createRef<Node>();
  const uuidPanel = createRef<Node>();
  const amberPulses = createRef<Node>();

  root().add(
    <Node ref={world} opacity={0}>
      <Browser ref={browser} y={-290} scale={0.62} url={`https://bankapp.com/invoices/${UUID}`} w={1140} h={600} />
      <Node ref={jsonPanel} opacity={0}>
        <SurfacePanel x={-620} title="JSON BODY" icon={FA.code}>
          {[
            <Txt text="POST /api/update-profile" fill={C.mintSoft} fontFamily={MONO} fontSize={22} />,
            codeLine([["{ ", C.muted], ["\"user_id\": ", C.ink], ["1043", C.amber], [",", C.muted]]),
            codeLine([["  ", C.muted], ["\"email\": ", C.ink], ["\"attacker@x.com\"", C.mintSoft], [" }", C.muted]]),
          ]}
        </SurfacePanel>
      </Node>
      <Node ref={filePanel} opacity={0}>
        <SurfacePanel x={0} title="FILE PATH" icon={FA.fileLines}>
          {[
            <Txt text="GET /documents" fill={C.mintSoft} fontFamily={MONO} fontSize={22} />,
            codeLine([["?file=", C.muted], ["report_user2.pdf", C.amber]]),
            <Txt text="200 OK — file stream" fill={C.muted} fontFamily={MONO} fontSize={19} />,
          ]}
        </SurfacePanel>
      </Node>
      <Node ref={uuidPanel} opacity={0}>
        <SurfacePanel x={620} title="UUID URL" icon={FA.link}>
          {[
            <Txt text="GET /invoices" fill={C.mintSoft} fontFamily={MONO} fontSize={22} />,
            <Txt text={`/${UUID.slice(0, 18)}`} fill={C.amber} fontFamily={MONO} fontSize={19} />,
            <Txt text={UUID.slice(18)} fill={C.amber} fontFamily={MONO} fontSize={19} />,
            <Txt text={'random — "unhackable"'} fill={C.muted} fontFamily={MONO} fontSize={19} />,
          ]}
        </SurfacePanel>
      </Node>
      {/* amber underlines that pulse on the acted-upon params */}
      <Node ref={amberPulses}>
        <Rect width={110} height={4} x={-560} y={268} fill={C.amber} />
        <Rect width={210} height={4} x={-20} y={268} fill={C.amber} />
        <Rect width={330} height={4} x={560} y={268} fill={C.amber} />
      </Node>
    </Node>,
  );

  // @shot 11
  yield* shot("11", (function* (): ThreadGenerator {
    let t = 0;
    yield* world().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* cascadeIn([jsonPanel(), filePanel(), uuidPanel()], 0.16, 0.6);
    t += 0.92 + 0.6;
    // params pulse amber (clock-bound)
    for (const r of amberPulses().children()) {
      r.opacity(() => 0.45 + 0.55 * Math.abs(Math.sin(clock() * 2.2 + 0.4)));
    }
    t += 0.2;
    yield* cameraTravel(stage(), "tilt-right", 0.9);
    t += 0.9;
    yield* waitFor(Math.max(0.02, D["11"] - 0.6 - t));
  })());

  // --- shot 12: the shield -----------------------------------------------------
  const shield = createRef<Node>();
  const guesses = createRef<Node>();

  root().add(
    <>
      <Node ref={shield} x={620} y={-140} opacity={0}>
        <ShieldBadge text="HARD TO GUESS" />
      </Node>
      <Node ref={guesses} />
    </>,
  );
  const guessLabels = ["00000000-…", "deadbeef-…", "123e4567-…", "ffffffff-…"];
  const guessNodes: Node[] = [];
  for (const g of guessLabels) {
    const ref = createRef<Node>();
    guesses().add(
      <Node ref={ref} opacity={0}>
        <Rect width={300} height={48} fill={C.panel} stroke={C.amber} lineWidth={2}>
          <Txt text={`GET /invoices/${g}`} fill={C.amber} fontFamily={MONO} fontSize={19} />
        </Rect>
      </Node>,
    );
    guessNodes.push(ref());
  }

  // @shot 12
  yield* shot("12", (function* (): ThreadGenerator {
    let t = 0;
    // zoom to the UUID panel
    yield* all(
      stage().scale(1.45, 1.0, easeInOutCubic),
      stage().x(-279, 1.0, easeInOutCubic),
    );
    t += 1.0;
    yield* all(shield().opacity(1, 0.4, easeOutCubic), shield().y(-160, 0.4, easeOutCubic));
    t += 0.4;
    // guesses rain in and bounce off the shield
    for (const g of guessNodes) {
      g.position([-1150, [-80, 40, -140, 100][guessNodes.indexOf(g)]]);
      g.opacity(1, 0.1);
      yield* g.position([330, 40], 0.5, easeInCubic);
      t += 0.5;
      yield* all(g.position([520, -280], 0.4, easeOutCubic), g.opacity(0, 0.4, easeOutCubic));
      t += 0.4;
    }
    yield* waitFor(Math.max(0.02, D["12"] - 0.6 - t));
  })());

  // --- shot 13: the leak --------------------------------------------------------
  const pipe = createRef<LeakPipe>();
  const leakPkt = createRef<Node>();
  const db2 = createRef<DatabaseStack>();
  const okChip = createRef<Node>();
  const verdict = createRef<Node>();

  root().add(
    <>
      <LeakPipe ref={pipe} x={0} y={-310} opacity={0} label="SHARED LINK  ·  REFERRER  ·  LOGS" />
      <Node ref={leakPkt} opacity={0}>
        <Packet label={`GET /invoices/${UUID.slice(0, 13)}…`} sub="Cookie: (none)" color={C.amber} w={560} y={-120} />
      </Node>
      <DatabaseStack
        ref={db2}
        x={690}
        y={60}
        scale={0.82}
        opacity={0}
        entries={[["#1042", "ALICE"], ["#1043", "BOB"], ["9b1deb4d", "BOB"]]}
      />
      <Node ref={okChip} x={690} y={250} opacity={0}>
        <Rect width={330} height={54} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
          <Txt text={`${FA.check} 200 OK — object returned`} fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={verdict} x={-280} y={-30} opacity={0}>
        <Stamp text={'UUID \u2260 AUTHORIZATION'} w={560} />
        <Tag text="OBFUSCATION IS NOT ACCESS CONTROL" color={C.coral} size={21} y={110} />
      </Node>
    </>,
  );

  // @shot 13
  yield* shot("13", (function* (): ThreadGenerator {
    let t = 0;
    // camera resets
    yield* all(
      stage().scale(1, 0.6, easeInOutCubic),
      stage().x(0, 0.6, easeInOutCubic),
    );
    t += 0.6;
    // panels step back
    yield* all(
      jsonPanel().opacity(0.25, 0.4),
      filePanel().opacity(0.25, 0.4),
      uuidPanel().opacity(0.25, 0.4),
      amberPulses().opacity(0.2, 0.4),
      shield().opacity(0, 0.4),
    );
    t += 0.4;
    // the leak pipe drips three ways
    yield* pipe().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* pipe().drip(`t.co/inv/${UUID.slice(0, 8)}   (shared link)`);
    t += 0.35;
    yield* pipe().drip(`Referer: bankapp.com/invite/${UUID.slice(0, 8)}…`);
    t += 0.35;
    yield* pipe().drip(`app.log: GET /invoices/${UUID.slice(0, 8)}…`);
    t += 0.35;
    // the leaked uuid becomes a request the server happily answers
    yield* all(leakPkt().opacity(1, 0.35, easeOutCubic), leakPkt().y(-100, 0.35, easeOutCubic));
    t += 0.35;
    yield* all(db2().opacity(1, 0.4, easeOutCubic), db2().y(40, 0.4, easeOutCubic));
    t += 0.4;
    yield* db2().fetch("9b1deb4d", C.coral);
    t += 0.9;
    yield* okChip().opacity(1, 0.35, easeOutCubic);
    t += 0.35;
    yield* all(
      verdict().opacity(1, 0.4, easeOutCubic),
      verdict().scale(1.05, 0.25, easeOutCubic),
      cameraTravel(stage(), "push", 0.8),
    );
    t += 0.8;
    yield* verdict().scale(1, 0.25, easeInOutCubic);
    t += 0.25;
    yield* waitFor(Math.max(0.02, D["13"] - 0.6 - t));
  })());
});
