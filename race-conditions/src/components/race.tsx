// Race-condition domain components. The centrepiece is `DualLane`, the
// recurring "Dual-Lane State Box" diagram (Request A lane | Request B lane ->
// Shared State Box [1. Read -> Interleaving Gap -> 2. Write]) that every part of
// the video builds once and re-highlights with the exact overlap for its family:
// limit overruns, single-endpoint substates, multi-endpoint checkout, partial
// construction, and the atomic collapse that fixes all of them.
import { Circle, Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import {
  all,
  createRef,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { C, MONO } from "./palette";
import { FA } from "./house";

/* ------------------------------------------------------------------ geometry
 * All coordinates are local to the DualLane node (origin = diagram centre).
 * lane A x=-690, lane B x=-500, shared box spans -380..740.
 */
const LANE_A_X = -690;
const LANE_B_X = -500;
const BOX_X = 180;
const BOX_W = 1120;
const BOX_H = 440;
const READ_X = -190;
const GAP_X = 190;
const WRITE_X = 570;
const COL_W = 350;
const COL_H = 330;
const COL_Y = 18;

export type Part = "read" | "gap" | "write" | "laneA" | "laneB";

/** The Dual-Lane State Box. One asset, re-highlighted in every part. */
export class DualLane extends Node {
  public readonly laneAshell = createRef<Rect>();
  public readonly laneBshell = createRef<Rect>();
  public readonly box = createRef<Rect>();
  public readonly read = createRef<Rect>();
  public readonly gap = createRef<Rect>();
  public readonly write = createRef<Rect>();
  public readonly overlap = createRef<Rect>();
  public readonly readTxt = createRef<Txt>();
  public readonly gapTxt = createRef<Txt>();
  public readonly writeTxt = createRef<Txt>();
  public readonly atom = createRef<Rect>();
  public readonly atomTxt = createRef<Txt>();
  public readonly packetA = createRef<Node>();
  public readonly packetB = createRef<Node>();
  public readonly arrowA = createRef<Line>();
  public readonly arrowB = createRef<Line>();
  public readonly laneAtxt = createRef<Txt>();
  public readonly laneBtxt = createRef<Txt>();
  public readonly title = createRef<Txt>();
  public readonly subtitle = createRef<Txt>();
  private readonly parts: Record<Part, Node> = {} as Record<Part, Node>;

  public constructor(
    props?: NodeProps & {
      title?: string;
      subtitle?: string;
      laneA?: string;
      laneB?: string;
      readInit?: string;
      writeInit?: string;
      hideTitle?: boolean;
    },
  ) {
    const {
      title = "The Dual-Lane State Box",
      subtitle = "two requests, one shared record",
      laneA = "REQUEST A",
      laneB = "REQUEST B",
      readInit = "redeemed = false",
      writeInit = "redeemed = true",
      hideTitle = false,
      ...rest
    } = props ?? {};
    super(rest);

    const lane = (x: number, label: string, color: string, atxt: any) => (
      <Rect ref={atxt} x={x} y={0} width={140} height={400} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
        <Txt
          text={label}
          y={-168}
          fill={color}
          fontFamily={MONO}
          fontSize={19}
          fontWeight={700}
          letterSpacing={2}
        />
        {[-96, -24, 48, 120].map((y) => (
          <Line points={[[-56, y], [56, y]]} stroke={C.rule} lineWidth={1.5} />
        ))}
      </Rect>
    );

    this.add(
      <Node>
        {hideTitle ? null : (
          <Txt
            ref={this.title}
            text={title}
            y={-296}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={34}
            fontWeight={800}
            letterSpacing={1}
          />
        )}
        {hideTitle ? null : (
          <Txt ref={this.subtitle} text={subtitle} y={-256} fill={C.muted} fontFamily={MONO} fontSize={18} />
        )}

        {/* lanes */}
        {lane(LANE_A_X, laneA, C.reqA, this.laneAshell)}
        {lane(LANE_B_X, laneB, C.reqB, this.laneBshell)}

        {/* feed arrows into the shared box */}
        <Line
          ref={this.arrowA}
          points={[[LANE_A_X + 74, 40], [-386, 40]]}
          stroke={C.reqA}
          lineWidth={3}
          endArrow
          arrowSize={14}
        />
        <Line
          ref={this.arrowB}
          points={[[LANE_B_X + 74, 40], [-386, 40]]}
          stroke={C.reqB}
          lineWidth={3}
          endArrow
          arrowSize={14}
        />

        {/* shared state box */}
        <Rect ref={this.box} x={BOX_X} y={0} width={BOX_W} height={BOX_H} fill={C.panel} stroke={C.shared} lineWidth={3}>
          <Rect width={BOX_W} height={44} y={-BOX_H / 2 + 22} fill={C.raised}>
            <Txt
              text={`${FA.database}  SHARED STATE`}
              fill={C.shared}
              fontFamily={MONO}
              fontSize={20}
              fontWeight={800}
              letterSpacing={2}
              x={-BOX_W / 2 + 20}
              offsetX={-1}
            />
          </Rect>
          <Rect width={BOX_W} height={2} y={-BOX_H / 2 + 44} fill={C.rule} />

          <Rect ref={this.read} x={READ_X} width={COL_W} height={COL_H} fill={C.canvas} stroke={C.read} lineWidth={2.5}>
            <Txt text={`[1] ${FA.magnifier}  READ STATE`} y={-COL_H / 2 + 30} fill={C.read} fontFamily={MONO} fontSize={17} fontWeight={700} letterSpacing={1} />
            <Txt
              ref={this.readTxt}
              text={readInit}
              y={-40}
              width={COL_W - 40}
              fill={C.ink}
              fontFamily={MONO}
              fontSize={22}
              textAlign="center"
            />
            <Txt text="the guard sees an open door" y={COL_H / 2 - 34} fill={C.dim} fontFamily={MONO} fontSize={14} />
          </Rect>

          <Rect ref={this.gap} x={GAP_X} width={COL_W} height={COL_H} fill={C.raised} stroke={C.gap} lineWidth={3}>
            <Txt text="INTERLEAVING GAP" y={-COL_H / 2 + 30} fill={C.gap} fontFamily={MONO} fontSize={17} fontWeight={800} letterSpacing={2} />
            <Txt text="T.O.C.T.O.U." y={-COL_H / 2 + 58} fill={C.dim} fontFamily={MONO} fontSize={13} />
            <Rect ref={this.overlap} width={168} height={92} y={10} fill={C.gap} opacity={0.16} stroke={C.gap} lineWidth={2} />
            <Txt ref={this.gapTxt} text="both requests inside" y={10} fill={C.gap} fontFamily={MONO} fontSize={18} fontWeight={700} />
            <Txt text="no write has committed yet" y={COL_H / 2 - 34} fill={C.dim} fontFamily={MONO} fontSize={13} />
          </Rect>

          <Rect ref={this.write} x={WRITE_X} width={COL_W} height={COL_H} fill={C.canvas} stroke={C.write} lineWidth={2.5}>
            <Txt text={`[2] ${FA.stamp}  WRITE STATE`} y={-COL_H / 2 + 30} fill={C.write} fontFamily={MONO} fontSize={17} fontWeight={700} letterSpacing={1} />
            <Txt
              ref={this.writeTxt}
              text={writeInit}
              y={-40}
              width={COL_W - 40}
              fill={C.ink}
              fontFamily={MONO}
              fontSize={22}
              textAlign="center"
            />
            <Txt text="the first commit wins" y={COL_H / 2 - 34} fill={C.dim} fontFamily={MONO} fontSize={14} />
          </Rect>

          {/* flow chevrons read -> gap -> write */}
          <Txt text={FA.arrowRight} x={-30} y={COL_Y} fill={C.gap} fontFamily={MONO} fontSize={30} />
          <Txt text={FA.arrowRight} x={390} y={COL_Y} fill={C.gap} fontFamily={MONO} fontSize={30} />

          {/* atomic collapse overlay: gap fused shut */}
          <Rect ref={this.atom} x={190} y={COL_Y} width={1060} height={COL_H} fill={C.panel} stroke={C.atom} lineWidth={5} opacity={0}>
            <Txt text={`${FA.lock}  [ATOMIC STATE TRANSITION]`} y={-COL_H / 2 + 34} fill={C.atom} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={2} />
            <Txt
              ref={this.atomTxt}
              text="check + write fused in the data store"
              y={-6}
              fill={C.ink}
              fontFamily={MONO}
              fontSize={21}
            />
            <Txt text="no other request can enter the gap" y={COL_H / 2 - 34} fill={C.muted} fontFamily={MONO} fontSize={16} />
          </Rect>
        </Rect>

        {/* request packets riding the lanes */}
        <Node ref={this.packetA} x={LANE_A_X} y={-120}>
          <Rect width={126} height={52} fill={C.raised} stroke={C.reqA} lineWidth={2.5}>
            <Txt text="REQ A" fill={C.reqA} fontFamily={MONO} fontSize={20} fontWeight={700} />
          </Rect>
        </Node>
        <Node ref={this.packetB} x={LANE_B_X} y={-120}>
          <Rect width={126} height={52} fill={C.raised} stroke={C.reqB} lineWidth={2.5}>
            <Txt text="REQ B" fill={C.reqB} fontFamily={MONO} fontSize={20} fontWeight={700} />
          </Rect>
        </Node>
      </Node>,
    );

    this.parts.read = this.read();
    this.parts.gap = this.gap();
    this.parts.write = this.write();
    this.parts.laneA = this.laneAshell();
    this.parts.laneB = this.laneBshell();
    this.overlap().opacity(0);
    this.atom().opacity(0);
  }

  /** Full construction: shells fade in, arrows draw, labels settle. */
  public *build(d = 1.5) {
    const shells = [this.laneAshell(), this.laneBshell(), this.box()];
    for (const s of shells) s.opacity(0);
    this.arrowA().end(0);
    this.arrowB().end(0);
    this.packetA().opacity(0);
    this.packetB().opacity(0);
    this.title().opacity(0);
    this.subtitle().opacity(0);
    const step = d / 5;
    yield* all(this.title().opacity(1, step * 1.2), this.subtitle().opacity(1, step * 1.2));
    yield* all(this.laneAshell().opacity(1, step), this.laneBshell().opacity(1, step));
    yield* this.box().opacity(1, step * 1.3);
    yield* all(this.arrowA().end(1, step, easeInOutCubic), this.arrowB().end(1, step, easeInOutCubic));
    yield* waitFor(Math.max(0, d - this.spentGuard(d)));
  }

  /** time bookkeeping helper — keeps build() honest against its own budget */
  private spentGuard(d: number) {
    return Math.min(d * 0.95, d * 0.2 + d * 0.2 + d * 0.26 + d * 0.2);
  }

  /** Dim everything, then light the requested parts. */
  public *focus(parts: Part[], d = 0.4, dim = 0.32) {
    const tweens: ThreadGenerator[] = [];
    for (const key of Object.keys(this.parts) as Part[]) {
      const node = this.parts[key];
      tweens.push(node.opacity(parts.includes(key) ? 1 : dim, d, easeOutCubic));
    }
    yield* all(...tweens);
  }

  public *pulseGap(d = 0.5, text?: string) {
    if (text) this.gapTxt().text(text);
    yield* all(
      this.overlap().opacity(0.5, d * 0.4, easeOutCubic),
      this.overlap().scale(1.06, d * 0.4, easeOutBack),
    );
    yield* all(this.overlap().scale(1, d * 0.3, easeOutCubic), this.overlap().opacity(0.2, d * 0.3));
  }

  public setRead(text: string) {
    this.readTxt().text(text);
  }

  public setWrite(text: string) {
    this.writeTxt().text(text);
  }

  public setGap(text: string) {
    this.gapTxt().text(text);
  }

  public setLanes(a: string, b: string) {
    this.laneAtxt().text(a);
    this.laneBtxt().text(b);
  }

  public *showPackets(d = 0.35) {
    yield* all(this.packetA().opacity(1, d, easeOutCubic), this.packetB().opacity(1, d, easeOutCubic));
  }

  /** Ride both packets down their lanes; `y` is the resting height. */
  public *ride(y = 40, d = 0.7, stagger = 0) {
    yield* all(
      this.packetA().position.y(y, d, easeInOutCubic),
      this.packetB().position.y(y, d + stagger, easeInOutCubic),
    );
  }

  /** Fuse read+gap+write into one locked block (the fix). */
  public *collapse(d = 1.0) {
    yield* all(
      this.gap().stroke(C.atom, d * 0.5),
      this.gap().opacity(0.25, d),
      this.read().opacity(0.25, d),
      this.write().opacity(0.25, d),
    );
    yield* this.atom().opacity(1, d * 0.6);
    yield* all(this.atom().scale(1.02, d * 0.3), this.atom().scale(1, d * 0.3));
  }

  /** Re-open the gap overlay (recap / re-highlight). */
  public openGap(d = 0.4) {
    return all(
      this.atom().opacity(0, d),
      this.read().opacity(1, d),
      this.write().opacity(1, d),
      this.gap().opacity(1, d),
      this.gap().stroke(C.gap, d),
    );
  }
}

/* --------------------------------------------------------------- Repeater
 * Burp Repeater tab group: N numbered tabs + a "Send group in parallel" bar.
 */
export class RepeaterTabs extends Node {
  private tabs: Rect[] = [];
  private dots: Rect[] = [];
  public readonly banner = createRef<Rect>();
  public readonly bannerTxt = createRef<Txt>();

  public constructor(
    props?: NodeProps & {
      n?: number;
      cols?: number;
      tabW?: number;
      tabH?: number;
      label?: string;
      groupName?: string;
    },
  ) {
    const {
      n = 20,
      cols = 5,
      tabW = 150,
      tabH = 46,
      label = "20x POST /cart/coupon",
      groupName = "Send group in parallel",
      ...rest
    } = props ?? {};
    super(rest);
    const rows = Math.ceil(n / cols);
    const x0 = -((cols - 1) * (tabW + 10)) / 2;
    const y0 = -((rows - 1) * (tabH + 10)) / 2;
    const children: any[] = [];
    children.push(
      <Txt
        text={`${FA.boxes}  ${label}`}
        y={y0 - 52}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={18}
        letterSpacing={1}
      />,
    );
    for (let i = 0; i < n; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      children.push(
        <Rect
          ref={(node: Rect) => this.tabs.push(node)}
          x={x0 + c * (tabW + 10)}
          y={y0 + r * (tabH + 10)}
          width={tabW}
          height={tabH}
          fill={C.panel}
          stroke={C.rule}
          lineWidth={2}
        >
          <Txt
            text={`#${String(i + 1).padStart(2, "0")}`}
            x={-tabW / 2 + 12}
            offsetX={-1}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={16}
          />
          <Rect
            ref={(node: Rect) => this.dots.push(node)}
            x={tabW / 2 - 18}
            width={10}
            height={10}
            fill={C.dim}
          />
        </Rect>,
      );
    }
    children.push(
      <Rect
        ref={this.banner}
        y={y0 + rows * (tabH + 10) + 40}
        width={cols * (tabW + 10) - 10}
        height={52}
        fill={C.raised}
        stroke={C.reqB}
        lineWidth={2.5}
      >
        <Txt
          ref={this.bannerTxt}
          text={`${FA.bolt}  ${groupName}`}
          fill={C.reqB}
          fontFamily={MONO}
          fontSize={20}
          fontWeight={800}
          letterSpacing={1}
        />
      </Rect>,
    );
    this.add(<Node>{children}</Node>);
    this.banner().opacity(0.45);
  }

  /** Fire every tab at (roughly) the same instant: mint = 200 OK. */
  public *fire(d = 0.9, ok = 16) {
    yield* this.banner().opacity(1, 0.2, easeOutCubic);
    for (let i = 0; i < this.tabs.length; i++) {
      const hit = i < ok;
      this.dots[i].fill(hit ? C.mint : C.dim, 0);
      this.tabs[i].stroke(hit ? C.mint : C.rule, 0);
      this.tabs[i].scale(1.04, 0);
    }
    yield* all(...this.tabs.map((t) => t.scale(1, d * 0.5, easeOutCubic)));
    yield* waitFor(d * 0.5);
  }

  public *sweep(d = 1.4, ok = 16) {
    // travelling "sent" wave: parity of a real tab group firing in parallel
    const per = d / this.tabs.length;
    for (let i = 0; i < this.tabs.length; i++) {
      const hit = i < ok;
      this.dots[i].fill(hit ? C.mint : C.coral, 0);
      this.tabs[i].stroke(hit ? C.mint : C.rule, 0);
      yield* this.tabs[i].opacity(hit ? 1 : 0.55, per);
    }
  }
}

/* ------------------------------------------------------------------- Meter
 * Horizontal reserve / balance meter with a label. set() moves both the fill
 * and the number so the drop is legible.
 */
export class Meter extends Node {
  public readonly fill = createRef<Rect>();
  public readonly value = createRef<Txt>();
  private w = 420;

  public constructor(props?: NodeProps & { w?: number; label?: string; value?: string; color?: string; h?: number }) {
    const { w = 420, label = "", value = "", color = C.amber, h = 18, ...rest } = props ?? {};
    super(rest);
    this.w = w;
    this.add(
      <Node>
        <Txt text={label} x={-w / 2} y={-28} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={15} letterSpacing={1} />
        <Rect width={w} height={h} y={8} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Rect ref={this.fill} width={w * 0.88} height={h - 6} x={-w / 2 + w * 0.44} fill={color} />
        </Rect>
        <Txt ref={this.value} text={value} x={w / 2} y={30} offsetX={1} fill={color} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Node>,
    );
  }

  /** frac 0..1, animated, with an optional new value label. */
  public *set(frac: number, text?: string, d = 0.8) {
    const x = -this.w / 2 + (this.w * frac) / 2;
    if (text) this.value().text(text);
    yield* all(this.fill().width(Math.max(4, this.w * frac), d, easeInOutCubic), this.fill().x(x, d, easeInOutCubic));
  }
}

/* ------------------------------------------------------------------- Kiosk
 * Airport check-in kiosk: screen line + a printed pass slot.
 */
export function Kiosk({
  x = 0,
  y = 0,
  screen = "SEAT 12A  AVAILABLE",
  screenColor = C.mint,
  tint = C.rule,
}: {
  x?: number;
  y?: number;
  screen?: string;
  screenColor?: string;
  tint?: string;
}) {
  return (
    <Rect x={x} y={y} width={330} height={330} fill={C.panel} stroke={tint} lineWidth={2.5}>
      <Rect y={-92} width={290} height={150} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        <Txt text="CHECK-IN" y={-52} fill={C.dim} fontFamily={MONO} fontSize={15} letterSpacing={3} />
        <Txt text={screen} fill={screenColor} fontFamily={MONO} fontSize={19} fontWeight={700} width={270} />
        <Txt text="t = 0 ms" y={50} fill={C.dim} fontFamily={MONO} fontSize={14} />
      </Rect>
      <Rect y={62} width={200} height={14} fill={C.raised} stroke={C.rule} lineWidth={2} />
      <Txt text={FA.fileLines} y={110} fill={C.dim} fontFamily={MONO} fontSize={26} />
    </Rect>
  );
}

/** A boarding pass that prints out of a kiosk. */
export function BoardingPass({ x = 0, y = 0, seat = "12A", color = C.coral }: { x?: number; y?: number; seat?: string; color?: string }) {
  return (
    <Node x={x} y={y}>
      <Rect width={300} height={104} fill={C.raised} stroke={color} lineWidth={2.5}>
        <Txt text={`${FA.fileLines}  BOARDING PASS`} y={-30} fill={color} fontFamily={MONO} fontSize={15} letterSpacing={1} />
        <Txt text={`SEAT ${seat}`} y={16} fill={C.ink} fontFamily={MONO} fontSize={30} fontWeight={800} />
      </Rect>
    </Node>
  );
}

/* --------------------------------------------------------------- StreamStack
 * HTTP/2 connection holding N pre-sent streams (99% sent, final frame held).
 */
export class StreamStack extends Node {
  private rows: Rect[] = [];
  private marks: Rect[] = [];
  public readonly packet = createRef<Rect>();
  public readonly conn = createRef<Rect>();

  public constructor(props?: NodeProps & { n?: number; w?: number; rows?: number }) {
    const { n = 20, w = 560, rows = 10, ...rest } = props ?? {};
    super(rest);
    const rh = 22;
    const children: any[] = [];
    children.push(
      <Rect ref={this.conn} width={w} height={rows * (rh + 6) + 60} y={0} fill={C.panel} stroke={C.net} lineWidth={2.5}>
        <Txt text={`${FA.plug}  ONE TLS CONNECTION  ·  ${n} STREAMS`} y={-(rows * (rh + 6)) / 2 - 8} fill={C.net} fontFamily={MONO} fontSize={15} letterSpacing={1} />
      </Rect>,
    );
    for (let i = 0; i < n; i++) {
      const c = i % 2;
      const r = Math.floor(i / 2);
      const x = -w / 2 + 150 + c * ((w - 180) / 2);
      const y = -(rows * (rh + 6)) / 2 + 26 + r * (rh + 6);
      children.push(
        <Rect ref={(node: Rect) => this.rows.push(node)} x={x} y={y} width={(w - 190) / 2 - 16} height={rh} fill={C.canvas} stroke={C.rule} lineWidth={1.5}>
          <Txt text={`stream ${(i + 1) * 2 - 1}`} x={-((w - 190) / 2 - 16) / 2 + 8} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={13} />
          <Rect ref={(node: Rect) => this.marks.push(node)} x={((w - 190) / 2 - 16) / 2 - 34} width={54} height={rh - 6} fill={C.net} opacity={0.5} />
        </Rect>,
      );
    }
    children.push(
      <Rect ref={this.packet} y={(rows * (rh + 6)) / 2 + 44} width={w - 40} height={42} fill={C.raised} stroke={C.gap} lineWidth={2.5}>
        <Txt text="ONE TCP PACKET  ·  20 FINAL FRAMES" fill={C.gap} fontFamily={MONO} fontSize={17} fontWeight={800} letterSpacing={1} />
      </Rect>,
    );
    this.add(<Node>{children}</Node>);
  }

  /** Hold every stream at 99%: final frame withheld. */
  public *preload(d = 0.8) {
    for (const r of this.rows) r.opacity(0.9);
    yield* all(...this.marks.map((m, i) => m.width(54, d * 0.6 + (i % 4) * 0.02, easeOutCubic)));
  }

  public *release(d = 0.6) {
    yield* all(...this.marks.map((m) => m.fill(C.gap, d)));
    yield* all(this.packet().scale(1.03, d * 0.4, easeOutBack), this.packet().scale(1, d * 0.3));
  }
}

/** Small travelling packet used for jitter lanes / router hops. */
export class Dot extends Node {
  public readonly dot = createRef<Circle>();
  public constructor(props?: NodeProps & { r?: number; color?: string }) {
    const { r = 9, color = C.net, ...rest } = props ?? {};
    super(rest);
    this.add(<Circle ref={this.dot} width={r * 2} height={r * 2} fill={color} />);
  }
}
