// SHORT 01 — THE FORM FIELD THAT UNLOCKED ADMIN.
// Vertical re-stage of master scene 01 / shot 0 (span 0.000 + 32.500 s), authored
// for 1080x1920 (TEMPLATE v2): 30px+ body type, one focal layout, big captions.
import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { C, CaptionRail, FA, MONO, ShortBackdrop, ShotRunner, Stamp, typeText, pacer } from "../components";

const D: Record<string, number> = { "0": 32.5 };

const CAPS: Record<string, string> = {
  "0": "Here is an ordinary account settings form that saves your delivery address. Intercept the JSON update, tack on one extra nested key named __proto__ containing isAdmin true, and send it. Refresh the page, and the administrator panel unlocks immediately, even though your database record never changed. You did not edit your user row. You rewrote JavaScript's shared defaults. That bug is prototype pollution.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const w0 = createRef<Node>();
  const adminChip0 = createRef<Node>();
  const navLinks0 = createRef<Node>();
  const fields0 = [createRef<Node>(), createRef<Node>(), createRef<Node>()];
  const save0 = createRef<Node>();
  const req0 = createRef<Node>();
  const jsonBody0 = createRef<Node>();
  const protoLine0 = createRef<Txt>();
  const fwd0 = createRef<Node>();
  const unlock0 = createRef<Node>();
  const stamp0 = createRef<Node>();
  const flash0 = createRef<Rect>();

  view.add(
    <>
      <ShortBackdrop tag="The form field" index="01 / 05" />
      <Node ref={w0} opacity={0}>
        {/* ---- browser card: an ordinary settings form ---- */}
        <Rect width={980} height={600} y={-420} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
          <Rect width={980} height={64} y={-268} fill={C.raised}>
            <Rect x={-450} y={0} width={14} height={14} fill={C.dim} />
            <Rect x={-422} y={0} width={14} height={14} fill={C.dim} />
            <Rect x={-394} y={0} width={14} height={14} fill={C.dim} />
            <Txt
              text="https://shop.example/my-account"
              fill={C.silver}
              fontFamily={MONO}
              fontSize={30}
              x={-360}
              offsetX={-1}
            />
          </Rect>
          <Rect width={980} height={2} y={-236} fill={C.rule} />
          <Txt text="SHOP" fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={3} x={-450} offsetX={-1} y={-196} />
          <Node ref={navLinks0}>
            <Txt text="Home     My account" fill={C.muted} fontFamily={MONO} fontSize={30} x={450} offsetX={1} y={-196} />
          </Node>
          <Node ref={adminChip0} x={320} y={-196} opacity={0}>
            <Rect width={330} height={58} fill={C.canvas} stroke={C.coral} lineWidth={3}>
              <Txt text={`${FA.userShield}  Admin Panel`} fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={800} />
            </Rect>
          </Node>
          <Txt
            text="Change delivery address"
            fill={C.ink}
            fontFamily={MONO}
            fontSize={46}
            fontWeight={700}
            x={-450}
            offsetX={-1}
            y={-118}
          />
          {[
            { k: "address_line_1", v: "1 Main St" },
            { k: "city", v: "Leeds" },
            { k: "postcode", v: "LS1 1AA" },
          ].map((f, i) => (
            <Node ref={fields0[i]} y={-30 + i * 104}>
              <Txt text={f.k} fill={C.muted} fontFamily={MONO} fontSize={30} x={-450} offsetX={-1} y={-38} />
              <Rect width={880} height={66} x={-10} y={12} fill={C.canvas} stroke={C.rule} lineWidth={2}>
                <Txt text={f.v} fill={C.ink} fontFamily={MONO} fontSize={32} />
              </Rect>
            </Node>
          ))}
          <Node ref={save0} y={262}>
            <Rect width={280} height={60} x={-310} fill={C.raised} stroke={C.mint} lineWidth={2}>
              <Txt text="Save address" fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={700} />
            </Rect>
          </Node>
        </Rect>

        {/* ---- the intercepted JSON update ---- */}
        <Node ref={req0} y={300} opacity={0}>
          <Rect width={980} height={470} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
            <Rect width={980} height={58} y={-206} fill={C.raised}>
              <Txt text={`${FA.terminal}  PROXY · HTTP HISTORY`} fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={700} x={-470} offsetX={-1} />
            </Rect>
            <Rect width={980} height={2} y={-177} fill={C.rule} />
            <Node ref={jsonBody0}>
              <Txt text="POST /my-account/change-address" fill={C.ink} fontFamily={MONO} fontSize={30} x={-450} offsetX={-1} y={-142} />
              <Txt text="Content-Type: application/json" fill={C.muted} fontFamily={MONO} fontSize={30} x={-450} offsetX={-1} y={-102} />
              <Rect width={900} height={2} x={0} y={-76} fill={C.rule} />
              {[
                "{",
                '  "address_line_1": "1 Main St",',
                '  "city": "Leeds",',
                '  "postcode": "LS1 1AA",',
              ].map((t, i) => (
                <Txt key={String(i)} text={t} fill={C.code} fontFamily={MONO} fontSize={30} x={-450} offsetX={-1} y={-42 + i * 42} />
              ))}
              <Txt ref={protoLine0} text="" fill={C.coral} fontFamily={MONO} fontSize={30} fontWeight={700} x={-450} offsetX={-1} y={126} />
              <Txt text="}" fill={C.code} fontFamily={MONO} fontSize={30} x={-450} offsetX={-1} y={168} />
            </Node>
            <Node ref={fwd0} x={330} y={190}>
              <Rect width={260} height={64} fill={C.raised} stroke={C.mint} lineWidth={2}>
                <Txt text={`${FA.paperPlane}  FORWARD`} fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={700} />
              </Rect>
            </Node>
          </Rect>
        </Node>

        {/* ---- refresh: the admin panel unlocks ---- */}
        <Node ref={unlock0} y={280} opacity={0}>
          <Rect width={980} height={300} fill={C.panel} stroke={C.coral} lineWidth={3}>
            <Txt text={`${FA.userShield}  ADMIN PANEL`} fill={C.coral} fontFamily={MONO} fontSize={44} fontWeight={800} letterSpacing={2} y={-92} />
            <Rect width={840} height={2} y={-38} fill={C.rule} />
            <Txt text="your row:  wiener · address" fill={C.ink} fontFamily={MONO} fontSize={32} y={12} />
            <Txt text="isAdmin: column does not exist" fill={C.coral} fontFamily={MONO} fontSize={32} y={62} />
            <Txt text="the page check passed anyway" fill={C.muted} fontFamily={MONO} fontSize={30} y={112} />
          </Rect>
        </Node>
        <Node y={540}>
          <Stamp ref={stamp0} text="NO DATABASE WRITE" color={C.coral} size={28} rotate={-6} />
        </Node>
        <Rect ref={flash0} width={1080} height={1920} fill={C.ink} opacity={0} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS);
  yield* shots.run(
    "0",
    (function* (): ThreadGenerator {
      const p = pacer(clock, D["0"]);
      yield* w0().opacity(1, 0.45, easeOutCubic);
      req0().opacity(0);
      unlock0().opacity(0);
      save0().opacity(0);
      adminChip0().opacity(0);
      for (let i = 0; i < 3; i++) {
        fields0[i]().opacity(0);
        fields0[i]().position.y(-30 + i * 104 - 16);
      }

      yield* p.at(0.02);
      for (let i = 0; i < 3; i++) {
        yield* all(
          fields0[i]().opacity(1, 0.22, easeOutCubic),
          fields0[i]().position.y(-30 + i * 104, 0.26, easeOutCubic),
        );
      }
      yield* save0().opacity(1, 0.3, easeOutCubic);

      // intercept the JSON update
      yield* p.at(0.22);
      yield* all(req0().opacity(1, 0.35, easeOutCubic), req0().position.y(340, 0.4, easeOutCubic).to(300, 0.2));
      yield* p.at(0.27);
      yield* typeText(protoLine0(), '  "__proto__": { "isAdmin": true }', 46);
      yield* p.at(0.36);
      yield* all(fwd0().scale(1.12, 0.12, easeOutCubic), fwd0().scale(1, 0.18, easeOutCubic));

      // send: the request window takes the frame
      yield* p.at(0.44);
      yield* all(w0().scale(1.0, 0.2), req0().position.y(300, 0.2));
      yield* p.at(0.5);
      yield* req0().opacity(0, 0.3);

      // refresh: admin panel unlocks, database untouched
      yield* p.at(0.55);
      flash0().opacity(0.12);
      yield* all(
        flash0().opacity(0, 0.3),
        unlock0().opacity(1, 0.4, easeOutCubic),
        unlock0().position.y(300, 0.4, easeOutCubic).to(280, 0.2),
        adminChip0().opacity(1, 0.35, easeOutCubic),
        navLinks0().opacity(0, 0.3),
      );
      yield* p.at(0.62);
      yield* all(adminChip0().scale(1.12, 0.25, easeOutBack), adminChip0().scale(1, 0.25));
      yield* p.at(0.7);
      yield* all(stamp0().opacity(1, 0.4, easeOutCubic), stamp0().scale(1.12, 0.3, easeOutBack));
      yield* stamp0().scale(1, 0.2);
      yield* p.at(0.8);
      yield* adminChip0().scale(1.08, 0.3, easeOutCubic).to(1, 0.3);
      yield* p.end();
    })(),
    w0(),
  );
});
