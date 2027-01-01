// Short 1 — cold open: swap the email, keep the token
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

const D: Record<string, number> = { "0": 30.1667 };
const CAPS: Record<string, string> = {
  "0": "Watch what happens after clicking Log in with social media on this blog. Sign in legitimately as wiener and pause the browser's POST slash authenticate request in a proxy. The JSON holds your email, username, and valid OAuth token. Leave that token untouched, change only email to carlos at carlos-montoya dot net, and forward it. Carlos's account opens immediately. No stolen password, just an app confusing permission with identity.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const world = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"IMPLICIT FLOW -> ATO"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  stage().add(
    <Node ref={world} opacity={0}>
      <VCard y={-560} w={960} h={236} title="POST /authenticate" tone={C.mintSoft} lines={[{ t: "{ \"email\": \"wiener@\u2026\",", c: C.data }, { t: "  \"token\": \"<wiener's valid token>\" }", c: C.data }]} fs={30} titleFs={28}  />
      <VCard y={-250} w={960} h={170} title="CHANGE ONLY THE EMAIL" tone={C.flaw} lines={[{ t: "\"carlos@carlos-montoya.net\"", c: C.flaw }]} fs={32} titleFs={28}  />
      <FlowArrow y={-105} />
      <VCard y={96} w={960} h={210} title="RESPONSE" tone={C.flaw} lines={[{ t: "302  Set-Cookie: session=carlos", c: C.flaw }, { t: "LAB SOLVED", c: C.safe }]} fs={32} titleFs={28}  />
      <Stamp y={402} text="NO PASSWORD USED" color={C.flaw} size={36} rotate={-4} />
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
      yield* p.at(0.24);
      yield* k[1].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.36);
      yield* k[2].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.46);
      yield* k[3].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.8);
      yield* k[4].opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    world(),
  );
});
