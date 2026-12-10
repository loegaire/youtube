// Scene 04 — PART 4. Fingerprinting serialized blobs on the wire and in code
// (format prefixes, error strings, grep sinks), then the four-step verification
// checklist that has to pass before anything is reported.
// Timing rule: every shot body consumes exactly (D[id] - 1.0) via shot().
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInOutCubic,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import {
  ShortBackdrop,
  type PanKey,
  C,
  CaptionRail,
  CheckItem,
  Chip,
  FA,
  FingerRow,
  MONO,
  ShotRunner,
  Win,
  cameraTravel,
} from "../components";

// Shot durations (s) — rewritten by scripts/retime.py from kaggle-tts audio
const D: Record<string, number> = { "11": 50.93333333333333, "12": 38.666666666666664 };

const CAPS: Record<string, string> = {
  "11": "Serialized blobs announce themselves: a:2:, O:, YToy, Tz.",
  "12": "Before reporting, run four verification checks. One, peel URL, Base64, and gzip layers and check whether a signature guards the blob. Two, confirm active deserialization by pairing a broken byte that triggers an error against a repaired valid blob. Three, identify exact framework and library versions before testing gadget chains. Four, prove execution safely with a DNS lookup or time delay, never destructive actions.",
};

export default makeScene2D(function* (view) {
  const clock = createSignal(0);
  const cap = new CaptionRail();
  const stage = createRef<Node>();
  const cam = createRef<Node>();
  const S = 1.0;
  const PANS: Record<string, PanKey[]> = { "11": [[0, -490, -16, 1.0], [0.55, -490, -16, 1.0], [0.62, 500, -16, 1.0], [1, 500, -16, 1.0]] };

  view.add(
    <>
      <ShortBackdrop tag="DETECTION — FINGERPRINTS & CHECKS" index="04" />
      <Node ref={cam} scale={S} y={-250}>
        <Node ref={stage} />
      </Node>
      {cap}
    </>,
  );

  const shots = new ShotRunner(cap, clock, D, CAPS, cam(), S, PANS);
  const shot = (id: string, body: ThreadGenerator, world?: Node) => shots.run(id, body, world);

  // ---------------- shot 11: wire + code fingerprints ---------------------
  const w11 = createRef<Node>();
  const left11 = createRef<Node>();
  const right11 = createRef<Node>();
  const fingerRows: Node[] = [];
  const sweep = createRef<Rect>();
  const clues: Node[] = [];
  const greps = createRef<Node>();

  stage().add(
    <Node ref={w11} opacity={0}>
      <Node ref={left11}>
        <Win x={-462} y={-16} w={880} h={500} title="WIRE & COOKIE FINGERPRINTS" icon={FA.magnifier} accent={C.ser}>
          <Txt
            text="format prefix  ·  Base64 twin  ·  where it shows up"
            fill={C.dim}
            fontFamily={MONO}
            fontSize={30}
            y={-206}
          />
        </Win>
        <Rect ref={sweep} x={-462} y={-150} width={850} height={96} fill={C.amber} opacity={0} />
      </Node>
      <Node ref={right11}>
        <Win x={482} y={-16} w={860} h={500} title="ERROR CLUES & SOURCE SINKS" icon={FA.triangleExclamation} accent={C.coral}>
          <Txt text="a broken blob leaks the library name" fill={C.dim} fontFamily={MONO} fontSize={30} y={-206} />
        </Win>
      </Node>
      <Node ref={greps} />
    </Node>,
  );

  const FINGERS = [
    { label: "PHP", color: C.amber, cells: [{ t: 'a:2:{   O:4:"', c: C.blob, w: 268 }, { t: "YToy / Tz  (b64)", c: C.ser, w: 268 }] },
    { label: "JAVA", color: C.mint, cells: [{ t: "ac ed 00 05  (hex)", c: C.blob, w: 268 }, { t: "rO0AB · H4sIA", c: C.ser, w: 268 }] },
    { label: "RUBY", color: C.mintSoft, cells: [{ t: "04 08  (hex)", c: C.blob, w: 268 }, { t: "BAh  (b64)", c: C.ser, w: 268 }] },
    { label: "PYTHON", color: C.coral, cells: [{ t: "80 04  (hex)", c: C.blob, w: 268 }, { t: "gASV  (b64)", c: C.ser, w: 268 }] },
  ];
  FINGERS.forEach((f, i) => {
    const row = new FingerRow({ label: f.label, color: f.color, cells: f.cells, w: 840, x: -462, y: -150 + i * 100 });
    row.opacity(0);
    left11().add(row);
    fingerRows.push(row);
  });

  const CLUES = [
    "unserialize(): Error at offset 12 of 45 bytes",
    "java.io.StreamCorruptedException: invalid header",
    "pickle.UnpicklingError: invalid load key",
  ];
  CLUES.forEach((c, i) => {
    const y = -156 + i * 62;
    const node = new Node({ x: 482, y, opacity: 0 });
    node.add(
      <Rect width={800} height={48} fill={C.canvas} stroke={C.coral} lineWidth={2} layout alignItems="center" paddingLeft={14}>
        <Txt text={c} fill={C.coral} fontFamily={MONO} fontSize={30} />
      </Rect>,
    );
    right11().add(node);
    clues.push(node);
  });
  right11().add(
    <Txt text="GREP TARGETS" fill={C.muted} fontFamily={MONO} fontSize={30} letterSpacing={4} x={482} y={62} />,
  );
  const GREPS = ["unserialize", "readObject", "Marshal.load", "pickle.loads", "phar://"];
  GREPS.forEach((g, i) => {
    const chip = new Node({
      x: 482 - 380 + (i % 3) * 268,
      y: 112 + Math.floor(i / 3) * 62,
    });
    chip.add(<Chip text={g} color={C.amber} size={30} x={0} y={0} />);
    chip.opacity(0);
    greps().add(chip);
  });

  yield* shot(
    "11",
    (function* (): ThreadGenerator {
      const budget = D["11"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w11().opacity(1, 0.5, easeOutCubic);
      yield* left11().opacity(1, 0.4, easeOutCubic);
      for (const r of fingerRows) {
        yield* r.opacity(1, 0.22, easeOutCubic);
        yield* waitFor(0.1);
      }
      // magnifier sweep down the four fingerprint rows
      yield* sweep().opacity(0.12, 0.2);
      for (let i = 0; i < 4; i++) {
        yield* all(
          sweep().position.y(-150 + i * 100, 0.34, easeInOutCubic),
          fingerRows[i].scale(1.015, 0.2, easeOutCubic),
        );
      }
      yield* all(sweep().opacity(0, 0.3), ...fingerRows.map((r) => r.scale(1, 0.3)));
      // then the right pane: exception strings and grep sinks
      yield* right11().opacity(1, 0.4, easeOutCubic);
      for (const c of clues) {
        yield* c.opacity(1, 0.24, easeOutCubic);
        yield* waitFor(0.1);
      }
      const untilGreps = budget * 0.66;
      if (T() < untilGreps) yield* waitFor(untilGreps - T());
      for (const chip of greps().children()) {
        yield* chip.opacity(1, 0.2, easeOutCubic);
      }
      yield* cameraTravel(stage(), "track-right", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w11(),
  );

  // ---------------- shot 12: verification checklist ------------------------
  const w12 = createRef<Node>();
  const title12 = createRef<Node>();
  const items: CheckItem[] = [];

  stage().add(
    <Node ref={w12} opacity={0}>
      <Node ref={title12}>
        <Txt text="VERIFICATION CHECKLIST" fill={C.mint} fontFamily={MONO} fontSize={30} fontWeight={800} letterSpacing={6} y={-322} />
        <Txt
          text="prove it without breaking production"
          fill={C.muted}
          fontFamily={MONO}
          fontSize={30}
          y={-288}
        />
      </Node>
    </Node>,
  );

  const ROWS12 = [
    ["1", "Peel every encoding, then look for a signature", "URL -> Base64 -> gzip   ·   HMAC or not?"],
    ["2", "Confirm active deserialization", "broken byte -> error   vs   repaired byte -> valid session"],
    ["3", "Fingerprint framework and library versions", "exact build before you test any gadget chain"],
    ["4", "Prove execution safely", "DNS callback or time delay   ·   never destructive commands"],
  ];
  ROWS12.forEach((r, i) => {
    const item = new CheckItem({
      n: r[0],
      title: r[1],
      sub: r[2],
      w: 1500,
      h: 116,
      fs: 25,
      y: -166 + i * 130,
      opacity: 0,
    });
    w12().add(item);
    items.push(item);
  });

  yield* shot(
    "12",
    (function* (): ThreadGenerator {
      const budget = D["12"] - 1.0;
      const T = () => clock() - 0.3;
      yield* w12().opacity(1, 0.5, easeOutCubic);
      yield* title12().opacity(1, 0.4, easeOutCubic);
      for (const it of items) {
        yield* all(it.opacity(1, 0.24, easeOutCubic), it.position.y(it.position.y(), 0.2));
        yield* waitFor(0.1);
      }
      // tick each rule as the narration reaches it
      const ticks = [0.3, 0.5, 0.68, 0.84];
      for (let i = 0; i < items.length; i++) {
        const at = budget * ticks[i];
        if (T() < at) yield* waitFor(at - T());
        yield* items[i].tick(0.34);
        yield* waitFor(0.16);
      }
      yield* cameraTravel(stage(), "push", 0.9);
      const idle = budget - T();
      if (idle > 0) yield* waitFor(idle);
    })(),
    w12(),
  );
});
