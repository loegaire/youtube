// SHORT 05 — THE FIX (master scene 11, span 375.267-427.833 s).
// Four-step defense checklist with the matching code / key visual under it.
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
  C,
  CacheBox,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  KeyBox,
  MONO,
  ShotRunner,
  ShortBackdrop,
  type Span,
} from "../components";

const D: Record<string, number> = { "32": 12.433333333333334, "33": 17.066666666666666, "34": 12.1, "35": 10.966666666666667 };

const CAPS: Record<string, string> = {
  "32": "Cache only what is truly static. Personal pages: no-store.",
  "33": "Do not let clients control headers your app trusts.",
  "34": "If it changes the response, add it to the key.",
  "35": "Never cache errors. Keep framework, proxy and CDN patched.",
};

const S = 0.85;
const FOCUS: Record<string, [number, number]> = {
  "32": [0, 20],
  "33": [0, 30],
  "34": [0, 40],
  "35": [0, 20],
};

const ROWS = [
  { n: "1", title: "Cache only what is truly static", sub: "personal or changing pages: no-store / private" },
  { n: "2", title: "Remove headers you do not need", sub: "clients must not control headers your app trusts" },
  { n: "3", title: "If it changes the response, key it", sub: "add the input to the key; confirm Vary is honoured" },
  { n: "4", title: "Do not cache unexpected errors", sub: "validate reflections; keep framework and CDN patched" },
];

const ROW_Y = [-330, -230, -130, -30];

function CheckRow({ n, title, sub, checked }: { n: string; title: string; sub: string; checked: boolean }) {
  return (
    <Rect width={940} height={88} fill={C.panel} stroke={checked ? C.valid : C.rule} lineWidth={2}>
      <Txt text={n} fill={C.sig} fontFamily={MONO} fontSize={36} fontWeight={800} x={-430} />
      <Txt text={title} fill={C.ink} fontFamily={MONO} fontSize={32} fontWeight={700} x={-390} y={-18} offsetX={-1} />
      <Txt text={sub} fill={C.muted} fontFamily={MONO} fontSize={22} x={-390} y={24} offsetX={-1} />
      <Rect x={400} width={56} height={56} fill={C.canvas} stroke={checked ? C.valid : C.rule} lineWidth={3} layout alignItems="center" justifyContent="center">
        <Txt text={checked ? FA.check : ""} fill={C.valid} fontFamily={MONO} fontSize={34} />
      </Rect>
    </Rect>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const cam = createRef<Node>();

  view.add(
    <>
      <ShortBackdrop tag="DEFENSE" index="05" />
      <Node ref={cam} scale={S} x={-S * FOCUS["32"][0]} y={-250 - S * FOCUS["32"][1]}>
        <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS, cam(), S, FOCUS);
  const check = FA.check;

  // ---------------- shot 32: cache only static pages ----------------------
  const w34 = createRef<Node>();
  const rows34 = ROWS.map(() => createRef<Node>());
  const code34 = createRef<CodeEditor>();

  stage().add(
    <Node ref={w34} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={5} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows34[i]} key={String(i)} x={0} y={ROW_Y[i]} opacity={i === 0 ? 1 : 0.3}>
          <CheckRow n={r.n} title={r.title} sub={r.sub} checked={false} />
        </Node>
      ))}
      <CodeEditor ref={code34} x={0} y={220} w={1060} h={330} title="ACCOUNT PAGE · MARK IT PRIVATE" accent={C.mint} fs={36} />
    </Node>,
  );

  const privateCode: Span[][] = [
    [{ t: "# account page: never share a copy", c: C.muted }],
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

  yield* shots.run(
    "32",
    (function* (): ThreadGenerator {
      const budget = D["32"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w34().opacity(1, 0.45, easeOutCubic);
      code34().setLines(privateCode, 58);
      yield* code34().typeAll(48, 0.12);
      yield* drawCheck(rows34[0]().children()[0]);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w34(),
  );

  // ---------------- shot 33: overwrite trusted headers at the proxy --------
  const w35 = createRef<Node>();
  const rows35 = ROWS.map(() => createRef<Node>());
  const code35 = createRef<CodeEditor>();
  const drop35 = createRef<Node>();

  stage().add(
    <Node ref={w35} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={5} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows35[i]} key={String(i)} x={0} y={ROW_Y[i]} opacity={i === 1 ? 1 : 0.3}>
          <CheckRow n={r.n} title={r.title} sub={r.sub} checked={i < 1} />
        </Node>
      ))}
      <CodeEditor ref={code35} x={0} y={220} w={1060} h={330} title="NGINX · DROP CLIENT VALUES" accent={C.mint} fs={36} />
      <Node ref={drop35} y={450} opacity={0}>
        <Chip text={`${FA.ban}  client X-Forwarded-Host is discarded`} color={C.mint} size={28} />
      </Node>
    </Node>,
  );

  const nginx: Span[][] = [
    [{ t: "location / {", c: C.ink }],
    [
      { t: "proxy_set_header", c: C.mint },
      { t: " X-Forwarded-Host", c: C.coral },
      { t: " $host;", c: C.cache },
    ],
    [
      { t: "proxy_set_header", c: C.mint },
      { t: " X-Forwarded-Scheme", c: C.coral },
      { t: ' "";', c: C.cache },
    ],
    [{ t: "}", c: C.ink }],
  ];

  yield* shots.run(
    "33",
    (function* (): ThreadGenerator {
      const budget = D["33"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w35().opacity(1, 0.45, easeOutCubic);
      code35().setLines(nginx, 58);
      yield* code35().typeAll(44, 0.1);
      const hl = code35().highlight(1, 18, 34, C.mint, 6);
      yield* all(hl.opacity(0.24, 0.3, easeOutCubic), drop35().opacity(1, 0.35, easeOutCubic));
      yield* drawCheck(rows35[1]().children()[0]);
      stage().scale(1.015, 0.8, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w35(),
  );

  // ---------------- shot 34: key the input if it changes the response -----
  const w36 = createRef<Node>();
  const rows36 = ROWS.map(() => createRef<Node>());
  const code36 = createRef<CodeEditor>();
  const key36 = createRef<KeyBox>();
  const fly36 = createRef<Node>();

  stage().add(
    <Node ref={w36} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={5} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows36[i]} key={String(i)} x={0} y={ROW_Y[i]} opacity={i === 2 ? 1 : 0.3}>
          <CheckRow n={r.n} title={r.title} sub={r.sub} checked={i < 2} />
        </Node>
      ))}
      <CodeEditor ref={code36} x={0} y={180} w={1060} h={280} title="RESPONSE · TELL CACHES WHAT VARIES" accent={C.cache} fs={36} />
      <KeyBox ref={key36} x={0} y={500} w={520} h={380} />
      <Node ref={fly36} x={-380} y={300} opacity={0}>
        <Rect height={64} paddingLeft={16} paddingRight={16} fill={C.canvas} stroke={C.cache} lineWidth={3} layout alignItems="center">
          <Txt text="Vary: X-Forwarded-Host" fill={C.cache} fontFamily={MONO} fontSize={30} fontWeight={800} />
        </Rect>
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

  yield* shots.run(
    "34",
    (function* (): ThreadGenerator {
      const budget = D["34"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w36().opacity(1, 0.45, easeOutCubic);
      code36().setLines(varyCode, 58);
      yield* code36().typeAll(46, 0.1);
      key36().addRow("METHOD", "GET", C.key);
      key36().addRow("PATH", "/home", C.key);
      key36().addRow("HOST", "shop.example", C.key);
      yield* all(...key36().rows.map((r) => r.opacity(1, 0.3)));
      yield* fly36().opacity(1, 0.3, easeOutCubic);
      const target = key36().addRow("VARY", "X-Forwarded-Host", C.cache);
      yield* fly36().position([0, 430], 0.8, easeInOutCubic);
      yield* all(target.opacity(1, 0.3, easeOutCubic), fly36().opacity(0, 0.25));
      yield* drawCheck(rows36[2]().children()[0]);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w36(),
  );

  // ---------------- shot 35: no cached errors; stay patched ---------------
  const w37 = createRef<Node>();
  const rows37 = ROWS.map(() => createRef<Node>());
  const cache37 = createRef<CacheBox>();
  const err37 = createRef<Node>();
  const patched37 = createRef<Node>();

  stage().add(
    <Node ref={w37} opacity={0}>
      <Txt text="DEFENSE CHECKLIST" fill={C.muted} fontFamily={MONO} fontSize={34} letterSpacing={5} y={-392} />
      {ROWS.map((r, i) => (
        <Node ref={rows37[i]} key={String(i)} x={0} y={ROW_Y[i]} opacity={1}>
          <CheckRow n={r.n} title={r.title} sub={r.sub} checked />
        </Node>
      ))}
      <CacheBox ref={cache37} x={0} y={250} w={380} h={280} />
      <Node ref={err37} x={0} y={250} opacity={0}>
        <Rect width={420} height={120} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt text="500 ERROR" fill={C.coral} fontFamily={MONO} fontSize={34} fontWeight={800} y={-22} />
          <Txt text="do not store" fill={C.muted} fontFamily={MONO} fontSize={28} y={30} />
        </Rect>
      </Node>
      <Node ref={patched37} y={470} opacity={0}>
        <Chip text={`${FA.shield}  framework · proxy · CDN up to date`} color={C.mint} size={28} />
      </Node>
    </Node>,
  );

  yield* shots.run(
    "35",
    (function* (): ThreadGenerator {
      const budget = D["35"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w37().opacity(1, 0.45, easeOutCubic);
      cache37().setBadge("BYPASS", C.mint);
      yield* err37().opacity(1, 0.4, easeOutCubic);
      yield* all(err37().position([0, 200], 0.3, easeInOutCubic));
      yield* all(
        err37().position([0, 90], 0.7, easeInOutCubic),
        err37().opacity(0.15, 0.7, easeOutCubic),
        err37().rotation(-8, 0.7, easeOutCubic),
      );
      yield* patched37().opacity(1, 0.4, easeOutCubic);
      stage().scale(1.015, 0.9, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w37(),
  );

  // check-off helper for the checklist rows (row children: [n, title, sub, box])
  function* drawCheck(row: Node) {
    const box = row.children()[3] as Rect;
    const tick = box.children()[0] as Txt;
    tick.text(check);
    box.stroke(C.valid, 0);
    yield* tick.scale(1.5, 0.15, easeOutCubic);
    yield* tick.scale(1, 0.2, easeOutCubic);
  }
});
