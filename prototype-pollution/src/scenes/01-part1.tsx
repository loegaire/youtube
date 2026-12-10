// Scene 01 — PART 1. Cold open (billing address -> admin panel), the NorthSec /
// Lodash / Kibana timeline, the recipe-book analogy that builds The Lookup
// Chain, and the Injected Level that lands on Object.prototype.
// Timing rule: every shot body consumes (D[id] - 1.0) via pacer(); the wrapper
// adds the caption fades, so scene duration === sum(D).
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  Browser,
  C,
  CaptionRail,
  Chip,
  FA,
  LookupChain,
  MONO,
  ObjChip,
  ShotRunner,
  Snippet,
  Stamp,
  Win,
  pacer,
  typeText,
} from "../components";

const D: Record<string, number> = { "0": 32.5, "1": 50.2, "2": 35.53333333333333, "3": 26.5 };

const CAPS: Record<string, string> = {
  "0": "Here is an ordinary account settings form that saves your delivery address. Intercept the JSON update, tack on one extra nested key named __proto__ containing isAdmin true, and send it. Refresh the page, and the administrator panel unlocks immediately, even though your database record never changed. You did not edit your user row. You rewrote JavaScript's shared defaults. That bug is prototype pollution.",
  "1": "Prototype pollution became a headline vulnerability class in May two thousand eighteen, when Olivier Arteau's NorthSec paper demonstrated runtime prototype attacks across Node.js packages, uncovering Lodash flaws CVE-2018-3721 and CVE-2019-10744. In two thousand nineteen, CVE-2019-7609, found by Michal Bentkowski in Elastic Kibana's Timelion visualizer before versions 5.6.15 and 6.6.0, turned one prototype-pollution request into remote code execution across enterprise analytics clusters.",
  "2": "To see why, picture JavaScript's prototype chain as an inherited recipe book. Every plain object starts like a thin notepad holding only its own keys, such as name equals wiener. Ask for a property it lacks, like toString, and JavaScript walks The Lookup Chain: first the object, next any custom prototype, then the shared master book Object dot prototype, stopping at null. On standard objects, __proto__ points straight up that chain.",
  "3": "Prototype pollution happens when attacker input slips an injected level onto Object dot prototype itself. Because nearly every plain object shares that single master book, writing isAdmin true there once makes completely unrelated empty objects across the program suddenly answer true whenever code checks dot isAdmin and no local value exists.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Prototype Pollution · Part 1" index="01" series="PROTOTYPE POLLUTION EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);
  // the stage is the camera: every shot starts from the identity pose, or a
  // previous shot's pan/zoom leaks into the next world (lesson: clipped rails)
  const resetCamera = () => {
    stage().position([0, 0]);
    stage().scale(1);
  };

  // ================= shot 0: billing address -> admin panel ================
  const w0 = createRef<Node>();
  const browser0 = createRef<Browser>();
  const form0 = createRef<Node>();
  const adminBtn0 = createRef<Node>();
  const navPlain0 = createRef<Node>();
  const json0 = createRef<Node>();
  const protoLine0 = createRef<Txt>();
  const send0 = createRef<Node>();
  const db0 = createRef<Node>();
  const noCol0 = createRef<Node>();
  const refresh0 = createRef<Node>();
  const stamp0 = createRef<Node>();
  const flash0 = createRef<Rect>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <Browser ref={browser0} url="https://shop.example/my-account" x={-436} y={-96} w={1000} h={590} />
      <Win x={636} y={-138} w={608} h={452} title="PROXY · HTTP HISTORY" icon={FA.terminal} accent={C.coral}>
        <Node ref={json0} y={-108}>
          <Txt
            text="POST /my-account/change-address HTTP/2"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={19}
            x={-280}
            offsetX={-1}
            y={-12}
          />
          <Txt
            text="Host: shop.example    Content-Type: application/json"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={17}
            x={-280}
            offsetX={-1}
            y={20}
          />
          <Rect y={48} width={560} height={2} fill={C.rule} />
          {[
            '{',
            '  "address_line_1": "1 Main St",',
            '  "city": "Leeds",',
            '  "postcode": "LS1 1AA",',
          ].map((t, i) => (
            <Txt text={t} fill={C.code} fontFamily={MONO} fontSize={18} x={-280} offsetX={-1} y={86 + i * 26} />
          ))}
          <Txt
            text={"}"}
            fill={C.code}
            fontFamily={MONO}
            fontSize={18}
            x={-280}
            offsetX={-1}
            y={190}
          />
          <Txt ref={protoLine0} text="" fill={C.coral} fontFamily={MONO} fontSize={18} x={-280} offsetX={-1} y={164} />
        </Node>
        <Node ref={send0} x={190} y={186} opacity={0.55}>
          <Rect width={180} height={46} fill={C.raised} stroke={C.mint} lineWidth={2}>
            <Txt text={`${FA.paperPlane}  FORWARD`} fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} />
          </Rect>
        </Node>
      </Win>
      <Node ref={db0} x={-436} y={282}>
        <Rect width={1000} height={84} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt
            text={`${FA.database}  users table`}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={17}
            x={-470}
            offsetX={-1}
            y={-22}
          />
          <Txt
            text="wiener  |  username, address  |  isAdmin: <column does not exist>"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={19}
            x={-470}
            offsetX={-1}
            y={14}
          />
        </Rect>
        <Node ref={noCol0} x={392} y={14} opacity={0}>
          <Txt text="NO SUCH COLUMN" fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={800} letterSpacing={2} />
          <Line points={[[-100, -18], [100, -18]]} stroke={C.coral} lineWidth={2.5} />
        </Node>
      </Node>
      <Node ref={refresh0} x={-436} y={212} opacity={0}>
        <Chip text={`${FA.arrowsRotate}  REFRESH`} color={C.amber} size={19} />
      </Node>
      <Node ref={stamp0} x={636} y={236}>
        <Stamp text="NO DATABASE WRITE" color={C.coral} size={20} rotate={-7} />
      </Node>
      <Rect ref={flash0} width={1920} height={1080} fill={C.ink} opacity={0} />
    </Node>,
  );

  // browser content lives in its viewport so it clips like a real page
  const vp0 = new Node({});
  browser0().viewport().add(vp0);
  const nav0 = new Node({ y: -246 });
  nav0.add(
    <Rect width={980} height={54} fill={C.raised}>
      <Txt text="SHOP" fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={3} x={-450} offsetX={-1} />
    </Rect>,
  );
  vp0.add(nav0);
  const navLinks0 = new Txt({
    text: "Home     My account",
    fill: C.muted,
    fontFamily: MONO,
    fontSize: 18,
    x: 460,
    offsetX: 1,
  });
  nav0.add(navLinks0);
  const formWrap0 = new Node({ y: 0 });
  formWrap0.add(
    <Txt
      text="Change delivery address"
      fill={C.ink}
      fontFamily={MONO}
      fontSize={26}
      fontWeight={700}
      x={-450}
      offsetX={-1}
      y={-190}
    />,
  );
  const FIELDS = [
    { k: "address_line_1", v: "1 Main St" },
    { k: "city", v: "Leeds" },
    { k: "postcode", v: "LS1 1AA" },
  ];
  FIELDS.forEach((f, i) => {
    formWrap0.add(
      <Node y={-128 + i * 74}>
        <Txt text={f.k} fill={C.muted} fontFamily={MONO} fontSize={16} x={-450} offsetX={-1} y={-18} />
        <Rect width={420} height={44} x={-450 + 210} y={14} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text={f.v} fill={C.ink} fontFamily={MONO} fontSize={19} />
        </Rect>
      </Node>,
    );
  });
  formWrap0.add(
    <Rect width={180} height={46} x={-450 + 90} y={150} fill={C.raised} stroke={C.mint} lineWidth={2}>
      <Txt text="Save address" fill={C.mint} fontFamily={MONO} fontSize={18} />
    </Rect>,
  );
  vp0.add(formWrap0);
  const adminWrap0 = new Node({ y: -246, opacity: 0 });
  adminWrap0.add(
    <Rect width={274} height={48} x={330} fill={C.canvas} stroke={C.coral} lineWidth={3}>
      <Txt text={`${FA.userShield}  Admin Panel`} fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={800} />
    </Rect>,
  );
  nav0.add(adminWrap0);
  form0(formWrap0);
  adminBtn0(adminWrap0);
  navPlain0(navLinks0);

  yield* shot(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      resetCamera();
      yield* w0().opacity(1, 0.45, easeOutCubic);
      // 1. hold the ordinary form
      yield* p.at(0.12);
      // 2. push in on the JSON body, then type the extra key
      yield* all(stage().scale(1.42, 0.75, easeInOutCubic), stage().position([-767, 204], 0.75, easeInOutCubic));
      yield* p.at(0.24);
      send0().opacity(1);
      protoLine0().text('  "__proto__": { "isAdmin": true }');
      yield* typeText(protoLine0(), '  "__proto__": { "isAdmin": true }', 46);
      yield* p.at(0.42);
      send0().opacity(1, 0);
      yield* send0().scale(1.12, 0.12);
      yield* send0().scale(1, 0.16);
      // 3. hard cut on refresh: back to full frame, admin panel unlocked
      yield* p.at(0.56);
      stage().position([0, 0]);
      stage().scale(1);
      adminWrap0.opacity(1);
      flash0().opacity(0.1);
      yield* all(
        flash0().opacity(0, 0.3),
        adminWrap0.scale(1.18, 0.3, easeOutBack),
        navLinks0.opacity(0, 0.3),
      );
      yield* adminWrap0.scale(1, 0.24);
      yield* p.at(0.72);
      yield* all(refresh0().opacity(1, 0.25, easeOutCubic), noCol0().opacity(1, 0.3, easeOutCubic));
      yield* p.at(0.84);
      stamp0().opacity(0);
      yield* all(stamp0().opacity(1, 0.3, easeOutCubic), stamp0().scale(1.1, 0.3, easeOutBack));
      yield* p.at(0.92);
      yield* stamp0().scale(1, 0.2);
      yield* p.end();
    })(),
    w0(),
  );

  // ================= shot 1: research + ecosystem timeline ==================
  const w1 = createRef<Node>();
  const axis1 = createRef<Node>();
  const cardA1 = createRef<Node>();
  const cardB1 = createRef<Node>();
  const adv1 = [createRef<Node>(), createRef<Node>()];
  const badges1 = createRef<Node>();
  const consA1 = createRef<Node>();
  const consB1 = createRef<Node>();
  const links1 = [createRef<Line>(), createRef<Line>(), createRef<Line>(), createRef<Line>()];
  const yearTicks = [createRef<Node>(), createRef<Node>(), createRef<Node>()];

  stage().add(
    <Node ref={w1} opacity={0}>
      <Node ref={axis1} y={-322} opacity={1}>
        <Line points={[[-810, 0], [810, 0]]} stroke={C.rule} lineWidth={3} />
        {[-540, 20, 620].map((x, i) => (
          <Node ref={yearTicks[i]} x={x}>
            <Line points={[[0, -10], [0, 10]]} stroke={C.amber} lineWidth={3} />
            <Txt
              text={["2018", "2019", "2020 →"][i]}
              fill={C.amber}
              fontFamily={MONO}
              fontSize={22}
              fontWeight={700}
              y={-32}
            />
          </Node>
        ))}
      </Node>
      <Node ref={cardA1} x={-436} y={-168} opacity={0}>
        <Rect width={744} height={190} fill={C.panel} stroke={C.mint} lineWidth={3}>
          <Txt
            text="2018 – 2019  ·  FOUNDATIONAL RESEARCH"
            fill={C.mint}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={800}
            letterSpacing={2}
            x={-340}
            offsetX={-1}
            y={-68}
          />
          <Txt
            text="Olivier Arteau — NorthSec 2018"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={23}
            fontWeight={700}
            x={-340}
            offsetX={-1}
            y={-24}
          />
          <Txt
            text={'"Prototype pollution attack in NodeJS application"'}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={18}
            x={-340}
            offsetX={-1}
            y={14}
          />
          <Txt
            text="runtime prototype writes across npm packages"
            fill={C.mintSoft}
            fontFamily={MONO}
            fontSize={18}
            x={-340}
            offsetX={-1}
            y={52}
          />
        </Rect>
      </Node>
      <Node ref={cardB1} x={470} y={-168} opacity={0}>
        <Rect width={700} height={190} fill={C.panel} stroke={C.coral} lineWidth={3}>
          <Txt
            text="2019  ·  ELASTIC KIBANA"
            fill={C.coral}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={800}
            letterSpacing={2}
            x={-318}
            offsetX={-1}
            y={-68}
          />
          <Txt
            text="CVE-2019-7609"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={26}
            fontWeight={800}
            x={-318}
            offsetX={-1}
            y={-24}
          />
          <Txt
            text="Timelion visualizer · found by Michal Bentkowski"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={18}
            x={-318}
            offsetX={-1}
            y={14}
          />
          <Txt
            text="one polluted request → process execution"
            fill={C.coral}
            fontFamily={MONO}
            fontSize={18}
            x={-318}
            offsetX={-1}
            y={52}
          />
        </Rect>
      </Node>
      {/* advisory fan-out under card A */}
      <Node ref={adv1[0]} x={-620} y={-6} opacity={0}>
        <Rect width={392} height={72} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Txt text="Lodash CVE-2018-3721" fill={C.amber} fontFamily={MONO} fontSize={19} fontWeight={700} y={-12} />
          <Txt text="merge() — deep copy of untrusted keys" fill={C.muted} fontFamily={MONO} fontSize={15} y={16} />
        </Rect>
      </Node>
      <Node ref={adv1[1]} x={-620} y={88} opacity={0}>
        <Rect width={392} height={72} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Txt text="Lodash CVE-2019-10744" fill={C.amber} fontFamily={MONO} fontSize={19} fontWeight={700} y={-12} />
          <Txt text="defaultsDeep — versions below 4.17.12" fill={C.muted} fontFamily={MONO} fontSize={15} y={16} />
        </Rect>
      </Node>
      {/* version badges + result under card B */}
      <Node ref={badges1} x={470} y={-6} opacity={0}>
        <Rect width={700} height={72} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Txt text="AFFECTED" fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={2} x={-318} offsetX={-1} />
          <Rect width={230} height={40} x={-150} y={10} fill={C.canvas} stroke={C.coral} lineWidth={2.5}>
            <Txt text="Kibana < 5.6.15" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
          </Rect>
          <Rect width={230} height={40} x={110} y={10} fill={C.canvas} stroke={C.coral} lineWidth={2.5}>
            <Txt text="6.0.0 – 6.6.0" fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
          </Rect>
        </Rect>
      </Node>
      <Node ref={consA1} y={214} x={-436} opacity={0}>
        <Rect width={896} height={78} fill={C.raised} stroke={C.mint} lineWidth={2.5}>
          <Txt
            text={`${FA.boxes}  millions of downstream Node.js apps`}
            fill={C.mintSoft}
            fontFamily={MONO}
            fontSize={21}
            fontWeight={700}
          />
        </Rect>
      </Node>
      <Node ref={consB1} y={214} x={404} opacity={0}>
        <Rect width={796} height={78} fill={C.raised} stroke={C.coral} lineWidth={2.5}>
          <Txt
            text={`${FA.bolt}  RCE across enterprise log clusters`}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={21}
            fontWeight={700}
          />
        </Rect>
      </Node>
      {links1.map((r, i) => {
        const pts: [[number, number], [number, number]][] = [
          [[-620, -292], [-620, -263]],
          [[-620, -292], [-620, -263]],
          [[470, -292], [470, -263]],
          [[470, 42], [470, 175]],
        ];
        return (
          <Line
            ref={r}
            points={i < 2 ? [[-620 + i * 392, -73], [-620 + i * 392, -42]] : pts[i]}
            stroke={C.amber}
            lineWidth={2.5}
            endArrow
            arrowSize={12}
            opacity={i === 3 ? 0.9 : 1}
          />
        );
      })}
    </Node>,
  );

  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      resetCamera();
      yield* w1().opacity(1, 0.45, easeOutCubic);
      for (const l of links1) l().end(0);
      yield* axis1().opacity(1, 0.3);
      yield* all(
        cardA1().opacity(1, 0.4, easeOutCubic),
        cardA1().position.x(-436, 0.5, easeOutCubic),
      );
      yield* p.at(0.08);
      // fan out into the Lodash advisories (evenly spaced marks)
      for (let i = 0; i < 2; i++) {
        adv1[i]().position.x(-620 - 40);
        yield* all(
          adv1[i]().opacity(1, 0.28, easeOutCubic),
          adv1[i]().position.x(-620, 0.34, easeOutCubic),
          links1[i]().end(1, 0.3),
        );
        yield* p.at(0.18 + i * 0.1);
      }
      yield* p.at(0.38);
      yield* all(
        consA1().opacity(1, 0.35, easeOutCubic),
        consA1().position.y(196, 0.4, easeOutCubic).to(214, 0.2),
      );
      // pan RIGHT onto Kibana
      yield* p.at(0.48);
      yield* all(
        stage().position([-760, 20], 0.85, easeInOutCubic),
        stage().scale(1.16, 0.85, easeInOutCubic),
        cardB1().opacity(1, 0.4, easeOutCubic),
        links1[2]().end(1, 0.3),
        // de-emphasize the flank that leaves the frame (never clip mid-word)
        cardA1().opacity(0.18, 0.6),
        adv1[0]().opacity(0.18, 0.6),
        adv1[1]().opacity(0.18, 0.6),
        consA1().opacity(0.18, 0.6),
      );
      yield* p.at(0.64);
      yield* all(badges1().opacity(1, 0.3, easeOutCubic), links1[3]().end(1, 0.35));
      yield* p.at(0.76);
      yield* all(
        consB1().opacity(1, 0.35, easeOutCubic),
        consB1().position.y(196, 0.4, easeOutCubic).to(214, 0.2),
      );
      // push in on the affected version badges
      yield* p.at(0.88);
      yield* all(stage().scale(1.34, 0.6, easeInOutCubic), stage().position([-630, 8], 0.6, easeInOutCubic));
      yield* p.end();
    })(),
    w1(),
  );

  // ================= shot 2: recipe book + Lookup Chain ====================
  const w2 = createRef<Node>();
  const chain2 = createRef<LookupChain>();
  const nota2 = createRef<Node>();
  const binder2 = createRef<Node>();
  const master2 = createRef<Node>();
  const code2 = createRef<Node>();
  const steps2 = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const probe2 = createRef<Rect>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <LookupChain ref={chain2} y={-318} />
      <Node ref={code2} x={-520} y={-150} opacity={0}>
        <Snippet
          w={780}
          h={64}
          lines={[{ t: 'const user = { name: "wiener" };', c: C.mintSoft }]}
          accent={C.obj}
        />
      </Node>
      <Node ref={nota2} x={-520} y={-24} opacity={0}>
        <Rect width={780} height={96} fill={C.panel} stroke={C.obj} lineWidth={2.5}>
          <Txt text={`${FA.file}  THIN NOTEPAD`} fill={C.obj} fontFamily={MONO} fontSize={18} fontWeight={800} x={-360} offsetX={-1} y={-24} />
          <Txt text="own keys only:  name = wiener" fill={C.ink} fontFamily={MONO} fontSize={20} x={-360} offsetX={-1} y={12} />
          <Txt text="toString ?  → not here" fill={C.muted} fontFamily={MONO} fontSize={17} x={160} offsetX={-1} y={12} />
        </Rect>
      </Node>
      <Node ref={binder2} x={-520} y={112} opacity={0}>
        <Rect width={780} height={96} fill={C.panel} stroke={C.proto} lineWidth={2.5}>
          <Txt text={`${FA.book}  DEPARTMENT BINDER`} fill={C.proto} fontFamily={MONO} fontSize={18} fontWeight={800} x={-360} offsetX={-1} y={-24} />
          <Txt text="Prototype — shared recipes for this department" fill={C.ink} fontFamily={MONO} fontSize={19} x={-360} offsetX={-1} y={12} />
          <Txt text="toString ?  → not here either" fill={C.muted} fontFamily={MONO} fontSize={17} x={160} offsetX={-1} y={12} />
        </Rect>
      </Node>
      <Node ref={master2} x={-520} y={244} opacity={0}>
        <Rect width={780} height={96} fill={C.raised} stroke={C.proto} lineWidth={3}>
          <Txt text={`${FA.book}  KITCHEN MASTER BOOK`} fill={C.proto} fontFamily={MONO} fontSize={18} fontWeight={800} x={-360} offsetX={-1} y={-24} />
          <Txt text="Object.prototype — every object reads it" fill={C.ink} fontFamily={MONO} fontSize={19} x={-360} offsetX={-1} y={12} />
          <Txt text="toString()  ✓ FOUND" fill={C.mint} fontFamily={MONO} fontSize={18} fontWeight={800} x={160} offsetX={-1} y={12} />
        </Rect>
      </Node>
      <Node x={470} y={20}>
        <Rect width={820} height={420} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt
            text={`${FA.magnifier}  user.toString()  — walk the chain`}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={800}
            x={-380}
            offsetX={-1}
            y={-172}
          />
          <Line points={[[-380, -146], [380, -146]]} stroke={C.rule} lineWidth={2} />
          {[
            { n: "1", t: "Object  ·  own keys", r: "name = wiener  → miss", c: C.obj },
            { n: "2", t: "Prototype  ·  custom", r: "nothing here  → miss", c: C.proto },
            { n: "3", t: "Object.prototype", r: "toString()  → FOUND", c: C.proto },
            { n: "4", t: "null", r: "stop — end of chain", c: C.muted },
          ].map((s, i) => (
            <Node ref={steps2[i]} y={-100 + i * 74} opacity={0}>
              <Txt text={s.n} fill={C.dim} fontFamily={MONO} fontSize={22} fontWeight={800} x={-380} offsetX={-1} />
              <Txt text={s.t} fill={s.c} fontFamily={MONO} fontSize={21} fontWeight={700} x={-336} offsetX={-1} y={-12} />
              <Txt text={s.r} fill={C.muted} fontFamily={MONO} fontSize={17} x={-336} offsetX={-1} y={18} />
            </Node>
          ))}
        </Rect>
      </Node>
      <Rect ref={probe2} width={20} height={20} fill={C.amber} rotation={45} x={-40} y={-440} opacity={0} />
    </Node>,
  );

  yield* shot(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      const chain = chain2();
      resetCamera();
      yield* w2().opacity(1, 0.45, easeOutCubic);
      // build the four rail nodes left to right
      for (const b of chain.boxes) b.opacity(0.0);
      for (const a of chain.arrows) a.end(0);
      for (let i = 0; i < 4; i++) {
        chain.boxes[i].position.y(18);
        yield* all(chain.boxes[i].opacity(1, 0.26, easeOutCubic), chain.boxes[i].position.y(0, 0.3, easeOutCubic));
        if (i < 3) yield* chain.arrows[i].end(1, 0.22);
      }
      yield* p.at(0.2);
      // the recipe book: notepad -> binder -> master book
      for (const [i, ref] of [nota2, binder2, master2].entries()) {
        yield* all(
          ref().opacity(1, 0.3, easeOutCubic),
          ref().position.x(-560, 0.36, easeOutCubic).to(-520, 0.16),
        );
        yield* p.at(0.24 + i * 0.06);
      }
      yield* code2().opacity(1, 0.3);
      // the lookup cursor walks the chain
      yield* p.at(0.44);
      probe2().opacity(1);
      probe2().position([chain.boxX(0), -318]);
      const rowC = [C.obj, C.proto, C.proto, C.muted];
      for (let i = 0; i < 4; i++) {
        yield* steps2[i]().opacity(1, 0.24, easeOutCubic);
        yield* chain.highlight(i, rowC[i], 0.3);
        if (i < 3) yield* probe2().position.x(chain.boxX(i + 1), 0.34, easeInOutCubic);
        yield* p.at(0.5 + i * 0.07);
      }
      yield* p.at(0.82);
      chain.clearHighlights();
      yield* all(chain.highlightMany([0, 1, 2], C.mint, 0.4), steps2[2]().scale(1.06, 0.3));
      yield* steps2[2]().scale(1, 0.2);
      yield* p.at(0.9);
      probe2().opacity(0);
      yield* p.end();
    })(),
    w2(),
  );

  // ================= shot 3: the injected level ============================
  const w3 = createRef<Node>();
  const chain3 = createRef<LookupChain>();
  const bus3 = createRef<Line>();
  const feed3 = createRef<Line>();
  const chips3 = [createRef<ObjChip>(), createRef<ObjChip>(), createRef<ObjChip>()];
  const drops3 = [createRef<Line>(), createRef<Line>(), createRef<Line>()];
  const banner3 = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <LookupChain ref={chain3} y={-318} />
      <Line ref={feed3} points={[[230, -222], [230, -180]]} stroke={C.injected} lineWidth={2.5} />
      <Line ref={bus3} points={[[-520, -180], [520, -180]]} stroke={C.injected} lineWidth={2.5} />
      {[-520, 0, 520].map((x, i) => (
        <Line
          ref={drops3[i]}
          points={[[x, -180], [x, -14]]}
          stroke={C.injected}
          lineWidth={2.5}
          endArrow
          arrowSize={13}
        />
      ))}
      <ObjChip ref={chips3[0]} name="reqOptions = {}" x={-520} y={64} probe=".isAdmin" />
      <ObjChip ref={chips3[1]} name="viewState = {}" x={0} y={64} probe=".isAdmin" />
      <ObjChip ref={chips3[2]} name="auditCtx = {}" x={520} y={64} probe=".isAdmin" />
      <Node ref={banner3} y={286} opacity={0}>
        <Rect width={1640} height={70} fill={C.panel} stroke={C.injected} lineWidth={3}>
          <Rect x={-814} width={12} height={70} fill={C.injected} />
          <Txt
            text="Write one property onto Object.prototype  →  every plain object without that own key inherits it"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={700}
            width={1560}
            textAlign="center"
          />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      const chain = chain3();
      resetCamera();
      yield* w3().opacity(1, 0.45, easeOutCubic);
      yield* all(...chain.boxes.map((b) => b.opacity(1, 0.3)));
      for (const a of chain.arrows) a.end(1);
      for (const c of chips3) c().opacity(0);
      for (const d of drops3) d().end(0);
      bus3().end(0);
      feed3().end(0);
      yield* p.at(0.14);
      // dim the chain, then snap the Injected Level onto Object.prototype
      yield* all(...chain.boxes.map((b) => b.opacity(0.45, 0.3)));
      chain.boxes[2].opacity(1);
      yield* chain.inject("[Injected Level:  { isAdmin: true }]", C.injected, 0.4);
      yield* chain.pulseInjected(0.6);
      yield* p.at(0.34);
      yield* feed3().end(1, 0.24);
      yield* bus3().end(1, 0.4);
      yield* p.at(0.46);
      // three unrelated empty objects resolve the inherited value at once
      for (let i = 0; i < 3; i++) {
        chips3[i]().opacity(0);
        chips3[i]().position.y(96);
        chips3[i]().opacity(1);
        chips3[i]().position.y(64, 0.4, easeOutCubic);
        yield* drops3[i]().end(1, 0.3);
      }
      yield* p.at(0.58);
      yield* all(...chips3.map((c) => c().resolve("true", C.injected)));
      yield* p.at(0.72);
      yield* all(
        banner3().opacity(1, 0.4, easeOutCubic),
        banner3().position.y(268, 0.4, easeOutCubic).to(286, 0.2),
        chain.boxes[2].lineWidth(6, 0.4),
      );
      yield* p.end();
    })(),
    w3(),
  );
});
