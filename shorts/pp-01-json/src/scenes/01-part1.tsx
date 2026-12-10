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

const D: Record<string, number> = { "0": 144.733 };

const CAPS: Record<string, string> = {
  "0": "Here is an ordinary account settings form that saves your delivery address. Intercept the JSON update, tack on one extra nested key named __proto__ containing isAdmin true, and send it. Refresh the page, and the administrator panel unlocks immediately, even though your database record never changed. You did not edit your user row. You rewrote JavaScript's shared defaults. That bug is prototype pollution. Prototype pollution became a headline vulnerability class in May two thousand eighteen, when Olivier Arteau's NorthSec paper demonstrated runtime prototype attacks across Node.js packages, uncovering Lodash flaws CVE-2018-3721 and CVE-2019-10744. In two thousand nineteen, CVE-2019-7609, found by Michal Bentkowski in Elastic Kibana's Timelion visualizer before versions 5.6.15 and 6.6.0, turned one prototype-pollution request into remote code execution across enterprise analytics clusters.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "AN ORDINARY\nSETTINGS FORM", detail: "saves your delivery address", color: C.ink, share: 0.12 },
  { head: "TACK ON\n__proto__", detail: "{ \"isAdmin\": true }", color: C.coral, share: 0.13 },
  { head: "THE ADMIN PANEL\nOPENS", detail: "your database row never changed", color: C.coral, share: 0.13 },
  { head: "YOU REWROTE\nSHARED DEFAULTS", detail: "not your user row", color: C.ink, share: 0.12 },
  { head: "2018 \u00b7 ARTEAU\nNORTHSEC", detail: "runtime prototype attacks, Node packages", color: C.amber, share: 0.16 },
  { head: "LODASH\nCVE-2019-10744", detail: "defaultsDeep merged attacker keys", color: C.amber, share: 0.16 },
  { head: "2019 \u00b7 KIBANA\nCVE-2019-7609", detail: "one request  \u2192  code execution", color: C.coral, share: 0.18 },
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
        <Txt text="INSECURE JSON UPDATE" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
