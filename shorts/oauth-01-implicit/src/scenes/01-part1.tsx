import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import { createRef, createSignal, easeOutCubic, waitFor, type ThreadGenerator } from "@motion-canvas/core";
import { C, CaptionRail, MONO, ShotRunner } from "../components";

const D: Record<string, number> = { "0": 141.1 };
const CAPS: Record<string, string> = { "0": "Watch what happens after clicking Log in with social media on this blog. Sign in legitimately as wiener and pause the browser's POST slash authenticate request in a proxy. The JSON holds your email, username, and valid OAuth token. Leave that token untouched, change only email to carlos at carlos-montoya dot net, and forward it. Carlos's account opens immediately. No stolen password, just an app confusing permission with identity. Broken social login compromises massive platforms. In March two thousand twenty-three, Salt Labs disclosed an OAuth chain on Booking dot com where manipulating the redirect URI path into an internal open redirect leaked live authorization codes for full account takeover. In June two thousand twenty-three, Descope documented nOAuth across Microsoft Azure AD multi-tenant apps: attackers edited an unverified contact email in their own tenant and hijacked victim accounts matched by email. And in October two thousand twenty-three, Salt Labs showed Grammarly, Vidio, and Bukalapak accepted valid OAuth tokens minted for unrelated apps, exposing hundreds of millions of accounts. To see why, start with what OAuth two point zero, RFC sixty-seven forty-nine, actually delegates: authorization, never authentication. Think of OAuth as a hotel valet key. Instead of handing a calendar site your email password, you walk The OAuth Dance: click the client app, bounce to the OAuth provider, approve scoped consent, issue a limited access token, and let the client use that token to read only approved data. Here is the root flaw behind PortSwigger's six OAuth labs. Authorization asks what a key unlocks; authentication proves who holds it. A raw access token never proves identity to the client app. When teams bolt Log in with onto plain OAuth without OpenID Connect's signed ID tokens, custom login glue breaks." };
const BEATS = [
  { head: "LOG IN WITH\nSOCIAL MEDIA", detail: "the button that starts it all", color: C.ink, share: 0.2 },
  { head: "SWAP THE EMAIL\nKEEP THE TOKEN", detail: "no password needed", color: C.flaw, share: 0.24 },
  { head: "THE APP TRUSTS\nTHE TOKEN", detail: "permission mistaken for identity", color: C.flaw, share: 0.24 },
  { head: "BROKEN HANDOFF\n= TAKEOVER", detail: "the OAuth Dance, step by step", color: C.provider, share: 0.32 },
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
      <Node y={-820}><Txt text={"IMPLICIT FLOW"} fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} /></Node>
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
