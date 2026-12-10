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

const D: Record<string, number> = { "0": 96.77 };

const CAPS: Record<string, string> = {
  "0": "The real fix is simple: never deserialize untrusted input with native object serializers. Keep session state server-side in Redis or a database behind a random opaque cookie ID. When structured data crosses a trust boundary, parse data-only formats like JSON or Protocol Buffers with strict schema checks. What about HMAC or digital signatures? Treat signing as a mitigation, not a root fix. It must run strictly before one byte enters the deserializer, and it fails instantly if signing keys leak or internal services skip verification. On legacy systems, pair pre-checks with strict class allowlists. Second check. A developer unpacks a cookie with Java's readObject, and verifies its HMAC signature on the very next line, throwing a security exception on any mismatch. Does that stop gadget chains? Take six seconds. The answer is option 2. Gadget chains fire inside readObject while bytes are still unpacking.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "NEVER DESERIALIZE\nUNTRUSTED INPUT", detail: "native object serializers are the hole", color: C.coral, share: 0.16 },
  { head: "STATE GOES\nSERVER-SIDE", detail: "Redis or DB + random opaque cookie id", color: C.mint, share: 0.16 },
  { head: "DATA-ONLY FORMATS", detail: "JSON \u00b7 Protocol Buffers \u00b7 strict schema", color: C.mint, share: 0.16 },
  { head: "SIGNING IS\nMITIGATION ONLY", detail: "not a root fix", color: C.amber, share: 0.16 },
  { head: "SIGN BEFORE\nYOU PARSE", detail: "strictly before one byte hits the deserializer", color: C.amber, share: 0.16 },
  { head: "ALLOWLISTS\nON LEGACY", detail: "gadget chains fire inside readObject", color: C.coral, share: 0.2 },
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
        <Txt text="THE FIX" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
