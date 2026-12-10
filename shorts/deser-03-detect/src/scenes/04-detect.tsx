// Short re-stage (1080x1920, template v2): authored FOR vertical from the master
// segment, not cropped from it. Phone-first type: 62 px headlines on the 1080 canvas.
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

const D: Record<string, number> = { "0": 89.6 };

const CAPS: Record<string, string> = {
  "0": "To spot serialized data in traffic, look beneath URL and Base64 layers for format prefixes. PHP blobs start with a:2: for arrays, Base64 YToy, or O: for objects, Base64 Tz. Java streams start with hex ac ed 00 05, or rO0AB in Base64, and H4sIA when gzipped. Ruby Marshal starts with BAh, and Python pickle with gASV. Before reporting, run four verification checks. One, peel URL, Base64, and gzip layers and check whether a signature guards the blob. Two, confirm active deserialization by pairing a broken byte that triggers an error against a repaired valid blob. Three, identify exact framework and library versions before testing gadget chains. Four, prove execution safely with a DNS lookup or time delay, never destructive actions.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "LOOK BENEATH\nTHE LAYERS", detail: "URL \u00b7 Base64 \u00b7 gzip, then the prefix", color: C.ink, share: 0.16 },
  { head: "PHP", detail: "a:2:  \u00b7  YToy  \u00b7  O:  Tz", color: C.amber, share: 0.18 },
  { head: "JAVA", detail: "ac ed 00 05  \u00b7  rO0AB  \u00b7  H4sIA", color: C.coral, share: 0.18 },
  { head: "RUBY  \u00b7  PYTHON", detail: "BAh  \u00b7  gASV", color: C.mint, share: 0.14 },
  { head: "FOUR CHECKS\nBEFORE REPORTING", detail: "layers \u00b7 signature \u00b7 versions \u00b7 proof", color: C.ink, share: 0.18 },
  { head: "PROVE IT SAFELY", detail: "DNS lookup or time delay, never destruction", color: C.mint, share: 0.16 },
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  // ---- template v2 caption rail (1080-wide phone frame) ----
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(210).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(860).textWrap(true).fontSize(32).lineHeight(40);
  cap.y(760);
  // width-based wrapping (the shared rail hard-wraps by column count -> 5 lines),
  // one type step down for the longest cue so every cue stays inside 3 lines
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
        <Txt text="DETECTION" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
      // absolute marks: every beat owns a fixed slice of the span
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
