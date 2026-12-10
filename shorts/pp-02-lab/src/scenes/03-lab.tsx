// Short re-stage (1080x1920, template v2): authored FOR vertical from this
// project's own narration, not cropped from the 1920 master scene.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { C, CaptionRail, MONO, ShotRunner } from "../components";

const D: Record<string, number> = { "0": 123.4 };

const CAPS: Record<string, string> = {
  "0": "Let's run PortSwigger's Client-side prototype pollution via browser APIs lab. Step one: test the query string by appending question-mark __proto__[foo]=bar, then check Object.prototype.foo in DevTools Console. It returns bar, confirming a pollution source. Step two: read the page scripts for gadgets. A script defines config and tries to lock transport_url using Object.defineProperty with configurable false and writable false, then appends a script tag if transport_url is set. Here is the trap: Object.defineProperty takes a descriptor object as its third argument. Because the developer omitted an explicit value key on that descriptor, the browser looks up value along The Lookup Chain on Object.prototype. Notice the critical operational difference when you move to PortSwigger's five server-side labs. In a browser, prototype pollution lives inside one visitor's tab and vanishes the moment the page reloads. In Node.js, one long-lived server process handles thousands of users inside the same JavaScript heap. Pollute Object.prototype once, and that injected property stays live in memory for every user and every route until the process restarts.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "TEST THE QUERY\nSTRING", detail: "?__proto__[foo]=bar", color: C.amber, share: 0.13 },
  { head: "CONSOLE SAYS\nbar", detail: "Object.prototype.foo  ->  bar", color: C.mint, share: 0.13 },
  { head: "THE GADGET LOCKS\ntransport_url", detail: "defineProperty, writable false", color: C.ink, share: 0.13 },
  { head: "NO explicit\nvalue KEY", detail: "so the browser reads it off the chain", color: C.coral, share: 0.15 },
  { head: "LOAD value=\ndata:,alert(1)//", detail: "the script tag fires  \u00b7  lab solved", color: C.coral, share: 0.15 },
  { head: "BROWSER: ONE TAB\nDIES ON RELOAD", detail: "blast radius: that visitor", color: C.mint, share: 0.15 },
  { head: "NODE: ONE HEAP\nTHOUSANDS OF USERS", detail: "live until the process restarts", color: C.coral, share: 0.16 },
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(210).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(860).textWrap(true).fontSize(32).lineHeight(40);
  cap.y(760);
  cap.set = (text: string) => {
    const n = text.trim().length;
    railTxt.fontSize(n > 84 ? 30 : 34);
    railTxt.lineHeight(n > 84 ? 38 : 42);
    railTxt.text(text.replace(/\s+/g, " ").trim());
  };

  const head = createRef<Txt>();
  const detail = createRef<Txt>();
  const rule = createRef<Rect>();
  const index = createRef<Txt>();
  const card = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node y={-820}>
        <Txt text="THE CLIENT LAB" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
      </Node>
      <Node ref={card} y={-200} opacity={0}>
        <Txt
          ref={head}
          y={-90}
          width={900}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={62}
          lineHeight={74}
          fontWeight={800}
          textAlign="center"
        />
        <Rect ref={rule} y={96} width={260} height={8} fill={C.mint} />
        <Txt
          ref={detail}
          y={186}
          width={880}
          fill={C.muted}
          fontFamily={MONO}
          fontSize={34}
          lineHeight={44}
          textAlign="center"
        />
      </Node>
      <Node y={-560}>
        <Txt ref={index} text="" fill={C.dim} fontFamily={MONO} fontSize={28} letterSpacing={4} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const budget = D["0"] - 1.0;
      const T = () => clock() - 0.3;
      const marks: number[] = [];
      let acc = 0;
      for (const b of BEATS) {
        marks.push(acc * budget);
        acc += b.share;
      }

      for (let i = 0; i < BEATS.length; i++) {
        yield* waitFor(Math.max(0, marks[i] - T()));
        const beat = BEATS[i];
        head().text(beat.head);
        head().fill(beat.color);
        detail().text(beat.detail);
        rule().fill(beat.color);
        index().text(`${String(i + 1).padStart(2, "0")} / 0${BEATS.length}`);
        yield* card().opacity(1, 0.26, easeOutCubic);
        const next = i + 1 < marks.length ? marks[i + 1] : budget;
        yield* waitFor(Math.max(0.12, next - 0.14 - T()));
        if (i + 1 < BEATS.length) yield* card().opacity(0, 0.2, easeOutCubic);
      }

      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    card(),
  );
});
