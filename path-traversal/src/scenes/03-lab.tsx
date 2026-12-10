// Scene 03 — Part 3: the "File path traversal, simple case" lab walkthrough in
// Burp (display filter, Repeater, /etc/passwd), then traversal on the WRITE
// path: escaping the avatar upload sandbox into PHP-executed territory.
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
  Browser,
  C,
  CaptionRail,
  Chip,
  CodeEditor,
  FA,
  MONO,
  PathWalk,
  ProductCard,
  ShotRunner,
  Stamp,
  TerminalWindow,
  Tree,
  Win,
  pacer,
} from "../components";

const D: Record<string, number> = {
  "15": 16.0,
  "16": 16.0,
  "17": 22.0,
  "18": 12.0,
  "19": 15.0,
  "20": 15.0,
};

const CAPS: Record<string, string> = {
  "15": "Let's walk through PortSwigger's first lab, File path traversal, simple case. Open the shop in Burp's browser. By default, Burp Proxy hides image traffic in HTTP history, so open the display filter, tick Images, and click any product.",
  "16": "Right away, GET /image?filename=61.jpg appears. Send that request to Burp Repeater rather than editing the page's image tag, because browsers try to decode text responses as broken pictures, while Repeater shows raw bytes.",
  "17": "Replace 61.jpg with three dot-dot-slash hops followed by etc slash passwd, and click Send. Status 200 returns the server's passwd file right in the response pane, solving the lab. Even six or eight hops still work, because on Unix the parent of the root directory is simply root itself.",
  "18": "Traversal gets even worse when The Path Walk writes a file instead of reading one. Upload endpoints often save avatars inside /files/avatars, with script execution turned off.",
  "19": "PortSwigger's Web shell upload via path traversal lab shows how one parent hop escapes that sandbox. A normal PHP upload just prints as plain text. Instead, change the multipart filename to dot-dot, percent two f, plus your script name.",
  "20": "The upload check misses the encoded slash, decodes it while building the save path, and writes one folder higher into /files, where PHP executes, turning file write into code execution.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Lab · simple case" index="03" />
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

  // ============ shot 15: browser + proxy history, tick Images ============
  const w15 = createRef<Node>();
  const br15 = createRef<Browser>();
  const hist15 = createRef<Node>();
  const rows15 = [0, 1, 2, 3].map(() => createRef<Node>());
  const tick15 = createRef<Rect>();
  const check15 = createRef<Txt>();
  const mask15 = createRef<Node>();
  const cart15 = createRef<Node>();

  stage().add(
    <Node ref={w15} opacity={0}>
      <Browser ref={br15} url="http://shop.example/product?productId=1" w={980} h={600} x={-430} y={-24} />
      <ProductCard x={-560} y={-40} w={330} h={430} />
      <Node ref={cart15} x={-300} y={-190} opacity={0}>
        <Txt text={`${FA.check}  added to cart`} fill={C.mint} fontFamily={MONO} fontSize={19} />
      </Node>
      <Node ref={hist15} x={520} y={-24}>
        <Win w={720} h={600} title="PROXY · HTTP HISTORY" icon={FA.listCheck} accent={C.amber}>
          <Rect width={700} height={56} y={-216} fill={C.canvas} stroke={C.rule} lineWidth={2}>
            <Txt text="Filter:" fill={C.muted} fontFamily={MONO} fontSize={19} x={-320} offsetX={-1} />
            <Rect ref={tick15} width={30} height={30} x={-206} y={0} fill={C.canvas} stroke={C.amber} lineWidth={2}>
              <Txt ref={check15} text="" fill={C.mint} fontFamily={MONO} fontSize={22} />
            </Rect>
            <Txt text="Images" fill={C.amber} fontFamily={MONO} fontSize={20} x={-176} offsetX={-1} />
            <Txt text="  ·  MIME filter" fill={C.dim} fontFamily={MONO} fontSize={17} x={-58} offsetX={-1} />
          </Rect>
          {[
            ["GET /image?filename=61.jpg", "200", "image/jpeg", C.mint],
            ["GET /image?filename=24.jpg", "200", "image/jpeg", C.mintSoft],
            ["GET /resources/js/shop.js", "200", "text/javascript", C.muted],
            ["POST /cart", "302", "redirect", C.dim],
          ].map(([req, code, mime, color], i) => (
            <Node ref={rows15[i]} y={-140 + i * 74} opacity={0}>
              <Rect width={680} height={62} fill={i === 0 ? C.raised : C.canvas} stroke={C.rule} lineWidth={2}>
                <Txt text={req} fill={color as string} fontFamily={MONO} fontSize={18} x={-320} offsetX={-1} />
                <Txt text={code} fill={C.mint} fontFamily={MONO} fontSize={18} x={210} offsetX={-1} />
                <Txt text={mime} fill={C.muted} fontFamily={MONO} fontSize={16} x={300} offsetX={-1} />
              </Rect>
            </Node>
          ))}
          <Node ref={mask15} y={-140} opacity={0}>
            <Rect width={680} height={62} fill={C.canvas} stroke={C.dim} lineWidth={2}>
              <Txt text="hidden by the display filter" fill={C.dim} fontFamily={MONO} fontSize={18} />
            </Rect>
          </Node>
        </Win>
      </Node>
    </Node>,
  );

  yield* shot(
    "15",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["15"]);
      resetCamera();
      mask15().opacity(1);
      check15().text("");
      yield* w15().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.14);
      // tick the Images filter
      yield* all(tick15().fill(C.raised, 0.2), check15().text(FA.check, 0.01));
      yield* p.at(0.24);
      yield* all(mask15().opacity(0, 0.3), rows15[0]().opacity(1, 0.3, easeOutCubic));
      yield* p.at(0.4);
      for (let i = 1; i < 4; i++) {
        yield* p.at(0.44 + i * 0.08);
        yield* all(
          rows15[i]().opacity(1, 0.24, easeOutCubic),
          rows15[i]().position.y(-140 + i * 74, 0.28, easeOutBack),
        );
      }
      yield* p.at(0.72);
      yield* all(
        stage().scale(1.1, 0.7, easeInOutCubic),
        stage().position([-360, 96], 0.7, easeInOutCubic),
      );
      yield* p.at(0.8);
      yield* cart15().opacity(1, 0.3);
      yield* p.end();
    })(),
    w15(),
  );

  // ============ shots 16-17: Burp Repeater ===============================
  const w16 = createRef<Node>();
  const req16 = createRef<CodeEditor>();
  const resp16 = createRef<TerminalWindow>();
  const broken16 = createRef<Node>();
  const solved16 = createRef<Node>();
  const hl16 = createRef<Rect>();
  const flash16 = createRef<Rect>();
  const hopnote16 = createRef<Node>();
  let hlRect: Rect | null = null;

  stage().add(
    <Node ref={w16} opacity={0}>
      <Txt text="BURP REPEATER" x={-800} y={-404} fill={C.amber} fontFamily={MONO} fontSize={20} letterSpacing={4} />
      <CodeEditor ref={req16} x={-430} y={-170} w={840} h={340} title="Request" fs={22} />
      <TerminalWindow ref={resp16} x={440} y={-150} w={880} h={420} title="Response · server" />
      <Node ref={broken16} x={-430} y={170} opacity={0}>
        <Rect width={840} height={190} fill={C.canvas} stroke={C.coral} lineWidth={2}>
          <Txt text={`${FA.fileLines}  browser IMG tag`} fill={C.coral} fontFamily={MONO} fontSize={21} y={-48} />
          <Txt text={`${FA.ban}  broken-image icon`} fill={C.coral} fontFamily={MONO} fontSize={26} fontWeight={700} y={6} />
          <Txt text="it tried to decode text as a picture" fill={C.muted} fontFamily={MONO} fontSize={18} y={54} />
        </Rect>
      </Node>
      <Node ref={hopnote16} x={440} y={168} opacity={0}>
        <Chip text="6 or 8 hops also work  ·  the parent of / is /" color={C.mintSoft} size={20} />
      </Node>
      <Node ref={solved16} x={560} y={-330} opacity={0}>
        <Stamp text="LAB SOLVED" color={C.mint} size={28} rotate={-7} />
      </Node>
      <Rect ref={hl16} width={10} height={10} opacity={0} />
      <Rect ref={flash16} width={1920} height={1080} fill={C.mint} opacity={0} />
    </Node>,
  );

  req16();
  resp16();

  yield* shot(
    "16",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["16"]);
      const rq = req16();
      const rp = resp16();
      resetCamera();
      yield* w16().opacity(1, 0.45, easeOutCubic);
      rq.setLines([
        [
          { t: "GET ", c: C.mint },
          { t: "/image?filename=61.jpg", c: C.amber },
          { t: " HTTP/1.1", c: C.mint },
        ],
        [{ t: "Host: ", c: C.muted }, { t: "shop.example", c: C.mintSoft }],
        [{ t: "Accept: ", c: C.muted }, { t: "image/avif,image/webp,*/*", c: C.mintSoft }],
        [{ t: "Cookie: ", c: C.muted }, { t: "session=Qx3r9f", c: C.dim }],
      ]);
      yield* rq.revealLines(0.7);
      yield* p.at(0.24);
      const head = rp.addLine([{ t: "Content-Type: image/jpeg", c: C.mint }], 20);
      const head2 = rp.addLine([{ t: "Content-Length: 12847", c: C.mintSoft }], 20);
      yield* all(head.opacity(1, 0.2), head2.opacity(1, 0.2));
      yield* p.at(0.36);
      for (const blob of ["ÿØÿà  JFIF  · binary image data", "............ ............", "............ ............", "............ ..........ÿÙ"]) {
        const row = rp.addLine([{ t: blob, c: C.file }], 20);
        yield* row.opacity(1, 0.12);
        yield* waitFor(0.1);
      }
      yield* p.at(0.62);
      yield* broken16().opacity(1, 0.36, easeOutCubic);
      yield* p.at(0.82);
      yield* all(
        stage().scale(1.04, 0.6, easeInOutCubic),
        stage().position([0, -24], 0.6, easeInOutCubic),
      );
      yield* p.end();
    })(),
    w16(),
  );

  yield* shot(
    "17",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["17"]);
      const rq = req16();
      const rp = resp16();
      resetCamera();
      yield* p.at(0.04);
      hlRect = rq.highlight(0, 20, 26, C.coral, 5);
      hlRect.opacity(0.34);
      yield* p.at(0.12);
      rq.setSpan(0, 1, "/image?filename=../../../etc/passwd");
      yield* all(flash16().opacity(0.14, 0.08), flash16().opacity(0, 0.22));
      yield* p.at(0.24);
      broken16().opacity(0.2);
      const head = rp.addLine([{ t: "200 OK  ·  Content-Type: text/plain", c: C.mint }], 20);
      yield* head.opacity(1, 0.2);
      const lines = [
        "root:x:0:0:root:/root:/bin/bash",
        "daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin",
        "bin:x:2:2:bin:/bin:/usr/sbin/nologin",
        "www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",
      ];
      for (let i = 0; i < lines.length; i++) {
        const row = rp.addLine([{ t: lines[i], c: i === 0 ? C.coral : C.file }], 21);
        yield* all(row.opacity(1, 0.13), row.position.x(10, 0.16, easeOutCubic));
        yield* waitFor(0.1);
      }
      console.warn("s17 p0.6");
      yield* p.at(0.6);
      console.warn("s17 p0.6 done");
      yield* all(
        solved16().opacity(1, 0.28, easeOutBack),
        solved16().scale(1.1, 0.3, easeOutCubic),
        flash16().opacity(0.12, 0.1),
        flash16().opacity(0, 0.3),
      );
      console.warn("s17 p0.78");
      yield* p.at(0.78);
      yield* all(
        stage().scale(1.06, 0.7, easeInOutCubic),
        stage().position([0, 40], 0.7, easeInOutCubic),
      );
      console.warn("s17 a");
      yield* hopnote16().opacity(1, 0.3);
      console.warn("s17 b");
      yield* p.end();
    })(),
    w16(),
  );

  // ============ shots 18-20: traversal on the WRITE path =================
  const w18 = createRef<Node>();
  const walk18 = createRef<PathWalk>();
  const up18 = createRef<CodeEditor>();
  const tree18 = createRef<Tree>();
  const offBadge = createRef<Node>();
  const onBadge = createRef<Node>();
  const writeArrow = createRef<Node>();
  const php18 = createRef<Node>();
  const decoded19 = createRef<Node>();
  const inert19 = createRef<Node>();
  const exec20 = createRef<Node>();

  stage().add(
    <Node ref={w18} opacity={0}>
      <PathWalk ref={walk18} y={-352} />
      <CodeEditor ref={up18} x={-450} y={-64} w={820} h={300} title="POST /my-account/avatar" fs={21} />
      <Tree
        ref={tree18}
        x={500}
        y={40}
        w={640}
        rowH={62}
        fs={23}
        title="SERVER FILESYSTEM"
        rows={[
          { label: "/var/www/files/", depth: 0, color: C.amber, note: "PHP ACTIVE" },
          { label: "avatars/", depth: 1, color: C.mintSoft, note: "scripts OFF" },
          { label: "status.php", depth: 2, color: C.coral, note: "plain text" },
        ]}
      />
      <Node ref={offBadge} x={500} y={40} opacity={0}>
        <Chip text={`${FA.ban}  Script Execution: OFF`} color={C.coral} size={18} />
      </Node>
      <Node ref={onBadge} x={500} y={40} opacity={0}>
        <Chip text={`${FA.bolt}  PHP Interpreter: ACTIVE`} color={C.mint} size={18} />
      </Node>
      <Node ref={decoded19} x={-450} y={196} opacity={0}>
        <Chip text="..%2f  →  ../  while building the save path" color={C.amber} size={20} />
      </Node>
      <Node ref={inert19} x={-450} y={252} opacity={0}>
        <Chip text="normal upload: saved in avatars/, served as text" color={C.muted} size={19} />
      </Node>
      <Node ref={writeArrow} x={0} y={0} opacity={0}>
        <Txt text={`${FA.arrowUp}`} fill={C.hop} fontFamily={MONO} fontSize={58} x={250} y={-40} />
        <Txt text="one ../ hop" fill={C.hop} fontFamily={MONO} fontSize={19} x={250} y={-96} />
      </Node>
      <Node ref={php18} x={500} y={236} opacity={0}>
        <Rect width={640} height={86} fill={C.canvas} stroke={C.mint} lineWidth={3}>
          <Txt text="GET /files/status.php" fill={C.mintSoft} fontFamily={MONO} fontSize={21} y={-16} />
          <Txt text="→  server-side PHP execution" fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={700} y={24} />
        </Rect>
      </Node>
      <Node ref={exec20} x={500} y={236} opacity={0}>
        <Stamp text="FILE WRITE → RCE" color={C.coral} size={26} rotate={-6} />
      </Node>
    </Node>,
  );

  up18();

  const UP_LINES = [
    [
      { t: "POST ", c: C.mint },
      { t: "/my-account/avatar", c: C.amber },
      { t: " HTTP/1.1", c: C.mint },
    ],
    [{ t: "Content-Type: ", c: C.muted }, { t: "multipart/form-data", c: C.mintSoft }],
    [{ t: "Content-Disposition: form-data; name=", c: C.mintSoft }, { t: '"avatar"', c: C.amber }],
    [{ t: "filename=", c: C.mintSoft }, { t: '"photo.png"', c: C.file }],
  ];

  console.warn("MARK before 18");
  yield* shot(
    "18",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["18"]);
      const walk = walk18();
      resetCamera();
      walk.title.opacity(0);
      walk.clearHops();
      yield* w18().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.34);
      walk.setLast("File write", "bytes stored", C.coral);
      offBadge().opacity(0);
      onBadge().opacity(0);
      up18().setLines(UP_LINES);
      yield* p.at(0.06);
      yield* walk.highlight(3, C.coral, 0.35);
      yield* p.at(0.2);
      yield* up18().revealLines(0.6);
      yield* p.at(0.5);
      yield* walk.highlightMany([0, 1], C.app, 0.3);
      yield* p.at(0.62);
      yield* all(offBadge().opacity(1, 0.3, easeOutCubic), offBadge().position([500, 168], 0.34, easeOutBack));
      yield* p.end();
    })(),
    w18(),
  );

  console.warn("MARK before 19");
  yield* shot(
    "19",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["19"]);
      const rq = up18();
      resetCamera();
      yield* p.at(0.06);
      const hl = rq.highlight(3, 9, 20, C.coral, 5);
      yield* hl.opacity(0.32, 0.3);
      yield* p.at(0.2);
      rq.setSpan(3, 1, '"..%2fstatus.php"');
      yield* p.at(0.42);
      yield* all(decoded19().opacity(1, 0.34, easeOutCubic), decoded19().position([-450, 196], 0.34, easeOutBack));
      yield* p.at(0.62);
      yield* all(inert19().opacity(1, 0.34, easeOutCubic), inert19().position([-450, 252], 0.34, easeOutBack));
      yield* p.at(0.84);
      yield* all(
        stage().scale(1.05, 0.6, easeInOutCubic),
        stage().position([-60, 30], 0.6, easeInOutCubic),
      );
      yield* p.end();
    })(),
    w18(),
  );

  console.warn("MARK before 20");
  yield* shot(
    "20",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["20"]);
      const walk = walk18();
      resetCamera();
      yield* p.at(0.06);
      yield* walk.hop(0, 0.3);
      yield* p.at(0.18);
      yield* all(
        writeArrow().opacity(1, 0.3, easeOutCubic),
        onBadge().opacity(1, 0.3, easeOutCubic),
        onBadge().position([500, 48], 0.34, easeOutBack),
        offBadge().opacity(0.25, 0.3),
      );
      yield* p.at(0.4);
      yield* all(php18().opacity(1, 0.34, easeOutCubic), php18().position([500, 236], 0.34, easeOutBack));
      yield* p.at(0.66);
      yield* all(
        exec20().opacity(1, 0.3, easeOutBack),
        exec20().scale(1.12, 0.3, easeOutCubic),
      );
      yield* exec20().scale(1, 0.2);
      yield* p.end();
    })(),
    w18(),
  );
});
