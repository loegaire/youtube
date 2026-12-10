// Scene 02 — PART 2. The "Modifying serialized objects" lab walkthrough (Burp
// Repeater steps + bracket callouts on the PHP string), type juggling and PHP
// loose equality, the avatar_link -> unlink() feature abuse, and QUIZ 1.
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
  Backdrop,
  Banner,
  Callout,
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
const D: Record<string, number> = { "4": 54.266666666666666, "5": 41.5, "6": 29.366666666666667, "7": 27.366666666666667 };

const CAPS: Record<string, string> = {
  "4": "Let's walk through PortSwigger's Modifying serialized objects lab, the first of ten in this track. Sign in as wiener with password peter and send GET /my-account to Burp Repeater. URL-decode and Base64-decode the session cookie to read PHP's text format. Capital O, colon, four, colon, User marks an object of the four-letter User class with two fields.",
  "5": "What if admin checks a secret token instead of a boolean flag? PortSwigger's Modifying serialized data types lab shows why types matter too. Change username to administrator and update its byte counter from s:6 to s:13. Then replace the string token with integer i:0. Under PHP's loose double-equals check, PHP 7 coerces non-numeric strings to zero so zero matches the secret.",
  "6": "Even without login bypasses, normal features become dangerous when they trust deserialized fields. In PortSwigger's third lab, clicking delete account cleans up the profile picture by deleting the path stored in avatar_link inside the serialized cookie. Point that attribute at another file on disk, fix the byte count, trigger delete account, and the server's own cleanup code deletes your target file.",
  "7": "Quick check. You change wiener to administrator inside this PHP cookie, re-encode it, and send it back, yet the server rejects your session. What broke? Take six seconds. The answer is option 2. PHP's serializer reads by byte count, not quotes. Leaving s:6 reads six letters, admini, hits the seventh letter instead of a quote, and aborts.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="LAB WALKTHROUGH · PHP SERIALIZE" index="02" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 4: lab walkthrough, 4 repeater steps --------------
  const w4 = createRef<Node>();
  const loop4 = createRef<LoopStrip>();
  const stepsWin = createRef<Node>();
  const steps: { row: Node; num: Rect; label: Txt }[] = [];
  const ed4 = createRef<CodeEditor>();
  const callouts: Node[] = [];
  const adminResp = createRef<Node>();
  const solved = createRef<Node>();
  const bRing = createRef<Rect>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <LoopStrip ref={loop4} y={-360} opacity={0} />
      <Node ref={stepsWin} x={-450} y={44}>
        <Win w={790} h={566} title="BURP REPEATER — 4 STEPS" icon={FA.terminal} accent={C.ser}>
          <Txt
            text="GET /my-account HTTP/2  ·  host: lab.example"
            fill={C.dim}
            fontFamily={MONO}
            fontSize={17}
            x={-370}
            y={-236}
            offsetX={-1}
          />
          <Line points={[[-370, -212], [370, -212]]} stroke={C.rule} lineWidth={2} />
        </Win>
      </Node>
      <CodeEditor
        ref={ed4}
        x={452}
        y={-118}
        w={838}
        h={246}
        title="COOKIE — session (decoded)"
        accent={C.ser}
        fs={26}
      />
      <Node ref={adminResp} x={452} y={148} opacity={0}>
        <Win w={838} h={158} title="RESPONSE — GET /admin" icon={FA.fileCode} accent={C.mint}>
          <Txt text="HTTP/2 200  ·  Welcome back, administrator" fill={C.mint} fontFamily={MONO} fontSize={20} y={-30} />
          <Txt text="users:  wiener · carlos · alberto" fill={C.blob} fontFamily={MONO} fontSize={19} y={14} />
        </Win>
      </Node>
      <Node ref={solved} x={452} y={148} opacity={0}>
        <Stamp text="LAB SOLVED" color={C.mint} size={40} rotate={-7} />
      </Node>
      <Rect ref={bRing} x={452} y={-75} width={150} height={46} radius={4} stroke={C.coral} lineWidth={3} opacity={0} />
    </Node>,
  );

  // the four repeater steps, built imperatively (JSX refs in .map() are null)
  const STEP_TEXT = [
    ["1", "login  wiener : peter", "the account the lab hands you"],
    ["2", "URL-decode + Base64-decode", "the session cookie becomes plain text"],
    ["3", "edit  b:0  ->  b:1", "one boolean, no signature to re-sign"],
    ["4", "GET /admin/delete?username=carlos", "the lab's solve condition"],
  ];
  STEP_TEXT.forEach(([n, label, sub], i) => {
    const y = -170 + i * 116;
    const row = new Node({ x: 0, y, opacity: 0 });
    const num = new Rect({
      width: 56,
      height: 56,
      x: -330,
      fill: C.canvas,
      stroke: C.rule,
      lineWidth: 2.5,
    });
    num.add(new Txt({ text: n, fill: C.amber, fontFamily: MONO, fontSize: 26, fontWeight: 800 }));
    const lab = new Txt({
      text: label,
      fill: C.ink,
      fontFamily: MONO,
      fontSize: 24,
      fontWeight: 700,
      x: -282,
      offsetX: -1,
      y: -14,
    });
    const sb = new Txt({
      text: sub,
      fill: C.muted,
      fontFamily: MONO,
      fontSize: 17,
      x: -282,
      offsetX: -1,
      y: 24,
    });
    row.add(num);
    row.add(lab);
    row.add(sb);
    stepsWin().add(row);
    steps.push({ row, num, label: lab });
  });

  yield* shot(
    "4",
    (function* (): ThreadGenerator {
      const budget = D["4"] - 1.0;
      const T = () => clock() - 0.3;
      // mark-gated phases: 54 s of narration gets motion at 2 / 10 / 20 / 34 / 44-64 /
      // 72 / 84 % instead of a front-loaded burst followed by a 40 s hold
      const at = function* (f: number, g: ThreadGenerator): ThreadGenerator {
        const target = budget * f;
        if (T() < target) yield* waitFor(target - T());
        yield* g;
      };
      yield* w4().opacity(1, 0.5, easeOutCubic);
      // the loop rail: only the blob -> deserialize -> hooks span matters here
      yield* at(0.02, loop4().opacity(1, 0.3));
      loop4().dimAll();
      loop4().lit(2, C.ser);
      loop4().lit(3, C.ser);
      loop4().lit(4, C.coral);
      yield* at(0.10, stepsWin().opacity(1, 0.4, easeOutCubic));
      ed4().setLines(
        [
          [{ t: "O", c: C.ser }, { t: ':4:"', c: C.muted }, { t: "User", c: C.obj }, { t: '":2:{', c: C.muted }],
          [
            { t: '  s:8:"', c: C.muted },
            { t: "username", c: C.blob },
            { t: '";s:6:"', c: C.muted },
            { t: "wiener", c: C.blob },
            { t: '";', c: C.muted },
          ],
          [
            { t: '  s:5:"', c: C.muted },
            { t: "admin", c: C.blob },
            { t: '";', c: C.muted },
            { t: "b:0", c: C.coral },
            { t: ";", c: C.muted },
          ],
          [{ t: "}", c: C.muted }],
        ],
        40,
      );
      yield* at(0.20, ed4().revealLines(0.9));
      // step 1 then step 2 with the decoded blob on the right
      for (let i = 0; i < 2; i++) {
        yield* at(0.34 + i * 0.05, all(
          steps[i].row.opacity(1, 0.3, easeOutCubic),
          steps[i].row.position.x(0, 0.34, easeOutBack),
        ));
        steps[i].num.stroke(C.amber, 0);
      }
      // bracket callouts annotate every token of the PHP string
      const bx = (_line: number, from: number, to: number) => 452 - 419 + 30 + (from + (to - from) / 2) * 15.7;
      const addCallout = (x: number, text: string, color: string = C.amber) => {
        const c = new Node({ x, y: 6, opacity: 0 });
        c.add(<Callout text={text} color={color} drop={14} size={17} />);
        w4().add(c);
        callouts.push(c);
        return c;
      };
      const c1 = addCallout(bx(0, 0, 1), "object");
      const c2 = addCallout(bx(0, 2, 3), "4-char class");
      const c3 = addCallout(bx(0, 5, 9), "class name", C.obj);
      const c4 = addCallout(bx(0, 12, 13), "2 fields");
      const c5 = addCallout(bx(2, 2, 5), "5-byte string");
      const c6 = addCallout(bx(2, 14, 17), "b:0 = false", C.coral);
      const marks6 = [0.46, 0.50, 0.54, 0.58, 0.62, 0.66];
      for (let i = 0; i < 6; i++) {
        yield* at(marks6[i], [c1, c2, c3, c4, c5, c6][i].opacity(1, 0.22, easeOutCubic));
      }
      // step 3: flip the boolean, re-encode
      yield* at(0.72, all(
        steps[2].row.opacity(1, 0.3, easeOutCubic),
        steps[2].row.position.x(0, 0.34, easeOutBack),
      ));
      steps[2].num.stroke(C.coral, 0);
      bRing().position([bx(2, 14, 17), -75]);
      yield* at(0.76, all(bRing().opacity(0.3, 0.2), bRing().width(190, 0.3, easeOutBack)));
      ed4().setSpan(2, 3, "b:1", C.coral);
      yield* all(bRing().opacity(0.55, 0.12), bRing().opacity(0.28, 0.3));
      // step 4: replay, /admin opens, lab solved
      yield* at(0.86, all(
        steps[3].row.opacity(1, 0.3, easeOutCubic),
        steps[3].row.position.x(0, 0.34, easeOutBack),
      ));
      steps[3].num.stroke(C.mint, 0);
      const untilAdmin = budget * 0.93;
      if (T() < untilAdmin) yield* waitFor(untilAdmin - T());
      yield* adminResp().opacity(1, 0.4, easeOutCubic);
      yield* all(solved().opacity(1, 0.3, easeOutBack), solved().scale(1.12, 0.3, easeOutBack));
      yield* solved().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w4(),
  );

  // ---------------- shot 5: type juggling + PHP loose equality ---------------
  const w5 = createRef<Node>();
  const ed5 = createRef<CodeEditor>();
  const cmpWin = createRef<Node>();
  const rows5: Node[] = [];
  const bypass = createRef<Node>();
  const byteTick = createRef<Node>();

  stage().add(
    <Node ref={w5} opacity={0}>
      <Txt text="SERIALIZED COOKIE" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={4} x={-450} y={-262} />
      <Txt text="PHP COMPARISON" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={4} x={470} y={-262} />
      <CodeEditor ref={ed5} x={-450} y={-60} w={800} h={330} title="session" accent={C.ser} fs={24} />
      <Node ref={cmpWin} x={470} y={-60}>
        <Win w={840} h={330} title="ACCESS CHECK" icon={FA.key} accent={C.rule}>
          <Txt
            text="if ($cookie->access_token == $db_token)"
            fill={C.blob}
            fontFamily={MONO}
            fontSize={20}
            offsetX={-1}
            x={-390}
            y={-104}
          />
        </Win>
      </Node>
      <Node ref={bypass} x={470} y={186} opacity={0}>
        <Rect width={560} height={92} fill={C.panel} stroke={C.coral} lineWidth={4}>
          <Txt text="AUTH BYPASSED" fill={C.coral} fontFamily={MONO} fontSize={42} fontWeight={800} letterSpacing={4} />
        </Rect>
      </Node>
      <Node ref={byteTick} x={-450} y={-150} opacity={0}>
        <Chip text={`${FA.arrowsRotate}  byte counter follows the string`} color={C.amber} size={18} />
      </Node>
    </Node>,
  );

  // comparison rows inside the right panel
  [
    { expr: '0 == "a9f4…secret…"', verdict: "TRUE", color: C.coral, note: "PHP 7 coerces to 0" },
    { expr: '0 === "a9f4…secret…"', verdict: "FALSE", color: C.mint, note: "strict comparison" },
    { expr: 'true == "secret"', verdict: "TRUE", color: C.coral, note: "even in PHP 8" },
  ].forEach((r, i) => {
    const y = -46 + i * 84;
    const row = new Node({ x: 0, y, opacity: 0 });
    const expr = new Txt({
      text: r.expr,
      fill: C.ink,
      fontFamily: MONO,
      fontSize: 21,
      x: -390,
      offsetX: -1,
    });
    const note = new Txt({
      text: r.note,
      fill: C.muted,
      fontFamily: MONO,
      fontSize: 17,
      x: 40,
      offsetX: -1,
    });
    const verdict = new Txt({
      text: r.verdict,
      fill: r.color,
      fontFamily: MONO,
      fontSize: 24,
      fontWeight: 800,
      x: 390,
      offsetX: 1,
    });
    row.add(expr);
    row.add(note);
    row.add(verdict);
    cmpWin().add(row);
    rows5.push(row);
  });

  yield* shot(
    "5",
    (function* (): ThreadGenerator {
      const budget = D["5"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w5().opacity(1, 0.5, easeOutCubic);
      ed5().setLines(
        [
          [{ t: "O", c: C.ser }, { t: ':4:"', c: C.muted }, { t: "User", c: C.obj }, { t: '":2:{', c: C.muted }],
          [
            { t: '  s:8:"', c: C.muted },
            { t: "username", c: C.blob },
            { t: '";', c: C.muted },
            { t: "s:6:", c: C.amber },
            { t: '"', c: C.muted },
            { t: "wiener", c: C.blob },
            { t: '";', c: C.muted },
          ],
          [
            { t: '  s:12:"', c: C.muted },
            { t: "access_token", c: C.blob },
            { t: '";', c: C.muted },
            { t: "s:32:", c: C.amber },
            { t: '"', c: C.muted },
            { t: "a9f4c1…", c: C.coral },
            { t: '";', c: C.muted },
          ],
          [{ t: "}", c: C.muted }],
        ],
        40,
      );
      yield* ed5().revealLines(0.7);
      yield* cmpWin().opacity(1, 0.4, easeOutCubic);
      // username -> administrator, byte counter 6 -> 13
      const untilRename = budget * 0.3;
      if (T() < untilRename) yield* waitFor(untilRename - T());
      yield* all(ed5().opacity(1, 0));
      ed5().setSpan(1, 5, "administrator", C.coral);
      ed5().setSpan(1, 3, "s:13:", C.coral);
      yield* all(byteTick().opacity(1, 0.3, easeOutBack), byteTick().position.y(-176, 0.3, easeOutBack));
      yield* waitFor(0.4);
      // token string -> integer 0
      const untilToken = budget * 0.52;
      if (T() < untilToken) yield* waitFor(untilToken - T());
      ed5().setSpan(2, 4, "i:", C.coral);
      ed5().setSpan(2, 5, "0", C.coral);
      ed5().setSpan(2, 6, ";", C.muted);
      yield* all(rows5[0].opacity(1, 0.3, easeOutCubic), rows5[0].position.x(470, 0.3, easeOutBack));
      yield* all(rows5[1].opacity(1, 0.3, easeOutCubic), rows5[1].position.x(470, 0.3, easeOutBack));
      const untilBypass = budget * 0.78;
      if (T() < untilBypass) yield* waitFor(untilBypass - T());
      yield* all(rows5[2].opacity(1, 0.3, easeOutCubic), rows5[2].position.x(470, 0.3, easeOutBack));
      yield* all(bypass().opacity(1, 0.3, easeOutBack), bypass().scale(1.08, 0.3, easeOutBack));
      yield* bypass().scale(1, 0.2, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w5(),
  );

  // ---------------- shot 6: avatar_link -> unlink() ------------------------
  const w6 = createRef<Node>();
  const ed6 = createRef<CodeEditor>();
  const handler = createRef<Node>();
  const trace = createRef<Line>();
  const delChip = createRef<Node>();
  const banner6 = createRef<Node>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <Txt text="SERIALIZED COOKIE" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={4} x={-450} y={-254} />
      <Txt text="POST /my-account/delete" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={2} x={470} y={-254} />
      <CodeEditor ref={ed6} x={-450} y={-40} w={800} h={340} title="session" accent={C.ser} fs={23} />
      <Node ref={handler} x={470} y={-40}>
        <Win w={840} h={340} title="DELETE ACCOUNT HANDLER" icon={FA.broom} accent={C.coral}>
          <Txt text="$u = unserialize($_COOKIE['session']);" fill={C.blob} fontFamily={MONO} fontSize={21} offsetX={-1} x={-390} y={-90} />
          <Txt text="$db->deleteUser($u->username);" fill={C.blob} fontFamily={MONO} fontSize={21} offsetX={-1} x={-390} y={-40} />
          <Txt text="unlink($u->avatar_link);" fill={C.coral} fontFamily={MONO} fontSize={23} fontWeight={700} offsetX={-1} x={-390} y={16} />
          <Txt text="// cleanup: remove the profile picture" fill={C.dim} fontFamily={MONO} fontSize={17} offsetX={-1} x={-390} y={66} />
        </Win>
      </Node>
      <Line ref={trace} points={[[-60, 30], [30, 6]]} stroke={C.coral} lineWidth={3} endArrow arrowSize={14} />
      <Node ref={delChip} x={470} y={196} opacity={0}>
        <Chip text={`${FA.file}  deleted: /home/carlos/morale.txt`} color={C.coral} size={20} />
      </Node>
      <Node ref={banner6} y={286}>
        <Banner
          text="server features that trust deserialized paths turn normal routes into attack sinks"
          color={C.coral}
        />
      </Node>
    </Node>,
  );

  yield* shot(
    "6",
    (function* (): ThreadGenerator {
      const budget = D["6"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w6().opacity(1, 0.5, easeOutCubic);
      trace().end(0);
      ed6().setLines(
        [
          [{ t: "O", c: C.ser }, { t: ':4:"', c: C.muted }, { t: "User", c: C.obj }, { t: '":2:{', c: C.muted }],
          [
            { t: '  s:8:"', c: C.muted },
            { t: "username", c: C.blob },
            { t: '";s:6:"', c: C.muted },
            { t: "wiener", c: C.blob },
            { t: '";', c: C.muted },
          ],
          [
            { t: '  s:11:"', c: C.amber },
            { t: "avatar_link", c: C.amber },
            { t: '";', c: C.amber },
            { t: "s:19:", c: C.coral },
            { t: '"', c: C.muted },
            { t: "/home/wiener/avatar", c: C.blob },
            { t: '";', c: C.muted },
          ],
          [{ t: "}", c: C.muted }],
        ],
        40,
      );
      yield* ed6().revealLines(0.7);
      yield* handler().opacity(1, 0.4, easeOutCubic);
      const untilEdit = budget * 0.42;
      if (T() < untilEdit) yield* waitFor(untilEdit - T());
      // tamper: retarget the path and fix the byte counter
      ed6().setSpan(2, 3, "s:23:", C.coral);
      ed6().setSpan(2, 5, "/home/carlos/morale.txt", C.coral);
      yield* all(
        cameraTravel(stage(), "track-left", 0.9),
        ed6().scale(1.02, 0.3),
      );
      yield* all(trace().end(1, 0.45, easeOutCubic), delChip().opacity(1, 0.4, easeOutCubic));
      yield* banner6().opacity(1, 0.4, easeOutCubic);
      yield* cameraTravel(stage(), "pull", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w6(),
  );

  // ---------------- shot 7: QUIZ 1 — the byte-length counter ----------------
  const w7 = createRef<Node>();
  const card7 = createRef<Node>();
  const opts7 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring7 = createRef<TimerRing>();
  const check7 = createRef<Txt>();
  const verdict7 = createRef<Node>();
  const note7 = createRef<Node>();
  const flash7 = createRef<Rect>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <Node ref={card7} y={-352}>
        <QuizCard
          n="1"
          question={
            'You decode a PHP cookie: O:4:"User":1:{s:8:"username";s:6:"wiener";}. You edit "wiener" to "administrator", re-encode the cookie and send it, yet the server rejects the session. Why?'
          }
          w={1400}
        />
      </Node>
      <QuizOption ref={opts7[0]} n="1" text="PHP cookies cannot hold usernames longer than 8 characters" w={1260} x={-60} y={-150} />
      <QuizOption
        ref={opts7[1]}
        n="2"
        text={'The length prefix still reads s:6, so unserialize() stops after "admini" and fails on the unexpected seventh character'}
        w={1260}
        x={-60}
        y={-46}
      />
      <QuizOption ref={opts7[2]} n="3" text="Base64 encoding strips the double quotes out of serialized strings" w={1260} x={-60} y={78} />
      <Txt ref={check7} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={36} x={552} y={-46} opacity={0} />
      <TimerRing ref={ring7} seconds={6} x={700} y={-46} />
      <Node ref={verdict7} x={700} y={140} opacity={0}>
        <Stamp text="CORRECT" color={C.mint} size={26} rotate={-8} />
      </Node>
      <Node ref={note7} y={214} opacity={0}>
        <Chip text={'s:6:"wiener"   ->   s:13:"administrator"   ·   bytes, not quotes'} color={C.amber} size={21} />
      </Node>
      <Rect ref={flash7} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot(
    "7",
    (function* (): ThreadGenerator {
      const budget = D["7"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w7().opacity(1, 0.5, easeOutCubic);
      card7().opacity(0);
      card7().position.y(-412);
      yield* all(card7().opacity(1, 0.4, easeOutCubic), card7().position.y(-352, 0.45, easeOutBack));
      for (const o of opts7) {
        o().opacity(0);
        o().position.x(-160);
      }
      for (const o of opts7) {
        yield* all(o().opacity(1, 0.25, easeOutCubic), o().position.x(-60, 0.3, easeOutBack));
      }
      // countdown starts at 36% of the shot so it lands on "take six seconds"
      const ringAt = budget * 0.36;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      yield* ring7().run(6);
      opts7[1]().highlight(true);
      opts7[0]().highlight(false);
      opts7[2]().highlight(false);
      yield* all(
        check7().opacity(1, 0.2, easeOutBack),
        flash7().opacity(0.16, 0.12),
        flash7().opacity(0, 0.25),
        verdict7().opacity(1, 0.25, easeOutBack),
      );
      yield* note7().opacity(1, 0.4, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
      yield* all(...opts7.map((o) => o().opacity(0, 0.25)));
    })(),
    w7(),
  );
});
