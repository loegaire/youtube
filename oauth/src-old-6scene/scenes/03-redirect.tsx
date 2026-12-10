// Scene 03 — redirect_uri bypasses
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

const D: Record<string, number> = { "0": 56.56666666666667, "1": 50.86666666666667, "2": 36.93333333333333 };

const CAPS: Record<string, string> = {
  "0": "Now look at nodes two and five on The OAuth Dance: redirect URI validation and token delivery. In PortSwigger's OAuth account hijacking via redirect URI lab, the provider accepts any external redirect URI, sending a victim's code straight to an exploit server. Even when filtered, loose prefix checks fall to client dot app dot attacker dot test or dot-dot-slash path traversal. And if a valid callback page loads external assets or links before clearing its URL, browsers leak question-mark code in the Referer header and save it in browser history. Implicit hash tokens hit two subtler traps in PortSwigger's open-redirect and proxy-page labs: browsers preserve hash fragments across three zero two open redirects where attacker scripts read location dot hash, while sibling pages with wildcard postMessage broadcast location dot href to an iframe.",
  "1": "Three account-takeover patterns appear constantly in real assessments. First, subdomain takeover of redirect URI: when an allowlist trusts wildcard subdomains or a retired promo subdomain whose DNS CNAME points to an unclaimed cloud service, claiming that abandoned cloud resource turns a trusted callback into an attacker-controlled code catcher. Second, trusting the email claim without verifying ownership: if a provider lets users set an unverified email, and the client auto-merges logins into matching local password accounts instead of keying on immutable issuer and subject IDs, one login hijacks the victim's account. Third, missing state enables CSRF. In PortSwigger's Forced OAuth profile linking lab, dropping your own slash oauth-linking code into an admin's hidden iframe binds your social login to their administrator account.",
  "2": "Remember the OAuth provider is an attack surface too. OpenID Connect supports dynamic client registration under RFC seventy-five ninety-one so apps register via JSON. In PortSwigger's sixth lab, SSRF via OpenID dynamic client registration, dot well-known slash openid-configuration exposes a slash reg endpoint taking logo underscore uri. Setting logo underscore uri to one six nine dot two five four dot one six nine dot two five four tricks the provider into fetching its own cloud IAM credentials when serving the client logo."
};

const BEATS: Record<string, string[]> = {

};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="redirect_uri bypasses" index="03" series="OAUTH EXPLAINED" />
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
            { t: "if (redirect_uri.startsWith(ALLOWED_PREFIX)) issueCode();", c: C.mintSoft },
            { t: "prefix match  ->  evil.com/allowed.example wins", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelB} x={0} y={-118} opacity={0}>
        <Snippet
          w={940}
          h={96}
          accent={C.mint}
          lines={[
            { t: "?redirect_uri=https://attacker.example/allowed.example", c: C.mintSoft },
            { t: "startsWith() says yes; the browser goes to the attacker", c: C.muted },
          ]}
        />
      </Node>
      <Node ref={panelC} x={0} y={-214} opacity={0}>
        <Snippet
          w={940}
          h={88}
          accent={C.provider}
          lines={[
            { t: "client_id=attacker-app  (registered)", c: C.mintSoft },
            { t: "the provider issues a code bound to the victim's session", c: C.muted },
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
      yield* p.at(0.5);
      yield* dance().highlight(0, C.client, 0.35);
      yield* p.at(0.62);
      yield* say("OAuth delegates permission, never identity");
      yield* p.at(0.74);
      yield* all(stage().position([-20, 12], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.at(0.86);
      yield* all(stage().position([16, 24], 0.5, easeInOutCubic), stage().scale(1.10, 0.5, easeInOutCubic));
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
      yield* p.at(0.34);
      yield* snippetPanel().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.3);
      yield* all(stage().position([0, -16], 0.5, easeInOutCubic), stage().scale(1.04, 0.5, easeInOutCubic));
      yield* p.at(0.46);
      yield* dance().flaw(2, 0.45);
      yield* p.at(0.42);
      yield* panelB().opacity(1, 0.42, easeOutCubic);
      yield* p.at(0.5);
      yield* say("each handoff is a trust boundary: check it or lose the account");
      yield* p.at(0.6);
      yield* all(stage().position([-20, 12], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.at(0.72);
      yield* all(stage().position([16, 26], 0.5, easeInOutCubic), stage().scale(1.11, 0.5, easeInOutCubic));
      yield* p.at(0.84);
      yield* all(stage().position([0, 18], 0.5, easeInOutCubic), stage().scale(1.06, 0.5, easeInOutCubic));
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
      yield* p.at(0.6);
      yield* all(stage().position([-20, 12], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.at(0.72);
      yield* all(stage().position([16, 26], 0.5, easeInOutCubic), stage().scale(1.11, 0.5, easeInOutCubic));
      yield* p.at(0.84);
      yield* all(stage().position([0, 18], 0.5, easeInOutCubic), stage().scale(1.06, 0.5, easeInOutCubic));
      yield* p.at(0.88);
      yield* all(stage().position([-10, 16], 0.5, easeInOutCubic), stage().scale(1.05, 0.5, easeInOutCubic));
      yield* p.end();
    })(),
    world(),
  );

});
