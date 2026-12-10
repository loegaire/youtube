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

const D: Record<string, number> = { "0": 152.9 };

const CAPS: Record<string, string> = {
  "0": "Here is an online shop with a Check Stock button. Pick London, click check, and the page answers sixty-eight units. Now intercept that request, append a | and whoami to the store ID, and send it again. Instead of stock counts, the page prints the server's Linux account name. That bug is OS command injection. Passing untrusted input to a shell has caused massive outages and enterprise breaches: Shellshock in 2014, SOAP command injection on port 7547 knocking 900,000 routers offline in 2016, and CVE-2024-21887 in Ivanti Connect Secure compromising 1,700+ VPN gateways.",
};

type Beat = { head: string; detail: string; color: string; share: number };

const BEATS: Beat[] = [
  { head: "AN ORDINARY\nSTOCK CHECK", detail: "68 units, trust nothing yet", color: C.ink, share: 0.14 },
  { head: "APPEND  | whoami", detail: "storeId=29|whoami", color: C.coral, share: 0.16 },
  { head: "THE PAGE PRINTS\npeter-wiener", detail: "no stock count, an OS account", color: C.coral, share: 0.16 },
  { head: "THAT IS OS\nCOMMAND INJECTION", detail: "punctuation became a process", color: C.ink, share: 0.16 },
  { head: "2014 SHELLSHOCK", detail: "CVE-2014-6271 \u00b7 env vars to commands", color: C.amber, share: 0.19 },
  { head: "900,000 ROUTERS\n2016", detail: "port 7547 SOAP NTP injection", color: C.amber, share: 0.19 },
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
    railTxt.text(text.replace(/\\s+/g, " ").trim());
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
        <Txt text="STOCK CHECK -> SHELL" fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} />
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
