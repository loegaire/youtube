// Short 2 — the hotel valet key analogy + the dance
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

const D: Record<string, number> = { "0": 27.2 };
const CAPS: Record<string, string> = {
  "0": "To see why, start with what OAuth two point zero, RFC sixty-seven forty-nine, actually delegates: authorization, never authentication. Think of OAuth as a hotel valet key. Instead of handing a calendar site your email password, you walk The OAuth Dance: click the client app, bounce to the OAuth provider, approve scoped consent, issue a limited access token, and let the client use that token to read only approved data.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const world = createRef<Node>();
  const dance = createRef<DanceVertical>();
  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"THE VALET KEY"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  stage().add(
    <Node ref={world} opacity={0}>
      <VCard y={-660} w={960} h={168} title="HOTEL VALET KEY" tone={C.valet} lines={[{ t: "hand over a valet key," }, { t: "never your house keys", c: C.mintSoft }]} fs={32} titleFs={28}  />
      <DanceVertical ref={dance} y={100} />
    </Node>,
  );

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      // a JSX opacity=0 world renders an empty stage: fade the world itself
      yield* world().opacity(1, 0.4, easeOutCubic);
      const k = world().children() as Node[];
      yield* p.at(0.05);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.22);
      yield* dance().build(0.34);
      yield* p.at(0.52);
      dance().highlight(1, C.client);
      yield* p.at(0.6);
      dance().highlight(2, C.provider);
      yield* p.at(0.68);
      dance().highlight(3, C.mint);
      yield* p.at(0.76);
      dance().highlight(4, C.token);
      yield* p.at(0.86);
      dance().highlight(5, C.valet);
      yield* p.end();
    })(),
    world(),
  );
});
