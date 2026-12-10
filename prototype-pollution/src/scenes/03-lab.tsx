// Scene 03 — the client-side lab walkthrough (query-string pollution into a
// defineProperty gadget) and the server-side difference: one shared heap.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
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
  MONO,
  ShotRunner,
  Stamp,
  pacer,
  typeText,
} from "../components";

const D: Record<string, number> = { "8": 79.36666666666666, "9": 44.03333333333333 };

const CAPS: Record<string, string> = {
  "8": "Let's run PortSwigger's Client-side prototype pollution via browser APIs lab. Step one: test the query string by appending ? __proto__ bracket foo equals bar, then check Object.prototype.foo in DevTools Console. It returns bar, confirming a pollution source. Step two: read the page scripts for gadgets. A script defines config and tries to lock transport_url using Object.defineProperty with configurable false and writable false, then appends a script tag if transport_url is set. Here is the trap: Object.defineProperty takes a descriptor object as its third argument. Because the developer omitted an explicit value key on that descriptor, the browser looks up value along The Lookup Chain on Object.prototype. Step three: load ? __proto__ bracket value equals data colon comma alert one. DefineProperty inherits that data URL, assigns transport_url, executes the script, and solves the lab.",
  "9": "Notice the critical operational difference when you move to PortSwigger's five server-side labs. In a browser, prototype pollution lives inside one visitor's tab and vanishes the moment the page reloads. In Node.js, one long-lived server process handles thousands of users inside the same JavaScript heap. Pollute Object.prototype once, and that injected property stays live in memory for every user and every route until the process restarts. Worse, accidentally overwriting a core method like toString or valueOf crashes request handling across the entire application.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="The client lab" index="03" series="PROTOTYPE POLLUTION EXPLAINED" />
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

  // ===================== shot 8: browser lab, three steps ==================
  const w8 = createRef<Node>();
  const br8 = createRef<Browser>();
  const urlSuffix8 = createRef<Txt>();
  const console8 = createRef<Node>();
  const consoleOut8 = createRef<Txt>();
  const gadget8 = createRef<Node>();
  const descLine8 = createRef<Txt>();
  const descRing8 = createRef<Rect>();
  const solved8 = createRef<Node>();
  const step8 = createRef<Node>();

  stage().add(
    <Node ref={w8} opacity={0}>
      <Browser ref={br8} url={"http://shop.example/my-account"} w={1180} h={330} y={-300} />
      <Node y={-104} opacity={1}>
        <Rect width={1180} height={46} fill={C.canvas} stroke={C.coral} lineWidth={2}>
          <Txt
            ref={urlSuffix8}
            text=""
            x={-560}
            offsetX={-1}
            width={1100}
            textAlign="left"
            fill={C.coral}
            fontFamily={MONO}
            fontSize={22}
          />
        </Rect>
      </Node>
      <Node ref={console8} x={-440} y={150} opacity={0}>
        <Rect width={860} height={210} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt text="DEVTOOLS · CONSOLE" fill={C.muted} fontFamily={MONO} fontSize={16} letterSpacing={2} x={-390} offsetX={-1} y={-82} />
          <Txt
            ref={consoleOut8}
            text=""
            x={-390}
            y={-30}
            width={780}
            offsetX={-1}
            textAlign="left"
            fill={C.mintSoft}
            fontFamily={MONO}
            fontSize={22}
            lineHeight={32}
            text=""
          />
        </Rect>
      </Node>
      <Node ref={gadget8} x={440} y={150} opacity={0}>
        <Rect width={880} height={210} fill={C.panel} stroke={C.coral} lineWidth={2}>
          <Txt text="PAGE SCRIPT · GADGET" fill={C.coral} fontFamily={MONO} fontSize={16} letterSpacing={2} x={-410} offsetX={-1} y={-82} />
          <Txt
            ref={descLine8}
            text=""
            x={-410}
            y={-14}
            width={800}
            offsetX={-1}
            textAlign="left"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={19}
            lineHeight={28}
            text=""
          />

        </Rect>
      </Node>
      <Node ref={step8} y={-30} opacity={0}>
        <Chip text="step 2  ·  read the page scripts for a gadget" color={C.amber} size={20} />
      </Node>
      <Node ref={solved8} y={330} opacity={0}>
        <Stamp text="LAB SOLVED" color={C.mint} size={30} rotate={-6} />
      </Node>
    </Node>,
  );

  br8().viewport().add(
    <>
      <Txt text="MY ACCOUNT" y={-118} fill={C.mintSoft} fontFamily={MONO} fontSize={20} letterSpacing={3} />
      <Txt text="Delivery address" y={-64} fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} />
      <Txt text="1 Main St" y={-18} fill={C.muted} fontFamily={MONO} fontSize={20} />
      <Txt text="Leeds   LS1 1AA" y={18} fill={C.muted} fontFamily={MONO} fontSize={20} />
      <Rect y={66} width={180} height={42} fill={C.raised} stroke={C.rule} lineWidth={2}>
        <Txt text="SAVE ADDRESS" fill={C.mintSoft} fontFamily={MONO} fontSize={16} />
      </Rect>
    </>,
  );

  yield* shot(
    "8",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["8"]);
      resetCamera();
      yield* w8().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.05);
      // step one: append the query string and read it back in the console
      yield* typeText(urlSuffix8(), "?__proto__[foo]=bar", 30);
      yield* p.at(0.16);
      yield* console8().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.2);
      consoleOut8().text("");
      yield* typeText(consoleOut8(), "({}).foo\n->  \"bar\"\nObject.prototype.foo  ->  \"bar\"", 46);
      yield* p.at(0.26);
      yield* step8().opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.34);
      // step two: the gadget that reads transport_url through the descriptor
      yield* gadget8().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.38);
      descLine8().text("");
      yield* typeText(
        descLine8(),
        "Object.defineProperty(cfg, 'transport_url', {\n  configurable: false, writable: false\n});   // no explicit value key",
        60,
      );
      yield* p.at(0.64);
      // step three: the value that the descriptor inherits
      yield* p.at(0.72);
      urlSuffix8().text("");
      yield* typeText(urlSuffix8(), "?__proto__[value]=data:,alert(1)//", 34);
      yield* p.at(0.86);
      yield* all(solved8().opacity(1, 0.3, easeOutBack), solved8().scale(1.15, 0.25, easeOutBack));
      yield* solved8().scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    w8(),
  );

  // ===================== shot 9: browser tab vs Node heap =================
  const w9 = createRef<Node>();
  const tab9 = createRef<Node>();
  const heap9 = createRef<Node>();
  const rows9 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const crash9 = createRef<Node>();

  stage().add(
    <Node ref={w9} opacity={0}>
      <Node ref={tab9} x={-450} y={-110} opacity={0}>
        <Rect width={780} height={320} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt text="BROWSER TAB" fill={C.mint} fontFamily={MONO} fontSize={18} letterSpacing={3} x={-360} offsetX={-1} y={-130} />
          <Txt text="one visitor" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} x={-360} offsetX={-1} y={-72} />
          <Txt text="pollution dies on reload" fill={C.muted} fontFamily={MONO} fontSize={22} x={-360} offsetX={-1} y={-18} />
          <Txt text="blast radius: that tab" fill={C.dim} fontFamily={MONO} fontSize={19} x={-360} offsetX={-1} y={30} />
        </Rect>
      </Node>
      <Node ref={heap9} x={450} y={-110} opacity={0}>
        <Rect width={780} height={320} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt text="NODE PROCESS" fill={C.coral} fontFamily={MONO} fontSize={18} letterSpacing={3} x={-360} offsetX={-1} y={-130} />
          <Txt text="thousands of users" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} x={-360} offsetX={-1} y={-72} />
          <Txt text="one long-lived heap" fill={C.muted} fontFamily={MONO} fontSize={22} x={-360} offsetX={-1} y={-18} />
          <Txt text="stays live until restart" fill={C.coral} fontFamily={MONO} fontSize={22} x={-360} offsetX={-1} y={30} />
        </Rect>
      </Node>
      <Node y={150}>
        <Rect width={1500} height={168} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt text={`${FA.server}  ONE PROCESS · EVERY ROUTE`} fill={C.amber} fontFamily={MONO} fontSize={17} letterSpacing={2} x={-720} offsetX={-1} y={-58} />
          {["GET /my-account", "POST /admin", "GET /logout"].map((route, i) => (
            <Node ref={rows9[i]} y={-14 + i * 34} opacity={0}>
              <Txt text={route} fill={C.muted} fontFamily={MONO} fontSize={18} x={-720} offsetX={-1} />
              <Txt text="inherits the polluted key" fill={C.coral} fontFamily={MONO} fontSize={18} x={-200} offsetX={-1} />
            </Node>
          ))}
        </Rect>
      </Node>
      <Node ref={crash9} y={310} opacity={0}>
        <Chip text={`${FA.bug}  overwrite toString or valueOf  ->  every request crashes`} color={C.coral} size={22} />
      </Node>
    </Node>,
  );

  yield* shot(
    "9",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["9"]);
      resetCamera();
      yield* w9().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.06);
      yield* tab9().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.22);
      yield* heap9().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.44);
      for (let i = 0; i < 3; i++) {
        yield* p.at(0.46 + i * 0.09);
        yield* rows9[i]().opacity(1, 0.3, easeOutCubic);
      }
      yield* p.at(0.78);
      yield* crash9().opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    w9(),
  );
});
