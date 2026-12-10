import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import { createRef, createSignal, easeOutCubic, waitFor, type ThreadGenerator } from "@motion-canvas/core";
import { C, CaptionRail, MONO, ShotRunner } from "../components";

const D: Record<string, number> = { "0": 137.333 };
const CAPS: Record<string, string> = { "0": "OAuth delivers tokens through two main flows. Older single-page apps used the implicit flow, response underscore type equals token, dropping the live access token right into the browser URL fragment after the hash symbol, where JavaScript reads it alongside scripts and redirects. Modern apps use Authorization Code with PKCE, Proof Key for Code Exchange. Picture a coat-check ticket paired with a secret PIN. Up front, the client creates a random code verifier and sends only its SHA two-fifty-six hash. The browser carries back just a one-time code, and the server trades that code plus the raw verifier over a private back channel, rendering a stolen ticket useless alone. Let's run PortSwigger's Authentication bypass via OAuth implicit flow lab, our cold open. Step one: open My account, start social login, and sign in with wiener and peter. Step two: inspect Burp Proxy HTTP history. GET slash auth requests response underscore type equals token. Callback JavaScript reads the access token from the URL fragment, calls slash me on the OAuth provider, and sends POST slash authenticate to the blog backend with JSON holding email, username, and token. Step three: send POST slash authenticate to Burp Repeater, keep wiener's valid token, change email to carlos at carlos-montoya dot net, and send. Because the backend checks only that the token is valid, never its owner, three zero two issues Carlos's session cookie and solves the lab. Quick check. A backend takes only the browser's access token, queries the provider's userinfo A.P.I. directly, and logs in the returned email without checking which client ID the token was minted for. How can an attacker still hijack accounts? Take six seconds. Option two wins, the Grammarly flaw: collect a real victim token on an attacker app and replay it." };
const BEATS = [
  { head: "OAUTH DELEGATES\nPERMISSION", detail: "never identity", color: C.valet, share: 0.24 },
  { head: "IMPLICIT: TOKEN\nIN THE URL", detail: "readable by page scripts", color: C.flaw, share: 0.24 },
  { head: "CODE + PKCE", detail: "a ticket and a secret PIN", color: C.provider, share: 0.24 },
  { head: "STEAL THE TICKET\nAND IT IS USELESS", detail: "without the verifier", color: C.client, share: 0.28 },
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
      <Node y={-820}><Txt text={"THE OAUTH DANCE"} fill={C.mintSoft} fontFamily={MONO} fontSize={34} letterSpacing={5} /></Node>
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
