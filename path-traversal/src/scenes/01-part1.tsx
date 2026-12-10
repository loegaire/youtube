// Scene 01 — Part 1: the cold-open product photo that returns /etc/passwd, the
// Citrix + Apache incident timeline, The Path Walk assembled with the clerk
// hallway analogy, and why /etc/passwd is the canonical proof.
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
  Banner,
  C,
  CaptionRail,
  CodeEditor,
  FA,
  FileToken,
  Hall,
  MONO,
  PathWalk,
  ProductCard,
  ShotRunner,
  Stamp,
  TerminalWindow,
  pacer,
} from "../components";

const D: Record<string, number> = {
  "0": 20.0,
  "1": 18.0,
  "2": 14.0,
  "3": 13.0,
  "4": 15.0,
  "5": 14.0,
  "6": 9.0,
};

const CAPS: Record<string, string> = {
  "0": "Every product photo on this shop loads through an image endpoint: question mark, filename equals twenty-four dot jpg. Intercept that request, swap twenty-four dot jpg for a short chain of dots and slashes ending in etc slash passwd, and send it back. Instead of image bytes, the server hands over its operating-system account list. That flaw is path traversal.",
  "1": "Letting URL text steer filesystem lookups has triggered global emergencies. In December 2019 and January 2020, CVE-2019-19781 hit Citrix ADC and Citrix Gateway, where unsanitized parent-directory hops let unauthenticated callers escape the web root across tens of thousands of internet-facing appliances, fueling ransomware intrusions and landing in CISA's Known Exploited Vulnerabilities catalog.",
  "2": "In October 2021, Apache HTTP Server 2.4.49 shipped a flawed path-normalization change in CVE-2021-41773, followed days later by an incomplete-patch bypass, CVE-2021-42013.",
  "3": "To see why, trace a filename across The Path Walk. The app joins your input onto a base folder like /var/www/images, and hands that combined string to the filesystem.",
  "4": "Picture a clerk sent into the fourth office down a hallway, yet told to obey sticky notes reading step back one door. On Unix and Windows, dot-dot-slash means parent directory, one level up. Three hops back climb straight to the filesystem root.",
  "5": "At the root, testers read /etc/passwd on Linux, or C:\\Windows\\win.ini on Windows. Modern Linux keeps password hashes in /etc/shadow, leaving /etc/passwd world-readable.",
  "6": "Returning it proves arbitrary file read harmlessly, whereas real attackers target source code, environment files, and private keys.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Cold open · the seam" index="01" />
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

  // ============ shot 0: product card -> request -> /etc/passwd ============
  const w0 = createRef<Node>();
  const req0 = createRef<CodeEditor>();
  const resp0 = createRef<TerminalWindow>();
  const stamp0 = createRef<Node>();
  const flash0 = createRef<Rect>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <Txt text="STOREFRONT · PRODUCT PAGE" x={-590} y={-352} fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={3} />
      <ProductCard x={-590} y={-32} w={470} h={520} />
      <Txt text="INTERCEPTED REQUEST" x={392} y={-352} fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={3} />
      <CodeEditor ref={req0} x={392} y={-190} w={900} h={250} title="Request to http://shop.example" fs={22} />
      <Txt text="RESPONSE PANE" x={392} y={34} fill={C.muted} fontFamily={MONO} fontSize={17} letterSpacing={3} />
      <TerminalWindow ref={resp0} x={392} y={200} w={900} h={300} title="200 OK · text/plain" />
      <Node ref={stamp0} x={640} y={-66} opacity={0}>
        <Stamp text="PATH TRAVERSAL" color={C.coral} size={26} rotate={-7} />
      </Node>
      <Rect ref={flash0} width={1920} height={1080} fill={C.coral} opacity={0} />
    </Node>,
  );

  const PW_LINES = [
    "root:x:0:0:root:/root:/bin/bash",
    "daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin",
    "bin:x:2:2:bin:/bin:/usr/sbin/nologin",
    "sys:x:3:3:sys:/dev:/usr/sbin/nologin",
    "www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",
  ];

  yield* shot(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      resetCamera();
      const rq = req0();
      const rp = resp0();
      rq.setLines([
        [
          { t: "GET ", c: C.mint },
          { t: "/image?filename=24.jpg", c: C.amber },
          { t: " HTTP/1.1", c: C.mint },
        ],
        [{ t: "Host: ", c: C.muted }, { t: "shop.example", c: C.mintSoft }],
        [{ t: "Accept: ", c: C.muted }, { t: "image/avif, image/webp, */*", c: C.mintSoft }],
        [{ t: "Connection: ", c: C.muted }, { t: "keep-alive", c: C.mintSoft }],
      ]);
      yield* all(w0().opacity(1, 0.5, easeOutCubic), w0().scale(1, 0.5, easeOutCubic));
      yield* p.at(0.14);
      // push the camera into the filename parameter as the payload types in
      yield* all(
        stage().scale(1.24, 0.6, easeInOutCubic),
        stage().position([-96, 118], 0.6, easeInOutCubic),
      );
      yield* p.at(0.24);
      const hl = rq.highlight(0, 20, 26, C.coral, 5);
      yield* hl.opacity(0.3, 0.25);
      yield* p.at(0.3);
      rq.setSpan(0, 1, "/image?filename=../../../etc/passwd");
      yield* p.at(0.4);
      // SEND
      yield* all(flash0().opacity(0.18, 0.08), flash0().opacity(0, 0.22));
      yield* all(
        stage().scale(1.06, 0.45, easeInOutCubic),
        stage().position([0, 0], 0.45, easeInOutCubic),
      );
      yield* p.at(0.46);
      const head = rp.addLine([{ t: "Content-Type: text/plain", c: C.muted }], 20);
      yield* head.opacity(1, 0.2);
      for (let i = 0; i < PW_LINES.length; i++) {
        const row = rp.addLine([{ t: PW_LINES[i], c: i === 0 ? C.coral : C.file }], 21);
        yield* all(row.opacity(1, 0.14), row.position.x(10, 0.16, easeOutCubic));
        yield* waitFor(0.12);
      }
      yield* p.at(0.82);
      yield* all(
        stamp0().opacity(1, 0.28, easeOutBack),
        stamp0().scale(1.12, 0.28, easeOutCubic),
      );
      yield* p.end();
    })(),
    w0(),
  );

  // ============ shots 1-2: the incident timeline ==========================
  const w1 = createRef<Node>();
  const citrix1 = createRef<Node>();
  const apache1 = createRef<Node>();
  const counter1 = createRef<Txt>();
  const tl1 = createRef<Rect>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Txt text="WHEN A FILENAME BECAME AN EMERGENCY" y={-404} fill={C.mint} fontFamily={MONO} fontSize={22} letterSpacing={4} />
      <Rect ref={tl1} width={1560} height={3} y={-120} fill={C.rule} />
      {/* Citrix milestone */}
      <Node ref={citrix1} x={-400} y={40}>
        <Rect width={720} height={470} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Rect width={720} height={58} y={-206} fill={C.raised}>
            <Txt text={`${FA.fire}  DEC 2019 – JAN 2020`} fill={C.coral} fontFamily={MONO} fontSize={23} fontWeight={700} x={-330} offsetX={-1} />
          </Rect>
          <Txt text="CITRIX ADC / GATEWAY" fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={800} x={-330} offsetX={-1} y={-140} />
          <Txt text="CVE-2019-19781  ·  CVSS 9.8" fill={C.amber} fontFamily={MONO} fontSize={24} x={-330} offsetX={-1} y={-92} />
          <Txt text="unauthenticated ../ escape from the web root" fill={C.muted} fontFamily={MONO} fontSize={19} x={-330} offsetX={-1} y={-48} />
          <Txt ref={counter1} text="0" fill={C.coral} fontFamily={MONO} fontSize={52} fontWeight={800} x={-330} offsetX={-1} y={18} />
          <Txt text="exposed appliances" fill={C.muted} fontFamily={MONO} fontSize={18} x={-140} offsetX={-1} y={38} />
          <Txt text="122+ countries  ·  CISA KEV + BOD 22-01" fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={-330} offsetX={-1} y={104} />
          <Txt text={`${FA.bug}  ransomware + persistent footholds`} fill={C.coral} fontFamily={MONO} fontSize={20} x={-330} offsetX={-1} y={150} />
        </Rect>
        <Rect width={4} height={54} x={-360} y={-262} fill={C.coral} />
        <Txt text="2019" fill={C.muted} fontFamily={MONO} fontSize={19} x={-360} y={-300} />
      </Node>
      {/* Apache milestone */}
      <Node ref={apache1} x={420} y={40}>
        <Rect width={720} height={470} fill={C.panel} stroke={C.amber} lineWidth={3}>
          <Rect width={720} height={58} y={-206} fill={C.raised}>
            <Txt text={`${FA.triangleExclamation}  OCT 2021`} fill={C.amber} fontFamily={MONO} fontSize={23} fontWeight={700} x={-330} offsetX={-1} />
          </Rect>
          <Txt text="APACHE HTTP SERVER" fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={800} x={-330} offsetX={-1} y={-140} />
          <Txt text="2.4.49  →  2.4.50" fill={C.amber} fontFamily={MONO} fontSize={26} x={-330} offsetX={-1} y={-92} />
          <Txt text="CVE-2021-41773" fill={C.coral} fontFamily={MONO} fontSize={23} x={-330} offsetX={-1} y={-40} />
          <Txt text="broken percent-encoded path normalization" fill={C.muted} fontFamily={MONO} fontSize={19} x={-330} offsetX={-1} y={4} />
          <Txt text="→  file disclosure" fill={C.mintSoft} fontFamily={MONO} fontSize={21} x={-330} offsetX={-1} y={56} />
          <Txt text="→  CGI script execution" fill={C.coral} fontFamily={MONO} fontSize={21} x={-330} offsetX={-1} y={94} />
          <Txt text="CVE-2021-42013  ·  days later" fill={C.amber} fontFamily={MONO} fontSize={22} x={-330} offsetX={-1} y={148} />
        </Rect>
        <Rect width={4} height={54} x={-360} y={-262} fill={C.amber} />
        <Txt text="2021" fill={C.muted} fontFamily={MONO} fontSize={19} x={-360} y={-300} />
      </Node>
    </Node>,
  );

  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      resetCamera();
      citrix1().position([-400, 40]);
      citrix1().opacity(0);
      yield* w1().opacity(1, 0.45, easeOutCubic);
      yield* all(
        stage().position([110, 0], 0.8, easeInOutCubic),
        stage().scale(1.06, 0.8, easeInOutCubic),
      );
      yield* p.at(0.2);
      yield* all(
        citrix1().opacity(1, 0.4, easeOutCubic),
        citrix1().position([-330, 40], 0.5, easeOutBack),
        tl1().end(1, 0.5, easeOutCubic),
      );
      yield* p.at(0.48);
      // exposed-appliance counter ticks up
      const target = 80000;
      const steps = 24;
      for (let i = 1; i <= steps; i++) {
        const v = Math.round((target * i) / steps);
        counter1().text(v.toLocaleString("en-US"));
        yield* waitFor(p.budget * 0.014);
      }
      yield* p.at(0.8);
      yield* citrix1().scale(1.03, 0.4, easeInOutCubic);
      yield* p.end();
    })(),
    w1(),
  );

  yield* shot(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      resetCamera();
      apache1().position([420, 40]);
      apache1().opacity(0);
      yield* all(
        stage().position([-190, 0], 0.8, easeInOutCubic),
        stage().scale(1.04, 0.8, easeInOutCubic),
      );
      yield* p.at(0.06);
      yield* all(
        apache1().opacity(1, 0.4, easeOutCubic),
        apache1().position([420, 40], 0.5, easeOutBack),
        tl1().end(1, 0.4, easeOutCubic),
      );
      yield* p.at(0.5);
      yield* all(
        stage().scale(1.1, 0.7, easeInOutCubic),
        stage().position([-300, 0], 0.7, easeInOutCubic),
      );
      yield* p.at(0.9);
      yield* p.end();
    })(),
    w1(),
  );

  // ============ shot 3: build The Path Walk + the join ====================
  const w2 = createRef<Node>();
  const walk2 = createRef<PathWalk>();
  const join2 = createRef<CodeEditor>();
  const tok2 = createRef<FileToken>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <PathWalk ref={walk2} y={-244} />
      <CodeEditor ref={join2} y={88} w={1080} h={226} title="image server · Python" fs={24} />
      <FileToken ref={tok2} text="24.jpg" x={-534} y={-244} />
    </Node>,
  );

  yield* shot(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      const walk = walk2();
      resetCamera();
      tok2().opacity(0);
      yield* w2().opacity(1, 0.45, easeOutCubic);
      walk.build(0.3);
      yield* p.at(0.16);
      yield* p.at(0.24);
      join2().setLines([
        [{ t: "base = ", c: C.muted }, { t: '"/var/www/images/"', c: C.amber }],
        [{ t: "name = ", c: C.muted }, { t: "request.args['filename']", c: C.coral }],
        [
          { t: "open(", c: C.mint },
          { t: "base + name", c: C.ink },
          { t: ")", c: C.mint },
          { t: "   ->  /var/www/images/24.jpg", c: C.file },
        ],
      ]);
      yield* join2().revealLines(0.8);
      yield* p.at(0.36);
      yield* all(walk.highlightMany([0, 1], C.app, 0.35), join2().span(1, 1).fill(C.coral, 0.3));
      // the filename token rides Input -> App joins -> File read
      tok2().opacity(1);
      yield* tok2().position([-178, -244], 0.55, easeInOutCubic);
      yield* p.at(0.58);
      yield* tok2().position([178, -244], 0.55, easeInOutCubic);
      yield* p.at(0.74);
      yield* all(
        walk.highlight(4 - 1, C.file, 0.35),
        tok2().position([534, -244], 0.55, easeInOutCubic),
        tok2().scale(0.9, 0.3),
      );
      yield* p.at(0.9);
      yield* all(
        stage().scale(1.05, 0.6, easeInOutCubic),
        stage().position([0, 40], 0.6, easeInOutCubic),
      );
      yield* p.end();
    })(),
    w2(),
  );

  // ============ shot 4: the clerk hallway + three ../ hops ================
  const w3 = createRef<Node>();
  const walk3 = createRef<PathWalk>();
  const hall3 = createRef<Hall>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <PathWalk ref={walk3} y={-330} />
      <Hall ref={hall3} y={54} w={880} h={600} />
      <Txt text="one room per ../ token" x={-560} y={-104} fill={C.hop} fontFamily={MONO} fontSize={20} letterSpacing={2} />
    </Node>,
  );

  yield* shot(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      const walk = walk3();
      const hall = hall3();
      resetCamera();
      yield* w3().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.45);
      hall.resetClerk();
      yield* walk.highlight(1, C.app, 0.3);
      yield* p.at(0.1);
      for (let i = 0; i < 3; i++) {
        yield* hall.noteIn(i + 1, 0.22);
        yield* p.at(0.18 + i * 0.2);
        yield* hall.stepBack(0.4);
        yield* walk.hop(i, 0.3);
      }
      yield* p.at(0.8);
      yield* all(walk.highlight(2, C.root, 0.3), stage().position([0, -30], 0.6, easeInOutCubic));
      yield* p.end();
    })(),
    w3(),
  );

  // ============ shots 5-6: /etc/passwd as canonical proof =================
  const w4 = createRef<Node>();
  const walk4 = createRef<PathWalk>();
  const linux4 = createRef<Node>();
  const win4 = createRef<Node>();
  const banner4 = createRef<Node>();
  const targets4 = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <PathWalk ref={walk4} y={-306} />
      <Node ref={linux4} x={-430} y={40}>
        <Rect width={700} height={300} fill={C.panel} stroke={C.mint} lineWidth={3}>
          <Txt text={`${FA.server}  LINUX / UNIX`} fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} x={-310} offsetX={-1} y={-110} />
          <Txt text="/etc/passwd" fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} x={-310} offsetX={-1} y={-52} />
          <Txt text="world-readable  ·  always present" fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={-310} offsetX={-1} y={4} />
          <Txt text="hashes moved to /etc/shadow" fill={C.muted} fontFamily={MONO} fontSize={20} x={-310} offsetX={-1} y={44} />
          <Txt text="on modern shadow systems" fill={C.muted} fontFamily={MONO} fontSize={20} x={-310} offsetX={-1} y={78} />
        </Rect>
      </Node>
      <Node ref={win4} x={430} y={40}>
        <Rect width={700} height={300} fill={C.panel} stroke={C.amber} lineWidth={3}>
          <Txt text={`${FA.laptop}  WINDOWS`} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={700} x={-310} offsetX={-1} y={-110} />
          <Txt text="C:\Windows\win.ini" fill={C.ink} fontFamily={MONO} fontSize={36} fontWeight={800} x={-310} offsetX={-1} y={-52} />
          <Txt text="standard OS marker file" fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={-310} offsetX={-1} y={8} />
          <Txt text="non-sensitive  ·  deterministic" fill={C.muted} fontFamily={MONO} fontSize={20} x={-310} offsetX={-1} y={48} />
        </Rect>
      </Node>
      <Node ref={banner4}>
        <Banner text="/etc/passwd & win.ini = deterministic, world-readable proof of arbitrary file read" color={C.amber} y={306} w={1720} />
      </Node>
      <Node ref={targets4} opacity={0} y={30}>
        <Txt text="WHAT ATTACKERS ACTUALLY TAKE" y={-226} fill={C.coral} fontFamily={MONO} fontSize={20} letterSpacing={4} />
        {[
          [FA.fileCode, "source code", "app secrets + logic"],
          [FA.key, ".env / config", "API keys, DB passwords"],
          [FA.lock, "private keys", "id_rsa, TLS certs"],
        ].map(([icon, t, s], i) => (
          <Node x={-470 + i * 470} y={-100}>
            <Rect width={440} height={230} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
              <Txt text={icon as string} fill={C.coral} fontFamily={MONO} fontSize={54} y={-44} />
              <Txt text={t as string} fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} y={30} />
              <Txt text={s as string} fill={C.muted} fontFamily={MONO} fontSize={18} y={74} />
            </Rect>
          </Node>
        ))}
      </Node>
    </Node>,
  );

  yield* shot(
    "5",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["5"]);
      const walk = walk4();
      resetCamera();
      yield* w4().opacity(1, 0.45, easeOutCubic);
      walk.dimAll(0.4);
      walk.clearHops();
      yield* p.at(0.08);
      yield* walk.highlight(3, C.file, 0.35);
      yield* p.at(0.2);
      yield* all(
        linux4().opacity(1, 0.4, easeOutCubic),
        linux4().position([-430, 40], 0.4, easeOutBack),
      );
      yield* p.at(0.46);
      yield* all(
        win4().opacity(1, 0.4, easeOutCubic),
        win4().position([430, 40], 0.4, easeOutBack),
      );
      yield* p.at(0.74);
      banner4().children()[0].opacity(1);
      yield* p.end();
    })(),
    w4(),
  );

  yield* shot(
    "6",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["6"]);
      resetCamera();
      yield* p.at(0.04);
      yield* all(
        linux4().opacity(0.22, 0.4, easeOutCubic),
        win4().opacity(0.22, 0.4, easeOutCubic),
        targets4().opacity(1, 0.45, easeOutCubic),
        stage().scale(1.06, 0.7, easeInOutCubic),
      );
      yield* p.at(0.6);
      yield* all(
        stage().scale(1.12, 0.7, easeInOutCubic),
        stage().position([0, 30], 0.7, easeInOutCubic),
      );
      yield* p.end();
    })(),
    w4(),
  );
});
