// Short 6 — forced OAuth profile linking (missing state)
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

const D: Record<string, number> = { "0": 50.8667 };
const CAPS: Record<string, string> = {
  "0": "Three account-takeover patterns appear constantly in real assessments. First, subdomain takeover of redirect URI: when an allowlist trusts wildcard subdomains or a retired promo subdomain whose DNS CNAME points to an unclaimed cloud service, claiming that abandoned cloud resource turns a trusted callback into an attacker-controlled code catcher. Second, trusting the email claim without verifying ownership: if a provider lets users set an unverified email, and the client auto-merges logins into matching local password accounts instead of keying on immutable issuer and subject IDs, one login hijacks the victim's account. Third, missing state enables CSRF. In PortSwigger's Forced OAuth profile linking lab, dropping your own slash oauth-linking code into an admin's hidden iframe binds your social login to their administrator account.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const world = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <ShortHeader text={"FORCED PROFILE LINKING"} />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  stage().add(
    <Node ref={world} opacity={0}>
      <VCard y={-560} w={960} h={210} title="ATTACKER PAGE" tone={C.flaw} lines={[{ t: "<iframe src=\"\u2026/oauth-linking?", c: C.flaw }, { t: "   code=attacker_code\">", c: C.flaw }]} fs={30} titleFs={28}  />
      <FlowArrow y={-370} />
      <VCard y={-190} w={960} h={220} title="NO state CHECK" tone={C.flaw} lines={[{ t: "GET /oauth-linking?code=\u2026" }, { t: "links WHATEVER account sent it", c: C.flaw }]} fs={30} titleFs={28}  />
      <FlowArrow y={0} />
      <VCard y={190} w={960} h={220} title="RESULT" tone={C.flaw} lines={[{ t: "admin profile now linked to" }, { t: "the attacker's social account", c: C.flaw }]} fs={30} titleFs={28}  />
      <Stamp y={440} text="ACCOUNT TAKEOVER" color={C.flaw} size={38} rotate={-3} />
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
      yield* p.at(0.2);
      yield* k[1].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.3);
      yield* k[2].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.44);
      yield* k[3].opacity(1, 0.3, easeOutCubic);
      yield* p.at(0.56);
      yield* k[4].opacity(1, 0.4, easeOutCubic);
      yield* p.at(0.8);
      yield* k[5].opacity(1, 0.4, easeOutCubic);
      yield* p.end();
    })(),
    world(),
  );
});
