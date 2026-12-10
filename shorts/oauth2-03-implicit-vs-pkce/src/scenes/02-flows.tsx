// Short 3 — implicit flow versus Authorization Code + PKCE
// Shorts TEMPLATE v2 — authored for 1080x1920 at final size (S = 1.0).
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  C,
  CaptionRail,
  DanceVertical,
  FlowArrow,
  MONO,
  QuizOptV,
  QuizPanelV,
  RingV,
  ShortHeader,
  ShotRunner,
  Stamp,
  VCard,
  pacer,
} from "../components";

const D: Record<string, number> = { "0": 41.6 };
const CAPS: Record<string, string> = {
  "0": "OAuth delivers tokens through two main flows. Older single-page apps used the implicit flow, response underscore type equals token, dropping the live access token right into the browser URL fragment after the hash symbol, where JavaScript reads it alongside scripts and redirects. Modern apps use Authorization Code with PKCE, Proof Key for Code Exchange. Picture a coat-check ticket paired with a secret PIN. Up front, the client creates a random code verifier and sends only its SHA two-fifty-six hash. The browser carries back just a one-time code, and the server trades that code plus the raw verifier over a private back channel, rendering a stolen ticket useless alone.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const world = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"IMPLICIT vs PKCE"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  stage().add(
    <Node ref={world} opacity={0}>
      <VCard y={-570} w={960} h={210} title="IMPLICIT FLOW (retired)" tone={C.flaw} lines={[{ t: "GET /auth?response_type=token" }, { t: "#access_token=\u2026 in the URL", c: C.flaw }]} fs={30} titleFs={28}  />
      <FlowArrow y={-395} />
      <VCard y={-215} w={960} h={260} title="CODE + PKCE (now)" tone={C.mint} lines={[{ t: "code_challenge = S256(verifier)" }, { t: "callback: a one-time code" }, { t: "back channel: code + verifier", c: C.mintSoft }]} fs={30} titleFs={28}  />
      <VCard y={150} w={960} h={160} title="COAT-CHECK TICKET" tone={C.amber} lines={[{ t: "a stolen ticket is useless alone" }]} fs={30} titleFs={28}  />
      <Stamp y={430} text="TICKET + PIN" color={C.mint} size={40} rotate={-3} />
    </Node>,
  );

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      // a JSX opacity=0 world renders an empty stage: fade the world itself
      yield* world().opacity(1, 0.4, easeOutCubic);
      const k = world().children() as Node[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.18);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.3);
      yield* k[2].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.62);
      yield* k[3].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.84);
      yield* k[4].opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    world(),
  );
});
