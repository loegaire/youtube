// Scene 05 — The fix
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
  QuizCard,
  QuizOption,
  ShotRunner,
  Snippet,
  Stamp,
  TimerRing,
  VerdictBadge,
  pacer,
  typeText,
} from "../components";

const D: Record<string, number> = { "0": 48.36666666666667, "1": 29.0 };

const CAPS: Record<string, string> = {
  "0": "Fixing OAuth means locking every handoff in The OAuth Dance. Retire the implicit flow and enforce Authorization Code with SHA two-fifty-six PKCE plus a cryptographic state token bound to the user's session on both login and profile linking, alongside Referrer-Policy no-referrer on callbacks. Match redirect URIs byte for byte against a static allowlist with zero wildcards, no path-prefix rules, and clean DNS hygiene, while blocking internal IPs on provider URL fetches. Finally, never treat OAuth alone as authentication: verify OpenID Connect signed ID tokens for exact issuer and audience claims, key accounts on immutable issuer-plus-subject pairs instead of email, and require password re-authentication before linking accounts.",
  "1": "Final check. A team enforces Code with PKCE, exact redirect URI matching, session-bound state, and strict issuer and audience checks, then looks up local users by idToken dot email from a multi-tenant provider with unverified emails. Is login safe? Take six seconds. Option two wins: signatures prove the provider issued the claim, not inbox ownership. Key users on issuer plus subject."
};

const BEATS: Record<string, string[]> = {

};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="The fix" index="05" series="OAUTH EXPLAINED" />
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
  const quizWorld = createRef<Node>();
  const quizCard = createRef<Node>();
  const opts = createRef<Node>();
  const ring = createRef<TimerRing>();
  const verdict = createRef<Node>();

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
            { t: "redirect_uri !== EXACT || state !== session.state", c: C.mintSoft },
            { t: "reject; never match by prefix", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelB} x={0} y={-118} opacity={0}>
        <Snippet
          w={940}
          h={96}
          accent={C.mint}
          lines={[
            { t: "authorize?response_type=code&code_challenge=S256(...)&state=...", c: C.mintSoft },
            { t: "verifier stays on the server; the ticket alone is useless", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelC} x={0} y={-214} opacity={0}>
        <Snippet
          w={940}
          h={88}
          accent={C.provider}
          lines={[
            { t: "verify issuer and audience on every token", c: C.mintSoft },
            { t: "local user keyed on immutable subject, not email", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={stamp} y={230} opacity={0}>
        <Stamp text="BROKEN HANDOFF" color={C.flaw} size={26} rotate={-6} />
      </Node>
    </Node>,
  );

  // QUIZ 2 — auditing a patched Code + PKCE login (identity keyed on email).
  stage().add(
    <Node ref={quizWorld} opacity={0}>
      <Node ref={quizCard} y={-372} opacity={0}>
        <QuizCard
          n="2"
          w={1620}
          question="The team adds Code + PKCE, exact redirect_uri, session-bound state, and checks iss and aud. Then user = db.findByEmail(idToken.email), on a multi-tenant provider whose email is editable and unverified. Is login safe?"
        />
      </Node>
      <Node ref={opts} x={-190} y={-166}>
        <QuizOption n="1" w={1300} fs={26} y={0} opacity={0} text="Yes: PKCE, state, exact redirect_uri, iss and aud close every OAuth flaw" />
        <QuizOption n="2" w={1300} fs={26} y={140} opacity={0} text="No: keying on unverified email instead of (iss, sub) still lets an attacker claim the victim's email" />
        <QuizOption n="3" w={1300} fs={26} y={288} opacity={0} text="Yes: a signed JWT automatically guarantees ownership of the email inside it" />
      </Node>
      <TimerRing ref={ring} x={700} y={-30} opacity={0} seconds={6} />
      <Node ref={verdict} x={700} y={232} opacity={0}>
        <VerdictBadge text="OPTION 2" sub="key on (iss, sub)" color={C.safe} w={470} />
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
      yield* p.at(0.5);
      yield* dance().highlight(0, C.client, 0.35);
      yield* p.at(0.6);
      yield* all(stage().position([-18, 12], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.at(0.72);
      yield* say("OAuth delegates permission, never identity");
      yield* p.at(0.86);
      yield* all(stage().position([14, 20], 0.5, easeInOutCubic), stage().scale(1.08, 0.5, easeInOutCubic));
      yield* p.end();
    })(),
    world(),
  );

  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      const optNodes = opts().children() as QuizOption[];
      resetCamera();
      yield* p.at(0.04);
      yield* quizWorld().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.12);
      yield* quizCard().opacity(1, 0.32, easeOutCubic);
      // options land around "Is login safe?"
      yield* p.at(0.28);
      for (const o of optNodes) {
        yield* o.opacity(1, 0.22, easeOutCubic);
        yield* waitFor(0.08);
      }
      // "Take six seconds" -> a 6 s radial countdown
      yield* p.at(0.6526);
      yield* all(ring().opacity(1, 0.3, easeOutCubic), ring().run(6));
      // verdict lands as the ring empties; the audio already named option 2
      yield* p.at(0.86);
      optNodes[0].highlight(false);
      optNodes[2].highlight(false);
      optNodes[1].highlight(true);
      yield* all(
        verdict().opacity(1, 0.35, easeOutCubic),
        verdict().scale(1.06, 0.25, easeOutCubic),
      );
      yield* verdict().scale(1, 0.2, easeOutCubic);
      yield* p.end();
    })(),
    quizWorld(),
  );

});
