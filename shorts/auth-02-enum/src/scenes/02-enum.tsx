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

const D: Record<string, number> = { "4": 41.0, "5": 49.53333333333333 };

const CAPS: Record<string, string> = {
  "4": "Online guessing gets far easier after username enumeration — confirming which accounts exist, so a two-variable search shrinks to password guessing alone. Picture a hotel clerk who waves you off instantly for an unknown name, yet pauses to check the safe for a real guest. Sometimes the tell is an error string, status code, or one missing period between two error messages, as in PortSwigger's subtly different responses lab. Even with identical text, if code hashes the password only for valid users, sending a 1,000-character password stretches variable-length hashing into a clear millisecond spike.",
  "5": "Before brute-forcing anything, testers check default and curious credentials left in production — admin:admin, or staging accounts in page comments. Next come rate-limit flaws. When an IP blocker reads X-Forwarded-For, the HTTP header proxies use to report the original client IP, trusting a client-sent header lets an attacker spoof a fresh IP per guess. Lockout logic breaks too. In one PortSwigger lab, three bad guesses block you — unless every third request signs into your own account, resetting the counter like a turnstile that forgets bad swipes whenever one real badge passes. Another lab accepts a JSON password array in one request.",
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
  "4": {
    tag: "USERNAME ENUMERATION",
    hero: "420 ms",
    sub: "versus an instant reject",
    lines: ["same error text", "hash only for real users", "timing is the tell"],
    color: C.coral,
  },
  "5": {
    tag: "LOCKOUT",
    hero: "COUNTER RESET",
    sub: "a fresh IP on every request",
    lines: ["five tries per IP", "X-Forwarded-For each time", "unlimited guesses"],
    color: C.amber,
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
