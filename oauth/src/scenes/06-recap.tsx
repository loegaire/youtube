// Scene 06 — Recap
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  C,
  CaptionRail,
  Chip,
  FA,
  MONO,
  OAuthDance,
  ShotRunner,
  Snippet,
  Stamp,
  pacer,
  typeText,
} from "../components";

const D: Record<string, number> = { "0": 24.133333333333333 };

const CAPS: Record<string, string> = {
  "0": "Hold The OAuth Dance in mind and every OAuth flaw lands on one broken handoff. Remember OAuth is a valet key for permission, not an identity card. Enforce Authorization Code with PKCE and session-bound state, match redirect URIs byte for byte with clean DNS, and verify issuer and audience on OpenID Connect tokens keyed to immutable subject IDs."
};

const BEATS: Record<string, string[]> = {

};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Recap" index="06" series="OAUTH EXPLAINED" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);
  const resetCamera = () => {
    stage().position([0, 0]);
    stage().scale(1);
    stage().rotation(0);
  };

  const world = createRef<Node>();
  const dance = createRef<OAuthDance>();
  const line = createRef<Node>();
  const lineTxt = createRef<Txt>();
  const stamp = createRef<Node>();
  const snippetPanel = createRef<Node>();
  const panelB = createRef<Node>();
  const panelC = createRef<Node>();

  stage().add(
    <Node ref={world} opacity={0}>
      <OAuthDance ref={dance} y={-300} />
      <Node ref={line} y={40} opacity={0}>
        <Rect width={1400} height={120} fill={C.panel} stroke={C.rule} lineWidth={2}>
          <Txt ref={lineTxt} text="" fill={C.ink} fontFamily={MONO} fontSize={22} width={1320} textAlign="center" />
        </Rect>
      </Node>
      <Node ref={snippetPanel} y={172} opacity={0}>
        <Snippet
          w={940}
          h={96}
          accent={C.flaw}
          lines={[
            { t: "retire implicit \u00b7 PKCE \u00b7 exact URI \u00b7 verify issuer", c: C.mintSoft },
            { t: "lock every handoff in the dance", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelB} x={0} y={-118} opacity={0}>
        <Snippet
          w={940}
          h={96}
          accent={C.mint}
          lines={[
            { t: "implicit retired  ·  PKCE  ·  exact redirect URI  ·  bound state", c: C.mintSoft },
            { t: "verify issuer and audience before trusting any claim", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelC} x={0} y={-214} opacity={0}>
        <Snippet
          w={940}
          h={88}
          accent={C.provider}
          lines={[
            { t: "state mismatch -> reject, log, never resume", c: C.mintSoft },
            { t: "the handoff is the unit of trust", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={stamp} y={230} opacity={0}>
        <Stamp text="BROKEN HANDOFF" color={C.flaw} size={26} rotate={-6} />
      </Node>
    </Node>,
  );

  const worldOn = function* (): ThreadGenerator {
    yield* world().opacity(1, 0.45, easeOutCubic);
  };

  const say = function* (text: string): ThreadGenerator {
    lineTxt().text(text);
    yield* line().opacity(1, 0.36, easeOutCubic);
  };

  yield* shot(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      resetCamera();
      yield* worldOn();
      yield* p.at(0.06);
      yield* dance().build(0.3);
      yield* p.at(0.3);
      yield* all(stage().position([0, -14], 0.5, easeInOutCubic), stage().scale(1.04, 0.5, easeInOutCubic));
      yield* p.at(0.38);
      yield* snippetPanel().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.58);
      yield* panelB().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.5);
      yield* dance().highlight(0, C.client, 0.35);
      yield* p.at(0.72);
      yield* panelC().opacity(1, 0.42, easeOutCubic);
      yield* say("OAuth delegates permission, never identity");
      yield* p.end();
    })(),
    world(),
  );

});
