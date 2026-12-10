// Scene 05 — PART 5. The root fix (data-only formats + server-side sessions),
// why signing is a mitigation and not a cure, and QUIZ 2 on a signature check
// placed one line too late.
// Timing rule: every shot body consumes exactly (D[id] - 1.0) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  ShortBackdrop,
  type PanKey,
  Banner,
  C,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  LoopStrip,
  MONO,
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
  Win,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "13": 33.06666666666667, "14": 30.433333333333334, "15": 33.266666666666666 };

const CAPS: Record<string, string> = {
  "13": "Never deserialize untrusted input with native serializers.",
  "14": "What about HMAC or digital signatures? Treat signing as a mitigation, not a root fix. It must run strictly before one byte enters the deserializer, and it fails instantly if signing keys leak or internal services skip verification. On legacy systems, pair pre-checks with strict class allowlists.",
  "15": "Second check. A developer unpacks a cookie with Java's readObject, and verifies its HMAC signature on the very next line, throwing a security exception on any mismatch. Does that stop gadget chains? Take six seconds. The answer is option 2. Gadget chains fire inside readObject while bytes are still unpacking.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const cam = createRef<Node>();
  const S = 1.0;
  const PANS: Record<string, PanKey[]> = { "13": [[0, -485, -20, 1.0], [0.34, -485, -20, 1.0], [0.44, 500, -20, 1.0], [1, 500, -20, 1.0]] };

  view.add(
    <>
      <ShortBackdrop tag="THE FIX — DATA, NOT OBJECTS" index="05" />
      <Node ref={cam} scale={S} y={-250}>
        <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS, cam(), S, PANS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 13: sever the loop, keep state server-side --------
  const w13 = createRef<Node>();
  const loop13 = createRef<LoopStrip>();
  const slash = createRef<Line>();
  const replacement = createRef<Node>();
  const left13 = createRef<Node>();
  const right13 = createRef<Node>();
  const store = createRef<Node>();
  const storeRows: Node[] = [];
  const jsonEd = createRef<CodeEditor>();
  const schemaChip = createRef<Node>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <LoopStrip ref={loop13} y={-382} opacity={0} scale={0.9} />
      <Line ref={slash} points={[[-190, -392], [-136, -314]]} stroke={C.coral} lineWidth={7} opacity={0} />
      <Node ref={replacement} opacity={0}>
        <Chip text={`${FA.fileCode}  JSON / PROTOBUF`} color={C.fix} size={30} x={-430} y={-282} />
        <Chip text={`${FA.filter}  SCHEMA VALIDATOR`} color={C.amber} size={30} x={-40} y={-282} />
        <Chip text={`${FA.box}  PLAIN DATA RECORD`} color={C.blob} size={30} x={380} y={-282} />
        <Line points={[[-292, -282], [-190, -282]]} stroke={C.fix} lineWidth={3} endArrow arrowSize={13} />
        <Line points={[[100, -282], [212, -282]]} stroke={C.fix} lineWidth={3} endArrow arrowSize={13} />
      </Node>
      <Node ref={left13}>
        <Win x={-458} y={38} w={810} h={396} title="OPAQUE SESSION COOKIE" icon={FA.key} accent={C.fix}>
          <Txt text="session_id = 8f3c91d2e4a7…" fill={C.blob} fontFamily={MONO} fontSize={30} y={-136} />
          <Txt text="a random handle — carries no object, no fields" fill={C.muted} fontFamily={MONO} fontSize={30} y={-100} />
        </Win>
      </Node>
      <Node ref={store} x={-458} y={110}>
        <Rect width={760} height={150} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt
            text={`${FA.database}  REDIS / DATABASE — server-side store`}
            fill={C.fix}
            fontFamily={MONO}
            fontSize={30}
            fontWeight={800}
            y={-52}
          />
        </Rect>
      </Node>
      <Node ref={right13}>
        <Win x={478} y={38} w={840} h={396} title="PARSE AND VALIDATE" icon={FA.code} accent={C.fix}>
          <Txt text="no class loading · no lifecycle hooks" fill={C.muted} fontFamily={MONO} fontSize={30} y={-138} />
        </Win>
      </Node>
      <CodeEditor
        ref={jsonEd}
        x={478}
        y={64}
        w={790}
        h={250}
        title="handler.ts"
        accent={C.fix}
        fs={22}
        dots={false}
      />
      <Node ref={schemaChip} x={478} y={216} opacity={0}>
        <Chip text={`${FA.check}  username: string  ·  role: enum  ·  unknown keys rejected`} color={C.fix} size={30} />
      </Node>
    </Node>,
  );

  ["s:7f2a…  ->  { user: wiener, role: customer }", "s:91bc…  ->  { user: carlos, role: customer }", "s:4e08…  ->  { user: admin,  role: admin }"].forEach(
    (row, i) => {
      const node = new Node({ x: -300, y: 82 + i * 46 });
      node.add(
        <Txt text={row} fill={i === 2 ? C.amber : C.blob} fontFamily={MONO} fontSize={30} />,
      );
      node.opacity(0);
      store().add(node);
      storeRows.push(node);
    },
  );

  yield* shot(
    "13",
    (function* (): ThreadGenerator {
      const budget = D["13"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w13().opacity(1, 0.5, easeOutCubic);
      loop13().dimAll();
      loop13().lit(0, C.obj);
      loop13().lit(1, C.ser);
      loop13().dead(3, "no native deserialize");
      loop13().dead(4, "no hooks");
      slash().end(0);
      yield* slash().end(1, 0.4, easeOutCubic);
      yield* replacement().opacity(1, 0.45, easeOutCubic);
      yield* all(left13().opacity(1, 0.45, easeOutCubic), right13().opacity(1, 0.45, easeOutCubic));
      yield* store().opacity(1, 0.4, easeOutCubic);
      for (const r of storeRows) {
        yield* r.opacity(1, 0.2, easeOutCubic);
      }
      jsonEd().setLines(
        [
          [
            { t: "const data", c: C.blob },
            { t: " = ", c: C.muted },
            { t: "JSON.parse", c: C.fix },
            { t: "(cookie);", c: C.blob },
          ],
          [{ t: "if (!SCHEMA.check(data)) reject();", c: C.blob }],
          [{ t: "const user = new User(data.username);", c: C.token }],
        ],
        40,
      );
      const untilJson = budget * 0.44;
      if (T() < untilJson) yield* waitFor(untilJson - T());
      yield* jsonEd().revealLines(0.7);
      yield* all(schemaChip().opacity(1, 0.35, easeOutBack), cameraTravel(stage(), "push", 0.9));
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w13(),
  );

  // ---------------- shot 14: signing is a mitigation ----------------------
  const w14 = createRef<Node>();
  const loop14 = createRef<LoopStrip>();
  const gate = createRef<Node>();
  const gateArrow = createRef<Line>();
  const branchA = createRef<Node>();
  const branchB = createRef<Node>();
  const allow = createRef<Node>();
  const banner14 = createRef<Node>();

  stage().add(
    <Node ref={w14} opacity={0}>
      <LoopStrip ref={loop14} y={-382} opacity={0} scale={0.9} />
      <Node ref={gate} opacity={0}>
        <Rect width={300} height={70} fill={C.panel} stroke={C.fix} lineWidth={3.5}>
          <Txt text={`${FA.shieldHalved}  HMAC-SHA256`} fill={C.fix} fontFamily={MONO} fontSize={30} fontWeight={800} />
        </Rect>
      </Node>
      <Line ref={gateArrow} points={[[-152, -330], [-152, -392]]} stroke={C.fix} lineWidth={3} endArrow arrowSize={14} />
      <Node ref={branchA} x={-470} y={-70} opacity={0}>
        <Win w={880} h={128} title="BYPASS 1 — LEAKED SIGNING KEY" icon={FA.key} accent={C.coral}>
          <Txt text="attacker forges a valid HMAC over their own gadget chain" fill={C.blob} fontFamily={MONO} fontSize={30} y={22} />
        </Win>
      </Node>
      <Node ref={branchB} x={-470} y={82} opacity={0}>
        <Win w={880} h={128} title="BYPASS 2 — INTERNAL CALLER SKIPS THE CHECK" icon={FA.sitemap} accent={C.coral}>
          <Txt text="a microservice trusts an unsigned internal queue — lateral RCE" fill={C.blob} fontFamily={MONO} fontSize={30} y={22} />
        </Win>
      </Node>
      <Node ref={allow} x={480} y={-20} opacity={0}>
        <Win w={820} h={300} title="DEFENSE IN DEPTH — ALLOWLISTS" icon={FA.filter} accent={C.amber}>
          <Txt text="PHP 8+" fill={C.muted} fontFamily={MONO} fontSize={30} x={-370} offsetX={-1} y={-96} />
          <Txt text="unserialize($data, ['allowed_classes' => false]);" fill={C.amber} fontFamily={MONO} fontSize={30} x={-370} offsetX={-1} y={-58} />
          <Txt text="JAVA" fill={C.muted} fontFamily={MONO} fontSize={30} x={-370} offsetX={-1} y={2} />
          <Txt text="ObjectInputFilter · JEP 290 — allow known classes only" fill={C.amber} fontFamily={MONO} fontSize={30} x={-370} offsetX={-1} y={40} />
          <Txt text="neither replaces removing the native deserializer" fill={C.dim} fontFamily={MONO} fontSize={30} x={-370} offsetX={-1} y={100} />
        </Win>
      </Node>
      <Node ref={banner14} y={240}>
        <Banner
          text="verify strictly BEFORE one byte reaches the deserializer — a late check is no check"
          color={C.coral}
          icon={FA.clock}
        />
      </Node>
    </Node>,
  );

  yield* shot(
    "14",
    (function* (): ThreadGenerator {
      const budget = D["14"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w14().opacity(1, 0.5, easeOutCubic);
      yield* loop14().opacity(1, 0.3);
      loop14().dimAll();
      loop14().lit(2, C.ser);
      loop14().lit(3, C.ser);
      loop14().lit(4, C.coral);
      gateArrow().end(0);
      yield* all(gate().opacity(1, 0.35, easeOutBack), gate().position.y(gate().position.y(), 0.2));
      yield* gateArrow().end(1, 0.35, easeOutCubic);
      yield* all(branchA().opacity(1, 0.4, easeOutCubic), branchB().opacity(1, 0.4, easeOutCubic));
      yield* allow().opacity(1, 0.4, easeOutCubic);
      yield* banner14().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "push", 1.0);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w14(),
  );

  // ---------------- shot 15: QUIZ 2 — the check placed too late -----------
  const w15 = createRef<Node>();
  const card15 = createRef<Node>();
  const opts15 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const flow15 = createRef<CodeEditor>();
  const ring15 = createRef<TimerRing>();
  const check15 = createRef<Txt>();
  const verdict15 = createRef<Node>();
  const note15 = createRef<Node>();
  const flash15 = createRef<Rect>();

  stage().add(
    <Node ref={w15} opacity={0}>
      <Node ref={card15} y={-338}>
        <QuizCard
          n="2"
          question={
            "A Java service calls ObjectInputStream.readObject() to unpack a SignedSession cookie, and on the very next line runs if (!session.verifyHmac(SECRET_KEY)) throw new SecurityException(). Is this endpoint safe from gadget-chain RCE?"
          }
          w={1440}
        />
      </Node>
      <CodeEditor
        ref={flow15}
        x={-620}
        y={-58}
        w={600}
        h={132}
        title="flow"
        accent={C.rule}
        fs={20}
        dots={false}
      />
      <QuizOption ref={opts15[0]} n="1" text="Yes — a forged cookie throws before business logic runs" w={900} x={200} y={-58} />
      <QuizOption
        ref={opts15[1]}
        n="2"
        text="No — readObject() already fired magic methods and gadget chains during unpacking, before verifyHmac() ran"
        w={900}
        x={200}
        y={54}
      />
      <QuizOption ref={opts15[2]} n="3" text="Yes — provided SECRET_KEY is 256 bits of randomness" w={900} x={200} y={166} />
      <Txt ref={check15} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={36} x={530} y={54} opacity={0} />
      <TimerRing ref={ring15} seconds={6} x={700} y={54} />
      <Node ref={verdict15} x={700} y={232} opacity={0}>
        <Stamp text="CORRECT" color={C.mint} size={30} rotate={-8} />
      </Node>
      <Node ref={note15} y={276} opacity={0}>
        <Chip text="readObject() unpacks bytes — the chain runs before the next statement" color={C.amber} size={30} />
      </Node>
      <Rect ref={flash15} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot(
    "15",
    (function* (): ThreadGenerator {
      const budget = D["15"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w15().opacity(1, 0.5, easeOutCubic);
      card15().opacity(0);
      card15().position.y(-404);
      yield* all(card15().opacity(1, 0.4, easeOutCubic), card15().position.y(-338, 0.45, easeOutBack));
      flow15().setLines(
        [
          [
            { t: "var s = ", c: C.muted },
            { t: "ois.readObject()", c: C.coral },
            { t: ";", c: C.muted },
          ],
          [
            { t: "if (", c: C.muted },
            { t: "!s.verifyHmac(K)", c: C.amber },
            { t: ") throw SecurityException;", c: C.muted },
          ],
        ],
        38,
      );
      yield* flow15().revealLines(0.5);
      for (const o of opts15) {
        o().opacity(0);
        o().position.x(120);
      }
      for (const o of opts15) {
        yield* all(o().opacity(1, 0.25, easeOutCubic), o().position.x(200, 0.3, easeOutBack));
      }
      const ringAt = budget * 0.36;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      yield* ring15().run(6);
      opts15[1]().highlight(true);
      opts15[0]().highlight(false);
      opts15[2]().highlight(false);
      yield* all(
        check15().opacity(1, 0.2, easeOutBack),
        flash15().opacity(0.16, 0.12),
        flash15().opacity(0, 0.25),
        verdict15().opacity(1, 0.25, easeOutBack),
      );
      yield* note15().opacity(1, 0.4, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
      yield* all(...opts15.map((o) => o().opacity(0, 0.25)));
    })(),
    w15(),
  );
});
