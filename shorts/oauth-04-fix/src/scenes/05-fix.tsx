import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import { createRef, createSignal, easeOutCubic, waitFor, type ThreadGenerator } from "@motion-canvas/core";
import { C, CaptionRail, MONO, ShotRunner } from "../components";

const D: Record<string, number> = { "0": 91.233 };
const CAPS: Record<string, string> = { "0": "Fixing OAuth means locking every handoff in The OAuth Dance. Retire the implicit flow and enforce Authorization Code with SHA two-fifty-six PKCE plus a cryptographic state token bound to the user's session on both login and profile linking, alongside Referrer-Policy no-referrer on callbacks. Match redirect URIs byte for byte against a static allowlist with zero wildcards, no path-prefix rules, and clean DNS hygiene, while blocking internal IPs on provider URL fetches. Finally, never treat OAuth alone as authentication: verify OpenID Connect signed ID tokens for exact issuer and audience claims, key accounts on immutable issuer-plus-subject pairs instead of email, and require password re-authentication before linking accounts. Final check. A team enforces Code with PKCE, exact redirect URI matching, session-bound state, and strict issuer and audience checks, then looks up local users by idToken dot email from a multi-tenant provider with unverified emails. Is login safe? Take six seconds. Option two wins: signatures prove the provider issued the claim, not inbox ownership. Key users on issuer plus subject." };
const BEATS = [
  { head: "RETIRE THE\nIMPLICIT FLOW", detail: "no tokens in fragments", color: C.client, share: 0.22 },
  { head: "CODE + PKCE\nONLY", detail: "the verifier never leaves the app", color: C.provider, share: 0.24 },
  { head: "EXACT redirect_uri\nMATCHING", detail: "byte for byte, no wildcards", color: C.ink, share: 0.24 },
  { head: "VERIFY issuer\nAND audience", detail: "an access token is not an identity", color: C.valet, share: 0.3 },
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
      <Node y={-820}><Txt text={"THE FIX"} fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} /></Node>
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
