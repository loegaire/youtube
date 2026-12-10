// Scene 07 — QUIZ 2 (auditing a patched 2FA flow). Same contract as quiz 1:
//   D = speech + GAP + RING + TAIL   (ticks start at speech + GAP)
// Digits everywhere: on-screen "2", captions and VO both say option 2.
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

const RING = 6;
const TAIL = 2.2;

const D: Record<string, number> = { "15": 41.36666666666667 };

const CAPS: Record<string, string> = {
  "15": "Second check: a team checks mfa_verified on every route and destroys the session after three bad 4-digit PIN guesses — while leaving step-one login unthrottled per account. Is 2FA safe now? Take six seconds. The answer is option 2 — PortSwigger's third MFA lab. A script logs back in at step one to issue a fresh session every three guesses, until it hits the PIN. Per-account throttling must span both steps.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="QUIZ · PATCHED 2FA" index="07" />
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
  const loopChip = createRef<Node>();

  stage().add(
    <Node ref={w} opacity={0}>
      <Rect width={1920} height={1080} fill={C.canvas} />
      <Node ref={card} y={-306}>
        <QuizCard
          n="2"
          question={
            "A team patches 2FA so /my-account requires session.mfa_verified === true, and /login2 destroys the session after 3 wrong 4-digit PIN guesses. However, POST /login has no per-account rate limit or lockout. Is 2FA now safe from brute force?"
          }
          w={1560}
        />
      </Node>
      <QuizOption
        ref={o1}
        n="1"
        text="Yes — 3 tries against 10,000 PINs leaves only a 0.03% chance"
        w={1420}
        x={-80}
        y={-92}
      />
      <QuizOption
        ref={o2}
        n="2"
        text="No — an automated script can repeat POST /login to issue fresh sessions and get 3 new PIN tries per loop"
        w={1420}
        x={-80}
        y={16}
      />
      <QuizOption
        ref={o3}
        n="3"
        text="Yes — destroying the session permanently revokes the user's password"
        w={1420}
        x={-80}
        y={124}
      />
      <TimerRing ref={ring} seconds={RING} x={740} y={16} />
      <Stamp ref={verdict} text="OPTION 2" color={C.mint} size={24} rotate={-8} x={740} y={172} />
      <Node ref={note} y={252} opacity={0}>
        <Chip
          text={`${FA.triangleExclamation}  three guesses per session  x  unlimited sessions  =  the whole PIN space`}
          color={C.amber}
          size={20}
        />
      </Node>
      <Node ref={loopChip} x={740} y={-150} opacity={0}>
        <Chip text={`${FA.arrowsRotate}  login -> 3 PINs -> login`} color={C.coral} size={17} />
      </Node>
      <Rect ref={flash} width={1920} height={1080} fill={C.amber} opacity={0} />
    </Node>,
  );

  yield* shot("15", (function* (): ThreadGenerator {
    const speech = Math.max(4, D["15"] - 0.3 - RING - TAIL);
    const T = () => clock() - 0.3;
    yield* w().opacity(1, 0.35, easeOutCubic);
    card().opacity(0);
    card().position.y(-406);
    yield* all(card().opacity(1, 0.4, easeOutCubic), card().position.y(-306, 0.5, easeOutBack));
    const opts = [o1, o2, o3];
    for (const o of opts) {
      o().opacity(0);
      o().position.x(-190);
    }
    yield* all(
      ...opts.map((o) => all(o().opacity(1, 0.3, easeOutCubic), o().position.x(-80, 0.42, easeOutBack))),
    );
    const beforeRing = speech - T();
    if (beforeRing > 0) yield* waitFor(beforeRing);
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
    yield* loopChip().opacity(1, 0.3, easeOutBack);
    yield* note().opacity(1, 0.4, easeOutCubic);
    yield* all(o1().opacity(0.25, 0.3), o3().opacity(0.25, 0.3));
    const idle = D["15"] - 1.0 - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w());
});
