// Scene 06 — OUTRO: coat-check callback with a real check, DENIED stamp, end card.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  MONO,
  Person,
  Stamp,
  Tag,
  cameraTravel,
} from "../components";
import { Line } from "@motion-canvas/2d";

const D: Record<string, number> = { "17": 13.9, "18": 5.0 };

const CAPS: Record<string, string> = {
  "17": "Random IDs make guessing harder — sure. But never rely on obscurity.",
};

function Ticket({ num, ...rest }: { num: string } & Record<string, any>) {
  return (
    <Node {...rest}>
      <Rect width={220} height={96} fill={C.panel} stroke={C.mintSoft} lineWidth={3}>
        <Rect width={220} height={30} y={-33} fill={C.raised}>
          <Txt text={`${FA.ticket}  COAT CHECK`} fill={C.mintSoft} fontFamily={MONO} fontSize={17} />
        </Rect>
        <Line points={[[-110, -16], [110, -16]]} stroke={C.rule} lineWidth={2} lineDash={[8, 6]} />
        <Txt text={num} fill={C.amber} fontFamily={MONO} fontSize={40} fontWeight={700} y={22} />
      </Rect>
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const root = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="THE CHECKOUT" index="06" />
      <Node ref={stage}>
        <Node ref={root} />
      </Node>
      {cap}
    </>,
  );

  function* shot(id: string, body: ThreadGenerator) {
    const d = D[id];
    cap.set(CAPS[id] ?? "");
    cap.opacity(0);
    yield* all(
      clock(d, d, linear),
      (function* (): ThreadGenerator {
        if (CAPS[id]) yield* cap.opacity(1, 0.3);
        yield* body;
        yield* cap.opacity(0, 0.3);
      })(),
    );
  }

  // --- shot 17: coat check callback -------------------------------------------
  const world = createRef<Node>();
  const bob = createRef<Node>();
  const ticket = createRef<Node>();
  const booth = createRef<Node>();
  const attendant = createRef<Node>();
  const badgeCheck = createRef<Node>();
  const denied = createRef<Node>();

  root().add(
    <Node ref={world} opacity={0}>
      {/* hook rail */}
      <Line points={[[-700, -220], [400, -220]]} stroke={C.rule} lineWidth={5} />
      {[-560, -380, -200].map((x, i) => (
        <Node x={x}>
          <Line points={[[0, -66], [0, -30]]} stroke={C.muted} lineWidth={4} />
          <Txt text={`104${i}`} fill={C.muted} fontFamily={MONO} fontSize={20} y={44} />
        </Node>
      ))}
      <Node x={-20}>
        <Line points={[[0, -66], [0, -30]]} stroke={C.muted} lineWidth={4} />
        <Rect width={130} height={86} y={-48} fill={C.panel} stroke={C.amber} lineWidth={3}>
          <Txt text={FA.briefcase} fontFamily={MONO} fontSize={36} fill={C.amber} />
        </Rect>
        <Txt text="1043" fill={C.muted} fontFamily={MONO} fontSize={20} y={64} />
        <Tag text="NAME TAG: MALLORY" color={C.muted} size={17} y={116} />
      </Node>
      {/* booth + attendant */}
      <Node ref={booth} x={560} y={-30}>
        <Rect width={430} height={560} fill={C.panel} stroke={C.mint} lineWidth={3} clip>
          <Rect width={430} height={52} y={-254} fill={C.raised}>
            <Txt text={`${FA.warehouse}  COAT CHECK`} fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={700} x={-197} offsetX={-1} />
          </Rect>
          <Rect width={430} height={2} y={-228} fill={C.rule} />
          <Node ref={attendant} y={30} scale={1.15}>
            <Person name="ATTENDANT" color={C.mint} />
          </Node>
          <Txt text={"CHECKS ID \u00b7 EVERY TIME"} fill={C.mint} fontFamily={MONO} fontSize={19} fontWeight={700} y={196} letterSpacing={2} />
        </Rect>
      </Node>
      {/* bob + altered ticket */}
      <Node ref={bob} x={-450} y={130} scale={1.2}>
        <Person name="BOB" color={C.amber} />
      </Node>
      <Node ref={ticket} x={-140} y={90} scale={1.05} opacity={0}>
        <Ticket num="1043" />
      </Node>
      {/* badge vs name tag comparison */}
      <Node ref={badgeCheck} x={-140} y={330} opacity={0}>
        <Rect width={520} height={64} fill={C.panel} stroke={C.coral} lineWidth={2.5}>
          <Txt text={`${FA.idBadge} BOB`} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={700} x={-180} />
          <Txt text={FA.xmark} fontFamily={MONO} fontSize={30} fill={C.coral} x={0} />
          <Txt text={`MALLORY ${FA.briefcase}`} fill={C.amber} fontFamily={MONO} fontSize={24} fontWeight={700} x={170} />
        </Rect>
      </Node>
      {/* denied stamp */}
      <Node ref={denied} x={560} y={40} opacity={0}>
        <Stamp text="DENIED" w={360} />
      </Node>
    </Node>,
  );

  // @shot 17
  yield* shot("17", (function* (): ThreadGenerator {
    let t = 0;
    yield* world().opacity(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* cameraTravel(world(), "push", 0.8);
    t += 0.8;
    // bob slides the altered ticket
    yield* ticket().opacity(1, 0.2);
    t += 0.2;
    yield* ticket().position([240, 130], 0.9, easeInOutCubic);
    t += 0.9;
    // attendant actually checks: badge vs name tag
    yield* all(
      badgeCheck().opacity(1, 0.35, easeOutCubic),
      badgeCheck().y(300, 0.35, easeOutCubic),
      cameraTravel(stage(), "tilt-right", 0.9),
    );
    t += 0.9;
    yield* badgeCheck().y(330, 0.25, easeInOutCubic);
    t += 0.25;
    // head shake: no
    yield* attendant().rotation(7, 0.22, easeInOutCubic);
    t += 0.22;
    yield* attendant().rotation(-7, 0.3, easeInOutCubic);
    t += 0.3;
    yield* attendant().rotation(0, 0.22, easeInOutCubic);
    t += 0.22;
    // DENIED
    denied().scale(2.4, 0);
    denied().rotation(-10, 0);
    yield* all(
      denied().opacity(1, 0.15, easeOutCubic),
      denied().scale(1, 0.15, easeOutCubic),
      denied().rotation(-3, 0.15, easeOutCubic),
    );
    t += 0.15;
    yield* cameraTravel(stage(), "pull", 0.9);
    t += 0.9;
    yield* waitFor(Math.max(0.02, D["17"] - 0.6 - t));
  })());

  // --- shot 18: end card ---------------------------------------------------------
  const endWrap = createRef<Node>();
  const l1 = createRef<Txt>();
  const l2 = createRef<Txt>();
  const l3 = createRef<Txt>();
  const bar = createRef<Rect>();

  root().add(
    <Node ref={endWrap} opacity={0}>
      <Txt ref={l1} text="AUTHENTICATE THE USER." fill={C.mint} fontFamily={MONO} fontSize={72} fontWeight={800} y={-90} opacity={0} />
      <Txt ref={l2} text="AUTHORIZE THE OBJECT." fill={C.amber} fontFamily={MONO} fontSize={72} fontWeight={800} y={10} opacity={0} />
      <Rect ref={bar} width={640} height={4} y={92} fill={C.rule} />
      <Txt ref={l3} text="IDOR — INSECURE DIRECT OBJECT REFERENCE" fill={C.muted} fontFamily={MONO} fontSize={24} letterSpacing={4} y={140} opacity={0} />
    </Node>,
  );

  // @shot 18
  yield* shot("18", (function* (): ThreadGenerator {
    let t = 0;
    yield* world().opacity(0, 0.4, easeInCubic);
    t += 0.4;
    yield* endWrap().opacity(1, 0.3);
    t += 0.3;
    yield* all(l1().opacity(1, 0.5, easeOutCubic), l1().y(-100, 0.5, easeOutCubic));
    t += 0.5;
    yield* all(l2().opacity(1, 0.5, easeOutCubic), l2().y(0, 0.5, easeOutCubic));
    t += 0.5;
    yield* all(l3().opacity(1, 0.5, easeOutCubic), l3().y(130, 0.5, easeOutCubic));
    t += 0.5;
    // ambient breath on the rule
    bar().opacity(() => 0.6 + 0.4 * Math.abs(Math.sin(clock() * 2)));
    yield* waitFor(Math.max(0.02, D["18"] - 0.6 - t));
  })());
});
