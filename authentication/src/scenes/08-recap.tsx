// Scene 08 — PART 6. Recap: the full-width Auth Journey, four callouts anchored
// under the four stages, shields locked across the side doors, then a short end
// card hold. The end card is also the thumbnail source (shot 16 at ~60%).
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
  AuthJourney,
  Backdrop,
  C,
  CaptionRail,
  Chip,
  FA,
  MONO,
  ShotRunner,
  cameraTravel,
} from "../components";

const D: Record<string, number> = { "16": 26.3 };

const CAPS: Record<string, string> = {
  "16": "Hold the Auth Journey in your head, and every authentication bug maps to one broken link. Equalize error bytes and hashing time so usernames stay hidden, key lockouts to real IPs and target accounts across every step, build reset links from hardcoded origins with user-bound tokens, and gate every protected action on server-side MFA state.",
};

const CALLS = [
  ["1", "EQUALIZE", "responses & hash timing"],
  ["2", "THROTTLE", "trusted IPs + accounts, all steps"],
  ["3", "HARDCODE", "reset origins, re-verify email edits"],
  ["4", "ENFORCE", "server-side mfa_verified"],
];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="PART 6 · RECAP" index="08" />
      <Node ref={stage} />
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  const w = createRef<Node>();
  const aj = createRef<AuthJourney>();
  const heading = createRef<Node>();
  const calls = [createRef<Node>(), createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const shieldTag = createRef<Node>();
  const endCard = createRef<Node>();

  stage().add(
    <Node ref={w} opacity={0}>
      <Node ref={heading} y={-392}>
        <Txt text="THE AUTH JOURNEY" fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={800} letterSpacing={6} />
      </Node>
      <AuthJourney ref={aj} y={-176} doors />
      {CALLS.map(([n, head, sub], i) => (
        <Node key={String(i)} ref={calls[i]} x={0} y={0} opacity={0}>
          <Node x={[-534, -178, 178, 534][i]} y={96}>
            <Rect width={320} height={132} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
              <Txt text={n} fill={C.mint} fontFamily={MONO} fontSize={26} fontWeight={800} x={-138} y={-34} />
              <Txt text={head} fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={800} letterSpacing={2} x={-108} offsetX={-1} y={-34} />
              <Txt text={sub} fill={C.muted} fontFamily={MONO} fontSize={15} x={-138} offsetX={-1} y={16} width={276} />
            </Rect>
          </Node>
        </Node>
      ))}
      <Node ref={shieldTag} y={236} opacity={0}>
        <Chip text={`${FA.shieldHalved}  every side door locked  ·  reset · MFA · email change`} color={C.mint} size={20} />
      </Node>
      <Node ref={endCard} y={0} opacity={0}>
        <Rect width={1920} height={1080} fill={C.canvas} />
        <Txt text="AUTHENTICATION" fill={C.ink} fontFamily={MONO} fontSize={120} fontWeight={800} letterSpacing={8} y={-40} />
        <Txt text="EVERY BUG IS A BROKEN LINK" fill={C.mint} fontFamily={MONO} fontSize={34} letterSpacing={6} y={70} />
        <Rect width={520} height={6} y={130} fill={C.mint} />
        <Txt text="PortSwigger Web Security Academy  ·  Authentication" fill={C.muted} fontFamily={MONO} fontSize={22} y={190} />
      </Node>
    </Node>,
  );

  yield* shot("16", (function* (): ThreadGenerator {
    const budget = D["16"] - 1.0;
    const T = () => clock() - 0.3;
    yield* w().opacity(1, 0.45, easeOutCubic);
    aj().built(C.mint);
    for (const s of aj().shells) s.opacity(1);
    yield* heading().opacity(0, 0);
    heading().opacity(0);
    heading().position.y(-432);
    yield* all(heading().opacity(1, 0.4, easeOutCubic), heading().position.y(-392, 0.45, easeOutBack));
    // light each stage and drop its callout, left to right
    for (let i = 0; i < 4; i++) {
      aj().lit(i, C.mint);
      const c = calls[i]();
      c.opacity(0);
      c.position.y(40);
      yield* all(c.opacity(1, 0.28, easeOutCubic), c.position.y(0, 0.34, easeOutBack));
      yield* waitFor(0.18);
    }
    // lock all three side doors
    for (let i = 0; i < 3; i++) {
      yield* aj().doorOpen(i, C.mint);
    }
    yield* shieldTag().opacity(1, 0.35, easeOutCubic);
    // hold the completed map, then cut to the end card
    const holdUntil = Math.max(T() + 0.6, budget - 2.4);
    yield* waitFor(Math.max(0, holdUntil - T()));
    yield* cameraTravel(stage(), "push", 0.8);
    yield* all(
      aj().opacity(0, 0.35),
      heading().opacity(0, 0.35),
      shieldTag().opacity(0, 0.35),
      ...calls.map((c) => c().opacity(0, 0.35)),
      endCard().opacity(1, 0.45, easeOutCubic),
    );
    const idle = budget - T();
    if (idle > 0) yield* waitFor(idle);
  })(), w());
});
