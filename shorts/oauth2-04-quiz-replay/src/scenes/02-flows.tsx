// Short 4 — quiz 1: cross-client token replay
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

const D: Record<string, number> = { "0": 22.8 };
const CAPS: Record<string, string> = {
  "0": "Quick check. A backend takes only the browser's access token, queries the provider's userinfo A.P.I. directly, and logs in the returned email without checking which client ID the token was minted for. How can an attacker still hijack accounts? Take six seconds. Option two wins, the Grammarly flaw: collect a real victim token on an attacker app and replay it.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const world = createRef<Node>();
  const ring = createRef<RingV>();
  const verdict = createRef<Node>();
  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"QUIZ \u00b7 CROSS-APP REPLAY"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  stage().add(
    <Node ref={world} opacity={0}>
      <QuizPanelV y={-600} n="1" question="A backend sends only the browser's access_token, asks the provider's /userinfo itself, and logs in that email without checking which client_id minted the token. How can an attacker still hijack an account?" />
      <QuizOptV n="1" y={-250} opacity={0} text="Impossible: the email now comes straight from the provider over TLS" />
      <QuizOptV n="2" y={-110} opacity={0} text="Register an attacker app, get the victim to authorize it, then replay that valid token" />
      <QuizOptV n="3" y={80} opacity={0} text="Forge a random string as the token so /userinfo falls back to admin" />
      <RingV ref={ring} y={400} opacity={0} seconds={6} />
      <Node ref={verdict} y={400} opacity={0}>
        <Rect width={620} height={150} fill={C.panel} stroke={C.safe} lineWidth={6}>
          <Txt text="OPTION 2" fill={C.safe} fontFamily={MONO} fontSize={62} fontWeight={800} letterSpacing={4} y={-14} />
          <Txt text="replay a victim token" fill={C.ink} fontFamily={MONO} fontSize={30} y={40} />
        </Rect>
      </Node>
    </Node>,
  );

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      // a JSX opacity=0 world renders an empty stage: fade the world itself
      yield* world().opacity(1, 0.4, easeOutCubic);
      const k = world().children() as Node[];
      const opts = [k[1], k[2], k[3]] as QuizOptV[];
      yield* p.at(0.04);
      yield* k[0].opacity(1, 0.34, easeOutCubic);
      yield* p.at(0.18);
      for (const o of opts) {
        yield* o.opacity(1, 0.22, easeOutCubic);
        yield* waitFor(0.08);
      }
      yield* p.at(0.62);
      yield* ring().opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.6687);
      yield* ring().run(6);
      yield* p.at(0.93);
      opts[0].highlight(false);
      opts[2].highlight(false);
      opts[1].highlight(true);
      yield* all(
        ring().opacity(0, 0.2, easeOutCubic),
        verdict().opacity(1, 0.35, easeOutBack),
        verdict().scale(1.06, 0.24, easeOutCubic),
      );
      yield* verdict().scale(1, 0.18, easeOutCubic);
      yield* p.end();
    })(),
    world(),
  );
});
