// Scene 02 — Implicit vs Code + PKCE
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

const D: Record<string, number> = { "0": 41.6, "1": 51.8, "2": 22.8 };

const CAPS: Record<string, string> = {
  "0": "OAuth delivers tokens through two main flows. Older single-page apps used the implicit flow, response underscore type equals token, dropping the live access token right into the browser URL fragment after the hash symbol, where JavaScript reads it alongside scripts and redirects. Modern apps use Authorization Code with PKCE, Proof Key for Code Exchange. Picture a coat-check ticket paired with a secret PIN. Up front, the client creates a random code verifier and sends only its SHA two-fifty-six hash. The browser carries back just a one-time code, and the server trades that code plus the raw verifier over a private back channel, rendering a stolen ticket useless alone.",
  "1": "Let's run PortSwigger's Authentication bypass via OAuth implicit flow lab, our cold open. Step one: open My account, start social login, and sign in with wiener and peter. Step two: inspect Burp Proxy HTTP history. GET slash auth requests response underscore type equals token. Callback JavaScript reads the access token from the URL fragment, calls slash me on the OAuth provider, and sends POST slash authenticate to the blog backend with JSON holding email, username, and token. Step three: send POST slash authenticate to Burp Repeater, keep wiener's valid token, change email to carlos at carlos-montoya dot net, and send. Because the backend checks only that the token is valid, never its owner, three zero two issues Carlos's session cookie and solves the lab.",
  "2": "Quick check. A backend takes only the browser's access token, queries the provider's userinfo A.P.I. directly, and logs in the returned email without checking which client ID the token was minted for. How can an attacker still hijack accounts? Take six seconds. Option two wins, the Grammarly flaw: collect a real victim token on an attacker app and replay it."
};

const BEATS: Record<string, string[]> = {

};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Implicit vs Code + PKCE" index="02" series="OAUTH EXPLAINED" />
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
            { t: "GET /auth?response_type=token", c: C.mintSoft },
            { t: "#access_token=... lands in the URL fragment", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelB} x={0} y={-118} opacity={0}>
        <Snippet
          w={940}
          h={96}
          accent={C.mint}
          lines={[
            { t: "state=8f2c... on /authorize", c: C.mintSoft },
            { t: "on callback: mismatch  ->  reject, never resume", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelC} x={0} y={-214} opacity={0}>
        <Snippet
          w={940}
          h={88}
          accent={C.provider}
          lines={[
            { t: "code_challenge = S256(code_verifier)", c: C.mintSoft },
            { t: "back channel only: POST /token with the raw verifier", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={stamp} y={230} opacity={0}>
        <Stamp text="BROKEN HANDOFF" color={C.flaw} size={26} rotate={-6} />
      </Node>
    </Node>,
  );

  // QUIZ 1 — cross-client token replay. Its own world so the question, the
  // three options, the 6 s ring and the verdict all clear on the next shot.
  stage().add(
    <Node ref={quizWorld} opacity={0}>
      <Node ref={quizCard} y={-372} opacity={0}>
        <QuizCard
          n="1"
          w={1620}
          question="A backend sends only the browser's access_token, asks the provider's /userinfo itself, and logs in that email without checking which client_id minted the token. How can an attacker still hijack an account?"
        />
      </Node>
      <Node ref={opts} x={-190} y={-166}>
        <QuizOption n="1" w={1300} fs={26} y={0} opacity={0} text="Impossible: the email now comes straight from the provider over TLS" />
        <QuizOption n="2" w={1300} fs={26} y={140} opacity={0} text="Register an attacker app, get the victim to authorize it, then replay that valid token" />
        <QuizOption n="3" w={1300} fs={26} y={288} opacity={0} text="Forge a random string as the token so /userinfo falls back to admin" />
      </Node>
      <TimerRing ref={ring} x={700} y={-30} opacity={0} seconds={6} />
      <Node ref={verdict} x={700} y={232} opacity={0}>
        <VerdictBadge text="OPTION 2" sub="replay a victim token" color={C.safe} w={470} />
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
      yield* p.at(0.88);
      yield* all(stage().position([-10, 16], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.end();
    })(),
    world(),
  );

  yield* shot(
    "1",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["1"]);
      resetCamera();
      yield* p.at(0.06);
      yield* worldOn();
      yield* p.at(0.2);
      yield* all(stage().position([8, -8], 0.45, easeInOutCubic), stage().scale(1.03, 0.45, easeInOutCubic));
      yield* p.at(0.12);
      yield* dance().highlight(2, C.flaw, 0.35);
      yield* p.at(0.22);
      yield* all(stage().position([12, -10], 0.5, easeInOutCubic), stage().scale(1.03, 0.5, easeInOutCubic));
      yield* p.at(0.46);
      yield* dance().flaw(2, 0.45);
      yield* p.at(0.42);
      yield* panelB().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.5);
      yield* say("each handoff is a trust boundary: check it or lose the account");
      yield* p.at(0.78);
      yield* all(stage().position([0, 24], 0.6, easeInOutCubic), stage().scale(1.08, 0.6, easeInOutCubic));
      yield* p.at(0.88);
      yield* all(stage().position([-10, 16], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.end();
    })(),
    world(),
  );

  yield* shot(
    "2",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["2"]);
      const optNodes = opts().children() as QuizOption[];
      resetCamera();
      yield* p.at(0.04);
      yield* quizWorld().opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.12);
      yield* quizCard().opacity(1, 0.32, easeOutCubic);
      // options land during "How can an attacker still hijack accounts?"
      yield* p.at(0.3);
      for (const o of optNodes) {
        yield* o.opacity(1, 0.22, easeOutCubic);
        yield* waitFor(0.08);
      }
      // "Take six seconds" -> the ring drains for exactly 6 s
      yield* p.at(0.6687);
      yield* all(ring().opacity(1, 0.3, easeOutCubic), ring().run(6));
      // answer lands when the countdown hits zero
      yield* p.at(0.93);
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
