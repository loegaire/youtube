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

const D: Record<string, number> = { "0": 155.47 };

const CAPS: Record<string, string> = {
  "0": "Here is an ordinary customer account page. No admin links, no secret URLs. Open browser storage, grab the session cookie, and Base64-decode it. Inside sits plain text reading User, username wiener, admin zero. Flip that single zero to a one, re-encode the cookie, and refresh. The full administrator panel opens immediately. No password cracked, no database injected. That bug is insecure deserialization. This flaw goes far beyond privilege flags, straight to unauthenticated remote code execution. In January 2015 Chris Frohoff and Gabriel Lawrence showed that standard Java libraries like Apache Commons Collections could be chained during deserialization to run server commands, sparking takeovers across WebLogic, WebSphere, JBoss, and Jenkins. In February 2023, CVE-2023-0669 in Fortra GoAnywhere MFT hit over 130 organizations, exposing health data for roughly one million patients. To see why, separate how programs live in memory from how networks move data. In RAM an object is like assembled furniture: fields, types, and class methods wired across pointers. You cannot ship live memory pointers inside an HTTP cookie. Serialization unbolts that object into a flat blob of bytes or text. Deserialization reverses the trip, rebuilding a live object wired to its class methods and lifecycle hooks. Developers often serialize user state into cookies so the server does not have to store sessions itself. PHP's serialize writes readable text, Java's ObjectInputStream and Ruby's Marshal write compact binary streams, and Python's pickle writes stack instructions for a tiny virtual machine. Insecure deserialization begins the moment a server feeds a user-controlled blob back into any of those native deserializers.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "AN ORDINARY\nACCOUNT PAGE", detail: "no admin links, no secret URLs", color: C.ink, share: 0.11 },
  { head: "PEEL THE COOKIE", detail: "Base64 \u2192  User: wiener, admin: 0", color: C.mint, share: 0.12 },
  { head: "FLIP THE ZERO", detail: "re-encode, refresh", color: C.coral, share: 0.11 },
  { head: "ADMIN PANEL OPENS", detail: "no password cracked, no SQL injected", color: C.coral, share: 0.12 },
  { head: "THAT IS INSECURE\nDESERIALIZATION", detail: "the bug, named", color: C.ink, share: 0.13 },
  { head: "IT REACHES\nREMOTE CODE", detail: "Java gadget chains \u00b7 2015", color: C.amber, share: 0.13 },
  { head: "130 ORGS \u00b7 1M\nPATIENTS", detail: "GoAnywhere MFT \u00b7 CVE-2023-0669", color: C.coral, share: 0.13 },
  { head: "NATIVE DESERIALIZERS\nTRUST THE BLOB", detail: "PHP \u00b7 Java \u00b7 Ruby \u00b7 pickle", color: C.ink, share: 0.15 },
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
        <Txt text="INSECURE DESERIALIZATION" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
