// Scene 05 — Part 5: fixing it at the root — indirect IDs / UUID lookups,
// basename allowlists, canonicalize-then-validate, and the OS jail. Then Quiz 2.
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
  C,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  MONO,
  PathWalk,
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
  pacer,
} from "../components";

const D: Record<string, number> = {
  "26": 15.0,
  "27": 15.0,
  "28": 21.0,
  "29": 11.0,
  "30": 14.0,
  "31": 12.0,
};

const CAPS: Record<string, string> = {
  "26": "The cleanest fix removes user text from filesystem calls completely: serve files by an integer index or random UUID mapped in a database, or serve public assets straight from object storage.",
  "27": "When an endpoint truly must accept a filename, enforce four layers. First, extract only the bare filename and validate it against a strict alphanumeric allowlist, rejecting slashes, dots, and null bytes by default.",
  "28": "Second, normalize and canonicalize before you validate: finish every decode first, then resolve the real canonical path with APIs like Java's getCanonicalPath or Python's os.path.realpath, so symlinks and dot-dot hops collapse completely, and verify the resolved path stays inside your base directory.",
  "29": "Finally, run the service under a deny-by-default OS account, inside a read-only container mount or chroot jail.",
  "30": "Second check. A Java developer resolves a file with getCanonicalPath and checks startsWith /var/www/images, with no trailing slash. Is this safe? Take six seconds.",
  "31": "The answer is option two. Canonicalizing stops dot-dot-slash from reaching root, yet startsWith without a trailing slash allows sibling folders like images_backup. Enforce a trailing separator, or use Path.startsWith.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="The fix" index="05" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);
  const resetCamera = () => {
    stage().position([0, 0]);
    stage().scale(1);
    stage().rotation(0);
  };

  // ============ shot 26: indirect IDs / UUID lookup ======================
  const w26 = createRef<Node>();
  const walk26 = createRef<PathWalk>();
  const table26 = createRef<Node>();
  const idchip26 = createRef<Node>();
  const bridge26 = createRef<Node>();
  const msg26 = createRef<Node>();

  stage().add(
    <Node ref={w26} opacity={0}>
      <PathWalk ref={walk26} y={-352} />
      <Node ref={idchip26} x={-534} y={-120} opacity={0}>
        <Rect width={330} height={86} fill={C.panel} stroke={C.fix} lineWidth={3}>
          <Txt text="GET /image?id=42" fill={C.fix} fontFamily={MONO} fontSize={22} fontWeight={700} y={-14} />
          <Txt text="integer, not a path" fill={C.muted} fontFamily={MONO} fontSize={16} y={24} />
        </Rect>
      </Node>
      <Node ref={table26} x={-100} y={54} opacity={0}>
        <Rect width={760} height={250} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Rect width={760} height={46} y={-102} fill={C.raised}>
            <Txt text={`${FA.database}  LOOKUP TABLE`} fill={C.amber} fontFamily={MONO} fontSize={19} fontWeight={700} x={-350} offsetX={-1} />
          </Rect>
          {["42  →  product_42.jpg", "43  →  product_43.jpg", "44  →  product_44.jpg"].map((t, i) => (
            <Txt
              text={t}
              fill={i === 0 ? C.mintSoft : C.muted}
              fontFamily={MONO}
              fontSize={22}
              x={-350}
              offsetX={-1}
              y={-42 + i * 46}
            />
          ))}
          <Txt text="the filename never comes from the client" fill={C.fix} fontFamily={MONO} fontSize={17} y={96} />
        </Rect>
      </Node>
      <Node ref={bridge26} x={0} y={0} opacity={0}>
        <Line points={[[-534, -66], [-534, -14], [-460, 54]]} stroke={C.fix} lineWidth={3.5} endArrow arrowSize={16} />
        <Line points={[[280, 54], [420, 54], [420, -290], [-300, -290], [-300, -299]]} stroke={C.fix} lineWidth={3.5} endArrow arrowSize={16} lineDash={[12, 8]} />
      </Node>
      <Node ref={msg26} y={236} opacity={0}>
        <Chip text="object storage is the same idea: the key is a name, not a path" color={C.mint} size={21} />
      </Node>
    </Node>,
  );

  yield* shot(
    "26",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["26"]);
      const walk = walk26();
      resetCamera();
      walk.title.opacity(0);
      walk.clearHops();
      yield* w26().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.34);
      yield* p.at(0.08);
      yield* all(idchip26().opacity(1, 0.34, easeOutCubic), idchip26().position([-534, -120], 0.34, easeOutBack));
      yield* p.at(0.26);
      yield* all(table26().opacity(1, 0.4, easeOutCubic), table26().position([-100, 54], 0.4, easeOutBack));
      yield* p.at(0.5);
      yield* all(bridge26().opacity(1, 0.5, easeOutCubic), walk.highlight(1, C.fix, 0.3));
      yield* p.at(0.74);
      yield* all(
        msg26().opacity(1, 0.34, easeOutCubic),
        stage().scale(1.04, 0.7, easeInOutCubic),
        stage().position([0, -20], 0.7, easeInOutCubic),
      );
      yield* p.end();
    })(),
    w26(),
  );

  // ============ shots 27-29: the three enforcement layers ================
  const w27 = createRef<Node>();
  const walk27 = createRef<PathWalk>();
  const layers27 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const lock27 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const allow27 = createRef<Node>();
  const canon27 = createRef<Node>();
  const jail27 = createRef<Node>();
  const footer27 = createRef<Node>();

  const LAYERS = [
    ["1", "BASENAME + ALLOWLIST", "os.path.basename(name)  →  re.fullmatch(\"[a-z0-9._-]+\")", C.mint],
    ["2", "CANONICALIZE, THEN COMPARE", "target = base.resolve(name).normalize(); require target.is_relative_to(base)", C.amber],
    ["3", "DENY-BY-DEFAULT JAIL", "read-only mount  ·  chroot  ·  no shell, no write, minimal account", C.coral],
  ];

  stage().add(
    <Node ref={w27} opacity={0}>
      <PathWalk ref={walk27} y={-368} />
      {LAYERS.map(([n, title, code, color], i) => (
        <Node ref={layers27[i]} y={-146 + i * 152} opacity={0}>
          <Rect width={1580} height={132} fill={C.panel} stroke={color as string} lineWidth={3}>
            <Rect width={72} height={132} x={-754} fill={C.canvas} stroke={color as string} lineWidth={2}>
              <Txt text={n as string} fill={color as string} fontFamily={MONO} fontSize={36} fontWeight={800} />
            </Rect>
            <Txt text={title as string} fill={color as string} fontFamily={MONO} fontSize={26} fontWeight={700} x={-650} offsetX={-1} y={-30} />
            <Txt text={code as string} fill={C.mintSoft} fontFamily={MONO} fontSize={19} x={-650} offsetX={-1} y={16} />
            <Txt
              text={i === 0 ? "rejects slashes, dots, null bytes" : i === 1 ? "decodes first, then resolves the real path" : "the blast radius is the mount"}
              fill={C.muted}
              fontFamily={MONO}
              fontSize={17}
              x={-650}
              offsetX={-1}
              y={44}
            />
          </Rect>
        </Node>
      ))}
      {[0, 1, 2].map((i) => (
        <Node ref={lock27[i]} x={700} y={-146 + i * 152} opacity={0}>
          <Txt text={FA.lock} fill={C.mint} fontFamily={MONO} fontSize={40} />
        </Node>
      ))}
      <Node ref={allow27} x={0} y={266} opacity={0}>
        <Rect width={1580} height={96} fill={C.canvas} stroke={C.mint} lineWidth={2.5}>
          <Txt text="..%2f..%2fetc%2fpasswd" fill={C.coral} fontFamily={MONO} fontSize={24} x={-620} offsetX={-1} />
          <Txt text={`${FA.arrowRight}`} fill={C.rule} fontFamily={MONO} fontSize={26} x={-160} />
          <Txt text="basename  →  passwd" fill={C.mintSoft} fontFamily={MONO} fontSize={24} x={-90} offsetX={-1} />
          <Txt text="no slash survives" fill={C.muted} fontFamily={MONO} fontSize={18} x={460} offsetX={-1} />
        </Rect>
      </Node>
      <Node ref={canon27} x={0} y={266} opacity={0}>
        <Rect width={1580} height={96} fill={C.canvas} stroke={C.amber} lineWidth={2.5}>
          <Txt text="/var/www/images/../../../etc/passwd" fill={C.coral} fontFamily={MONO} fontSize={22} x={-640} offsetX={-1} />
          <Txt text={`${FA.arrowRight}`} fill={C.rule} fontFamily={MONO} fontSize={26} x={40} />
          <Txt text="resolve + normalize  →  /etc/passwd" fill={C.amber} fontFamily={MONO} fontSize={21} x={110} offsetX={-1} />
          <Txt text="outside base  →  SecurityException" fill={C.mint} fontFamily={MONO} fontSize={18} x={-640} offsetX={-1} y={30} />
        </Rect>
      </Node>
      <Node ref={jail27} x={0} y={266} opacity={0}>
        <Rect width={1580} height={96} fill={C.canvas} stroke={C.coral} lineWidth={2.5}>
          <Txt text={`${FA.lock}  read-only container mount`} fill={C.coral} fontFamily={MONO} fontSize={22} x={-640} offsetX={-1} />
          <Txt text={`${FA.shieldHalved}  chroot jail`} fill={C.amber} fontFamily={MONO} fontSize={22} x={-90} offsetX={-1} />
          <Txt text={`${FA.userShield}  nologin service account`} fill={C.mint} fontFamily={MONO} fontSize={22} x={420} offsetX={-1} />
        </Rect>
      </Node>
      <Node ref={footer27} y={318} opacity={0}>
        <Chip text="even a perfect filename check fails without a permission boundary" color={C.amber} size={19} />
      </Node>
    </Node>,
  );

  yield* shot(
    "27",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["27"]);
      const walk = walk27();
      resetCamera();
      walk.title.opacity(0);
      walk.clearHops();
      yield* w27().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.3);
      for (const l of layers27) l().opacity(0);
      yield* p.at(0.1);
      yield* all(walk.highlight(1, C.fix, 0.35), walk.barrierIn(0.45));
      yield* p.at(0.22);
      yield* all(
        layers27[0]().opacity(1, 0.36, easeOutCubic),
        layers27[0]().position([0, -146], 0.4, easeOutBack),
      );
      yield* p.at(0.5);
      yield* all(allow27().opacity(1, 0.36, easeOutCubic), allow27().position([0, 266], 0.36, easeOutBack));
      yield* p.at(0.72);
      yield* all(lock27[0]().opacity(1, 0.24, easeOutBack), lock27[0]().scale(1.2, 0.24, easeOutCubic));
      yield* lock27[0]().scale(1, 0.2);
      yield* p.end();
    })(),
    w27(),
  );

  yield* shot(
    "28",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["28"]);
      resetCamera();
      yield* p.at(0.06);
      yield* all(
        layers27[1]().opacity(1, 0.36, easeOutCubic),
        layers27[1]().position([0, 6], 0.4, easeOutBack),
        allow27().opacity(0.22, 0.4),
      );
      yield* p.at(0.34);
      yield* all(canon27().opacity(1, 0.36, easeOutCubic), canon27().position([0, 266], 0.36, easeOutBack));
      yield* p.at(0.62);
      yield* all(lock27[1]().opacity(1, 0.24, easeOutBack), lock27[1]().scale(1.2, 0.24, easeOutCubic));
      yield* lock27[1]().scale(1, 0.2);
      yield* p.at(0.78);
      yield* all(
        stage().scale(1.04, 0.6, easeInOutCubic),
        stage().position([0, 30], 0.6, easeInOutCubic),
      );
      yield* p.end();
    })(),
    w27(),
  );

  yield* shot(
    "29",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["29"]);
      resetCamera();
      yield* p.at(0.06);
      yield* all(
        layers27[2]().opacity(1, 0.36, easeOutCubic),
        layers27[2]().position([0, 158], 0.4, easeOutBack),
        canon27().opacity(0.22, 0.4),
      );
      yield* p.at(0.3);
      yield* all(jail27().opacity(1, 0.36, easeOutCubic), jail27().position([0, 266], 0.36, easeOutBack));
      yield* p.at(0.54);
      yield* all(lock27[2]().opacity(1, 0.24, easeOutBack), lock27[2]().scale(1.2, 0.24, easeOutCubic));
      yield* lock27[2]().scale(1, 0.2);
      yield* p.at(0.7);
      yield* all(footer27().opacity(1, 0.32, easeOutCubic), stage().scale(1.05, 0.7, easeInOutCubic));
      yield* p.end();
    })(),
    w27(),
  );

  // ============ shots 30-31: QUIZ 2 ======================================
  const w30 = createRef<Node>();
  const card30 = createRef<Node>();
  const code30 = createRef<CodeEditor>();
  const opts30 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring30 = createRef<TimerRing>();
  const check30 = createRef<Txt>();
  const verdict30 = createRef<Node>();
  const note30 = createRef<Node>();
  const flash30 = createRef<Rect>();

  stage().add(
    <Node ref={w30} opacity={0}>
      <Node ref={card30} y={-352}>
        <QuizCard
          n="2"
          question={
            "A Java endpoint resolves File f = new File(\"/var/www/images\", input) and checks f.getCanonicalPath().startsWith(\"/var/www/images\") before reading. Is it completely safe?"
          }
          w={1500}
        />
      </Node>
      <CodeEditor
        ref={code30}
        x={-380}
        y={-118}
        w={860}
        h={188}
        title="Java"
        fs={21}
        dots={false}
      />
      <QuizOption
        ref={opts30[0]}
        n="1"
        text="Yes. getCanonicalPath() resolves every ../ hop and symlink before startsWith runs"
        w={1460}
        x={-60}
        y={40}
        fs={21}
      />
      <QuizOption
        ref={opts30[1]}
        n="2"
        text={"No. Without a trailing slash (\"…/images/\"), \"../images_backup/keys.txt\" resolves to \"/var/www/images_backup/keys.txt\" and passes startsWith"}
        w={1460}
        x={-60}
        y={116}
        fs={21}
      />
      <QuizOption
        ref={opts30[2]}
        n="3"
        text="No. getCanonicalPath() only checks relative paths, never absolute ones"
        w={1460}
        x={-60}
        y={192}
        fs={21}
      />
      <Txt ref={check30} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={38} x={660} y={116} opacity={0} />
      <TimerRing ref={ring30} seconds={6} x={780} y={-118} />
      <Node ref={verdict30} x={330} y={276} opacity={0}>
        <Stamp text="OPTION 2" color={C.mint} size={24} rotate={-7} />
      </Node>
      <Node ref={note30} y={276} opacity={0}>
        <Chip text="prefix check needs a trailing separator  ·  or Path.startsWith" color={C.amber} size={19} />
      </Node>
      <Rect ref={flash30} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  code30();

  yield* shot(
    "30",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["30"]);
      resetCamera();
      yield* w30().opacity(1, 0.45, easeOutCubic);
      card30().opacity(0);
      card30().position.y(-384);
      ring30().opacity(0);
      for (const o of opts30) o().opacity(0);
      code30().setLines([
        [{ t: "File f = ", c: C.mint }, { t: 'new File("/var/www/images", input)', c: C.mintSoft }, { t: ";", c: C.mint }],
        [{ t: "String c = ", c: C.mint }, { t: "f.getCanonicalPath();", c: C.amber }],
        [{ t: "if (", c: C.mint }, { t: 'c.startsWith("/var/www/images")', c: C.coral }, { t: ") read(f);", c: C.mint }],
      ]);
      yield* all(card30().opacity(1, 0.4, easeOutCubic), card30().position.y(-352, 0.45, easeOutBack));
      yield* p.at(0.16);
      yield* code30().revealLines(0.5);
      for (let i = 0; i < 3; i++) {
        opts30[i]().position.x(-120);
        yield* p.at(0.42 + i * 0.13);
        yield* all(
          opts30[i]().opacity(1, 0.24, easeOutCubic),
          opts30[i]().position.x(-60, 0.28, easeOutBack),
        );
      }
      yield* p.at(0.88);
      yield* ring30().opacity(1, 0.3);
      yield* p.end();
    })(),
    w30(),
  );

  yield* shot(
    "31",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["31"]);
      resetCamera();
      yield* waitFor(0.2);
      yield* ring30().run(6);
      opts30[1]().highlight(true);
      opts30[0]().highlight(false);
      opts30[2]().highlight(false);
      yield* all(
        check30().opacity(1, 0.2, easeOutBack),
        flash30().opacity(0.14, 0.12),
        flash30().opacity(0, 0.25),
        verdict30().opacity(1, 0.25, easeOutBack),
      );
      yield* note30().opacity(1, 0.35, easeOutCubic);
      yield* p.end();
    })(),
    w30(),
  );
});
