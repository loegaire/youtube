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

const D: Record<string, number> = { "0": 152.5 };

const CAPS: Record<string, string> = {
  "0": "Let's walk through PortSwigger's Modifying serialized objects lab, the first of ten in this track. Sign in as wiener with password peter and send GET /my-account to Burp Repeater. URL-decode and Base64-decode the session cookie to read PHP's text format. Capital O, colon, four, colon, User marks an object of the four-letter User class with two fields. What if admin checks a secret token instead of a boolean flag? PortSwigger's Modifying serialized data types lab shows why types matter too. Change username to administrator and update its byte counter from s:6 to s:13. Then replace the string token with integer i:0. Under PHP's loose double-equals check, PHP 7 coerces non-numeric strings to zero so zero matches the secret. Even without login bypasses, normal features become dangerous when they trust deserialized fields. In PortSwigger's third lab, clicking delete account cleans up the profile picture by deleting the path stored in avatar_link inside the serialized cookie. Point that attribute at another file on disk, fix the byte count, trigger delete account, and the server's own cleanup code deletes your target file. Quick check. You change wiener to administrator inside this PHP cookie, re-encode it, and send it back, yet the server rejects your session. What broke? Take six seconds. The answer is option 2. PHP's serializer reads by byte count, not quotes. Leaving s:6 reads six letters, admini, hits the seventh letter instead of a quote, and aborts.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "THE MODIFYING\nSERIALIZED OBJECTS LAB", detail: "sign in as wiener \u00b7 GET /my-account", color: C.ink, share: 0.14 },
  { head: "PEEL THE COOKIE", detail: "URL-decode, then Base64-decode", color: C.mint, share: 0.14 },
  { head: "PHP TEXT FORMAT", detail: "O:4:\"User\":2:{ ... }", color: C.amber, share: 0.14 },
  { head: "TYPES MATTER", detail: "s:6 \u2192 s:13   \u00b7   token i:0", color: C.coral, share: 0.14 },
  { head: "LOOSE ==  COERCES", detail: "PHP 7 reads \"abc\" as zero", color: C.coral, share: 0.14 },
  { head: "FIELD TRUST\nDELETES FILES", detail: "avatar_link points at your target", color: C.coral, share: 0.15 },
  { head: "WHY YOUR EDIT\nWAS REJECTED", detail: "byte count, not quotes: s:6 reads admini", color: C.ink, share: 0.15 },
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
        <Txt text="THE PICKLE LAB" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
