// Scene 01 — Part 1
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

const D: Record<string, number> = { "0": 34.46666666666667, "1": 49.93333333333333, "2": 31.366666666666667, "3": 25.333333333333332 };

const CAPS: Record<string, string> = {
  "0": "Watch what happens after clicking Log in with social media on this blog. Sign in legitimately as wiener and pause the browser's POST slash authenticate request in a proxy. The JSON holds your email, username, and valid OAuth token. Leave that token untouched, change only email to carlos at carlos-montoya dot net, and forward it. Carlos's account opens immediately. No stolen password, just an app confusing permission with identity.",
  "1": "Broken social login compromises massive platforms. In March two thousand twenty-three, Salt Labs disclosed an OAuth chain on Booking dot com where manipulating the redirect URI path into an internal open redirect leaked live authorization codes for full account takeover. In June two thousand twenty-three, Descope documented nOAuth across Microsoft Azure AD multi-tenant apps: attackers edited an unverified contact email in their own tenant and hijacked victim accounts matched by email. And in October two thousand twenty-three, Salt Labs showed Grammarly, Vidio, and Bukalapak accepted valid OAuth tokens minted for unrelated apps, exposing hundreds of millions of accounts.",
  "2": "To see why, start with what OAuth two point zero, RFC sixty-seven forty-nine, actually delegates: authorization, never authentication. Think of OAuth as a hotel valet key. Instead of handing a calendar site your email password, you walk The OAuth Dance: click the client app, bounce to the OAuth provider, approve scoped consent, issue a limited access token, and let the client use that token to read only approved data.",
  "3": "Here is the root flaw behind PortSwigger's six OAuth labs. Authorization asks what a key unlocks; authentication proves who holds it. A raw access token never proves identity to the client app. When teams bolt Log in with onto plain OAuth without OpenID Connect's signed ID tokens, custom login glue breaks."
};

const BEATS: Record<string, string[]> = {

};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="Part 1" index="01" series="OAUTH EXPLAINED" />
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
            { t: "POST /authenticate", c: C.mintSoft },
            { t: "{\"email\":\"carlos@carlos-montoya.net\",\"token\":\"<wiener's>\"}", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelB} x={0} y={-118} opacity={0}>
        <Snippet
          w={940}
          h={96}
          accent={C.mint}
          lines={[
            { t: "/userinfo  ->  {\"email\":\"carlos@carlos-montoya.net\"}", c: C.mintSoft },
            { t: "the token was minted for wiener; nobody checked", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelC} x={0} y={-214} opacity={0}>
        <Snippet
          w={940}
          h={88}
          accent={C.provider}
          lines={[
            { t: "POST /authenticate  ->  302 Set-Cookie: session=carlos", c: C.mintSoft },
            { t: "the backend trusts the token, never its owner", c: C.muted },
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
      yield* p.at(0.5);
      yield* dance().highlight(0, C.client, 0.35);
      yield* p.at(0.72);
      yield* say("OAuth delegates permission, never identity");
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
      yield* p.at(0.3);
      yield* all(stage().position([0, -16], 0.5, easeInOutCubic), stage().scale(1.04, 0.5, easeInOutCubic));
      yield* p.at(0.46);
      yield* dance().flaw(2, 0.45);
      yield* p.at(0.42);
      yield* panelB().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.5);
      yield* say("each handoff is a trust boundary: check it or lose the account");
      yield* p.at(0.62);
      yield* all(stage().position([-18, 14], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.at(0.76);
      yield* all(stage().position([14, 24], 0.5, easeInOutCubic), stage().scale(1.10, 0.5, easeInOutCubic));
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
      resetCamera();
      yield* p.at(0.06);
      yield* worldOn();
      yield* p.at(0.2);
      yield* all(stage().position([8, -8], 0.45, easeInOutCubic), stage().scale(1.03, 0.45, easeInOutCubic));
      yield* p.at(0.12);
      yield* dance().highlight(3, C.flaw, 0.35);
      yield* p.at(0.22);
      yield* all(stage().position([12, -10], 0.5, easeInOutCubic), stage().scale(1.03, 0.5, easeInOutCubic));
      yield* p.at(0.3);
      yield* all(stage().position([0, -16], 0.5, easeInOutCubic), stage().scale(1.04, 0.5, easeInOutCubic));
      yield* p.at(0.46);
      yield* dance().flaw(3, 0.45);
      yield* p.at(0.44);
      yield* panelC().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.5);
      yield* say("each handoff is a trust boundary: check it or lose the account");
      yield* p.at(0.62);
      yield* all(stage().position([-18, 14], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.at(0.76);
      yield* all(stage().position([14, 24], 0.5, easeInOutCubic), stage().scale(1.10, 0.5, easeInOutCubic));
      yield* p.at(0.88);
      yield* all(stage().position([-10, 16], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.end();
    })(),
    world(),
  );

  yield* shot(
    "3",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["3"]);
      resetCamera();
      yield* p.at(0.06);
      yield* worldOn();
      yield* p.at(0.2);
      yield* all(stage().position([8, -8], 0.45, easeInOutCubic), stage().scale(1.03, 0.45, easeInOutCubic));
      yield* p.at(0.12);
      yield* dance().highlight(4, C.flaw, 0.35);
      yield* p.at(0.22);
      yield* all(stage().position([12, -10], 0.5, easeInOutCubic), stage().scale(1.03, 0.5, easeInOutCubic));
      yield* p.at(0.3);
      yield* all(stage().position([0, -16], 0.5, easeInOutCubic), stage().scale(1.04, 0.5, easeInOutCubic));
      yield* p.at(0.46);
      yield* dance().flaw(4, 0.45);
      yield* p.at(0.5);
      yield* say("each handoff is a trust boundary: check it or lose the account");
      yield* p.at(0.62);
      yield* all(stage().position([-18, 14], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.at(0.76);
      yield* all(stage().position([14, 24], 0.5, easeInOutCubic), stage().scale(1.10, 0.5, easeInOutCubic));
      yield* p.at(0.88);
      yield* all(stage().position([-10, 16], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.end();
    })(),
    world(),
  );

});
