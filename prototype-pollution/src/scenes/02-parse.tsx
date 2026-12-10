// Scene 02 — the PARSE/merge trap: where untrusted text reaches Object.prototype,
// why blocking __proto__ alone fails, quiz 1, and the gadget half of the chain.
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
  FA,
  LookupChain,
  MONO,
  Probe,
  QuizCard,
  QuizOption,
  ShotRunner,
  Snippet,
  TimerRing,
  VerdictBadge,
  pacer,
  typeText,
} from "../components";

const D: Record<string, number> = { "4": 55.0, "5": 49.333333333333336, "6": 31.9, "7": 48.333333333333336 };

const CAPS: Record<string, string> = {
  "4": "How does untrusted text reach that master object? Notice a subtle split in JavaScript. In a handwritten object literal, __proto__ sets only that single object's prototype. Yet JSON.parse treats __proto__ as an ordinary enumerable own key on the parsed result. Alone, that parsed object is harmless. The trap springs when the app passes it into a recursive merge, clone, or path-assignment function, or parses nested URL parameters like ? __proto__ bracket x. When the loop reads target[__proto__], JavaScript invokes the prototype getter, lands directly on Object.prototype, and copies the attacker's nested keys onto the global prototype.",
  "5": "Across PortSwigger's ten prototype pollution labs, blocking the string __proto__ alone fails immediately. Every standard object also inherits a constructor property pointing to the Object function, whose prototype property points right back to Object.prototype. So constructor.prototype reaches the exact same injected level, the vector behind Lodash's defaultsDeep vulnerability. PortSwigger's flawed-sanitization labs show a second mistake: stripping __proto__ once without recursion lets nested strings like double-underscore pro, __proto__, to, double-underscore collapse right back into __proto__.",
  "6": "Quick check. A route parses JSON containing __proto__ with role admin, and runs no merge or copy helper afterward. On the next line, what does role evaluate to on a fresh empty object? Take six seconds. The answer is option two. JSON.parse stores __proto__ as an own key on input. Pollution waits until a merge walks target[__proto__].",
  "7": "Polluting Object.prototype is only half the chain. Impact requires a gadget: existing code that reads an undefined property and passes the inherited value into a sink. On the client, Gareth Heyes at PortSwigger showed how libraries and browser APIs read optional config fields like transport_url into script tags or innerHTML. On the server, building on Olivier Arteau's work, the two thousand twenty-three USENIX Security paper Silent Spring by Mikhail Shcherbakov, Musard Balliu, and Cristian-Alexandru Staicu mapped Node.js gadgets where omitted child_process options inherit polluted shell or environment flags.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="The parse trap" index="02" series="PROTOTYPE POLLUTION EXPLAINED" />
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

  // ===================== shot 4: literal vs JSON.parse =====================
  const w4 = createRef<Node>();
  const chain4 = createRef<LookupChain>();
  const lit4 = createRef<Node>();
  const json4 = createRef<Node>();
  const jsonLine4 = createRef<Txt>();
  const merge4 = createRef<Node>();
  const carrier4 = createRef<Probe>();
  const banner4 = createRef<Node>();
  const late4 = createRef<Node>();

  stage().add(
    <Node ref={w4} opacity={0}>
      <LookupChain ref={chain4} y={-330} />
      <Node ref={lit4} x={-430} y={-96} opacity={0}>
        <Snippet
          w={720}
          h={150}
          title="OBJECT LITERAL"
          accent={C.obj}
          lines={[
            { t: 'const u = { name: "wiener" };', c: C.mintSoft },
            { t: 'u.__proto__ = { role: "admin" };', c: C.muted },
            { t: '// sets THIS object only', c: C.dim },
          ]}
        />
      </Node>
      <Node ref={json4} x={430} y={-96} opacity={0}>
        <Snippet w={720} h={150} title="JSON.parse" accent={C.coral} lines={[{ t: "", c: C.ink }]} />
      </Node>
      <Txt
        ref={jsonLine4}
        x={430}
        y={-96}
        width={660}
        textAlign="left"
        fill={C.ink}
        fontFamily={MONO}
        fontSize={19}
        text=""
      />
      <Node ref={merge4} x={0} y={116} opacity={0}>
        <Snippet
          w={900}
          h={126}
          title="RECURSIVE MERGE"
          accent={C.injected}
          lines={[
            { t: "for (const k in src) target[k] = merge(target[k], src[k]);", c: C.ink },
            { t: "// k = __proto__  ->  getter walks to Object.prototype", c: C.coral },
          ]}
        />
      </Node>
      <Node ref={carrier4} y={116} opacity={0}>
        <Probe name="__proto__" probe='{ role: "admin" }' />
      </Node>
      <Node ref={late4} y={214} opacity={0}>
        <Chip text="merge() recurses: target[__proto__] hits the getter, not an own key" color={C.injected} size={19} />
      </Node>
      <Node ref={banner4} y={286} opacity={0}>
        <Rect width={1620} height={72} fill={C.panel} stroke={C.injected} lineWidth={3}>
          <Rect x={-804} width={12} height={72} fill={C.injected} />
          <Txt
            text="JSON.parse keeps __proto__ as an own key  →  the merge walks it  →  shared prototype rewritten"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={21}
            fontWeight={700}
            width={1540}
            textAlign="center"
          />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shot(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      const chain = chain4();
      resetCamera();
      yield* w4().opacity(1, 0.45, easeOutCubic);
      for (const b of chain.boxes) b.opacity(0);
      for (let i = 0; i < 4; i++) {
        yield* all(chain.boxes[i].opacity(1, 0.24, easeOutCubic));
        yield* p.at(0.03 + i * 0.02);
      }
      yield* p.at(0.16);
      chain.highlight(0, C.obj, 0.3);
      yield* lit4().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.3);
      yield* all(json4().opacity(1, 0.4, easeOutCubic), p.at(0.3));
      const payload = '{"__proto__":{"role":"admin"}}';
      yield* typeText(jsonLine4(), payload, 34);
      yield* p.at(0.46);
      chain.clearHighlights();
      yield* merge4().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.6);
      carrier4().opacity(1);
      carrier4().position([430, 40]);
      yield* carrier4().position([230, -196], 0.7, easeInOutCubic);
      yield* p.at(0.72);
      yield* chain.inject('{ role: "admin" }', C.injected, 0.5);
      chain.highlight(2, C.injected, 0.4);
      yield* p.at(0.53);
      yield* all(late4().opacity(1, 0.35, easeOutCubic), merge4().scale(1.03, 0.45, easeOutCubic).to(1, 0.35));
      yield* p.at(0.82);
      yield* banner4().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.9);
      yield* chain.pulseInjected(0.55);
      yield* p.end();
    })(),
    w4(),
  );

  // ===================== shot 5: blocking __proto__ fails ==================
  const w5 = createRef<Node>();
  const filter5 = createRef<Node>();
  const bypass5 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const strike5 = createRef<Line>();
  const note5 = createRef<Node>();
  const late5 = createRef<Node>();

  stage().add(
    <Node ref={w5} opacity={0}>
      <Node ref={filter5} y={-268} opacity={0}>
        <Snippet
          w={1240}
          h={120}
          title="NAIVE FILTER"
          accent={C.coral}
          lines={[
            { t: 'if (key === "__proto__") continue;', c: C.ink },
            { t: "// one exact string, no recursion, no other paths", c: C.dim },
          ]}
        />
      </Node>
      <Line ref={strike5} points={[[-560, -300], [560, -238]]} stroke={C.coral} lineWidth={5} end={0} />
      {[
        ["constructor.prototype", "same injected level — Lodash defaultsDeep"],
        ['["__proto__"]', "bracket access survives a string filter"],
        ['"__pro" + "to__"', "collapse re-forms the key after one strip"],
      ].map(([code, why], i) => (
        <Node ref={bypass5[i]} y={-96 + i * 132} opacity={0}>
          <Rect width={1500} height={112} fill={C.panel} stroke={C.injected} lineWidth={2.5}>
            <Rect x={-744} width={12} height={112} fill={C.injected} />
            <Txt text={`${FA.bug}  ${code}`} fill={C.injected} fontFamily={MONO} fontSize={26} fontWeight={700} x={-716} offsetX={-1} y={-14} />
            <Txt text={why} fill={C.muted} fontFamily={MONO} fontSize={19} x={-716} offsetX={-1} y={26} />
          </Rect>
        </Node>
      ))}
      <Node ref={late5} y={244} opacity={0}>
        <Chip text='__pro  +  to__   ->   __proto__  at runtime   ·   strip once and it rebuilds' color={C.coral} size={19} />
      </Node>
      <Node ref={note5} y={318} opacity={0}>
        <Chip text="deny-list the KEY and you lose  ·  allow-list the SHAPE and you win" color={C.amber} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "5",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["5"]);
      resetCamera();
      yield* w5().opacity(1, 0.45, easeOutCubic);
      yield* filter5().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.18);
      yield* strike5().end(1, 0.45, easeInOutCubic);
      for (let i = 0; i < 3; i++) {
        yield* p.at(0.3 + i * 0.14);
        yield* all(bypass5[i]().opacity(1, 0.34, easeOutCubic), bypass5[i]().position.x(0, 0.4, easeOutBack));
      }
      yield* p.at(0.68);
      yield* all(late5().opacity(1, 0.34, easeOutCubic), bypass5[2]().scale(1.02, 0.4, easeOutCubic).to(1, 0.3));
      yield* p.at(0.84);
      yield* note5().opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    w5(),
  );

  // ===================== shot 6: QUIZ 1 ===================================
  const w6 = createRef<Node>();
  const card6 = createRef<Node>();
  const opts6 = [createRef<QuizOption>(), createRef<QuizOption>(), createRef<QuizOption>()];
  const ring6 = createRef<TimerRing>();
  const check6 = createRef<Txt>();
  const verdict6 = createRef<Node>();
  const note6 = createRef<Node>();
  const flash6 = createRef<Rect>();

  stage().add(
    <Node ref={w6} opacity={0}>
      <Node ref={card6} y={-352}>
        <QuizCard
          n="1"
          question={
            'A route parses JSON containing "__proto__" with role admin, and runs no merge or copy helper afterward. On the next line, what does role evaluate to on a fresh empty object?'
          }
          w={1400}
        />
      </Node>
      <QuizOption ref={opts6[0]} n="1" text="admin — JSON.parse writes the key straight onto Object.prototype" w={1260} x={-60} y={-150} />
      <QuizOption
        ref={opts6[1]}
        n="2"
        text="undefined — JSON.parse keeps __proto__ as an own key; pollution needs a merge to walk target[__proto__]"
        w={1260}
        x={-60}
        y={-40}
      />
      <QuizOption ref={opts6[2]} n="3" text="admin, but only inside the request that sent the JSON" w={1260} x={-60} y={90} />
      <Txt ref={check6} text={FA.check} fill={C.safe} fontFamily={MONO} fontSize={36} x={552} y={-40} opacity={0} />
      <TimerRing ref={ring6} seconds={6} x={700} y={-40} />
      <Node ref={verdict6} x={700} y={146} opacity={0}>
        <VerdictBadge text="CORRECT" color={C.mint} />
      </Node>
      <Node ref={note6} y={216} opacity={0}>
        <Chip text="own key on input  ·  global pollution only when a merge walks it" color={C.amber} size={21} />
      </Node>
      <Rect ref={flash6} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot(
    "6",
    (function* (): ThreadGenerator {
      const budget = D["6"] - 1.0;
      const T = () => clock() - 0.3;
      resetCamera();
      yield* w6().opacity(1, 0.45, easeOutCubic);
      card6().opacity(0);
      card6().position.y(-412);
      yield* all(card6().opacity(1, 0.4, easeOutCubic), card6().position.y(-352, 0.45, easeOutBack));
      for (const o of opts6) {
        o().opacity(0);
        o().position.x(-160);
      }
      for (const o of opts6) {
        yield* all(o().opacity(1, 0.25, easeOutCubic), o().position.x(-60, 0.3, easeOutBack));
      }
      const ringAt = budget * 0.2;
      if (T() < ringAt) yield* waitFor(ringAt - T());
      yield* ring6().run(6);
      opts6[1]().highlight(true);
      opts6[0]().highlight(false);
      opts6[2]().highlight(false);
      yield* all(
        check6().opacity(1, 0.2, easeOutBack),
        flash6().opacity(0.16, 0.12),
        flash6().opacity(0, 0.25),
        verdict6().opacity(1, 0.25, easeOutBack),
      );
      yield* note6().opacity(1, 0.4, easeOutCubic);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w6(),
  );

  // ===================== shot 7: the gadget half ==========================
  const w7 = createRef<Node>();
  const chain7 = createRef<LookupChain>();
  const client7 = createRef<Node>();
  const server7 = createRef<Node>();
  const sink7 = createRef<Node>();
  const late7 = createRef<Node>();
  const gadget7 = createRef<Node>();

  stage().add(
    <Node ref={w7} opacity={0}>
      <LookupChain ref={chain7} y={-330} />
      <Node ref={client7} x={-450} y={-88} opacity={0}>
        <Snippet
          w={780}
          h={170}
          title="CLIENT GADGET"
          accent={C.coral}
          lines={[
            { t: "const cfg = {};", c: C.ink },
            { t: "el.setAttribute('src', cfg.transport_url);", c: C.mintSoft },
            { t: "// inherited value flows into a network sink", c: C.dim },
          ]}
        />
      </Node>
      <Node ref={server7} x={450} y={-88} opacity={0}>
        <Snippet
          w={780}
          h={170}
          title="SERVER GADGET (NODE)"
          accent={C.coral}
          lines={[
            { t: "spawn(cmd, {}, opts)", c: C.ink },
            { t: "// omitted child options inherit polluted shell/env", c: C.dim },
            { t: "// Silent Spring, USENIX Security 2023", c: C.dim },
          ]}
        />
      </Node>
      <Node ref={gadget7} y={124} opacity={0}>
        <Rect width={1500} height={96} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Rect x={-744} width={12} height={96} fill={C.amber} />
          <Txt
            text="pollution alone is inert — a gadget that READS an undefined property turns it into impact"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={21}
            width={1420}
            textAlign="center"
          />
        </Rect>
      </Node>
      <Node ref={late7} y={200} opacity={0}>
        <Chip text="the gadget must READ a key the object never set — that read is the trigger" color={C.amber} size={19} />
      </Node>
      <Node ref={sink7} y={248} opacity={0}>
        <Chip text={`${FA.bug}  undefined property  →  inherited value  →  sink`} color={C.coral} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "7",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["7"]);
      const chain = chain7();
      resetCamera();
      yield* w7().opacity(1, 0.45, easeOutCubic);
      for (const b of chain.boxes) b.opacity(0.55);
      yield* chain.inject('{ transport_url: "//evil" }', C.injected, 0.45);
      yield* p.at(0.14);
      yield* chain.highlight(2, C.injected, 0.35);
      yield* p.at(0.3);
      yield* client7().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.48);
      yield* server7().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.66);
      yield* gadget7().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.2);
      yield* all(late7().opacity(1, 0.34, easeOutCubic), chain.pulseInjected(0.5));
      yield* p.at(0.76);
      yield* sink7().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.9);
      yield* gadget7().scale(1.02, 0.4, easeOutCubic).to(1, 0.3);
      yield* p.end();
    })(),
    w7(),
  );
});
