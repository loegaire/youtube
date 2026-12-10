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

const D: Record<string, number> = { "0": 90.167 };

const CAPS: Record<string, string> = {
  "0": "Safe detection avoids crashing anything. On the client, inject a unique canary like ppCanary via query and hash strings, then test an empty object in Console: in returns true while Object.hasOwn returns false, proving inheritance, a check automated by Burp's DOM Invader. On the server, polluted keys rarely reflect directly. Use PortSwigger's three non-destructive Express probes: set json spaces to ten and check the raw response for wide indentation, set status to 555 in the four hundred to five hundred ninety-nine range and send malformed JSON to see status 555 return, or test a UTF-7 charset override. Before filing a report, run four verification checks. One, probe strictly with unique canary names or reversible framework settings, never touching built-ins like toString. Two, test both __proto__ and constructor.prototype across URL strings, hashes, and JSON bodies. Three, confirm true inheritance with Object.hasOwn on the client or a paired toggle on the server. Four, restore any changed server setting like json spaces right away, and identify a concrete gadget before claiming critical impact.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "INJECT A CANARY", detail: "?__proto__[ppCanary]=1   \u00b7   #__proto__[ppCanary]=1", color: C.amber, share: 0.14 },
  { head: "in  ->  true\nhasOwn  ->  false", detail: "inheritance proven, nothing crashed", color: C.mint, share: 0.14 },
  { head: "DOM INVADER\nAUTOMATES IT", detail: "Burp walks the same check", color: C.mint, share: 0.12 },
  { head: "SERVER PROBES\njson spaces = 10", detail: "wide indentation in the raw response", color: C.amber, share: 0.16 },
  { head: "status = 555", detail: "malformed JSON, 555 comes back", color: C.amber, share: 0.12 },
  { head: "FOUR REPORT\nCHECKS", detail: "canaries \u00b7 both keys \u00b7 inheritance \u00b7 revert", color: C.ink, share: 0.18 },
  { head: "NO GADGET\nNO CRITICAL", detail: "pollution alone is not the impact", color: C.coral, share: 0.14 },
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
        <Txt text="SAFE DETECTION" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
