// Vertical beat scene (template v2) — purpose-built for a 1080x1920 Short instead of
// cropping the 1920-wide master. One idea per beat, type large enough to read on a
// phone: hero 96 px, sub 38 px, figure 150 px, header 40 px, caption rail 44 px.
// Audio, D records and CAPS come from the master segment, so sync is unchanged.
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
import { C, CaptionRail, MONO, ShotRunner } from "../components";

const D: Record<string, number> = { "9": 45.96666666666667, "10": 57.666666666666664, "11": 33.766666666666666 };

const CAPS: Record<string, string> = {
  "9": "Password resets are like mailing a spare house key: safety depends on whether strangers can guess the key, and who writes the address on the envelope. If tokens use timestamps or sequential IDs instead of random bytes, or fail to bind each token to one user, recovery breaks immediately. Worse is password reset poisoning. Apps often build emailed reset links dynamically from incoming headers like Host, X-Forwarded-Host, or Referer. Point that header at your domain when requesting a victim's reset, and the app emails your link carrying their live token. Third-party links on reset pages also leak URL tokens via Referer.",
  "10": "Let's run PortSwigger's Password reset poisoning via middleware lab. Step 1: submit forgot-password for our test account wiener, and inspect the inbox to see a link carrying temp-forgot-password-token. Changing the Host header gets blocked by the front-end proxy — so step 2 adds X-Forwarded-Host pointing to our exploit server. Wiener's next email points straight at our exploit server. Step 3: keep X-Forwarded-Host, change the POST body from username=wiener to username=carlos, and send it. When carlos clicks his emailed link, our exploit server access log records GET /forgot-password with his temp-forgot-password-token. Paste that token onto the real lab's reset URL, set a new password, sign in, and solve the lab.",
  "11": "Once inside an account — or even a pre-MFA session — inspect the change-email endpoint. If an app updates a user's recovery email immediately, without asking for the current password, without step-up MFA, and without confirming the new inbox first, any brief session exposure turns into permanent takeover: swap the email, trigger a password reset, and own the account. Verbose email-already-taken errors also create an enumeration oracle.",
};

type Beat = {
  tag: string;
  hero: string;
  sub: string;
  /** three short figures shown in sequence so the frame keeps changing */
  lines: [string, string, string];
  color: string;
};

const BEATS: Record<string, Beat> = {
  "9": {
    tag: "RESET POISONING",
    hero: "Host:",
    sub: "whose domain builds the link",
    lines: ["link built from headers", "token leaks to attacker", "victim clicks it"],
    color: C.coral,
  },
  "10": {
    tag: "THE LAB",
    hero: "3 STEPS",
    sub: "forgot-password, Host, reset",
    lines: ["POST /forgot-password", "+ X-Forwarded-Host", "email points at attacker"],
    color: C.amber,
  },
  "11": {
    tag: "TAKEOVER",
    hero: "EMAIL CHANGE",
    sub: "no re-auth, no confirmation",
    lines: ["swap recovery email", "then reset password", "permanent takeover"],
    color: C.coral,
  },
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  // v2 caption rail for the 1080-wide frame
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(200).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(880).fontSize(44).lineHeight(54);
  cap.y(770);

  const stage = createRef<Node>();
  const tag = createRef<Txt>();
  const hero = createRef<Txt>();
  const rule = createRef<Rect>();
  const sub = createRef<Txt>();
  const fig = createRef<Txt>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node ref={stage}>
        <Txt ref={tag} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={40} letterSpacing={6} y={-828} />
        <Txt ref={hero} text="" fill={C.ink} fontFamily={MONO} fontSize={96} fontWeight={800} y={-250} width={980} textAlign="center" />
        <Rect ref={rule} width={620} height={6} y={-150} fill={C.mint} opacity={0} />
        <Txt ref={sub} text="" fill={C.muted} fontFamily={MONO} fontSize={38} y={-70} width={940} textAlign="center" />
        <Txt ref={fig} text="" fill={C.coral} fontFamily={MONO} fontSize={72} fontWeight={800} y={150} width={960} textAlign="center" textWrap lineHeight={84} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  for (const id of Object.keys(D)) {
    const b = BEATS[id];
    yield* shot(id, (function* (): ThreadGenerator {
      const budget = D[id] - 1.0;
      const T = () => clock() - 0.3;
      tag().text(b.tag);
      hero().text(b.hero);
      sub().text(b.sub);
      fig().text(b.lines[0]);
      fig().fill(C.mint);
      tag().opacity(0);
      hero().opacity(0);
      hero().position.y(-300);
      sub().opacity(0);
      fig().opacity(0);
      hero().scale(0.94);
      yield* all(tag().opacity(1, 0.35, easeOutCubic), hero().opacity(1, 0.4, easeOutCubic),
        hero().position.y(-250, 0.45, easeOutBack), hero().scale(1, 0.45, easeOutBack));
      const t1 = Math.max(T() + 0.4, budget * 0.22);
      yield* waitFor(Math.max(0, t1 - T()));
      yield* all(rule().opacity(1, 0.3), sub().opacity(1, 0.35, easeOutCubic));
      const t2 = Math.max(T() + 0.4, budget * 0.36);
      yield* waitFor(Math.max(0, t2 - T()));
      yield* fig().opacity(1, 0.4, easeOutCubic);
      for (const [i, line] of b.lines.entries()) {
        if (i === 0) continue;
        const at = budget * (0.36 + 0.20 * i);
        yield* waitFor(Math.max(0, at - T()));
        yield* fig().opacity(0, 0.18);
        fig().text(line);
        fig().fill(b.color);
        yield* fig().opacity(1, 0.22, easeOutCubic);
      }
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(), stage());
  }
});
