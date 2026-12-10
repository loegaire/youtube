// Scene 11 — HOW TO PREVENT IT. Four-item checklist on the left; the code panel
// on the right changes with every item.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  C,
  CacheBox,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  HeaderChip,
  KeyBox,
  MONO,
  ResponseCard,
  ShotRunner,
  arrow,
  cameraTravel,
  type Span,
} from "../components";

const D: Record<string, number> = { "32": 12.433333333333334, "33": 17.066666666666666, "34": 12.1, "35": 10.966666666666667 };

const CAPS: Record<string, string> = {
  "32": "First, cache only what really is the same for everyone. Mark personal or changing pages as no-store or private, and check what your CDN caches by default.",
  "33": "Second, do not let clients control headers your app trusts. In Nginx, the first line overwrites X-Forwarded-Host with the host being requested. The second sends an empty value, so X-Forwarded-Scheme is not passed on.",
  "34": "Third, if an input really must change the response, add it to the cache key. The Vary header can do this, but confirm your cache actually honours it.",
  "35": "Finally, do not cache error responses by accident, validate whatever you reflect, and keep your framework, proxy and CDN settings up to date.",
};

const ROWS = [
  { n: "1", title: "Cache only what is truly static", sub: "personal or changing pages: no-store / private" },
  { n: "2", title: "Remove headers you do not need", sub: "clients must not control headers your app trusts" },
  { n: "3", title: "If it changes the response, key it", sub: "add the input to the key; confirm Vary is honoured" },
  { n: "4", title: "Do not cache unexpected errors", sub: "validate reflections; keep framework and CDN patched" },
];

function CheckRow({
  x,
  y,
  n,
  title,
  sub,
  checked,
  w = 760,
}: {
  x: number;
  y: number;
  n: string;
  title: string;
  sub: string;
  checked: boolean;
  w?: number;
}) {
  return (
    <Rect x={x} y={y} width={w} height={110} fill={C.panel} stroke={checked ? C.valid : C.rule} lineWidth={2}>
      <Txt text={n} fill={C.sig} fontFamily={MONO} fontSize={32} fontWeight={800} x={-w / 2 + 46} />
      <Txt text={title} fill={C.ink} fontFamily={MONO} fontSize={25} fontWeight={700} x={-w / 2 + 88} y={-20} offsetX={-1} />
      <Txt text={sub} fill={C.muted} fontFamily={MONO} fontSize={17} x={-w / 2 + 88} y={22} offsetX={-1} />
      <Rect x={w / 2 - 56} width={48} height={48} fill={C.canvas} stroke={checked ? C.valid : C.rule} lineWidth={3} layout alignItems="center" justifyContent="center">
        <Txt text={checked ? FA.check : ""} fill={C.valid} fontFamily={MONO} fontSize={30} />
      </Rect>
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="DEFENSE" index="11" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const rowY = [-210, -92, 26, 144];
  const rowX = -520;

  // ---------------- shot 34: cache only static pages -----------------------
  const w34 = createRef<Node>();
  const rows34 = ROWS.map(() => createRef<Node>());
  const check34 = createRef<Node>();
  const code34 = createRef<CodeEditor>();

  stage().add(
    <Node ref={w34} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows34[i]} key={String(i)} x={rowX} y={rowY[i]} opacity={i === 0 ? 1 : 0.3}>
          <CheckRow x={0} y={0} n={r.n} title={r.title} sub={r.sub} checked={false} />
        </Node>
      ))}
      <Node ref={check34} x={-196} y={rowY[0]} opacity={0}>
        <Txt text={FA.check} fill={C.valid} fontFamily={MONO} fontSize={32} />
      </Node>
      <CodeEditor ref={code34} x={460} y={-40} w={820} h={380} title="ACCOUNT PAGE · MARK IT PRIVATE" accent={C.mint} fs={22} />
    </Node>,
  );

  const privateCode: Span[][] = [
    [{ t: "# account page, never share a copy", c: C.muted }],
    [
      { t: "Cache-Control", c: C.mint },
      { t: ": ", c: C.ink },
      { t: "no-store", c: C.cache },
    ],
    [
      { t: "Cache-Control", c: C.mint },
      { t: ": ", c: C.ink },
      { t: "private, max-age=0", c: C.cache },
    ],
    [{ t: "Vary: Cookie", c: C.silver }],
  ];

  yield* shot(
    "32",
    (function* (): ThreadGenerator {
      const budget = D["32"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w34().opacity(1, 0.45, easeOutCubic);
      yield* cameraTravel(stage(), "track-right", 0.8);
      code34().setLines(privateCode);
      yield* code34().typeAll(48, 0.12);
      yield* all(check34().opacity(1, 0.3, easeOutCubic), check34().scale(1.5, 0.25, easeOutCubic));
      yield* check34().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w34(),
  );

  // ---------------- shot 35: overwrite trusted headers at the proxy ---------
  const w35 = createRef<Node>();
  const rows35 = ROWS.map(() => createRef<Node>());
  const check35 = createRef<Node>();
  const code35 = createRef<CodeEditor>();
  const drop35 = createRef<Node>();

  stage().add(
    <Node ref={w35} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows35[i]} key={String(i)} x={rowX} y={rowY[i]} opacity={i === 1 ? 1 : 0.3}>
          <CheckRow x={0} y={0} n={r.n} title={r.title} sub={r.sub} checked={i < 1} />
        </Node>
      ))}
      <Node ref={check35} x={-196} y={rowY[1]} opacity={0}>
        <Txt text={FA.check} fill={C.valid} fontFamily={MONO} fontSize={32} />
      </Node>
      <CodeEditor ref={code35} x={460} y={-70} w={820} h={320} title="NGINX · DO NOT FORWARD CLIENT VALUES" accent={C.mint} fs={21} />
      <Node ref={drop35} x={460} y={230} opacity={0}>
        <Chip text={`${FA.ban}  client's X-Forwarded-Host is discarded`} color={C.mint} size={16} />
      </Node>
    </Node>,
  );

  const nginx: Span[][] = [
    [{ t: "location / {", c: C.ink }],
    [
      { t: "  proxy_set_header", c: C.mint },
      { t: " X-Forwarded-Host", c: C.coral },
      { t: " $host;", c: C.cache },
    ],
    [
      { t: "  proxy_set_header", c: C.mint },
      { t: " X-Forwarded-Scheme", c: C.coral },
      { t: ' "";', c: C.cache },
    ],
    [{ t: "}", c: C.ink }],
  ];

  yield* shot(
    "33",
    (function* (): ThreadGenerator {
      const budget = D["33"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w35().opacity(1, 0.45, easeOutCubic);
      code35().setLines(nginx);
      yield* code35().typeAll(44, 0.1);
      const hl = code35().highlight(1, 18, 34, C.mint, 6);
      yield* all(hl.opacity(0.24, 0.3, easeOutCubic), drop35().opacity(1, 0.35, easeOutCubic));
      yield* all(check35().opacity(1, 0.3, easeOutCubic), check35().scale(1.5, 0.25, easeOutCubic));
      yield* check35().scale(1, 0.2, easeOutCubic);
      yield* cameraTravel(stage(), "push", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w35(),
  );

  // ---------------- shot 36: key the input if it changes the response -------
  const w36 = createRef<Node>();
  const rows36 = ROWS.map(() => createRef<Node>());
  const check36 = createRef<Node>();
  const code36 = createRef<CodeEditor>();
  const key36 = createRef<KeyBox>();
  const fly36 = createRef<Node>();

  stage().add(
    <Node ref={w36} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows36[i]} key={String(i)} x={rowX} y={rowY[i]} opacity={i === 2 ? 1 : 0.3}>
          <CheckRow x={0} y={0} n={r.n} title={r.title} sub={r.sub} checked={i < 2} />
        </Node>
      ))}
      <Node ref={check36} x={-196} y={rowY[2]} opacity={0}>
        <Txt text={FA.check} fill={C.valid} fontFamily={MONO} fontSize={32} />
      </Node>
      <CodeEditor ref={code36} x={460} y={-170} w={820} h={230} title="RESPONSE · TELL CACHES WHAT VARIES" accent={C.cache} fs={22} />
      <KeyBox ref={key36} x={460} y={130} w={500} h={300} />
      <Node ref={fly36} x={-240} y={-160} opacity={0}>
        <HeaderChip name="X-Forwarded-Host:" value="shop.example" color={C.cache} w={430} />
      </Node>
    </Node>,
  );

  const varyCode: Span[][] = [
    [{ t: "HTTP/1.1 200 OK", c: C.muted }],
    [
      { t: "Vary", c: C.cache },
      { t: ": ", c: C.ink },
      { t: "X-Forwarded-Host", c: C.cache },
    ],
    [{ t: "# one copy per header value", c: C.muted }],
  ];

  yield* shot(
    "34",
    (function* (): ThreadGenerator {
      const budget = D["34"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w36().opacity(1, 0.45, easeOutCubic);
      code36().setLines(varyCode);
      yield* code36().typeAll(46, 0.1);
      key36().addRow("METHOD", "GET", C.key);
      key36().addRow("PATH", "/home", C.key);
      key36().addRow("HOST", "shop.example", C.key);
      yield* all(...key36().rows.map((r) => r.opacity(1, 0.3)));
      yield* fly36().opacity(1, 0.3, easeOutCubic);
      const target = key36().addRow("VARY", "X-Forwarded-Host", C.cache);
      yield* fly36().position([478, 212], 0.8, easeInOutCubic);
      yield* all(target.opacity(1, 0.3, easeOutCubic), fly36().opacity(0, 0.25), check36().opacity(1, 0.3, easeOutCubic));
      yield* cameraTravel(stage(), "track-right", 0.8);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w36(),
  );

  // ---------------- shot 37: do not cache errors; keep patched --------------
  const w37 = createRef<Node>();
  const rows37 = ROWS.map(() => createRef<Node>());
  const cache37 = createRef<CacheBox>();
  const err37 = createRef<Node>();
  const patched37 = createRef<Node>();

  stage().add(
    <Node ref={w37} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={6} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows37[i]} key={String(i)} x={rowX} y={rowY[i]} opacity={1}>
          <CheckRow x={0} y={0} n={r.n} title={r.title} sub={r.sub} checked={i < 4} />
        </Node>
      ))}
      <CacheBox ref={cache37} x={460} y={-70} w={340} h={330} />
      <Node ref={err37} x={460} y={-140} opacity={0}>
        <ResponseCard w={290} h={120} status="500 ERROR" lines={["do not store"]} accent={C.coral} warn />
      </Node>
      <Node ref={patched37} x={460} y={150} opacity={0}>
        <Chip text={`${FA.shield}  framework · proxy · CDN up to date`} color={C.mint} size={17} />
      </Node>
      {arrow(460, -70, 760, -70, C.rule, 3, true)}
    </Node>,
  );

  yield* shot(
    "35",
    (function* (): ThreadGenerator {
      const budget = D["35"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w37().opacity(1, 0.45, easeOutCubic);
      cache37().setBadge("BYPASS", C.mint);
      yield* err37().opacity(1, 0.4, easeOutCubic);
      // the error bounces off the cache
      yield* all(err37().position([460, -140], 0.3, easeInOutCubic));
      yield* all(
        err37().position([460, -250], 0.7, easeInOutCubic),
        err37().opacity(0.2, 0.7, easeOutCubic),
        err37().rotation(-8, 0.7, easeOutCubic),
      );
      yield* patched37().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "pull", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w37(),
  );
});
