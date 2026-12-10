// Scene 03 — QUIZ 1 (the surviving enumeration leak). One shot: card + three
// options fly in, a 6 s countdown ring ticks, then the reveal (option 2 locks
// in, the distractors grey out). Option labels are DIGITS everywhere — screen,
// captions and VO all say option 2.
//
// Quiz timing contract with scripts/retime.py:
//   D = speech + GAP + RING + TAIL   (ticks start at speech + GAP)
// so the body holds until the speech ends, then runs the ring.
import { Node, Rect, makeScene2D } from "@motion-canvas/2d";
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
  Backdrop,
  C,
  CaptionRail,
  Chip,
  FA,
  QuizCard,
  QuizOption,
  ShotRunner,
  Stamp,
  TimerRing,
} from "../components";

export const RING = 6;
export const TAIL = 2.2;

const D: Record<string, number> = { "6": 39.233333333333334 };

const CAPS: Record<string, string> = {
  "6": "Quick check: a login endpoint returns identical error text on every failure, and blocks an IP after five tries using X-Forwarded-For — while hashing passwords only for existing users. How could someone still enumerate usernames? Take six seconds. The answer is option 2: rotating X-Forwarded-For evades the IP counter, and a 1,000-character password magnifies the hashing delay whenever a username is real.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ · ENUMERATION" index="03" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const w = createRef<Node>();
  const card = createRef<Node>();
  const o1 = createRef<QuizOption>();
  const o2 = createRef<QuizOption>();
  const o3 = createRef<QuizOption>();
  const ring = createRef<TimerRing>();
  const verdict = createRef<Node>();
  const flash = createRef<Rect>();
  const note = createRef<Node>();

  stage().add(
    <Node ref={w} opacity={0}>
      <Rect width={1920} height={1080} fill={C.canvas} />
      <Node ref={card} y={-306}>
        <QuizCard
          n="1"
          question={
            'A login endpoint returns the exact same "Invalid credentials" string on every failure, and blocks an IP after 5 bad attempts using X-Forwarded-For. Internally it hashes the password only when the username exists. How can an attacker still enumerate valid usernames?'
          }
          w={1560}
        />
      </Node>
      <QuizOption
        ref={o1}
        n="1"
        text="Impossible — identical error text hides whether the username exists"
        w={1420}
        x={-80}
        y={-92}
      />
      <QuizOption
        ref={o2}
        n="2"
        text="Rotate X-Forwarded-For per request and submit a 1,000-character password to amplify the hashing time delta"
        w={1420}
        x={-80}
        y={16}
      />
      <QuizOption
        ref={o3}
        n="3"
        text="Send blank passwords so the server skips the IP counter"
        w={1420}
        x={-80}
        y={124}
      />
      <TimerRing ref={ring} seconds={RING} x={740} y={16} />
      <Stamp ref={verdict} text="OPTION 2" color={C.mint} size={24} rotate={-8} x={740} y={172} />
      <Node ref={note} y={252} opacity={0}>
        <Chip
          text={`${FA.triangleExclamation}  spoofed X-Forwarded-For = unlimited guesses · long password = a timer you can read`}
          color={C.amber}
          size={20}
        />
      </Node>
      <Rect ref={flash} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot("6", (function* (): ThreadGenerator {
    const speech = Math.max(4, D["6"] - 0.3 - RING - TAIL);
    const T = () => clock() - 0.3;
    yield* w().opacity(1, 0.35, easeOutCubic);
    // card entrance
    card().opacity(0);
    card().position.y(-406);
    yield* all(card().opacity(1, 0.4, easeOutCubic), card().position.y(-306, 0.5, easeOutBack));
    // options slide in together
    const opts = [o1, o2, o3];
    for (const o of opts) {
      o().opacity(0);
      o().position.x(-190);
    }
    yield* all(
      ...opts.map((o) => all(o().opacity(1, 0.3, easeOutCubic), o().position.x(-80, 0.42, easeOutBack))),
    );
    // hold the question for whatever the speech span needs
    const beforeRing = speech - T();
    if (beforeRing > 0) yield* waitFor(beforeRing);
    // 6 s countdown (ticks are absolute-time SFX in retime.py)
    yield* ring().run(RING);
    o2().highlight(true);
    o1().highlight(false);
    o3().highlight(false);
    yield* all(
      flash().opacity(0.14, 0.1),
      flash().opacity(0, 0.24),
      verdict().opacity(1, 0.24, easeOutBack),
      verdict().scale(1.15, 0.24, easeOutBack),
    );
    yield* verdict().scale(1, 0.18, easeOutCubic);
    yield* note().opacity(1, 0.4, easeOutCubic);
    const tailLeft = TAIL - 0.9 - (T() - speech - RING - 0.3 + 0.9);
    if (tailLeft > 0) yield* waitFor(Math.min(tailLeft, 1.2));
    yield* all(
      o1().opacity(0.25, 0.3),
      o3().opacity(0.25, 0.3),
      note().opacity(0.85, 0.3),
    );
    const idle = D["6"] - 1.0 - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w());
});
