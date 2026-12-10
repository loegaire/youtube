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
  const cap = new CaptionRail({ y: 660 });
  // ---- TEMPLATE v2 captions: 940px panel, 44px type, max 3 lines ----
  const capPanel = cap.children()[0] as Rect;
  capPanel.width(940).height(200).y(0).fill("#111713B8").lineWidth(0);
  (capPanel.children()[0] as Rect).width(12);
  const railTxt = cap.txt();
  railTxt.width(880).fontSize(44).lineHeight(54);
  cap.y(770);
  const stage = createRef<Node>();

  view.add(
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      <Node y={-828}>
        <Txt text="THE FIX" fill={C.mintSoft} fontFamily={MONO} fontSize={40} letterSpacing={6} />
      </Node>
      <Node scale={1.25} x={0} y={-20}>
      <Node ref={stage} />
      </Node>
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
      <Node ref={heading} y={-392} opacity={0}>
        <Txt text="THE AUTH JOURNEY" fill={C.ink} fontFamily={MONO} fontSize={34} fontWeight={800} letterSpacing={6} />
      </Node>
      <AuthJourney ref={aj} y={-176} doors opacity={0} />
      {CALLS.map(([n, head], i) => (
        <Node key={String(i)} ref={calls[i]} x={0} y={0} opacity={0}>
          <Node x={0} y={[-360, -120, 120, 360][i]}>
            <Rect width={620} height={200} fill={C.panel} stroke={C.rule} lineWidth={3}>
              <Rect width={10} height={200} x={-305} fill={C.mint} />
              <Txt text={n} fill={C.mint} fontFamily={MONO} fontSize={54} fontWeight={800} x={-262} />
              <Txt text={head} fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} letterSpacing={1} x={10} />
            </Rect>
          </Node>
        </Node>
      ))}
      <Node ref={shieldTag} y={236} opacity={0}>
        <Chip text={`${FA.shieldHalved}  every side door locked  ·  reset · MFA · email change`} color={C.mint} size={20} />
      </Node>
      <Node ref={endCard} y={0} opacity={0}>
        <Rect width={1920} height={1080} fill={C.canvas} />
        <Txt text="AUTHENTICATION" fill={C.ink} fontFamily={MONO} fontSize={84} fontWeight={800} letterSpacing={8} y={-40} />
        <Txt text="EVERY BUG IS A BROKEN LINK" fill={C.mint} fontFamily={MONO} fontSize={30} letterSpacing={6} y={70} />
        <Rect width={520} height={6} y={130} fill={C.mint} />
        <Txt text="PortSwigger Web Security Academy  ·  Authentication" fill={C.muted} fontFamily={MONO} fontSize={17} y={190} />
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
    heading().opacity(0);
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
    shieldTag().opacity(0);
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
