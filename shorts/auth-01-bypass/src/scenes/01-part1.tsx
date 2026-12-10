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

const D: Record<string, number> = { "0": 28.733333333333334, "1": 46.233333333333334, "2": 25.533333333333335, "3": 34.9 };

const CAPS: Record<string, string> = {
  "0": "Watch this two-step login. Someone submits a leaked username and password, and the app stops at /login2, asking for a 4-digit verification code they don't have. Instead of guessing the code, they click the address bar, type /my-account, and press enter. The dashboard opens immediately. No code cracked, no cipher broken — just an authentication check wired to the wrong stage.",
  "1": "Broken authentication scales fast because human passwords travel across sites. In July 2012, attackers breached Yahoo Voices and dumped over 453,000 credentials stored completely unhashed in plain text, exposing reused passwords across Gmail, Hotmail, and AOL. Attackers feed dumps like that into credential stuffing — automated bots replaying leaked pairs across the web. In 2023, credential stuffing unlocked roughly 14,000 23andMe accounts lacking enforced two-factor checks, exposing ancestry and personal records for 6.9 million connected users.",
  "2": "Authentication is the act of proving you are who you claim to be, right before authorization decides what you're allowed to touch. Nearly every web login follows the same four-stage Auth Journey: a user submits the login form, the server validates credentials, the server issues a session token, and future requests present that session to reach a protected action.",
  "3": "Across PortSwigger's 14 authentication labs, password login fails for three structural reasons. First, rates: humans pick memorable passwords, while scripts test thousands of requests per second. Second, reuse: one breach elsewhere hands attackers working keys here. Third, side doors: password resets, multi-factor prompts, remember-me cookies, and email-change forms all issue or reroute sessions — so one weak side flow bypasses the strongest password.",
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
  "0": {
    tag: "2FA BYPASS",
    hero: "STEP 2",
    sub: "skipped by editing the URL",
    lines: ["/login2 asks a code", "type /my-account", "dashboard opens"],
    color: C.coral,
  },
  "1": {
    tag: "BLAST RADIUS",
    hero: "453,000",
    sub: "Yahoo Voices, July 2012",
    lines: ["stored unhashed", "reused, then stuffed", "6.9M 23andMe users"],
    color: C.amber,
  },
  "2": {
    tag: "THE AUTH JOURNEY",
    hero: "4 STAGES",
    sub: "login, validate, session, action",
    lines: ["prove who you are", "before authorization", "always the same four"],
    color: C.mint,
  },
  "3": {
    tag: "WHY PASSWORDS FAIL",
    hero: "3 REASONS",
    sub: "rates, reuse, side doors",
    lines: ["scripts try thousands/sec", "one breach, every site", "resets reroute sessions"],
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
