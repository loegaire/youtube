// SHORT 02 — JAVASCRIPT'S INHERITED RECIPE BOOK.
// Vertical re-stage of master scene 01 / shot 2 (span 82.700 + 35.533 s).
// TEMPLATE v2: the Lookup Chain is re-drawn as a vertical spine (1080 wide),
// one detail card below shows the active level, 30px+ type everywhere.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutCubic,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { C, CaptionRail, MONO, ShortBackdrop, ShotRunner, Chip, FA, pacer } from "../components";

const D: Record<string, number> = { "0": 35.53333333333333 };

const CAPS: Record<string, string> = {
  "0": "To see why, picture JavaScript's prototype chain as an inherited recipe book. Every plain object starts like a thin notepad holding only its own keys, such as name equals wiener. Ask for a property it lacks, like toString, and JavaScript walks The Lookup Chain: first the object, next any custom prototype, then the shared master book Object dot prototype, stopping at null. On standard objects, __proto__ points straight up that chain.",
};

const CHAIN = [
  { label: "Object", sub: "your own keys", color: C.obj },
  { label: "Prototype", sub: "custom prototype", color: C.proto },
  { label: "Object.prototype", sub: "shared master book", color: C.proto },
  { label: "null", sub: "hard end stop", color: C.muted },
];
const ROW_Y = [-680, -552, -424, -296];

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const w0 = createRef<Node>();
  const rows = CHAIN.map(() => createRef<Node>());
  const boxes = CHAIN.map(() => createRef<Rect>());
  const labels = CHAIN.map(() => createRef<Txt>());
  const subs = CHAIN.map(() => createRef<Txt>());
  const cursor0 = createRef<Rect>();
  const card0 = createRef<Rect>();
  const cardTitle0 = createRef<Txt>();
  const cardCode0 = createRef<Txt>();
  const cardLine0 = createRef<Txt>();
  const cardStatus0 = createRef<Txt>();
  const note0 = createRef<Node>();

  view.add(
    <>
      <ShortBackdrop tag="Inherited recipe book" index="02 / 05" />
      <Node ref={w0} opacity={0}>
        {CHAIN.map((n, i) => (
          <Node ref={rows[i]} y={ROW_Y[i]} opacity={0}>
            <Rect ref={boxes[i]} width={940} height={112} fill={n.label === "null" ? C.canvas : C.panel} stroke={n.color} lineWidth={2.5}>
              <Txt ref={labels[i]} text={n.label} fill={n.color} fontFamily={MONO} fontSize={38} fontWeight={700} x={-430} offsetX={-1} y={-18} />
              <Txt ref={subs[i]} text={n.sub} fill={C.muted} fontFamily={MONO} fontSize={30} x={-430} offsetX={-1} y={28} />
            </Rect>
            {i < 3 ? (
              <Line points={[[470, 56], [470, 66]]} stroke={C.rule} lineWidth={3} endArrow arrowSize={14} />
            ) : null}
          </Node>
        ))}
        <Rect ref={cursor0} width={24} height={24} fill={C.amber} rotation={45} x={500} y={ROW_Y[0]} opacity={0} />

        <Rect ref={card0} y={80} opacity={0} width={960} height={320} fill={C.panel} stroke={C.obj} lineWidth={3}>
          <Txt ref={cardTitle0} text="" fill={C.obj} fontFamily={MONO} fontSize={34} fontWeight={800} letterSpacing={2} x={-440} offsetX={-1} y={-118} />
          <Rect width={900} height={2} x={0} y={-80} fill={C.rule} />
          <Txt ref={cardCode0} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={30} x={-440} offsetX={-1} y={-38} />
          <Txt ref={cardLine0} text="" fill={C.ink} fontFamily={MONO} fontSize={32} x={-440} offsetX={-1} y={12} />
          <Txt ref={cardStatus0} text="" fill={C.muted} fontFamily={MONO} fontSize={30} x={-440} offsetX={-1} y={66} />
        </Rect>

        <Node ref={note0} y={420} opacity={0}>
          <Chip text="__proto__ → one hop up this chain" color={C.amber} size={30} />
        </Node>
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);

  const setCard = (title: string, code: string, line: string, status: string, color: string) => {
    cardTitle0().text(title);
    cardTitle0().fill(color);
    cardCode0().text(code);
    cardLine0().text(line);
    cardStatus0().text(status);
    card0().stroke(color);
  };

  const highlight = function* (i: number, color: string, d = 0.3): ThreadGenerator {
    labels[i]().fill(color);
    subs[i]().fill(C.ink);
    yield* all(boxes[i]().stroke(color, d), boxes[i]().lineWidth(5, d));
  };

  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.45, easeOutCubic);
      card0().opacity(0);
      note0().opacity(0);

      // the chain builds top to bottom
      for (let i = 0; i < 4; i++) {
        rows[i]().position.y(ROW_Y[i] + 22);
        yield* all(rows[i]().opacity(1, 0.3, easeOutCubic), rows[i]().position.y(ROW_Y[i], 0.34, easeOutCubic));
      }
      yield* p.at(0.06);
      yield* card0().opacity(1, 0.3, easeOutCubic);

      // level 0 — the thin notepad
      yield* p.at(0.1);
      setCard("THIN NOTEPAD", 'const user = { name: "wiener" };', "own keys only: name = wiener", "toString ?   → not here", C.obj);
      yield* highlight(0, C.obj, 0.32);
      cursor0().opacity(1);
      cursor0().position([500, ROW_Y[0]]);

      // level 1 — the department binder
      yield* p.at(0.24);
      setCard("DEPARTMENT BINDER", "Prototype — shared recipes for this department", "only this department inherits it", "toString ?   → not here either", C.proto);
      yield* all(highlight(1, C.proto, 0.32), cursor0().position.y(ROW_Y[1], 0.4, easeInOutCubic));

      // level 2 — the kitchen master book
      yield* p.at(0.38);
      setCard("KITCHEN MASTER BOOK", "Object.prototype — every object reads it", "one book, shared by every plain object", "toString()   ✓ FOUND", C.proto);
      yield* all(highlight(2, C.proto, 0.36), cursor0().position.y(ROW_Y[2], 0.4, easeInOutCubic));

      // level 3 — null stops the walk
      yield* p.at(0.52);
      setCard("NULL", "end of the chain", "nothing above this level", "stop — no more books", C.muted);
      yield* all(highlight(3, C.dim, 0.3), cursor0().position.y(ROW_Y[3], 0.4, easeInOutCubic));

      // walk back up: the answer lives in the shared book
      yield* p.at(0.64);
      setCard("KITCHEN MASTER BOOK", "Object.prototype — every object reads it", "one book, shared by every plain object", "toString()   ✓ FOUND", C.proto);
      yield* all(cursor0().position.y(ROW_Y[2], 0.45, easeInOutCubic), boxes[2]().lineWidth(6, 0.4));

      yield* p.at(0.76);
      note0().opacity(1);
      yield* all(boxes[0]().stroke(C.mint, 0.3), boxes[1]().stroke(C.mint, 0.3), boxes[2]().stroke(C.mint, 0.3));
      yield* p.at(0.88);
      cursor0().opacity(0);
      yield* p.end();
    })(),
    w0(),
  );
});
