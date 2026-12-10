// Scene 02 — Part 2: where traversal hides, absolute paths, single-pass strip
// filters, start-of-path checks, encoding ladders, platform quirks, and Quiz 1.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  "7": 14.0,
  "8": 17.0,
  "9": 20.0,
  "10": 14.0,
  "11": 21.0,
  "12": 12.0,
  "13": 13.0,
  "14": 11.0,
};

const CAPS: Record<string, string> = {
  "7": "Path traversal shows up anywhere user input picks a file on disk: image viewers, PDF downloaders, invoice exports, and localized template loaders. Across PortSwigger's six-lab track, defenses fail when developers filter text patterns instead of resolved locations.",
  "8": "Take PortSwigger's second lab, where the app blocks dot-dot-slash completely. Supplying a leading slash, /etc/passwd, switches from a relative path to an absolute path. Many path-joining libraries treat a leading slash as a brand-new root path, discarding the base folder and jumping straight to the root.",
  "9": "What if the app strips dot-dot-slash instead of rejecting the request? In PortSwigger's third lab, the sanitizer removes dot-dot-slash in a single non-recursive pass. Wrapping one sequence inside another, four dots and two slashes, beats a single pass: the filter deletes the middle dot-dot-slash, and the leftover outer pieces snap together into a fresh dot-dot-slash.",
  "10": "In the fifth lab, the server checks that your input starts with /var/www/images. Keeping that exact prefix and appending three dot-dot-slash hops passes the string check, then walks right back out when the filesystem resolves the path.",
  "11": "Encoding mismatches break filters whenever validation and file access inspect different strings. Standard URL encoding turns dot-dot-slash into %2e%2e%2f, slipping past raw string checks. In PortSwigger's fourth lab, the app decodes once, filters, then runs a superfluous second decode. Double encoding, turning % into %25, survives the first decode and unpacks right before file read.",
  "12": "Platform quirks widen the gap: Windows accepts both slashes and backslashes, while the sixth lab shows legacy runtimes validating a .png suffix before C-level calls truncate at a %00 null byte.",
  "13": "Quick check. A Linux app requires /srv/public/ at the start, then strips dot-dot-slash once with no extra decode. Which input reads /etc/passwd? Take six seconds.",
  "14": "The answer is option two. Option three fails the prefix check, and option one stays literal percent text. In option two, four-dot double-slash collapses into dot-dot-slash, climbing two levels to the root.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Filters & bypasses" index="02" />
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

  // ============ shot 7: where traversal hides ============================
  const w7 = createRef<Node>();
  const walk7 = createRef<PathWalk>();
  const rows7 = [0, 1, 2, 3].map(() => createRef<Node>());
  const track7 = createRef<Node>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <PathWalk ref={walk7} y={-352} />
      <Txt text="A PARAMETER THAT PICKS A FILE" x={-800} y={-206} fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={3} />
      {[
        ["?filename=report.pdf", "image viewer", FA.file, C.mintSoft],
        ["?template=en.html", "localized template loader", FA.code, C.mint],
        ["?doc=invoice_09", "invoice / PDF export", FA.fileLines, C.amber],
        ["?avatar=user.png", "avatar store", FA.user, C.coral],
      ].map(([param, what, icon, color], i) => (
        <Node ref={rows7[i]} x={-430} y={-150 + i * 108} opacity={0}>
          <Rect width={780} height={92} fill={C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={`${icon}  ${param}`} fill={color as string} fontFamily={MONO} fontSize={24} fontWeight={700} x={-360} offsetX={-1} y={-16} />
            <Txt text={what as string} fill={C.muted} fontFamily={MONO} fontSize={17} x={-360} offsetX={-1} y={22} />
          </Rect>
        </Node>
      ))}
      <Node ref={track7} x={470} y={-60} opacity={0}>
        <Rect width={600} height={330} fill={C.canvas} stroke={C.amber} lineWidth={2}>
          <Txt text={`${FA.flask}  PORT SWIGGER · 6 LABS`} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={700} y={-126} />
          {["1 simple case", "2 absolute path", "3 non-recursive strip", "4 superfluous decode", "5 start-of-path", "6 null byte"].map(
            (t, i) => (
              <Txt
                text={t}
                fill={i === 0 ? C.mintSoft : C.muted}
                fontFamily={MONO}
                fontSize={19}
                x={-240}
                offsetX={-1}
                y={-76 + i * 34}
              />
            ),
          )}
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "7",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["7"]);
      const walk = walk7();
      resetCamera();
      walk.title.opacity(0);
      yield* w7().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.36);
      yield* walk.highlightMany([0, 1], C.input, 0.35);
      for (let i = 0; i < 4; i++) {
        yield* p.at(0.08 + i * 0.13);
        yield* all(
          rows7[i]().opacity(1, 0.28, easeOutCubic),
          rows7[i]().position([-430, -150 + i * 108], 0.34, easeOutBack),
        );
      }
      yield* p.at(0.62);
      yield* all(track7().opacity(1, 0.4, easeOutCubic), track7().position([470, -60], 0.4, easeOutBack));
      yield* p.at(0.86);
      yield* walk.pulse(0, 0.5);
      yield* p.end();
    })(),
    w7(),
  );

  // ============ shot 8: absolute vs relative ==============================
  const w8 = createRef<Node>();
  const walk8 = createRef<PathWalk>();
  const rel8 = createRef<Node>();
  const abs8 = createRef<CodeEditor>();
  const res8 = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <PathWalk ref={walk8} y={-352} />
      <Txt text="RELATIVE" x={-410} y={-206} fill={C.hop} fontFamily={MONO} fontSize={18} letterSpacing={3} />
      <Node ref={rel8} x={-410} y={40} opacity={0}>
        <Rect width={720} height={400} fill={C.panel} stroke={C.hop} lineWidth={2.5}>
          <Txt text="../../../etc/passwd" fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={700} y={-136} />
          <Txt text="climbs up from /var/www/images/" fill={C.mintSoft} fontFamily={MONO} fontSize={21} y={-86} />
          <Txt text="3 × ../  =  parent of images, www, var" fill={C.muted} fontFamily={MONO} fontSize={19} y={-44} />
          <Txt text="blocked in Lab 2" fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} y={40} />
          <Txt text="the filter strips every ../" fill={C.muted} fontFamily={MONO} fontSize={19} y={78} />
          <Txt text="→ 404 / rejected" fill={C.dim} fontFamily={MONO} fontSize={20} y={126} />
        </Rect>
      </Node>
      <Txt text="ABSOLUTE  ·  LAB 2" x={430} y={-206} fill={C.amber} fontFamily={MONO} fontSize={18} letterSpacing={3} />
      <CodeEditor ref={abs8} x={430} y={30} w={720} h={280} title="os.path.join()" fs={23} />
      <Node ref={res8} x={430} y={228} opacity={0}>
        <Rect width={720} height={110} fill={C.canvas} stroke={C.coral} lineWidth={3}>
          <Txt text="leading / drops the base folder" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} y={-20} />
          <Txt text={`${FA.arrowRight}  straight to the filesystem root`} fill={C.mintSoft} fontFamily={MONO} fontSize={20} y={26} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "8",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["8"]);
      const walk = walk8();
      resetCamera();
      walk.title.opacity(0);
      yield* w8().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.36);
      yield* walk.highlight(0, C.input, 0.3);
      yield* p.at(0.06);
      yield* all(rel8().opacity(1, 0.4, easeOutCubic), rel8().position([-410, 40], 0.4, easeOutBack));
      yield* p.at(0.34);
      abs8().setLines([
        [{ t: "join(", c: C.mint }, { t: '"/var/www/images"', c: C.amber }, { t: ", ", c: C.mint }],
        [{ t: "     ", c: C.muted }, { t: '"/etc/passwd"', c: C.coral }, { t: ")", c: C.mint }],
        [{ t: "'/etc/passwd'", c: C.coral }],
      ]);
      yield* abs8().revealLines(0.7);
      yield* p.at(0.56);
      const hl = abs8().highlight(1, 5, 17, C.coral, 5);
      yield* hl.opacity(0.34, 0.3);
      yield* p.at(0.7);
      yield* all(res8().opacity(1, 0.34, easeOutCubic), res8().position([430, 228], 0.34, easeOutBack));
      yield* p.at(0.86);
      yield* walk.hopAll(0.22);
      yield* p.end();
    })(),
    w8(),
  );

  // ============ shot 9: non-recursive strip (Lab 3) ======================
  const w9 = createRef<Node>();
  const payload9 = createRef<Node>();
  const scrap9 = createRef<Node>();
  const filter9 = createRef<Node>();
  const out9 = createRef<Node>();
  const lock9 = createRef<Node>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <Txt text="LAB 3  ·  SINGLE-PASS STRIP" y={-430} fill={C.amber} fontFamily={MONO} fontSize={20} letterSpacing={4} />
      <Node ref={payload9} y={-300}>
        <Rect width={1240} height={110} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt
            text="....//....//....//etc/passwd"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={40}
            fontWeight={700}
          />
        </Rect>
        <Txt text="wrapped payload: four dots, two slashes" fill={C.muted} fontFamily={MONO} fontSize={19} y={84} />
      </Node>
      <Node ref={scrap9} y={-176} opacity={0}>
        <Rect width={130} height={54} fill={C.canvas} stroke={C.coral} lineWidth={2.5}>
          <Txt text="../" fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={filter9} y={-60} opacity={0}>
        <Rect width={760} height={120} fill={C.canvas} stroke={C.amber} lineWidth={3}>
          <Txt text={'input.replace("../", "")'} fill={C.amber} fontFamily={MONO} fontSize={28} fontWeight={700} y={-16} />
          <Txt text="one pass, no loop, no recursion" fill={C.muted} fontFamily={MONO} fontSize={19} y={30} />
        </Rect>
      </Node>
      <Txt text={`${FA.arrowDown}`} y={48} fill={C.rule} fontFamily={MONO} fontSize={34} />
      <Node ref={out9} y={158} opacity={0}>
        <Rect width={1240} height={110} fill={C.panel} stroke={C.hop} lineWidth={3}>
          <Txt text="../../../etc/passwd" fill={C.coral} fontFamily={MONO} fontSize={40} fontWeight={700} />
        </Rect>
      </Node>
      <Node ref={lock9} y={158} opacity={0}>
        <Txt text={`${FA.lock}`} fill={C.mint} fontFamily={MONO} fontSize={44} x={560} />
      </Node>
      <Txt text="the outer halves of each wrapper snap back together" y={258} fill={C.mintSoft} fontFamily={MONO} fontSize={21} />
    </Node>,
  );

  yield* shot(
    "9",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["9"]);
      resetCamera();
      yield* w9().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.1);
      yield* all(filter9().opacity(1, 0.35, easeOutCubic), filter9().scale(1, 0.35, easeOutCubic));
      yield* p.at(0.24);
      // pull the inner ../ out of the first wrapper
      scrap9().opacity(1);
      scrap9().position([-320, -176]);
      yield* p.at(0.3);
      yield* scrap9().position([-320, -150], 0.5, easeInOutCubic);
      yield* scrap9().opacity(0, 0.3);
      yield* p.at(0.44);
      yield* all(
        out9().opacity(1, 0.4, easeOutCubic),
        out9().position([0, 158], 0.4, easeOutBack),
      );
      yield* p.at(0.7);
      yield* all(lock9().opacity(1, 0.25, easeOutBack), lock9().scale(1.2, 0.25, easeOutCubic));
      yield* lock9().scale(1, 0.2);
      yield* p.at(0.84);
      yield* all(
        stage().scale(1.07, 0.7, easeInOutCubic),
        stage().position([0, 30], 0.7, easeInOutCubic),
      );
      yield* p.end();
    })(),
    w9(),
  );

  // ============ shot 10: start-of-path check (Lab 5) =====================
  const w10 = createRef<Node>();
  const walk10 = createRef<PathWalk>();
  const prefix10 = createRef<Node>();
  const path10 = createRef<Node>();
  const verdict10 = createRef<Node>();

  stage().add(
    <Node ref={w10} opacity={0}>
      <PathWalk ref={walk10} y={-330} />
      <Txt text="LAB 5  ·  START-OF-PATH CHECK" y={-430} fill={C.amber} fontFamily={MONO} fontSize={20} letterSpacing={4} />
      <Node ref={prefix10} y={-80} opacity={0}>
        <Rect width={1060} height={96} fill={C.canvas} stroke={C.mint} lineWidth={3}>
          <Txt text={`${FA.check}  input.startsWith("/var/www/images")`} fill={C.mint} fontFamily={MONO} fontSize={27} fontWeight={700} y={-14} />
          <Txt text="the string check passes" fill={C.muted} fontFamily={MONO} fontSize={18} y={28} />
        </Rect>
      </Node>
      <Node ref={path10} y={60} opacity={0}>
        <Rect width={1300} height={104} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt text="/var/www/images/" fill={C.mintSoft} fontFamily={MONO} fontSize={30} fontWeight={700} x={-580} offsetX={-1} />
          <Txt text="../../../etc/passwd" fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={700} x={-180} offsetX={-1} />
        </Rect>
        <Txt text="valid prefix  +  three parent hops" fill={C.muted} fontFamily={MONO} fontSize={19} y={80} />
      </Node>
      <Node ref={verdict10} y={210} opacity={0}>
        <Chip text="starts-with is TEXT validation, not path containment" color={C.coral} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "10",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["10"]);
      const walk = walk10();
      resetCamera();
      walk.title.opacity(0);
      yield* w10().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.34);
      yield* p.at(0.1);
      yield* all(prefix10().opacity(1, 0.36, easeOutCubic), prefix10().position([0, -80], 0.36, easeOutBack));
      yield* p.at(0.36);
      yield* all(path10().opacity(1, 0.36, easeOutCubic), path10().position([0, 60], 0.36, easeOutBack));
      yield* p.at(0.6);
      walk.clearHops();
      yield* walk.hopAll(0.26);
      yield* p.at(0.8);
      yield* all(verdict10().opacity(1, 0.32, easeOutCubic), walk.highlight(2, C.root, 0.3));
      yield* p.end();
    })(),
    w10(),
  );

  // ============ shot 11: the decode ladder (Lab 4) =======================
  const w11 = createRef<Node>();
  const walk11 = createRef<PathWalk>();
  const lrow11 = [0, 1, 2, 3].map(() => createRef<Node>());
  const out11 = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <PathWalk ref={walk11} y={-368} />
      <Txt text="LAB 4  ·  SUPERFLUOUS URL-DECODE" y={-238} fill={C.amber} fontFamily={MONO} fontSize={20} letterSpacing={4} />
      {[
        ["1  WEB SERVER DECODE", "%252e%252e%252f", "→  %2e%2e%2f", C.mintSoft],
        ["2  FILTER CHECKS \"../\"", "%2e%2e%2f", "no literal ../  →  PASS", C.mint],
        ["3  APP EXTRA DECODE", "%2e%2e%2f", "→  ../", C.amber],
        ["4  FILE READ", "../", "→  /etc/passwd", C.coral],
      ].map(([stageName, before, after, color], i) => (
        <Node ref={lrow11[i]} x={0} y={-140 + i * 96} opacity={0}>
          <Rect width={1500} height={78} fill={i % 2 ? C.canvas : C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={stageName as string} fill={color as string} fontFamily={MONO} fontSize={20} fontWeight={700} x={-720} offsetX={-1} />
            <Txt text={before as string} fill={C.file} fontFamily={MONO} fontSize={23} x={-120} offsetX={-1} />
            <Txt text={after as string} fill={color as string} fontFamily={MONO} fontSize={23} fontWeight={700} x={300} offsetX={-1} />
          </Rect>
        </Node>
      ))}
      <Node ref={out11} y={268} opacity={0}>
        <Chip text="encode once more than the filter decodes  →  traversal survives" color={C.coral} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "11",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["11"]);
      const walk = walk11();
      resetCamera();
      walk.title.opacity(0);
      yield* w11().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.34);
      walk.gate.opacity(0);
      yield* p.at(0.06);
      yield* walk.gateIn(0.4);
      for (let i = 0; i < 4; i++) {
        yield* p.at(0.16 + i * 0.17);
        yield* all(
          lrow11[i]().opacity(1, 0.3, easeOutCubic),
          lrow11[i]().position([0, -140 + i * 96], 0.34, easeOutBack),
        );
      }
      yield* p.at(0.86);
      yield* all(out11().opacity(1, 0.32, easeOutCubic), walk.highlight(3, C.coral, 0.3));
      yield* p.end();
    })(),
    w11(),
  );

  // ============ shot 12: platform quirks =================================
  const w12 = createRef<Node>();
  const win12 = createRef<Node>();
  const nul12 = createRef<Node>();
  const slash12 = createRef<Txt>();

  stage().add(
    <Node ref={w12} opacity={0}>
      <Txt text="PLATFORM QUIRKS THAT WIDEN THE GAP" y={-418} fill={C.mint} fontFamily={MONO} fontSize={22} letterSpacing={4} />
      <Node ref={win12} x={-440} y={0} opacity={0}>
        <Rect width={820} height={470} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Rect width={820} height={54} y={-208} fill={C.raised}>
            <Txt text={`${FA.laptop}  WINDOWS SEPARATOR MISMATCH`} fill={C.amber} fontFamily={MONO} fontSize={21} fontWeight={700} x={-380} offsetX={-1} />
          </Rect>
          <Txt text="..\" fill={C.coral} fontFamily={MONO} fontSize={56} fontWeight={800} y={-96} />
          <Txt text={"Windows accepts BOTH  /  and  \\"} fill={C.mintSoft} fontFamily={MONO} fontSize={22} y={-16} />
          <Txt text="a filter that only strips ../" fill={C.muted} fontFamily={MONO} fontSize={21} y={38} />
          <Txt text="never sees the backslash form" fill={C.muted} fontFamily={MONO} fontSize={21} y={74} />
          <Txt text="→ ../..\  →  ..\..\" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} y={140} />
        </Rect>
      </Node>
      <Node ref={nul12} x={440} y={0} opacity={0}>
        <Rect width={820} height={470} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Rect width={820} height={54} y={-208} fill={C.raised}>
            <Txt text={`${FA.scissors}  LAB 6 · NULL-BYTE TRUNCATION`} fill={C.coral} fontFamily={MONO} fontSize={21} fontWeight={700} x={-380} offsetX={-1} />
          </Rect>
          <Txt text="../../../etc/passwd%00.png" fill={C.ink} fontFamily={MONO} fontSize={25} fontWeight={700} y={-96} />
          <Txt text={'+.endsWith(".png")   →  true'} fill={C.mintSoft} fontFamily={MONO} fontSize={22} y={-30} />
          <Txt text="high-level Java string check passes" fill={C.muted} fontFamily={MONO} fontSize={20} y={10} />
          <Txt ref={slash12} text="C-level call stops at %00" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} y={86} />
          <Txt text="→  reads /etc/passwd" fill={C.coral} fontFamily={MONO} fontSize={22} y={136} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "12",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["12"]);
      resetCamera();
      yield* w12().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.06);
      yield* all(win12().opacity(1, 0.38, easeOutCubic), win12().position([-440, 0], 0.4, easeOutBack));
      yield* p.at(0.38);
      yield* all(nul12().opacity(1, 0.38, easeOutCubic), nul12().position([440, 0], 0.4, easeOutBack));
      yield* p.at(0.7);
      yield* all(stage().scale(1.05, 0.7, easeInOutCubic), stage().position([-60, 20], 0.7, easeInOutCubic));
      yield* p.end();
    })(),
    w12(),
  );

  // ============ shots 13-14: QUIZ 1 =====================================
  const w13 = createRef<Node>();
  const card13 = createRef<Node>();
  const opts13 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring13 = createRef<TimerRing>();
  const check13 = createRef<Txt>();
  const verdict13 = createRef<Node>();
  const note13 = createRef<Node>();
  const flash13 = createRef<Rect>();

  stage().add(
    <Node ref={w13} opacity={0}>
      <Node ref={card13} y={-320}>
        <QuizCard
          n="1"
          question={
            "A Linux endpoint requires the input to begin with /srv/public/ and runs a single non-recursive pass removing \"../\" (no extra URL decoding). Which input reads /etc/passwd?"
          }
          w={1440}
        />
      </Node>
      <QuizOption ref={opts13[0]} n="1" text="/srv/public/%252e%252e/%252e%252e/etc/passwd" w={1160} x={-40} y={-130} fs={22} />
      <QuizOption ref={opts13[1]} n="2" text="/srv/public/....//....//etc/passwd" w={1160} x={-40} y={-10} fs={22} />
      <QuizOption ref={opts13[2]} n="3" text="/etc/passwd" w={1160} x={-40} y={110} fs={22} />
      <Txt ref={check13} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={38} x={520} y={-10} opacity={0} />
      <TimerRing ref={ring13} seconds={6} x={640} y={90} />
      <Node ref={verdict13} x={480} y={200} opacity={0}>
        <Stamp text="OPTION 2" color={C.mint} size={26} rotate={-7} />
      </Node>
      <Node ref={note13} y={268} opacity={0}>
        <Chip text="four-dot double-slash  →  one pass leaves ../../  →  root" color={C.amber} size={20} />
      </Node>
      <Rect ref={flash13} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot(
    "13",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["13"]);
      resetCamera();
      yield* w13().opacity(1, 0.45, easeOutCubic);
      card13().position.y(-352);
      card13().opacity(0);
      yield* p.at(0.05);
      ring13().opacity(0);
      yield* all(card13().opacity(1, 0.4, easeOutCubic), card13().position.y(-320, 0.45, easeOutBack));
      for (let i = 0; i < 3; i++) opts13[i]().opacity(0);
      for (let i = 0; i < 3; i++) {
        opts13[i]().position.x(-120);
        yield* p.at(0.34 + i * 0.15);
        yield* all(
          opts13[i]().opacity(1, 0.26, easeOutCubic),
          opts13[i]().position.x(-40, 0.3, easeOutBack),
        );
      }
      yield* p.at(0.86);
      yield* ring13().opacity(1, 0.3);
      yield* p.end();
    })(),
    w13(),
  );

  yield* shot(
    "14",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["14"]);
      resetCamera();
      yield* waitFor(0.2);
      yield* ring13().run(6);
      opts13[1]().highlight(true);
      opts13[0]().highlight(false);
      opts13[2]().highlight(false);
      yield* all(
        check13().opacity(1, 0.2, easeOutBack),
        flash13().opacity(0.14, 0.12),
        flash13().opacity(0, 0.25),
        verdict13().opacity(1, 0.25, easeOutBack),
      );
      yield* note13().opacity(1, 0.35, easeOutCubic);
      yield* p.end();
    })(),
    w13(),
  );
});
