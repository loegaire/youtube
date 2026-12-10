// Scene 01 — THE HOOK: coat-check parable, then the same crime in a browser.
// Timing rule: every shot body consumes exactly (D[id] - 0.6) via the `t` ledger;
// the shot() wrapper adds two 0.3s caption fades, so scene duration === sum(D).
import { Circle, Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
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
  Browser,
  InvoiceDoc,
  Person,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "0": 3.0, "1": 11.02, "2": 12.94 };

const CAPS: Record<string, string> = {
  "1": "Imagine walking up to a coat check, scratching out the number on your ticket, writing in someone else's — and the attendant just hands you their bag without asking a single question.",
  "2": "On the web, it's one of the most common — and devastating — security flaws in existence: IDOR, Insecure Direct Object Reference.",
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

function Jacket({ scale = 1, ...rest }: Record<string, any>) {
  return (
    <Node {...rest} scale={scale}>
      <Rect width={40} height={48} y={4} fill={C.coral} />
      <Rect width={14} height={38} x={-27} y={0} rotation={10} fill={C.coral} />
      <Rect width={14} height={38} x={27} y={0} rotation={-10} fill={C.coral} />
      <Rect width={12} height={16} y={-14} fill={C.canvas} />
      <Line points={[[-6, -18], [0, -8], [6, -18]]} stroke={C.canvas} lineWidth={3} />
    </Node>
  );
}

function Hook({ n, item, color, x }: { n: string; item: string; color: string; x: number }) {
  return (
    <Node x={x}>
      <Line points={[[0, -46], [0, -10]]} stroke={C.muted} lineWidth={4} />
      <Circle width={16} height={16} y={-50} stroke={C.muted} lineWidth={3} fill={C.canvas} />
      <Txt text={n} fill={C.muted} fontFamily={MONO} fontSize={20} y={24} />
      {item ? (
        <Rect width={110} height={64} y={-28} fill={C.panel} stroke={color} lineWidth={2.5}>
          <Txt text={item} fontFamily={MONO} fontSize={30} fill={color} />
        </Rect>
      ) : null}
    </Node>
  );
}

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const titleWrap = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="WEB SECURITY EXPLAINER" index="01" />
      <Node ref={stage}>
        <Node ref={titleWrap}>
          <Txt
            text="IDOR"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={190}
            fontWeight={800}
            letterSpacing={10}
            y={-70}
            opacity={0}
          />
          <Txt
            text="The Simplest Bug That Breaks the Web"
            fill={C.mint}
            fontFamily={MONO}
            fontSize={40}
            fontWeight={700}
            y={80}
            opacity={0}
          />
          <Txt
            text="INSECURE DIRECT OBJECT REFERENCE"
            fill={C.muted}
            fontFamily={MONO}
            fontSize={22}
            letterSpacing={6}
            y={150}
            opacity={0}
          />
          <Rect width={620} height={4} y={22} fill={C.amber} opacity={0} />
        </Node>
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

  // @shot 0 — title card
  yield* shot("0", (function* (): ThreadGenerator {
    let t = 0;
    const title = titleWrap().children();
    yield* all(title[0].opacity(1, 0.6, easeOutCubic), title[0].scale(1.06, 0.6, easeOutCubic));
    t += 0.6;
    yield* all(
      title[1].opacity(1, 0.5, easeOutCubic),
      title[2].opacity(1, 0.5, easeOutCubic),
      title[3].opacity(1, 0.5, easeOutCubic),
    );
    t += 0.5;
    yield* title[0].y(-58, 1.0, easeInOutCubic);
    t += 1.0;
    yield* all(titleWrap().opacity(0, 0.45, easeInCubic), titleWrap().scale(0.96, 0.45, easeInCubic));
    t += 0.45;
    yield* waitFor(Math.max(0.02, D["0"] - 0.6 - t));
  })());

  // --- shot 1: coat check --------------------------------------------------
  const world = createRef<Node>();
  const alice = createRef<Node>();
  const bob = createRef<Node>();
  const ticket = createRef<Node>();
  const strike = createRef<Line>();
  const three = createRef<Txt>();
  const noQuestions = createRef<Node>();
  const jacket = createRef<Node>();
  const caseItem = createRef<Node>();

  stage().add(
    <Node ref={world} opacity={0}>
      {/* hook rail + numbered hooks */}
      <Line points={[[-780, -196], [420, -196]]} stroke={C.rule} lineWidth={5} />
      <Node>
        <Hook n="1040" item="" color={C.mintSoft} x={-680} />
        <Hook n="1041" item="" color={C.mintSoft} x={-500} />
        <Node x={-320}>
          <Line points={[[0, -46], [0, -10]]} stroke={C.muted} lineWidth={4} />
          <Circle width={16} height={16} y={-50} stroke={C.muted} lineWidth={3} fill={C.canvas} />
          <Txt text="1042" fill={C.muted} fontFamily={MONO} fontSize={20} y={24} />
          <Rect width={110} height={64} y={-28} fill={C.panel} stroke={C.coral} lineWidth={2.5} />
          <Jacket y={-28} scale={0.9} />
        </Node>
        <Hook n="1043" item={FA.briefcase} color={C.amber} x={-140} />
      </Node>
      {/* traveling pickups */}
      <Node ref={jacket} x={-320} y={-140} opacity={0}>
        <Rect width={130} height={86} fill={C.panel} stroke={C.coral} lineWidth={3} />
        <Jacket scale={1.1} />
      </Node>
      <Node ref={caseItem} x={-140} y={-140} opacity={0}>
        <Rect width={130} height={86} fill={C.panel} stroke={C.amber} lineWidth={3}>
          <Txt text={FA.briefcase} fontFamily={MONO} fontSize={36} fill={C.amber} />
        </Rect>
      </Node>
      {/* counter */}
      <Rect width={1240} height={26} y={210} x={-180} fill={C.raised} stroke={C.mint} lineWidth={2.5} />
      <Rect width={1240} height={110} y={286} x={-180} fill={C.panel} stroke={C.rule} lineWidth={2} />
      <Txt text="PLEASE PRESENT TICKET" fill={C.muted} fontFamily={MONO} fontSize={22} y={286} x={-180} letterSpacing={4} />
      {/* attendant booth */}
      <Node x={560} y={-40}>
        <Rect width={430} height={560} fill={C.panel} stroke={C.mint} lineWidth={3} clip>
          <Rect width={430} height={52} y={-254} fill={C.raised}>
            <Txt text={`${FA.warehouse}  COAT CHECK`} fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={700} x={-197} offsetX={-1} />
          </Rect>
          <Rect width={430} height={2} y={-228} fill={C.rule} />
          <Node y={30} scale={1.15}>
            <Person name="ATTENDANT" color={C.mint} />
          </Node>
          <Txt text="№ 1040 – 1043" fill={C.muted} fontFamily={MONO} fontSize={20} y={196} />
        </Rect>
      </Node>
      {/* people */}
      <Node ref={alice} x={-790} y={120} scale={1.25}>
        <Person name="ALICE" color={C.mint} />
      </Node>
      <Node ref={bob} x={-1240} y={120} scale={1.25} opacity={0}>
        <Person name="BOB" color={C.amber} />
      </Node>
      {/* the ticket */}
      <Node ref={ticket} x={-700} y={110} scale={1.1} opacity={0}>
        <Ticket num="1042" />
        <Line
          ref={strike}
          points={[[36, 8], [58, 32]]}
          stroke={C.coral}
          lineWidth={6}
          opacity={0}
        />
        <Txt ref={three} text="3" fill={C.amber} fontFamily={MONO} fontSize={44} fontWeight={700} x={46} y={22} opacity={0} />
      </Node>
      {/* attendant indifference chip */}
      <Node ref={noQuestions} x={560} y={-300} opacity={0}>
        <Rect width={420} height={54} fill={C.panel} stroke={C.coral} lineWidth={2}>
          <Txt text="NO QUESTIONS ASKED" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} letterSpacing={2} />
        </Rect>
      </Node>
    </Node>,
  );

  // @shot 1 — the coat check parable
  yield* shot("1", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["1"] - 0.6;

    // build the set + Alice presents ticket #1042
    yield* world().opacity(1, 0.6, easeOutCubic);
    t += 0.6;
    yield* cameraTravel(world(), "push", 0.8);
    t += 0.8;
    yield* all(
      ticket().opacity(1, 0.25),
      ticket().position([-560, 130], 0.9, easeInOutCubic),
    );
    t += 0.9;
    // attendant grabs the red jacket off hook 1042, hands it over — no ID check
    yield* jacket().opacity(1, 0.2);
    t += 0.2;
    yield* all(
      jacket().position([-640, 100], 1.0, easeInOutCubic),
      cameraTravel(world(), "track-right", 1.0),
    );
    t += 1.0;
    yield* jacket().opacity(0, 0.25);
    t += 0.25;
    // Bob walks in holding ticket #1042
    yield* all(bob().x(-450, 0.8, easeOutCubic), bob().opacity(1, 0.5));
    t += 0.8;
    yield* cameraTravel(world(), "track-left", 0.8);
    t += 0.8;
    // scratch out the 2, write a 3
    yield* strike().opacity(1, 0.35, easeInCubic);
    t += 0.35;
    yield* three().opacity(1, 0.3, easeOutCubic);
    t += 0.3;
    yield* all(three().scale(1.35, 0.15), ticket().rotation(3, 0.15));
    t += 0.15;
    yield* all(three().scale(1, 0.2), ticket().rotation(0, 0.2));
    t += 0.2;
    // slides #1043 across the counter
    yield* all(
      ticket().position([180, 170], 1.0, easeInOutCubic),
      ticket().rotation(-5, 1.0),
    );
    t += 1.0;
    // attendant doesn't look up — briefcase from hook 1043, straight to Bob
    yield* noQuestions().opacity(1, 0.3);
    t += 0.3;
    yield* caseItem().opacity(1, 0.2);
    t += 0.2;
    yield* all(
      caseItem().position([-450, 130], 1.3, easeInOutCubic),
      cameraTravel(world(), "drop", 1.3),
    );
    t += 1.3;
    yield* caseItem().opacity(0, 0.3);
    t += 0.3;
    yield* waitFor(Math.max(0.02, budget - t));
  })());

  // --- shot 2: same crime, in a browser -------------------------------------
  const browserWrap = createRef<Node>();
  const browser = createRef<Browser>();
  const invoice = createRef<Node>();
  const idorBanner = createRef<Rect>();
  const snap = createRef<Line>();

  stage().add(
    <Node ref={browserWrap} opacity={0}>
      <Browser ref={browser} y={-30} url="https://bankapp.com/invoices/1042" w={1140} h={600} />
      <InvoiceDoc ref={invoice} invId="#1043" owner="BOB" ownerColor={C.amber} y={70} opacity={0} />
      <Rect ref={idorBanner} width={1240} height={130} y={-408} fill={C.panel} stroke={C.coral} lineWidth={3} opacity={0}>
        <Txt text="IDOR" fill={C.coral} fontFamily={MONO} fontSize={56} fontWeight={800} x={-520} offsetX={-1} letterSpacing={6} />
        <Txt text="INSECURE DIRECT OBJECT REFERENCE" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={700} x={130} />
      </Rect>
      <Line ref={snap} points={[[-960, 0], [960, 0]]} stroke={C.mint} lineWidth={6} opacity={0} />
    </Node>,
  );

  // @shot 2 — ticket snaps into an address bar
  yield* shot("2", (function* (): ThreadGenerator {
    let t = 0;
    const budget = D["2"] - 0.6;
    const b = browser();
    world().opacity(0);
    ticket().opacity(0);

    // snap flash + browser in
    browserWrap().opacity(1);
    snap().opacity(0.9, 0.12);
    t += 0.12;
    yield* snap().opacity(0, 0.35);
    t += 0.35;
    yield* all(
      b.opacity(1, 0.5, easeOutCubic),
      b.scale(0.94, 0.5, easeOutCubic),
      cameraTravel(stage(), "push", 0.9),
    );
    t += 0.9;
    // caret blinks at the id
    b.caret().opacity(1, 0.15);
    t += 0.15;
    yield* waitFor(0.4);
    t += 0.4;
    // delete 1042
    for (let i = 3; i >= 0; i--) {
      b.id().text("1042".slice(0, i));
      yield* waitFor(0.13);
      t += 0.13;
    }
    // type 1043
    for (let i = 1; i <= 4; i++) {
      b.id().text("1043".slice(0, i));
      yield* waitFor(0.16);
      t += 0.16;
    }
    // enter — green flash, someone else's invoice loads
    b.flash().opacity(0.28, 0.12);
    t += 0.12;
    yield* all(b.flash().opacity(0, 0.55), b.caret().opacity(0, 0.2));
    t += 0.55;
    yield* all(invoice().opacity(1, 0.5, easeOutCubic), invoice().y(40, 0.5, easeOutCubic));
    t += 0.5;
    // name the flaw
    yield* all(
      idorBanner().opacity(1, 0.45, easeOutCubic),
      cameraTravel(stage(), "pull", 1.0),
    );
    t += 1.0;
    yield* waitFor(Math.max(0.02, budget - t));
  })());
});
