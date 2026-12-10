// Scene 03 — PART 3. Magic methods and arbitrary object injection, gadget
// chains as dominoes standing on the server's own shelves, and the hidden
// phar:// entry point that reaches deserialization without unserialize().
// Timing rule: every shot body consumes exactly (D[id] - 1.0) via shot().
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  Banner,
  C,
  CaptionRail,
  Chip,
  CodeEditor,
  Domino,
  FA,
  LoopStrip,
  MONO,
  ShotRunner,
  Win,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "8": 55.96666666666667, "9": 47.93333333333333, "10": 42.43333333333333 };

const CAPS: Record<string, string> = {
  "8": "So far we only edited fields on User. The deeper trap is arbitrary object injection: native deserializers instantiate whichever loaded class name sits inside the blob. Many classes define magic methods, lifecycle hooks the runtime calls automatically, like flat-pack boxes with spring-loaded latches that snap open during unpacking.",
  "9": "Magic methods rarely call dangerous functions directly, so attackers build gadget chains. A gadget is an ordinary method already loaded in the app or its libraries. You cannot ship new code inside a blob, so you line up dominoes already standing on the server's shelves. Nested objects pass controlled fields from an entry hook across existing helper methods until a command or file sink fires.",
  "10": "Even apps that never call unserialize on cookies can still fall to PHAR deserialization, PortSwigger's tenth lab. PHP Archive files store serialized metadata in their manifest, and a valid PHAR archive can hide inside an uploaded JPEG. In PHP 7, passing a phar:// path to ordinary file checks like file_exists or fopen automatically deserializes that metadata and triggers magic methods.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="MAGIC METHODS & GADGET CHAINS" index="03" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 8: arbitrary object injection ---------------------
  const w8 = createRef<Node>();
  const loop8 = createRef<LoopStrip>();
  const handler8 = createRef<Node>();
  const blob8 = createRef<Node>();
  const cls8 = createRef<Node>();
  const injectArrow = createRef<Line>();
  const hookRows: Node[] = [];
  const discarded = createRef<Node>();
  const destruct8 = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <LoopStrip ref={loop8} y={-360} opacity={0} />
      <Node ref={handler8} x={-450} y={-30} opacity={0}>
        <Win w={790} h={420} title="SESSION HANDLER" icon={FA.code} accent={C.rule}>
          <Txt text="$user = unserialize($_COOKIE['session']);" fill={C.blob} fontFamily={MONO} fontSize={22} offsetX={-1} x={-365} y={-118} />
          <Txt text="if (!($user instanceof User)) return;" fill={C.mint} fontFamily={MONO} fontSize={22} offsetX={-1} x={-365} y={-58} />
          <Rect x={0} y={62} width={720} height={120} fill={C.canvas} stroke={C.coral} lineWidth={2.5}>
            <Txt text="O:14:&quot;CustomTemplate&quot;:1:{…}" fill={C.coral} fontFamily={MONO} fontSize={21} y={-22} />
            <Txt text="a class the app never expected in a session cookie" fill={C.muted} fontFamily={MONO} fontSize={17} y={24} />
          </Rect>
        </Win>
      </Node>
      <Node ref={blob8} x={-450} y={-30} opacity={0} />
      <Line ref={injectArrow} points={[[-40, -20], [40, -20]]} stroke={C.coral} lineWidth={3.5} endArrow arrowSize={15} />
      <Node ref={cls8} x={470} y={-30} opacity={0}>
        <Win w={840} h={420} title="class CustomTemplate" icon={FA.puzzle} accent={C.coral}>
          <Txt text="lifecycle hooks — the runtime calls them, not your code" fill={C.muted} fontFamily={MONO} fontSize={17} y={-136} />
        </Win>
      </Node>
      <Node ref={discarded} x={-450} y={236} opacity={0}>
        <Chip text={`${FA.ban}  instanceof User fails — the variable is discarded`} color={C.muted} size={19} />
      </Node>
      <Node ref={destruct8} x={470} y={236} opacity={0}>
        <Chip text={`${FA.fire}  __destruct() still fires at request shutdown`} color={C.coral} size={19} />
      </Node>
    </Node>,
  );

  // hook rows inside the class panel
  [
    { hook: "__wakeup()", when: "fires during unserialize", color: C.amber },
    { hook: "__destruct()", when: "fires at request shutdown", color: C.coral },
    { hook: "unlink($this->lock_file_path)", when: "the sink inside the destructor", color: C.coral },
  ].forEach((r, i) => {
    const y = -66 + i * 84;
    const row = new Node({ x: 470, y, opacity: 0 });
    const shell = new Rect({ width: 760, height: 70, fill: C.panel, stroke: r.color, lineWidth: 2.5 });
    shell.add(
      new Txt({
        text: r.hook,
        fill: r.color,
        fontFamily: MONO,
        fontSize: 22,
        fontWeight: 700,
        x: -360,
        offsetX: -1,
        y: -12,
      }),
    );
    shell.add(
      new Txt({ text: r.when, fill: C.muted, fontFamily: MONO, fontSize: 17, x: -360, offsetX: -1, y: 18 }),
    );
    row.add(shell);
    cls8().add(row);
    hookRows.push(row);
  });

  yield* shot(
    "8",
    (function* (): ThreadGenerator {
      const budget = D["8"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w8().opacity(1, 0.5, easeOutCubic);
      yield* loop8().opacity(1, 0.3);
      loop8().dimAll();
      loop8().lit(3, C.ser);
      loop8().lit(4, C.coral);
      yield* all(handler8().opacity(1, 0.45, easeOutCubic), cls8().opacity(1, 0.45, easeOutCubic));
      injectArrow().end(0);
      const untilInject = budget * 0.3;
      if (T() < untilInject) yield* waitFor(untilInject - T());
      yield* injectArrow().end(1, 0.4, easeOutCubic);
      // the hooks come alive one by one
      for (const r of hookRows) {
        yield* all(r.opacity(1, 0.26, easeOutCubic), r.position.y(r.position.y() + 0, 0.2));
        yield* waitFor(0.16);
      }
      yield* all(discarded().opacity(1, 0.35, easeOutCubic), cameraTravel(stage(), "track-left", 0.9));
      const untilDestruct = budget * 0.7;
      if (T() < untilDestruct) yield* waitFor(untilDestruct - T());
      yield* all(destruct8().opacity(1, 0.35, easeOutBack), cameraTravel(stage(), "push", 0.9));
      yield* hookRows[2].scale(1.02, 0.25, easeOutBack);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
      void blob8;
    })(),
    w8(),
  );

  // ---------------- shot 9: gadget chains as dominoes ----------------------
  const w9 = createRef<Node>();
  const shelf = createRef<Node>();
  const dominoes: Domino[] = [];
  const catalogs: Node[] = [];
  const sinkChip = createRef<Node>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <Node ref={shelf}>
        <Rect x={-490} y={26} width={860} height={470} fill={C.panel} stroke={C.amber} lineWidth={2.5} clip>
          <Rect x={-490} y={-198} width={860} height={44} fill={C.raised}>
            <Txt
              text={`${FA.boxes}  SERVER CLASSPATH — VENDOR LIBRARIES`}
              fill={C.amber}
              fontFamily={MONO}
              fontSize={19}
              fontWeight={800}
              x={-890}
              offsetX={-1}
              letterSpacing={1}
            />
          </Rect>
        </Rect>
      </Node>
      <Txt text="PRE-BUILT CHAIN CATALOGS" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={4} x={470} y={-262} />
      <Node ref={sinkChip} x={-490} y={288} opacity={0}>
        <Chip text={`${FA.terminal}  command runs — the chain only needed classes already on disk`} color={C.coral} size={18} />
      </Node>
    </Node>,
  );

  [
    { label: "ENTRY HOOK", sub: "__wakeup()\nreadObject()", color: C.coral },
    { label: "GADGET 1", sub: "$this->formatter\n->format()", color: C.amber },
    { label: "GADGET 2", sub: "$this->mapper\n->invoke()", color: C.amber },
    { label: "SINK", sub: "exec()\nfile write", color: C.coral },
  ].forEach((d, i) => {
    const dom = new Domino({
      label: d.label,
      sub: d.sub,
      color: d.color,
      w: 178,
      h: 236,
      x: -790 + i * 200,
      y: 46,
    });
    w9().add(dom);
    dominoes.push(dom);
  });

  [
    { t: "JAVA — ysoserial", s: "Apache Commons Collections · Spring", c: C.mint },
    { t: "PHP — PHPGGC", s: "Symfony · Laravel · Monolog", c: C.amber },
    { t: "RUBY — Marshal chains", s: "documented gadget paths", c: C.mintSoft },
    { t: "CUSTOM APP CHAINS", s: "found under source audit", c: C.coral },
  ].forEach((cat, i) => {
    const card = new Node({ x: 470, y: -170 + i * 122, opacity: 0 });
    card.add(
      <Win w={760} h={106} title={cat.t} icon={FA.bug} accent={cat.c}>
        <Txt text={cat.s} fill={C.blob} fontFamily={MONO} fontSize={20} y={16} />
      </Win>,
    );
    w9().add(card);
    catalogs.push(card);
  });

  yield* shot(
    "9",
    (function* (): ThreadGenerator {
      const budget = D["9"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w9().opacity(1, 0.5, easeOutCubic);
      yield* shelf().opacity(1, 0.4, easeOutCubic);
      for (const d of dominoes) {
        yield* d.opacity(1, 0.22, easeOutCubic);
        yield* waitFor(0.1);
      }
      // the dominoes tip left to right, each one knocking the next
      const untilTip = budget * 0.42;
      if (T() < untilTip) yield* waitFor(untilTip - T());
      for (let i = 0; i < dominoes.length; i++) {
        yield* all(
          dominoes[i].rotation(22, i === 0 ? 0.34 : 0.22, easeInOutCubic),
          dominoes[i].position.x(dominoes[i].position.x() + 16, 0.3, easeInOutCubic),
          dominoes[i].position.y(dominoes[i].position.y() + 10, 0.3, easeInOutCubic),
        );
      }
      yield* sinkChip().opacity(1, 0.35, easeOutBack);
      // then the catalogs on the right
      const untilCat = budget * 0.6;
      if (T() < untilCat) yield* waitFor(untilCat - T());
      yield* cameraTravel(stage(), "track-right", 0.9);
      for (const c of catalogs) {
        yield* all(c.opacity(1, 0.24, easeOutCubic), c.position.x(470, 0.26, easeOutBack));
        yield* waitFor(0.14);
      }
      yield* cameraTravel(stage(), "pull", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w9(),
  );

  // ---------------- shot 10: phar:// side entry point ----------------------
  const w10 = createRef<Node>();
  const loop10 = createRef<LoopStrip>();
  const branch = createRef<Line>();
  const branchChip = createRef<Node>();
  const fileCard = createRef<Node>();
  const call10 = createRef<CodeEditor>();
  const hookChip = createRef<Node>();
  const banner10 = createRef<Node>();

  stage().add(
    <Node ref={w10} opacity={0}>
      <LoopStrip ref={loop10} y={-380} opacity={0} scale={0.92} />
      <Line ref={branch} points={[[300, -140], [300, -302]]} stroke={C.coral} lineWidth={3.5} endArrow arrowSize={15} />
      <Node ref={branchChip} x={300} y={-118} opacity={0}>
        <Chip text={`${FA.shuffle}  phar:// stream wrapper`} color={C.coral} size={18} />
      </Node>
      <Node ref={fileCard} x={-470} y={40}>
        <Win w={820} h={390} title="uploads/avatar.jpg" icon={FA.file} accent={C.amber}>
          <Txt text="FF D8 FF E0  4A 46 49 46  00 01 …" fill={C.mintSoft} fontFamily={MONO} fontSize={20} y={-118} />
          <Txt text="valid JPEG header — renders in any viewer" fill={C.dim} fontFamily={MONO} fontSize={17} y={-84} />
          <Line points={[[-370, -54], [370, -54]]} stroke={C.rule} lineWidth={2} />
          <Txt text="+ PHAR MANIFEST (stub + serialized metadata)" fill={C.coral} fontFamily={MONO} fontSize={19} fontWeight={700} y={-14} />
          <Txt text='__HALT_COMPILER(); ?&gt; O:14:"CustomTemplate":1:{…}' fill={C.coral} fontFamily={MONO} fontSize={18} y={30} />
          <Txt text="one file, two parsers" fill={C.dim} fontFamily={MONO} fontSize={17} y={96} />
        </Win>
      </Node>
      <CodeEditor
        ref={call10}
        x={480}
        y={-6}
        w={820}
        h={210}
        title={'"phar://" reaches deserialize implicitly'}
        accent={C.ser}
        fs={22}
      />
      <Node ref={hookChip} x={480} y={168} opacity={0}>
        <Chip text={`${FA.fire}  __destruct() runs on a plain file_exists() call`} color={C.coral} size={19} />
      </Node>
      <Node ref={banner10} y={272}>
        <Banner
          text="PHP < 8.0 auto-unserializes PHAR manifest metadata on filesystem calls   ·   removed in PHP 8.0"
          color={C.amber}
          icon={FA.clock}
        />
      </Node>
    </Node>,
  );

  yield* shot(
    "10",
    (function* (): ThreadGenerator {
      const budget = D["10"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w10().opacity(1, 0.5, easeOutCubic);
      yield* loop10().opacity(1, 0.3);
      loop10().dimAll();
      loop10().lit(3, C.ser);
      loop10().lit(4, C.coral);
      branch().end(0);
      yield* fileCard().opacity(1, 0.45, easeOutCubic);
      call10().setLines(
        [
          [
            { t: "file_exists(", c: C.blob },
            { t: '"phar://uploads/avatar.jpg"', c: C.coral },
            { t: ");", c: C.blob },
          ],
          [{ t: "fopen($path, 'rb');", c: C.dim }],
        ],
        42,
      );
      yield* call10().revealLines(0.6);
      const untilBranch = budget * 0.44;
      if (T() < untilBranch) yield* waitFor(untilBranch - T());
      yield* all(branch().end(1, 0.45, easeOutCubic), branchChip().opacity(1, 0.35, easeOutBack));
      yield* all(loop10().stage(3).lineWidth(5, 0.2), cameraTravel(stage(), "push", 0.9));
      yield* hookChip().opacity(1, 0.35, easeOutCubic);
      yield* banner10().opacity(1, 0.4, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w10(),
  );
});
