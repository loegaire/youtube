// Scene 01 — PART 1. Cold open (stock check -> server account), the 2014-2024
// impact timeline, The Shell Pipeline seam, and the echoed simple case.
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
  MONO,
  ShellPipeline,
  ShotRunner,
  Snippet,
  Stamp,
  Win,
  pacer,
  typeText,
} from "../components";

const D: Record<string, number> = { "0": 24.866666666666667, "1": 26.033333333333335, "2": 30.033333333333335, "3": 20.933333333333334, "4": 20.9, "5": 15.3, "6": 14.833333333333334 };

const CAPS: Record<string, string> = {
  "0": "Here is an online shop with a Check Stock button. Pick London, click check, and the page answers sixty-eight units. Now intercept that request, append a | and whoami to the store ID, and send it again. Instead of stock counts, the page prints the server's Linux account name. That bug is OS command injection.",
  "1": "Passing untrusted input to a shell has caused massive outages and enterprise breaches. In September two thousand fourteen, St\u00e9phane Chazelas found Shellshock, CVE two thousand fourteen, sixty-two seventy-one, where GNU Bash ran trailing commands inside environment variables across millions of servers. Across the router waves, November two thousand sixteen saw SOAP",
  "2": "command injection on port seven five four seven knock roughly nine hundred thousand Deutsche Telekom home routers offline. In January two thousand twenty-four, CVE two thousand twenty-four, twenty-one eight eighty-seven in Ivanti Connect Secure compromised over one thousand seven hundred VPN gateways and triggered CISA Emergency Directive twenty-four zero one.",
  "3": "Why does this happen? Look at the seam between your language and the operating system along The Shell Pipeline. Calling Python's os system, PHP's shell_exec, or Node's child_process.exec does not launch a program directly.",
  "4": "Instead, your runtime spawns a command shell like /bin/sh or Windows cmd.exe and passes one flat string. Picture handing one handwritten note to a general contractor whose job is reading punctuation marks as orders to hire extra workers.",
  "5": "That seam drives PortSwigger's first lab, OS command injection, simple case. The shop glues product ID and store ID onto stockreport.pl, three eight one, twenty-nine.",
  "6": "Send twenty-nine, pipe, whoami, and the shell treats that pipe as a metacharacter, a symbol with control meaning, runs whoami, and echoes its output right inside the HTTP response.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Command injection · Part 1" index="01" series="OS COMMAND INJECTION EXPLAINED" />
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

  // ===================== shot 0: cold open, stock check ====================
  const w0 = createRef<Node>();
  const br0 = createRef<Browser>();
  const form0 = createRef<Node>();
  const stock0 = createRef<Txt>();
  const req0 = createRef<Node>();
  const reqLine0 = createRef<Txt>();
  const echo0 = createRef<Node>();
  const echoTxt0 = createRef<Txt>();

  stage().add(
    <Node ref={w0} opacity={0}>
      <Browser ref={br0} url={"http://shop.example/product"} w={1300} h={520} y={-170} />
      <Node ref={form0} y={-150} opacity={1}>
        <Snippet
          w={900}
          h={116}
          title="PRODUCT · LEATHER JACKET"
          accent={C.rule}
          lines={[{ t: "London   ·   storeId=29   ·   [ CHECK STOCK ]", c: C.mintSoft }]}
        />
      </Node>
      <Txt ref={stock0} text="68 units" y={-20} fill={C.mint} fontFamily={MONO} fontSize={40} fontWeight={800} />
      <Node ref={req0} x={-380} y={210} opacity={0}>
        <Rect width={720} height={110} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt text="POST /product/stock" fill={C.muted} fontFamily={MONO} fontSize={17} y={-34} />
          <Txt
            ref={reqLine0}
            text=""
            x={-330}
            offsetX={-1}
            y={10}
            width={680}
            textAlign="left"
            fill={C.coral}
            fontFamily={MONO}
            fontSize={20}
          />
        </Rect>
      </Node>
      <Node ref={echo0} x={380} y={210} opacity={0}>
        <Rect width={720} height={110} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt text="STOCK BADGE NOW PRINTS" fill={C.coral} fontFamily={MONO} fontSize={16} letterSpacing={2} y={-32} />
          <Txt ref={echoTxt0} text="" fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={800} y={14} />
        </Rect>
      </Node>
    </Node>,
  );

  br0().viewport().add(
    <>
      <Txt text="LEATHER JACKET" y={-96} fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={700} />
      <Txt text="£ 289.00" y={-52} fill={C.muted} fontFamily={MONO} fontSize={20} />
      <Txt text="London   ▾" y={-6} fill={C.mintSoft} fontFamily={MONO} fontSize={20} />
    </>,
  );


  // ===================== shot 1: 2014 -> 2024 impact timeline =============
  const w1 = createRef<Node>();
  const axis1 = createRef<Line>();
  const cards1 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const years1 = [createRef<Txt>(), createRef<Txt>(), createRef<Txt>()];
  const big1 = createRef<Txt>();

  stage().add(
    <Node ref={w1} opacity={0}>
      <Line ref={axis1} points={[[-820, -150], [820, -150]]} stroke={C.rule} lineWidth={3} end={0} />
      {["2014", "2016", "2024"].map((y, i) => (
        <Txt
          ref={years1[i]}
          text={y}
          x={-560 + i * 560}
          y={-196}
          fill={C.muted}
          fontFamily={MONO}
          fontSize={22}
          letterSpacing={3}
          opacity={0}
        />
      ))}
      <Node ref={cards1[0]} x={-560} y={-20} opacity={0}>
        <Win w={500} h={210} title="SHELLSHOCK" icon={FA.terminal} accent={C.coral}>
          <Txt text="CVE-2014-6271" fill={C.coral} fontFamily={MONO} fontSize={20} y={-40} />
          <Txt text="GNU Bash <= 4.3" fill={C.ink} fontFamily={MONO} fontSize={18} y={-4} />
          <Txt text="env vars ran trailing commands" fill={C.muted} fontFamily={MONO} fontSize={16} y={32} />
        </Win>
      </Node>
      <Node ref={cards1[1]} x={0} y={-20} opacity={0}>
        <Win w={500} h={210} title="ROUTER WAVE" icon={FA.server} accent={C.amber}>
          <Txt text="port 7547 · SOAP NTP" fill={C.amber} fontFamily={MONO} fontSize={19} y={-40} />
          <Txt ref={big1} text="900,000" fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} y={6} />
          <Txt text="Deutsche Telekom routers offline" fill={C.muted} fontFamily={MONO} fontSize={16} y={50} />
        </Win>
      </Node>
      <Node ref={cards1[2]} x={560} y={-20} opacity={0}>
        <Win w={500} h={210} title="IVANTI VPN" icon={FA.lock} accent={C.coral}>
          <Txt text="CVE-2024-21887" fill={C.coral} fontFamily={MONO} fontSize={20} y={-40} />
          <Txt text="1,700+ gateways" fill={C.ink} fontFamily={MONO} fontSize={19} y={-4} />
          <Txt text="CISA Directive 24-01" fill={C.amber} fontFamily={MONO} fontSize={16} y={32} />
        </Win>
      </Node>
      <Node y={230}>
        <Chip text={`${FA.bug}  environment variables, SOAP bodies, VPN appliances — all shells reading punctuation`} color={C.coral} size={19} />
      </Node>
    </Node>,
  );


  // ===================== shot 2: the seam / Shell Pipeline ================
  const w2 = createRef<Node>();
  const pipe2 = createRef<ShellPipeline>();
  const left2 = createRef<Node>();
  const note2 = createRef<Node>();

  stage().add(
    <Node ref={w2} opacity={0}>
      <ShellPipeline ref={pipe2} y={-286} />
      <Node ref={left2} x={-450} y={60} opacity={0}>
        <Snippet
          w={780}
          h={190}
          title="YOUR LANGUAGE HANDS OVER ONE STRING"
          accent={C.shell}
          lines={[
            { t: "os.system('ping -c 1 ' + host)", c: C.mintSoft },
            { t: "shell_exec(\"ping -c 1 $host\")", c: C.mintSoft },
            { t: "child_process.exec(`ping -c 1 ${host}`)", c: C.mintSoft },
          ]}
        />
      </Node>
      <Node ref={note2} x={450} y={60} opacity={0}>
        <Rect width={760} height={190} fill={C.panel} stroke={C.amber} lineWidth={2.5}>
          <Txt text="THE CONTRACTOR ANALOGY" fill={C.amber} fontFamily={MONO} fontSize={17} letterSpacing={2} y={-66} />
          <Txt text="one handwritten note" fill={C.ink} fontFamily={MONO} fontSize={24} y={-20} />
          <Txt text="→  punctuation read as new orders" fill={C.muted} fontFamily={MONO} fontSize={20} y={22} />
          <Txt text="→  extra workers hired" fill={C.coral} fontFamily={MONO} fontSize={20} y={58} />
        </Rect>
      </Node>
    </Node>,
  );


  // ===================== shot 3: echoed simple case =======================
  const w3 = createRef<Node>();
  const pipe3 = createRef<ShellPipeline>();
  const code3 = createRef<Node>();
  const split3 = [createRef<Node>(), createRef<Node>()];
  const out3 = createRef<Node>();
  const banner3 = createRef<Node>();
  const solved3 = createRef<Node>();

  stage().add(
    <Node ref={w3} opacity={0}>
      <ShellPipeline ref={pipe3} y={-300} />
      <Node ref={code3} x={0} y={-96} opacity={0}>
        <Snippet
          w={1180}
          h={104}
          title="stockreport.pl  381  29|whoami"
          accent={C.coral}
          lines={[{ t: "one template  +  one pipe  =  two processes", c: C.muted }]}
        />
      </Node>
      <Node ref={split3[0]} x={-360} y={60} opacity={0}>
        <Snippet w={620} h={96} accent={C.mint} lines={[{ t: "Process 1: stockreport.pl 381 29", c: C.mintSoft }]} />
      </Node>
      <Node ref={split3[1]} x={360} y={60} opacity={0}>
        <Snippet w={620} h={96} accent={C.coral} lines={[{ t: "Process 2: whoami", c: C.coral }]} />
      </Node>
      <Node ref={out3} x={360} y={196} opacity={0}>
        <Chip text="stdout  →  HTTP response" color={C.ink} size={20} />
      </Node>
      <Node ref={banner3} y={286} opacity={0}>
        <Rect width={1500} height={64} fill={C.panel} stroke={C.shell} lineWidth={2.5}>
          <Rect x={-744} width={12} height={64} fill={C.shell} />
          <Txt
            text="concatenated input + shell interpreter = your punctuation becomes new OS processes"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={21}
            width={1420}
            textAlign="center"
          />
        </Rect>
      </Node>
      <Node ref={solved3} y={360} opacity={0}>
        <Stamp text="ECHOED" color={C.coral} size={24} rotate={-6} />
      </Node>
    </Node>,
  );

  yield* shot(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      resetCamera();
      yield* w0().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.06);
      yield* stampIn(form0());
      yield* p.at(0.16);
      yield* all(stock0().opacity(1, 0.3, easeOutBack), stock0().scale(1.12, 0.25, easeOutBack));
      yield* stock0().scale(1, 0.2, easeOutCubic);
      yield* p.at(0.32);
      yield* req0().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.4);
      reqLine0().text("");
      yield* typeText(reqLine0(), "productId=381&storeId=29|whoami", 26);
      yield* p.at(0.62);
      stock0().fill(C.coral);
      yield* p.at(0.68);
      yield* echo0().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.74);
      echoTxt0().text("");
      yield* typeText(echoTxt0(), "peter-wiener", 26);
      yield* p.end();
    })(),
    w0(),
  );
  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      resetCamera();
      yield* w1().opacity(1, 0.45, easeOutCubic);
      yield* p.at(0.05);
      yield* axis1().end(1, 0.6, easeInOutCubic);
      yield* p.at(0.14);
      yield* all(years1[0]().opacity(1,0.3,easeOutCubic), cards1[0]().opacity(1,0.42,easeOutCubic), cards1[0]().position.y(-20,0.44,easeOutBack));
      yield* p.at(0.46);
      yield* all(years1[1]().opacity(1,0.3,easeOutCubic), cards1[1]().opacity(1,0.42,easeOutCubic), cards1[1]().position.y(-20,0.44,easeOutBack));
      yield* p.at(0.72);
      yield* all(big1().scale(1.14,0.3,easeOutBack), big1().fill(C.coral,0.3));
      yield* big1().scale(1,0.24,easeOutCubic);
      yield* p.end();
    })(),
    w1(),
  );
  yield* shot(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      resetCamera();
      yield* p.at(0.1);
      yield* all(years1[2]().opacity(1,0.3,easeOutCubic), cards1[2]().opacity(1,0.42,easeOutCubic), cards1[2]().position.y(-20,0.44,easeOutBack));
      yield* p.at(0.42);
      yield* all(stage().position([-210,10],0.8,easeInOutCubic), stage().scale(1.1,0.8,easeInOutCubic));
      yield* p.at(0.7);
      yield* all(stage().position([-520,30],0.75,easeInOutCubic), stage().scale(1.3,0.75,easeInOutCubic));
      yield* p.end();
    })(),
    w1(),
  );
  yield* shot(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      const pipe = pipe2();
      resetCamera();
      yield* w2().opacity(1,0.45,easeOutCubic);
      yield* p.at(0.05);
      yield* pipe.build(0.34);
      yield* p.at(0.6);
      yield* pipe.highlightMany([1,2], C.shell, 0.35);
      yield* left2().opacity(1,0.42,easeOutCubic);
      yield* p.end();
    })(),
    w2(),
  );
  yield* shot(
    "4",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["4"]);
      const pipe = pipe2();
      resetCamera();
      yield* p.at(0.08);
      yield* note2().opacity(1,0.42,easeOutCubic);
      yield* p.at(0.42);
      yield* pipe.highlight(2, C.coral, 0.4);
      yield* p.at(0.7);
      yield* all(stage().position([120,30],0.7,easeInOutCubic), stage().scale(1.18,0.7,easeInOutCubic));
      yield* p.end();
    })(),
    w2(),
  );
  yield* shot(
    "5",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["5"]);
      const pipe = pipe2();
      resetCamera();
      yield* w3().opacity(1,0.45,easeOutCubic);
      for (const b of pipe.boxes) b.opacity(0.45);
      yield* p.at(0.06);
      yield* pipe.highlightMany([1,2], C.coral, 0.35);
      yield* code3().opacity(1,0.42,easeOutCubic);
      yield* p.at(0.46);
      yield* all(split3[0]().opacity(1,0.36,easeOutCubic), split3[0]().position.y(60,0.4,easeOutBack));
      yield* p.at(0.7);
      yield* all(split3[1]().opacity(1,0.36,easeOutCubic), split3[1]().position.y(60,0.4,easeOutBack));
      yield* p.end();
    })(),
    w3(),
  );
  yield* shot(
    "6",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["6"]);
      resetCamera();
      yield* p.at(0.12);
      yield* out3().opacity(1,0.36,easeOutCubic);
      yield* p.at(0.38);
      yield* banner3().opacity(1,0.4,easeOutCubic);
      yield* p.at(0.64);
      yield* solved3().opacity(1,0.3,easeOutBack);
      yield* p.at(0.78);
      yield* all(stage().position([-40,30],0.7,easeInOutCubic), stage().scale(1.08,0.7,easeInOutCubic));
      yield* p.end();
    })(),
    w3(),
  );
});

function* stampIn(node: Node): ThreadGenerator {
  node.opacity(0);
  node.position.y(-186);
  yield* all(node.opacity(1, 0.4, easeOutCubic), node.position.y(-150, 0.45, easeOutBack));
}
