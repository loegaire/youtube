// Scene 04 — Part 4: detection intuition (in-place pairs, root clamping, status
// codes) and the four-point verification checklist.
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
  CheckItem,
  Chip,
  FA,
  MONO,
  ShotRunner,
  pacer,
} from "../components";

const D: Record<string, number> = {
  "21": 14.0,
  "22": 9.0,
  "23": 14.0,
  "24": 17.0,
  "25": 17.0,
};

const CAPS: Record<string, string> = {
  "21": "On an unfamiliar endpoint, probe quietly first. Prepend dot-slash onto a valid filename: getting the exact same image back proves your input hits a real filesystem path, not a database key.",
  "22": "When probing root files, send eight to ten dot-dot-slash hops, so deep folders never fall short.",
  "23": "Then read status codes: 404 means traversal resolved and that file is absent, 403 flags a firewall or OS permission block, and an empty 200 means code caught the error.",
  "24": "Before submitting a report, run four verification checks. One, turn on image and binary filters in your proxy and inspect JSON properties, cookies, and multipart filenames, not just URL query strings. Two, verify real filesystem resolution with harmless in-place pairs before climbing upward.",
  "25": "Three, test absolute paths, nested four-dot sequences, backslashes, and percent encoding, so you do not mistake a brittle string filter for real containment. Four, prove read impact strictly with benign system markers like passwd or win.ini, and never overwrite existing server files.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Detection" index="04" />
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

  // ============ shot 21: in-place pairs ==================================
  const w21 = createRef<Node>();
  const pairs21 = [createRef<Node>(), createRef<Node>()];
  const node21 = createRef<Node>();
  const eq21 = createRef<Node>();
  const msg21 = createRef<Node>();

  stage().add(
    <Node ref={w21} opacity={0}>
      <Txt text="PROBE QUIETLY  ·  IN-PLACE PAIRS" y={-404} fill={C.mint} fontFamily={MONO} fontSize={21} letterSpacing={4} />
      {[
        'GET /image?filename=./61.jpg',
        'GET /image?filename=images/../61.jpg',
      ].map((req, i) => (
        <Node ref={pairs21[i]} x={-430} y={-116 + i * 118} opacity={0}>
          <Rect width={820} height={96} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
            <Txt text={req} fill={C.mintSoft} fontFamily={MONO} fontSize={23} x={-380} offsetX={-1} y={-14} />
            <Txt text="200 OK  ·  the same JPEG bytes" fill={C.muted} fontFamily={MONO} fontSize={18} x={-380} offsetX={-1} y={24} />
          </Rect>
        </Node>
      ))}
      <Node ref={node21} x={470} y={-56} opacity={0}>
        <Rect width={620} height={330} fill={C.canvas} stroke={C.file} lineWidth={3}>
          <Txt text={`${FA.fileLines}`} fill={C.file} fontFamily={MONO} fontSize={76} y={-76} />
          <Txt text="61.jpg" fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={800} y={8} />
          <Txt text="inode 812944  ·  12,847 bytes" fill={C.muted} fontFamily={MONO} fontSize={18} y={62} />
          <Txt text="sha256  9f2c…b71e" fill={C.muted} fontFamily={MONO} fontSize={18} y={94} />
        </Rect>
      </Node>
      <Node ref={eq21} x={0} y={-56} opacity={0}>
        <Txt text={`${FA.arrowRight}`} fill={C.rule} fontFamily={MONO} fontSize={54} />
      </Node>
      <Node ref={msg21} y={196} opacity={0}>
        <Chip text="a real filesystem path  ·  not a database key" color={C.mint} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "21",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["21"]);
      resetCamera();
      yield* w21().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.08);
      for (let i = 0; i < 2; i++) {
        yield* all(
          pairs21[i]().opacity(1, 0.3, easeOutCubic),
          pairs21[i]().position([-430, -116 + i * 118], 0.36, easeOutBack),
        );
        yield* p.at(0.24 + i * 0.18);
      }
      yield* p.at(0.5);
      yield* all(eq21().opacity(1, 0.3));
      yield* all(
        node21().opacity(1, 0.4, easeOutCubic),
        node21().position([470, -56], 0.4, easeOutBack),
      );
      yield* p.at(0.74);
      yield* all(msg21().opacity(1, 0.34, easeOutCubic), stage().scale(1.04, 0.6, easeInOutCubic));
      yield* p.end();
    })(),
    w21(),
  );

  // ============ shot 22: root clamp ======================================
  const w22 = createRef<Node>();
  const hops22 = Array.from({ length: 10 }, () => createRef<Node>());
  const root22 = createRef<Node>();
  const clamp22 = createRef<Node>();

  stage().add(
    <Node ref={w22} opacity={0}>
      <Txt text="DEPTH: 8 – 10 HOPS, THEN CLAMP" y={-404} fill={C.amber} fontFamily={MONO} fontSize={21} letterSpacing={4} />
      <Txt text="../../../       × 10" x={-560} y={-300} fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={700} />
      {hops22.map((r, i) => (
        <Node ref={r} x={-700 + (i % 5) * 118} y={-198 + Math.floor(i / 5) * 96} opacity={0}>
          <Rect width={100} height={70} fill={C.panel} stroke={C.hop} lineWidth={2}>
            <Txt text="../" fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} />
          </Rect>
        </Node>
      ))}
      <Node ref={root22} x={540} y={-106} opacity={0}>
        <Rect width={520} height={280} fill={C.canvas} stroke={C.root} lineWidth={3}>
          <Txt text={`${FA.house}`} fill={C.root} fontFamily={MONO} fontSize={72} y={-66} />
          <Txt text="/" fill={C.ink} fontFamily={MONO} fontSize={56} fontWeight={800} y={20} />
          <Txt text="the filesystem root" fill={C.muted} fontFamily={MONO} fontSize={19} y={84} />
        </Rect>
      </Node>
      <Node ref={clamp22} y={188} opacity={0}>
        <Rect width={1500} height={110} fill={C.panel} stroke={C.amber} lineWidth={3}>
          <Txt text={`${FA.lock}  the parent of / is /`} fill={C.amber} fontFamily={MONO} fontSize={26} fontWeight={700} y={-18} />
          <Txt text="extra hops are ignored  ·  deep folders never fall short" fill={C.mintSoft} fontFamily={MONO} fontSize={20} y={26} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "22",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["22"]);
      resetCamera();
      yield* w22().opacity(1, 0.45, easeOutCubic);
      for (let i = 0; i < 10; i++) {
        yield* p.at(0.08 + i * 0.035);
        yield* all(
          hops22[i]().opacity(1, 0.16, easeOutCubic),
          hops22[i]().position([-700 + (i % 5) * 118, -198 + Math.floor(i / 5) * 96], 0.2, easeOutBack),
        );
      }
      yield* p.at(0.44);
      yield* all(root22().opacity(1, 0.36, easeOutCubic), root22().position([540, -106], 0.36, easeOutBack));
      yield* p.at(0.62);
      yield* all(clamp22().opacity(1, 0.36, easeOutCubic), clamp22().position([0, 188], 0.36, easeOutBack));
      yield* p.at(0.88);
      yield* all(stage().scale(1.05, 0.6, easeInOutCubic), stage().position([0, 30], 0.6, easeInOutCubic));
      yield* p.end();
    })(),
    w22(),
  );

  // ============ shot 23: status-code differential ========================
  const w23 = createRef<Node>();
  const srows23 = [0, 1, 2, 3].map(() => createRef<Node>());

  stage().add(
    <Node ref={w23} opacity={0}>
      <Txt text="READ THE STATUS CODE" y={-404} fill={C.mint} fontFamily={MONO} fontSize={21} letterSpacing={4} />
      <Rect width={1640} height={64} y={-316} fill={C.raised}>
        <Txt text="RESPONSE" fill={C.muted} fontFamily={MONO} fontSize={18} x={-780} offsetX={-1} />
        <Txt text="WHAT IT MEANS" fill={C.muted} fontFamily={MONO} fontSize={18} x={-260} offsetX={-1} />
      </Rect>
      {[
        ["200 OK + target bytes", "confirmed read", C.mint],
        ["404 Not Found", "traversal resolved  ·  target path absent", C.amber],
        ["403 / 500", "WAF block, OS permission denied (/etc/shadow), bad syntax", C.coral],
        ["200 OK  ·  0 bytes / default icon", "caught exception  →  fallback response", C.muted],
      ].map(([code, meaning, color], i) => (
        <Node ref={srows23[i]} y={-236 + i * 92} opacity={0}>
          <Rect width={1640} height={84} fill={i % 2 ? C.canvas : C.panel} stroke={C.rule} lineWidth={2}>
            <Txt text={code as string} fill={color as string} fontFamily={MONO} fontSize={25} fontWeight={700} x={-780} offsetX={-1} />
            <Txt text={meaning as string} fill={C.mintSoft} fontFamily={MONO} fontSize={21} x={-260} offsetX={-1} />
          </Rect>
        </Node>
      ))}
    </Node>,
  );

  yield* shot(
    "23",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["23"]);
      resetCamera();
      yield* w23().opacity(1, 0.45, easeOutCubic);
      for (let i = 0; i < 4; i++) {
        yield* p.at(0.1 + i * 0.18);
        yield* all(
          srows23[i]().opacity(1, 0.3, easeOutCubic),
          srows23[i]().position([0, -236 + i * 92], 0.34, easeOutBack),
        );
      }
      yield* p.at(0.85);
      yield* all(stage().scale(1.06, 0.6, easeInOutCubic), stage().position([0, 20], 0.6, easeInOutCubic));
      yield* p.end();
    })(),
    w23(),
  );

  // ============ shots 24-25: verification checklist ======================
  const w24 = createRef<Node>();
  const checks24 = [
    createRef<CheckItem>(),
    createRef<CheckItem>(),
    createRef<CheckItem>(),
    createRef<CheckItem>(),
  ];
  const note24 = createRef<Node>();

  stage().add(
    <Node ref={w24} opacity={0}>
      <Txt text="PATH TRAVERSAL VERIFICATION CHECKLIST" y={-404} fill={C.mint} fontFamily={MONO} fontSize={22} letterSpacing={4} />
      {[
        ["1", "Proxy filters on, every input audited", "query params, JSON fields, cookies, multipart filenames",],
        ["2", "Filesystem resolution proven first", "harmless in-place pairs (./file vs valid file) before root hops",],
        ["3", "Variant matrix, not one payload", "absolute paths, nested ....//, backslashes, URL encoding",],
        ["4", "Impact proven with OS markers only", "/etc/passwd or win.ini  ·  never overwrite disk files",],
      ].map(([n, title, sub], i) => (
        <CheckItem ref={checks24[i]} n={n} title={title} sub={sub} w={1560} y={-250 + i * 128} />
      ))}
      <Node ref={note24} y={302} opacity={0}>
        <Chip text="brittle string filter  ≠  real containment" color={C.amber} size={21} />
      </Node>
    </Node>,
  );

  yield* shot(
    "24",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["24"]);
      resetCamera();
      for (const c of checks24) c().opacity(0);
      yield* w24().opacity(1, 0.45, easeOutCubic);
      for (let i = 0; i < 4; i++) {
        checks24[i]().position.x(60);
        yield* p.at(0.06 + i * 0.06);
        yield* all(
          checks24[i]().opacity(1, 0.24, easeOutCubic),
          checks24[i]().position.x(0, 0.3, easeOutBack),
        );
      }
      yield* p.at(0.16);
      yield* checks24[0]().tick();
      yield* p.at(0.5);
      yield* checks24[1]().tick();
      yield* p.at(0.82);
      yield* all(stage().scale(1.03, 0.5, easeInOutCubic));
      yield* p.end();
    })(),
    w24(),
  );

  yield* shot(
    "25",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["25"]);
      resetCamera();
      yield* p.at(0.06);
      yield* checks24[2]().tick();
      yield* p.at(0.44);
      yield* checks24[3]().tick();
      yield* p.at(0.7);
      yield* all(note24().opacity(1, 0.32, easeOutCubic), note24().position([0, 302], 0.34, easeOutBack));
      yield* p.at(0.86);
      yield* all(stage().scale(1.04, 0.6, easeInOutCubic), stage().position([0, 20], 0.6, easeInOutCubic));
      yield* waitFor(0.2);
      yield* p.end();
    })(),
    w24(),
  );
});
