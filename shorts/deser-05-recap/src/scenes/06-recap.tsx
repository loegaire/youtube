// Short re-stage (1080x1920, template v2): the recap segment authored FOR vertical
// instead of cropping the 1920-wide recap diagram. Type is set phone-first
// (headlines 60-72 px, detail 34 px on the 1080 canvas), one idea per beat.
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

const D: Record<string, number> = { "0": 39.1 };

const CAPS: Record<string, string> = {
  "0": "Hold the Serialization Loop in mind and every variant connects. Native PHP, Java, Ruby Marshal, and Python pickle blobs rebuild live objects, not passive text. Unsigned state invites field and type tampering, while magic hooks like __wakeup, __destruct, and readObject launch library gadget chains, even via phar paths. Keep state server-side, parse schema-checked JSON, and untrusted bytes never wake up as code.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "EVERY VARIANT\nCONNECTS", detail: "one serialization loop", color: C.mint, share: 0.16 },
  { head: "PHP · JAVA\nRUBY · PICKLE", detail: "blobs rebuild live objects, not text", color: C.ink, share: 0.21 },
  { head: "UNSIGNED STATE\nIS TAMPERABLE", detail: "fields and types, attacker-chosen", color: C.coral, share: 0.21 },
  { head: "MAGIC HOOKS\nFIRE ON LOAD", detail: "__wakeup · __destruct · readObject", color: C.amber, share: 0.23 },
  { head: "NEVER WAKE UP\nAS CODE", detail: "server-side state · schema-checked JSON", color: C.mint, share: 0.19 },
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
  // width-based wrapping: the shared rail hard-wraps at a fixed column count, which
  // turns long recap sentences into 5 lines. Let the Txt engine wrap to 880 px instead,
  // and shrink the type one step for the longest cue.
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
        <Txt text="RECAP" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
      // absolute marks: every beat owns a fixed slice of the span, so a slow fade
      // cannot push the later beats ahead of the narration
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
