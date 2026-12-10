// Scene 01 — PART 1. Cold open (one flipped digit in a cookie unlocks /admin),
// the 2015 -> 2023 breach timeline, the recurring Serialization Loop built once
// (assembled furniture -> flat carton -> rebuilt with gears), and the four
// native session-cookie formats.
// Timing rule: every shot body consumes exactly (D[id] - 1.0) via shot();
// the wrapper adds 0.3 s caption fades + the 0.4 s world fade.
import { Circle, Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  Banner,
  Browser,
  C,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  LoopStrip,
  MONO,
  ShotRunner,
  Stamp,
  Win,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 34.733333333333334, "1": 54.03333333333333, "2": 34.166666666666664, "3": 32.53333333333333 };

const CAPS: Record<string, string> = {
  "0": "Here is an ordinary customer account page. No admin links, no secret URLs. Open browser storage, grab the session cookie, and Base64-decode it. Inside sits plain text reading User, username wiener, admin zero. Flip that single zero to a one, re-encode the cookie, and refresh. The full administrator panel opens immediately. No password cracked, no database injected. That bug is insecure deserialization.",
  "1": "This flaw goes far beyond privilege flags, straight to unauthenticated remote code execution. In January 2015 Chris Frohoff and Gabriel Lawrence showed that standard Java libraries like Apache Commons Collections could be chained during deserialization to run server commands, sparking takeovers across WebLogic, WebSphere, JBoss, and Jenkins. In February 2023, CVE-2023-0669 in Fortra GoAnywhere MFT hit over 130 organizations, exposing health data for roughly one million patients.",
  "2": "To see why, separate how programs live in memory from how networks move data. In RAM an object is like assembled furniture: fields, types, and class methods wired across pointers. You cannot ship live memory pointers inside an HTTP cookie. Serialization unbolts that object into a flat blob of bytes or text. Deserialization reverses the trip, rebuilding a live object wired to its class methods and lifecycle hooks.",
  "3": "Developers often serialize user state into cookies so the server does not have to store sessions itself. PHP's serialize writes readable text, Java's ObjectInputStream and Ruby's Marshal write compact binary streams, and Python's pickle writes stack instructions for a tiny virtual machine. Insecure deserialization begins the moment a server feeds a user-controlled blob back into any of those native deserializers.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="INSECURE DESERIALIZATION" index="01" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 0: cold open — flip b:0 to b:1 -------------------
  const w0 = createRef<Node>();
  const br = createRef<Browser>();
  const normalNav = createRef<Node>();
  const adminNav = createRef<Node>();
  const adminTable = createRef<Node>();
  const cookiePanel = createRef<Rect>();
  const decoded = createRef<CodeEditor>();
  const flipRing = createRef<Rect>();
  const freeStamp = createRef<Node>();
  const cursor = createRef<Txt>();
  const decoChip = createRef<Node>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <Browser ref={br} x={-450} y={-96} w={900} h={512} url="https://shop.example/my-account" />
      <Win x={470} y={-300} w={860} h={168} title="DEVTOOLS — APPLICATION → COOKIES" icon={FA.key} accent={C.ser}>
        <Txt
          text="session  ="
          fill={C.muted}
          fontFamily={MONO}
          fontSize={21}
          x={-396}
          y={-10}
          offsetX={-1}
        />
        <Txt
          text="Tzo0OiJVc2VyOjI6e3M6ODoi…"
          fill={C.blob}
          fontFamily={MONO}
          fontSize={21}
          x={-236}
          y={-10}
          offsetX={-1}
        />
        <Txt
          text="url + base64 encoded"
          fill={C.dim}
          fontFamily={MONO}
          fontSize={17}
          x={-396}
          y={34}
          offsetX={-1}
        />
        <Chip text={`${FA.arrowDown}  decode`} color={C.ser} size={18} x={104} y={4} />
        <Rect ref={cookiePanel} x={470} y={-300} width={864} height={172} stroke={C.coral} lineWidth={4} opacity={0} />
      </Win>
      <CodeEditor
        ref={decoded}
        x={470}
        y={-50}
        w={860}
        h={210}
        title="DECODED — PHP serialize()"
        accent={C.ser}
        fs={24}
        dots={false}
      />
      <Rect ref={flipRing} x={470} y={14} width={120} height={48} fill={C.coral} opacity={0} />
      <Txt
        ref={cursor}
        text="◀"
        fill={C.ink}
        fontFamily={MONO}
        fontSize={30}
        x={420}
        y={14}
        opacity={0}
      />
      <Stamp ref={freeStamp} text="NO SIGNATURE — JUST TEXT" color={C.coral} size={19} x={470} y={112} />
      <Node ref={decoChip} x={470} y={112} opacity={0}>
        <Chip text={`${FA.triangleExclamation}  no password cracked · no SQL injected`} color={C.coral} size={20} />
      </Node>
    </Node>,
  );

  // browser viewport contents: normal account view
  br().viewport().add(
    <>
      <Txt text="YOUR ACCOUNT" fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={4} x={-398} y={-208} offsetX={-1} />
      <Circle width={76} height={76} x={-380} y={-136} fill={C.raised} stroke={C.mint} lineWidth={2.5}>
        <Txt text={FA.user} fill={C.mint} fontFamily={MONO} fontSize={36} />
      </Circle>
      <Txt text="wiener" fill={C.ink} fontFamily={MONO} fontSize={27} fontWeight={700} x={-318} y={-136} offsetX={-1} />
      <Txt text="customer account" fill={C.muted} fontFamily={MONO} fontSize={18} x={-318} y={-104} offsetX={-1} />
      <Node ref={normalNav} y={-8}>
        <Chip text="HOME" color={C.dim} size={18} x={-300} y={0} />
        <Chip text="PROFILE" color={C.mint} size={18} x={-130} y={0} />
        <Chip text="SETTINGS" color={C.dim} size={18} x={40} y={0} />
      </Node>
      <Line points={[[-408, 44], [408, 44]]} stroke={C.rule} lineWidth={2} />
      <Txt text="Username" fill={C.muted} fontFamily={MONO} fontSize={20} x={-398} y={86} offsetX={-1} />
      <Txt text="wiener" fill={C.blob} fontFamily={MONO} fontSize={20} x={-160} y={86} offsetX={-1} />
      <Txt text="Email" fill={C.muted} fontFamily={MONO} fontSize={20} x={-398} y={134} offsetX={-1} />
      <Txt text="wiener@shop.example" fill={C.blob} fontFamily={MONO} fontSize={20} x={-160} y={134} offsetX={-1} />
    </>,
  );
  br().viewport().add(
    <Node ref={adminNav} y={-8} opacity={0}>
      <Chip text="HOME" color={C.dim} size={18} x={-330} y={0} />
      <Chip text="PROFILE" color={C.dim} size={18} x={-190} y={0} />
      <Chip text={`${FA.userShield}  ADMIN PANEL`} color={C.coral} size={18} x={18} y={0} fill={C.raised} />
    </Node>,
  );
  br().viewport().add(
    <Node ref={adminTable} opacity={0}>
      <Rect x={0} y={80} width={820} height={230} fill={C.panel} stroke={C.coral} lineWidth={3}>
        <Rect width={820} height={44} y={-93} fill={C.raised}>
          <Txt
            text={`${FA.users}  ADMIN — USER MANAGEMENT`}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={800}
            x={-390}
            offsetX={-1}
            letterSpacing={1}
          />
        </Rect>
        {["wiener", "carlos", "alberto", "admin"].map((u, i) => (
          <>
            <Txt
              text={u}
              fill={i === 3 ? C.coral : C.blob}
              fontFamily={MONO}
              fontSize={21}
              x={-380}
              y={-52 + i * 44}
              offsetX={-1}
            />
            <Txt
              text={i === 3 ? "administrator" : "customer"}
              fill={i === 3 ? C.coral : C.muted}
              fontFamily={MONO}
              fontSize={19}
              x={40}
              y={-52 + i * 44}
              offsetX={-1}
            />
            <Txt
              text="delete"
              fill={C.dim}
              fontFamily={MONO}
              fontSize={17}
              x={330}
              y={-52 + i * 44}
              offsetX={-1}
            />
          </>
        ))}
      </Rect>
    </Node>,
  );

  yield* shot(
    "0",
    (function* (): ThreadGenerator {
      const budget = D["0"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w0().opacity(1, 0.5, easeOutCubic);
      decoded().setLines(
        [
          [
            { t: "O", c: C.ser },
            { t: ':4:"', c: C.muted },
            { t: "User", c: C.obj },
            { t: '":2:{', c: C.muted },
          ],
          [
            { t: "s", c: C.muted },
            { t: ':8:"', c: C.muted },
            { t: "username", c: C.blob },
            { t: '";s:6:"', c: C.muted },
            { t: "wiener", c: C.blob },
            { t: '";', c: C.muted },
          ],
          [
            { t: "s", c: C.muted },
            { t: ':5:"', c: C.muted },
            { t: "admin", c: C.blob },
            { t: '";', c: C.muted },
            { t: "b:0", c: C.coral },
            { t: ";} ", c: C.muted },
          ],
        ],
        40,
      );
      // 1.5 s on the ordinary account view
      yield* waitFor(1.5);
      yield* cookiePanel().opacity(0.9, 0.4, easeOutCubic);
      yield* decoded().revealLines(0.9);
      // zoom in on the boolean, cursor slides in, the 0 flips to 1
      const untilFlip = budget * 0.44;
      if (T() < untilFlip) yield* waitFor(untilFlip - T());
      yield* all(
        cameraTravel(stage(), "push", 1.0),
        flipRing().opacity(0.28, 0.3),
        cursor().opacity(1, 0.25),
      );
      yield* waitFor(0.5);
      decoded().setSpan(2, 4, "b:1", C.coral);
      yield* all(
        flipRing().opacity(0.5, 0.12),
        flipRing().width(150, 0.25, easeOutBack),
        cursor().x(438, 0.25),
      );
      yield* flipRing().opacity(0, 0.25);
      yield* freeStamp().opacity(1, 0.3, easeOutBack);
      // hard cut on reload: admin panel + full user table
      const untilReload = budget * 0.66;
      if (T() < untilReload) yield* waitFor(untilReload - T());
      yield* all(
        normalNav().opacity(0, 0.14),
        adminNav().opacity(1, 0.2, easeOutCubic),
        adminTable().opacity(1, 0.26, easeOutCubic),
        cameraTravel(stage(), "pull", 0.8),
      );
      yield* waitFor(0.3);
      yield* decoChip().opacity(1, 0.35, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
      yield* all(decoChip().opacity(0, 0.3), freeStamp().opacity(0, 0.3));
    })(),
    w0(),
  );

  // ---------------- shot 1: 2015 -> 2023 breach timeline -------------------
  const w1 = createRef<Node>();
  const rail = createRef<Line>();
  const rail2015 = createRef<Node>();
  const rail2023 = createRef<Node>();
  const card2015 = createRef<Node>();
  const card2023 = createRef<Node>();
  const fan: Line[] = [];
  const badges: Node[] = [];
  const counters = createRef<Node>();
  const kidge = createRef<Txt>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Line ref={rail} points={[[-830, -252], [830, -252]]} stroke={C.rule} lineWidth={3} />
      <Node ref={rail2015} x={-430} y={-252} opacity={0}>
        <Circle width={22} height={22} fill={C.canvas} stroke={C.amber} lineWidth={4} />
        <Txt text="JAN 2015" y={-40} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={3} />
        <Txt text="APP SEC CALIFORNIA" y={-70} fill={C.muted} fontFamily={MONO} fontSize={16} letterSpacing={2} />
      </Node>
      <Node ref={card2015} x={-430} y={-110} opacity={0}>
        <Win w={720} h={214} title="MARSHALLING PICKLES" icon={FA.flask} accent={C.amber}>
          <Txt text="Chris Frohoff + Gabriel Lawrence" fill={C.ink} fontFamily={MONO} fontSize={23} fontWeight={700} y={-36} />
          <Txt text="Apache Commons Collections, invoked as a chain" fill={C.blob} fontFamily={MONO} fontSize={19} y={10} />
          <Txt text="-> ysoserial: prebuilt Java gadget payloads" fill={C.coral} fontFamily={MONO} fontSize={19} y={48} />
        </Win>
      </Node>
      <Node ref={rail2023} x={440} y={-252} opacity={0}>
        <Circle width={22} height={22} fill={C.coral} stroke={C.coral} lineWidth={4} />
        <Txt text="FEB 2023" y={-40} fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={3} />
        <Txt text="CVE-2023-0669" y={-70} fill={C.muted} fontFamily={MONO} fontSize={16} letterSpacing={2} />
      </Node>
      <Node ref={card2023} x={440} y={-116} opacity={0}>
        <Win w={760} h={228} title="FORTRA GOANYWHERE MFT" icon={FA.fileCode} accent={C.coral}>
          <Txt text="pre-auth Java deserialization" fill={C.ink} fontFamily={MONO} fontSize={23} fontWeight={700} y={-40} />
          <Txt text="LicenseResponseServlet — no login required" fill={C.blob} fontFamily={MONO} fontSize={19} y={4} />
          <Txt text="rO0AB… cookie -> command execution" fill={C.coral} fontFamily={MONO} fontSize={19} y={44} />
        </Win>
      </Node>
      <Node ref={counters} y={224} opacity={0}>
        <Rect x={-200} y={0} width={470} height={132} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt text="130+" fill={C.coral} fontFamily={MONO} fontSize={62} fontWeight={800} y={-18} />
          <Txt text="ORGANIZATIONS BREACHED" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={2} y={40} />
        </Rect>
        <Rect x={310} y={0} width={470} height={132} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt text="~1M" fill={C.coral} fontFamily={MONO} fontSize={62} fontWeight={800} y={-18} />
          <Txt text="PATIENT RECORDS · COMMUNITY HEALTH" fill={C.muted} fontFamily={MONO} fontSize={16} letterSpacing={1} y={40} />
        </Rect>
      </Node>
      <Txt ref={kidge} text="kitten" fill={C.canvas} fontSize={1} opacity={0} />
    </Node>,
  );

  // fan arrows + enterprise badges, built imperatively (nested refs in .map()
  // are null at construction time — house trap).
  ["WebLogic", "WebSphere", "JBoss", "Jenkins"].forEach((name, i) => {
    const bx = -742 + i * 204;
    const l = new Line({
      points: [[-430, -12], [bx, 96]],
      stroke: C.coral,
      lineWidth: 2.5,
      endArrow: true,
      arrowSize: 12,
      opacity: 0.55,
    });
    l.end(0);
    w1().add(l);
    fan.push(l);
    const badge = new Node({ x: bx, y: 124, opacity: 0 });
    badge.add(<Chip text={`${FA.server}  ${name}`} color={C.amber} size={19} />);
    w1().add(badge);
    badges.push(badge);
  });

  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const budget = D["1"] - 1.0;
      const T = () => clock() - 0.3;
      void kidge;
      // phases are gated on absolute marks: a 54 s segment gets motion at 5 %, 12 %,
      // 24 %, 40 %, 48 %, 62 % and 76 % instead of one 5 s burst and a 45 s hold
      const at = function* (f: number, g: ThreadGenerator): ThreadGenerator {
        const target = budget * f;
        if (T() < target) yield* waitFor(target - T());
        yield* g;
      };
      yield* w1().opacity(1, 0.5, easeOutCubic);
      yield* at(0.04, all(rail().end(1, 0.7, easeInOutCubic), rail2015().opacity(1, 0.3)));
      yield* at(0.12, all(
        card2015().opacity(1, 0.42, easeOutCubic),
        card2015().position.y(-96, 0.45, easeOutBack),
      ));
      // fan the arrows into the four enterprise servers
      yield* at(0.24, all(
        ...fan.map((l) => l.end(1, 0.5, easeOutCubic)),
        ...badges.map((b) => b.opacity(1, 0.4, easeOutCubic)),
      ));
      // pan right and lock onto the 2023 card
      yield* at(0.40, all(
        rail2023().opacity(1, 0.34, easeOutCubic),
        cameraTravel(stage(), "track-right", 1.1),
      ));
      yield* at(0.48, all(
        card2023().opacity(1, 0.46, easeOutCubic),
        card2023().position.y(-102, 0.5, easeOutBack),
      ));
      yield* at(0.62, all(
        card2023().scale(1.035, 0.5, easeInOutCubic),
        card2023().scale(1, 0.4, easeInOutCubic),
      ));
      yield* at(0.76, all(counters().opacity(1, 0.5, easeOutCubic), cameraTravel(stage(), "push", 1.1)));
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w1(),
  );

  // ---------------- shot 2: the Serialization Loop is built ----------------
  const w2 = createRef<Node>();
  const loop = createRef<LoopStrip>();
  const leftPane = createRef<Node>();
  const rightPane = createRef<Node>();
  const desk = createRef<Node>();
  const carton = createRef<Node>();
  const gears = createRef<Node>();
  const gearA = createRef<Txt>();
  const gearB = createRef<Txt>();
  const gearC = createRef<Txt>();
  const httpLabel = createRef<Node>();
  const leftCap = createRef<Txt>();
  const rightCap = createRef<Txt>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <LoopStrip ref={loop} y={-360} opacity={0} />
      <Node ref={leftPane} opacity={0}>
        <Win x={-450} y={40} w={800} h={392} title="SERVER RAM — LIVE INSTANCE" icon={FA.boxes} accent={C.obj}>
          <Txt text="fields + types + class methods, wired by pointers" fill={C.muted} fontFamily={MONO} fontSize={17} y={-140} />
        </Win>
      </Node>
      <Node ref={desk} x={-450} y={30} opacity={0}>
        <Rect width={440} height={26} y={-40} fill={C.raised} stroke={C.obj} lineWidth={3} />
        <Rect width={22} height={150} x={-190} y={30} fill={C.raised} stroke={C.obj} lineWidth={3} />
        <Rect width={22} height={150} x={190} y={30} fill={C.raised} stroke={C.obj} lineWidth={3} />
        <Rect width={150} height={78} x={-60} y={44} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Txt text="methods" fill={C.amber} fontFamily={MONO} fontSize={18} />
        </Rect>
        <Txt text="User instance" fill={C.obj} fontFamily={MONO} fontSize={22} fontWeight={800} y={-84} />
      </Node>
      <Node ref={rightPane} opacity={0}>
        <Win x={450} y={40} w={790} h={392} title="SERVER — DESERIALIZE" icon={FA.gear} accent={C.fix}>
          <Txt text="instance rebuilt, methods + lifecycle hooks live again" fill={C.muted} fontFamily={MONO} fontSize={17} y={-140} />
        </Win>
      </Node>
      <Node ref={gears} x={450} y={30} opacity={0}>
        <Rect width={440} height={26} y={-40} fill={C.raised} stroke={C.fix} lineWidth={3} />
        <Rect width={22} height={150} x={-190} y={30} fill={C.raised} stroke={C.fix} lineWidth={3} />
        <Rect width={22} height={150} x={190} y={30} fill={C.raised} stroke={C.fix} lineWidth={3} />
        <Rect width={150} height={78} x={-60} y={44} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Txt text="methods" fill={C.amber} fontFamily={MONO} fontSize={18} />
        </Rect>
        <Txt ref={gearA} text={FA.gear} fill={C.fix} fontFamily={MONO} fontSize={46} x={-124} y={-104} />
        <Txt ref={gearB} text={FA.gear} fill={C.fix} fontFamily={MONO} fontSize={38} x={-62} y={-96} />
        <Txt ref={gearC} text={FA.gear} fill={C.fix} fontFamily={MONO} fontSize={32} x={0} y={-108} />
        <Txt text="User instance" fill={C.fix} fontFamily={MONO} fontSize={22} fontWeight={800} y={-160} />
      </Node>
      <Node ref={carton} x={-450} y={30} opacity={0}>
        <Rect width={330} height={168} fill={C.raised} stroke={C.ser} lineWidth={3}>
          <Rect width={330} height={3} y={0} fill={C.ser} />
          <Txt text="FLAT BLOB" fill={C.ser} fontFamily={MONO} fontSize={24} fontWeight={800} y={-46} />
          <Txt text="O:4:&quot;User&quot;…" fill={C.blob} fontFamily={MONO} fontSize={19} y={2} />
          <Txt text="bytes / text — no pointers" fill={C.muted} fontFamily={MONO} fontSize={16} y={46} />
        </Rect>
      </Node>
      <Line points={[[-830, 240], [830, 240]]} stroke={C.rule} lineWidth={2} opacity={0.6} />
      <Node ref={httpLabel} y={240} opacity={0}>
        <Chip text={`${FA.globe}  HTTP — bytes on the wire`} color={C.ser} size={17} />
      </Node>
      <Txt ref={leftCap} text="SERIALIZE" fill={C.ser} fontFamily={MONO} fontSize={24} fontWeight={800} x={-450} y={-206} opacity={0} />
      <Txt ref={rightCap} text="DESERIALIZE" fill={C.ser} fontFamily={MONO} fontSize={24} fontWeight={800} x={450} y={-206} opacity={0} />
    </Node>,
  );

  yield* shot(
    "2",
    (function* (): ThreadGenerator {
      const budget = D["2"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w2().opacity(1, 0.5, easeOutCubic);
      // build the loop left to right, then pin it on the top rail
      yield* loop().opacity(1, 0.3);
      for (const l of loop().links) l.end(0);
      for (let i = 0; i < 5; i++) {
        yield* all(
          loop().stage(i).opacity(1, 0.26, easeOutCubic),
          loop().stage(i).scale(1, 0.26, easeOutBack),
        );
        if (i < 4) yield* loop().links[i].end(1, 0.16, easeOutCubic);
      }
      loop().lit(1, C.ser);
      loop().lit(3, C.ser);
      yield* all(leftPane().opacity(1, 0.4, easeOutCubic), rightPane().opacity(1, 0.4, easeOutCubic));
      yield* desk().opacity(1, 0.4, easeOutCubic);
      yield* leftCap().opacity(1, 0.25);
      // unbolt the assembled desk into a flat carton
      const untilCollapse = budget * 0.44;
      if (T() < untilCollapse) yield* waitFor(untilCollapse - T());
      yield* all(desk().scale.y(0.16, 0.55, easeInCubic), desk().opacity(0, 0.5));
      yield* carton().opacity(1, 0.3, easeOutCubic);
      yield* carton().scale(1.06, 0.2, easeOutBack);
      // slide across the wire
      const untilSlide = budget * 0.6;
      if (T() < untilSlide) yield* waitFor(untilSlide - T());
      yield* all(httpLabel().opacity(1, 0.3), carton().position.x(450, 1.1, easeInOutCubic));
      // unfold into a live instance wired to gear-driven methods
      yield* all(carton().opacity(0, 0.25), carton().scale.y(0.2, 0.4, easeInCubic));
      yield* all(gears().opacity(1, 0.4, easeOutCubic), rightCap().opacity(1, 0.25));
      yield* all(
        gearA().rotation(180, 1.5, linear),
        gearB().rotation(-160, 1.5, linear),
        gearC().rotation(140, 1.5, linear),
      );
      loop().lit(2, C.ser);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w2(),
  );

  // ---------------- shot 3: four native cookie formats --------------------
  const w3 = createRef<Node>();
  const loop3 = createRef<LoopStrip>();
  const cards: Node[] = [];
  const banner3 = createRef<Node>();

  const LANGS = [
    {
      title: "PHP — serialize / unserialize",
      accent: C.amber,
      icon: FA.code,
      form: "O:4:\"User\"… / a:2:{…}",
      wire: "base64  T z …  /  Y T o y",
    },
    {
      title: "JAVA — ObjectInputStream",
      accent: C.mint,
      icon: FA.fileCode,
      form: "hex  ac ed 00 05",
      wire: "base64  r O 0 A B",
    },
    {
      title: "RUBY — Marshal.load",
      accent: C.mintSoft,
      icon: FA.file,
      form: "hex  04 08",
      wire: "base64  B A h",
    },
    {
      title: "PYTHON — pickle.loads",
      accent: C.coral,
      icon: FA.terminal,
      form: "hex  80 04",
      wire: "base64  g A S V",
    },
  ];

  stage().add(
    <Node ref={w3} opacity={0}>
      <LoopStrip ref={loop3} y={-360} opacity={0} />
      <Node ref={banner3} y={286}>
        <Banner text="untrusted flat blob  +  native deserializer  =  attacker-built server objects" color={C.coral} />
      </Node>
    </Node>,
  );
  LANGS.forEach((L, i) => {
    const x = i % 2 === 0 ? -448 : 448;
    const y = i < 2 ? -186 : 52;
    const card = new Node({ x, y, opacity: 0 });
    card.add(
      <Win w={800} h={196} title={L.title} icon={L.icon} accent={L.accent}>
        <Txt text={L.form} fill={C.blob} fontFamily={MONO} fontSize={24} y={-16} />
        <Txt text={L.wire} fill={C.ser} fontFamily={MONO} fontSize={21} y={40} />
      </Win>,
    );
    cards.push(card);
    w3().add(card);
  });

  yield* shot(
    "3",
    (function* (): ThreadGenerator {
      const budget = D["3"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w3().opacity(1, 0.5, easeOutCubic);
      yield* loop3().opacity(1, 0.3);
      for (const l of loop3().links) l.end(1);
      for (let i = 0; i < 5; i++) loop3().stage(i).opacity(1);
      loop3().dimAll();
      loop3().lit(2, C.ser);
      loop3().lit(0, C.obj);
      yield* waitFor(0.2);
      // reveal the four language cards clockwise with the narration
      for (const card of cards) {
        yield* all(card.opacity(1, 0.28, easeOutCubic), card.scale(1, 0.28, easeOutBack));
        yield* waitFor(0.35);
      }
      yield* cameraTravel(stage(), "tilt-left", 0.9);
      const untilBanner = budget * 0.7;
      if (T() < untilBanner) yield* waitFor(untilBanner - T());
      yield* banner3().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w3(),
  );
});
