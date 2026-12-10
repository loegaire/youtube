// Short 5 — the fix: lock every handoff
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

const D: Record<string, number> = { "0": 48.3667 };
const CAPS: Record<string, string> = {
  "0": "Fixing OAuth means locking every handoff in The OAuth Dance. Retire the implicit flow and enforce Authorization Code with SHA two-fifty-six PKCE plus a cryptographic state token bound to the user's session on both login and profile linking, alongside Referrer-Policy no-referrer on callbacks. Match redirect URIs byte for byte against a static allowlist with zero wildcards, no path-prefix rules, and clean DNS hygiene, while blocking internal IPs on provider URL fetches. Finally, never treat OAuth alone as authentication: verify OpenID Connect signed ID tokens for exact issuer and audience claims, key accounts on immutable issuer-plus-subject pairs instead of email, and require password re-authentication before linking accounts.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const world = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"LOCKING THE DANCE"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  stage().add(
    <Node ref={world} opacity={0}>
      <QuizOptV n="1" y={-480} opacity={0} text="Authorization Code + PKCE (S256); implicit retired" />
      <QuizOptV n="2" y={-320} opacity={0} text="Session-bound state on login AND profile linking" />
      <QuizOptV n="3" y={-160} opacity={0} text="Exact byte-for-byte redirect_uri allowlist" />
      <QuizOptV n="4" y={0} opacity={0} text="Verify iss + aud; key accounts on (iss, sub)" />
      <VCard y={300} w={960} h={200} title="IDENTITY" tone={C.mint} lines={[{ t: "OIDC signed ID token, never OAuth alone" }, { t: "key accounts on (iss, sub)", c: C.mintSoft }]} fs={30} titleFs={28} opacity={0} />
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
      for (let i = 0; i < 4; i++) {
        yield* k[i].opacity(1, 0.26, easeOutCubic);
        yield* waitFor(0.1);
      }
      yield* p.at(0.34);
      (k[0] as QuizOptV).highlight(true);
      yield* p.at(0.46);
      (k[1] as QuizOptV).highlight(true);
      yield* p.at(0.58);
      (k[2] as QuizOptV).highlight(true);
      yield* p.at(0.7);
      (k[3] as QuizOptV).highlight(true);
      yield* p.at(0.84);
      yield* k[4].opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    world(),
  );
});
