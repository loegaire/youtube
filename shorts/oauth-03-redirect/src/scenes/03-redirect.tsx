import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import { createRef, createSignal, easeOutCubic, waitFor, type ThreadGenerator } from "@motion-canvas/core";
import { C, CaptionRail, MONO, ShotRunner } from "../components";

const D: Record<string, number> = { "0": 173.2 };
const CAPS: Record<string, string> = { "0": "Now look at nodes two and five on The OAuth Dance: redirect URI validation and token delivery. In PortSwigger's OAuth account hijacking via redirect URI lab, the provider accepts any external redirect URI, sending a victim's code straight to an exploit server. Even when filtered, loose prefix checks fall to client dot app dot attacker dot test or dot-dot-slash path traversal. And if a valid callback page loads external assets or links before clearing its URL, browsers leak question-mark code in the Referer header and save it in browser history. Implicit hash tokens hit two subtler traps in PortSwigger's open-redirect and proxy-page labs: browsers preserve hash fragments across three zero two open redirects where attacker scripts read location dot hash, while sibling pages with wildcard postMessage broadcast location dot href to an iframe. Three account-takeover patterns appear constantly in real assessments. First, subdomain takeover of redirect URI: when an allowlist trusts wildcard subdomains or a retired promo subdomain whose DNS CNAME points to an unclaimed cloud service, claiming that abandoned cloud resource turns a trusted callback into an attacker-controlled code catcher. Second, trusting the email claim without verifying ownership: if a provider lets users set an unverified email, and the client auto-merges logins into matching local password accounts instead of keying on immutable issuer and subject IDs, one login hijacks the victim's account. Third, missing state enables CSRF. In PortSwigger's Forced OAuth profile linking lab, dropping your own slash oauth-linking code into an admin's hidden iframe binds your social login to their administrator account. Remember the OAuth provider is an attack surface too. OpenID Connect supports dynamic client registration under RFC seventy-five ninety-one so apps register via JSON. In PortSwigger's sixth lab, SSRF via OpenID dynamic client registration, dot well-known slash openid-configuration exposes a slash reg endpoint taking logo underscore uri. Setting logo underscore uri to one six nine dot two five four dot one six nine dot two five four tricks the provider into fetching its own cloud IAM credentials when serving the client logo." };
const BEATS = [
  { head: "ANY EXTERNAL\nREDIRECT ACCEPTED", detail: "the provider trusts the caller", color: C.flaw, share: 0.22 },
  { head: "CODE LANDS IN\nTHE WRONG APP", detail: "one click, full takeover", color: C.flaw, share: 0.24 },
  { head: "SUBDOMAIN\nTAKEOVER", detail: "allowlisted, unclaimed CNAME", color: C.attacker, share: 0.26 },
  { head: "REGISTRATION SSRF", detail: "the provider is a target too", color: C.provider, share: 0.28 },
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(210).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(860).textWrap(true).fontSize(32).lineHeight(40);
  cap.y(760);
  cap.set = (text: string) => {
    const n = text.trim().length;
    const fs = n > 120 ? 26 : n > 84 ? 30 : 34;
    railTxt.width(n > 120 ? 900 : 860);
    railTxt.fontSize(fs);
    railTxt.lineHeight(fs + 8);
    railTxt.text(text.replace(/\s+/g, " ").trim());
  };
  const head = createRef<Txt>();
  const detail = createRef<Txt>();
  const rule = createRef<Rect>();
  const index = createRef<Txt>();
  const card = createRef<Node>();
  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node y={-820}><Txt text={"redirect_uri BYPASSES"} fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} /></Node>
      <Node ref={card} y={-200} opacity={0}>
        <Txt ref={head} y={-90} width={900} fill={C.ink} fontFamily={MONO} fontSize={62} lineHeight={74} fontWeight={800} textAlign="center" />
        <Rect ref={rule} y={96} width={260} height={8} fill={C.mint} />
        <Txt ref={detail} y={186} width={880} fill={C.muted} fontFamily={MONO} fontSize={34} lineHeight={44} textAlign="center" />
      </Node>
      <Node y={-560}><Txt ref={index} text="" fill={C.dim} fontFamily={MONO} fontSize={28} letterSpacing={4} /></Node>
      {cap}
    </>,
  );
  const shots = new ShotRunner(cap, clock, D, CAPS);
  yield* shots.run("0", (function* (): ThreadGenerator {
    const budget = D["0"] - 1.0;
    const T = () => clock() - 0.3;
    const marks: number[] = [];
    let acc = 0;
    for (const b of BEATS) { marks.push(acc * budget); acc += b.share; }
    for (let i = 0; i < BEATS.length; i++) {
      yield* waitFor(Math.max(0, marks[i] - T()));
      const b = BEATS[i];
      head().text(b.head);
      head().fill(b.color);
      detail().text(b.detail);
      rule().fill(b.color);
      index().text(`${String(i + 1).padStart(2, "0")} / 0${BEATS.length}`);
      yield* card().opacity(1, 0.26, easeOutCubic);
      const next = i + 1 < marks.length ? marks[i + 1] : budget;
      yield* waitFor(Math.max(0.12, next - 0.14 - T()));
      if (i + 1 < BEATS.length) yield* card().opacity(0, 0.2, easeOutCubic);
    }
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), card());
});
