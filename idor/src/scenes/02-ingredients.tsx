// Scene 02 — THE THREE INGREDIENTS: OWASP context, object, reference, missing
// authorization, snap-together shockwave, vault unlock.
import { Circle, Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  sequence,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  Backdrop,
  CaptionRail,
  C,
  FA,
  MONO,
  IngredientBlock,
  OwaspStack,
  Tag,
  VaultDoor,
  cameraTravel,
  cascadeIn,
} from "../components";

const D: Record<string, number> = { "3": 7.34, "4": 11.66, "5": 7.5, "6": 4.62 };

const CAPS: Record<string, string> = {
  "3": "IDOR sits right inside the number-one category of the OWASP Top 10: Broken Access Control.",
  "4": "Every IDOR vulnerability is built from just three ingredients. First, an object — like an invoice, a private message, or an account profile.",
  "5": "Second, a direct reference to that object — like a database ID or a filename.",
  "6": "And third, a missing authorization check on the server.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const root = createRef<Node>();

  view.add(
    <>
      <Backdrop tag="ANATOMY OF THE BUG" index="02" />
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

  // rows sit in a Layout — animate opacity/scale only (layout owns position)
  function* popRows(rows: Node[], stagger = 0.09, d = 0.5): ThreadGenerator {
    for (const r of rows) {
      r.opacity(0);
      r.scale(0.92);
    }
    yield* sequence(
      stagger,
      ...rows.map((r) =>
        all(r.opacity(1, d, easeOutCubic), r.scale(1, d, easeOutBack)),
      ),
    );
  }

  // --- shot 3: OWASP Top 10 -------------------------------------------------
  const owaspWrap = createRef<Node>();
  const stack = createRef<OwaspStack>();
  const a01Callout = createRef<Node>();

  root().add(
    <Node ref={owaspWrap} opacity={0}>
      <OwaspStack ref={stack} x={-280} y={-10} />
      <Node ref={a01Callout} x={430} y={-20} opacity={0}>
        <Txt text="A01" fill={C.amber} fontFamily={MONO} fontSize={110} fontWeight={800} y={-90} />
        <Txt text="BROKEN ACCESS CONTROL" fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={700} y={10} />
        <Rect width={560} height={2} y={48} fill={C.rule} />
        <Tag text={`${FA.bug} IDOR LIVES INSIDE`} color={C.coral} size={24} y={92} />
      </Node>
    </Node>,
  );

  // @shot 3
  yield* shot("3", (function* (): ThreadGenerator {
    let t = 0;
    yield* owaspWrap().opacity(1, 0.4, easeOutCubic);
    t += 0.4;
    yield* popRows(stack().allRows(), 0.09, 0.5);
    t += 0.5 + 5 * 0.09;
    yield* all(
      stack().row("A01").scale(1.05, 0.5, easeOutCubic),
      a01Callout().opacity(1, 0.5, easeOutCubic),
      a01Callout().x(410, 0.5, easeOutCubic),
      cameraTravel(stage(), "tilt-right", 0.9),
    );
    t += 0.9;
    yield* stack().row("A01").lineWidth(5, 0.35, easeOutCubic);
    t += 0.35;
    yield* stack().row("A01").lineWidth(3, 0.35, easeInOutCubic);
    t += 0.35;
    yield* waitFor(Math.max(0.02, D["3"] - 0.6 - t));
  })());

  // --- shots 4–6: the three ingredients -------------------------------------
  const buildWrap = createRef<Node>();
  const slots = createRef<Node>();
  const b1 = createRef<Node>();
  const b2 = createRef<Node>();
  const b3 = createRef<Node>();
  const objectIcons = createRef<Node>();
  const refTag = createRef<Node>();
  const shock = createRef<Circle>();
  const vault = createRef<Node>();
  const vaultDoor = createRef<VaultDoor>();

  root().add(
    <Node ref={buildWrap} opacity={0}>
      <Txt text="EVERY IDOR NEEDS THREE INGREDIENTS" fill={C.muted} fontFamily={MONO} fontSize={24} fontWeight={700} letterSpacing={3} y={-330} />
      {/* empty slots */}
      <Node ref={slots}>
        {[-560, 0, 560].map((x) => (
          <Rect
            width={500}
            height={270}
            x={x}
            y={-30}
            stroke={C.rule}
            lineWidth={2}
            lineDash={[12, 10]}
            fill={C.panel}
            opacity={0.6}
          />
        ))}
      </Node>
      <Node>
        <IngredientBlock
          ref={b1}
          n="01"
          icon={FA.fileInvoice}
          title="OBJECT"
          sub="invoice · private message · account profile"
          accent={C.mint}
          x={-560}
          y={-30}
          opacity={0}
        />
        <IngredientBlock
          ref={b2}
          n="02"
          icon={FA.key}
          title="DIRECT REFERENCE"
          sub="database ID · filename · path"
          accent={C.amber}
          x={0}
          y={-30}
          opacity={0}
        />
        <IngredientBlock
          ref={b3}
          n="03"
          icon={FA.unlock}
          title="MISSING AUTHORIZATION"
          sub="the server never asks who owns it"
          accent={C.coral}
          x={560}
          y={-30}
          opacity={0}
        />
        {/* object examples under block 1 */}
        <Node ref={objectIcons} x={-560} y={170} opacity={0}>
          {[
            [FA.fileInvoice, "invoice"],
            [FA.envelope, "message"],
            [FA.user, "profile"],
          ].map(([g, label], i) => (
            <Node x={(i - 1) * 170}>
              <Rect width={150} height={54} fill={C.raised} stroke={C.mintSoft} lineWidth={2}>
                <Txt text={g} fontFamily={MONO} fontSize={22} fill={C.mintSoft} x={-44} />
                <Txt text={label} fill={C.mintSoft} fontFamily={MONO} fontSize={19} x={22} />
              </Rect>
            </Node>
          ))}
        </Node>
        {/* glowing reference tag */}
        <Node ref={refTag} x={0} y={-230} opacity={0}>
          <Rect width={240} height={64} fill={C.raised} stroke={C.amber} lineWidth={3}>
            <Txt text="id=1042" fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={700} />
          </Rect>
          <Line points={[[0, 32], [0, 88]]} stroke={C.amber} lineWidth={3} endArrow arrowSize={14} />
        </Node>
        {/* shockwave */}
        <Circle ref={shock} width={80} height={80} stroke={C.mint} lineWidth={6} opacity={0} />
      </Node>
      {/* vault */}
      <Node ref={vault} x={640} y={-10} opacity={0}>
        <VaultDoor ref={vaultDoor} label="DATABASE" scale={0.9} />
      </Node>
    </Node>,
  );

  // @shot 4 — ingredient 1: the object
  yield* shot("4", (function* (): ThreadGenerator {
    let t = 0;
    yield* all(buildWrap().opacity(1, 0.4), cascadeIn(slots().children(), 0.08, 0.5));
    t += 0.9;
    yield* all(
      b1().opacity(1, 0.6, easeOutCubic),
      b1().y(-50, 0.6, easeOutCubic),
      cameraTravel(stage(), "tilt-left", 0.9),
    );
    t += 0.9;
    yield* all(
      objectIcons().opacity(1, 0.5, easeOutCubic),
      cascadeIn(objectIcons().children(), 0.1, 0.4),
    );
    t += 0.8;
    yield* waitFor(Math.max(0.02, D["4"] - 0.6 - t));
  })());

  // @shot 5 — ingredient 2: the direct reference
  yield* shot("5", (function* (): ThreadGenerator {
    let t = 0;
    yield* all(
      b2().opacity(1, 0.6, easeOutCubic),
      b2().y(-50, 0.6, easeOutCubic),
      cameraTravel(stage(), "tilt-right", 0.9),
    );
    t += 0.9;
    yield* all(refTag().opacity(1, 0.4, easeOutCubic), refTag().y(-250, 0.4, easeOutCubic));
    t += 0.4;
    const link = refTag().children()[1] as Line;
    yield* link.end(1, 0.5, easeOutCubic);
    t += 0.5;
    yield* refTag().scale(1.06, 0.25, easeOutCubic);
    t += 0.25;
    yield* refTag().scale(1, 0.25, easeInOutCubic);
    t += 0.25;
    yield* waitFor(Math.max(0.02, D["5"] - 0.6 - t));
  })());

  // @shot 6 — ingredient 3: missing authorization → snap → vault
  yield* shot("6", (function* (): ThreadGenerator {
    let t = 0;
    yield* all(
      b3().opacity(1, 0.6, easeOutCubic),
      b3().y(-50, 0.6, easeOutCubic),
      cameraTravel(stage(), "push", 0.9),
    );
    t += 0.9;
    // broken padlock flashes (icon glyph = rect > children[1])
    const lockIcon = (b3().children()[0] as Rect).children()[1] as Txt;
    for (let i = 0; i < 2; i++) {
      yield* lockIcon.opacity(0.35, 0.2, easeInCubic);
      t += 0.2;
      yield* lockIcon.opacity(1, 0.2, easeOutCubic);
      t += 0.2;
    }
    // blocks snap together
    yield* all(
      b1().x(-420, 0.55, easeInOutCubic),
      b2().x(-140, 0.55, easeInOutCubic),
      b3().x(140, 0.55, easeInOutCubic),
    );
    t += 0.55;
    // shockwave
    shock().opacity(0.7, 0);
    yield* all(shock().scale(4.2, 0.7, easeOutCubic), shock().opacity(0, 0.7, easeOutCubic));
    t += 0.7;
    // vault appears and unlocks
    yield* all(
      vault().opacity(1, 0.4, easeOutCubic),
      vault().x(600, 0.4, easeOutCubic),
      cameraTravel(stage(), "pull", 0.8),
    );
    t += 0.8;
    yield* vaultDoor().unlock(1.2);
    t += 1.2;
    yield* all(vaultDoor().x(240, 0.7, easeInOutCubic), vaultDoor().opacity(0.15, 0.7));
    t += 0.7;
    yield* waitFor(Math.max(0.02, D["6"] - 0.6 - t));
  })());
});
