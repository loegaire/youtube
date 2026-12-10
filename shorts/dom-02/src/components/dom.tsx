// DOM-based vulnerabilities domain primitives: address bar with typing /
// encoding / hash-cut, WAF gate, request log, request counter, DOM tree boxes,
// pipeline columns, stamps, quiz option rows, dom DevTools (Elements / Sources
// / Console / Network), alert box, console strip, message envelope, test
// table, summary modules. All flat house theme — square corners, opaque fills.
import { Circle, Line, Node, NodeProps, Rect, Txt, TxtProps } from "@motion-canvas/2d";
import { createRef, waitFor } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";


// Font Awesome 6 (free solid) codepoints added for this video — eyeball in QA
export const FAX = {
  gear: "\uF013",
  magnifier: "\uF002",
  windowRestore: "\uF2D2",
  scissors: "\uF0C4",
  branch: "\uF126",
  brackets: "\uF0C8",
  image: "\uF03E",
  globeWire: "\uF0AC",
  stopwatch: "\uF2F2",
  filter: "\uF0B0",
  tagIcon: "\uF02B",
  eye: "\uF06E",
  bug: "\uF188",
  cursor: "\uF245",
  ban: "\uF05E",
  shieldCheck: "\uF2F7",
} as const;

export function domGlyph(cp: string, size = 40, color: string = C.mint, props: Partial<TxtProps> = {}) {
  return <Txt text={cp} fontFamily={MONO} fontSize={size} fill={color} {...props} />;
}

/** Label chip: small raised box with bold mono text. */
export function Chip({
  text,
  color = C.mint,
  size = 20,
  w,
  fill = C.raised,
  ...rest
}: NodeProps & { text: string; color?: string; size?: number; w?: number; fill?: string }) {
  return (
    <Rect
      {...rest}
      height={44}
      paddingLeft={16}
      paddingRight={16}
      fill={fill}
      stroke={color}
      lineWidth={2}
      layout
      alignItems="center"
      gap={10}
    >
      <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={700} width={w} />
    </Rect>
  );
}

/** Native JS alert dialog: "{origin} says" + message + OK button. */
export class AlertBox extends Node {
  public readonly msg = createRef<Txt>();
  public readonly origin = createRef<Txt>();
  public constructor(props?: NodeProps & { w?: number; origin?: string; message?: string }) {
    const { w = 540, origin = "shop.example", message = "shop.example", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={170} fill={C.panel} stroke={C.amber} lineWidth={3}>
        <Rect width={w} height={44} y={-63} fill={C.raised}>
          <Txt ref={this.origin} text={`${FA.globe}  ${origin} says`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-w / 2 + 16} offsetX={-1} />
        </Rect>
        <Txt ref={this.msg} text={message} fill={C.ink} fontFamily={MONO} fontSize={24} y={-8} />
        <Rect width={110} height={40} y={56} fill={C.raised} stroke={C.mint} lineWidth={2}>
          <Txt text="OK" fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} />
        </Rect>
      </Rect>,
    );
  }
}

/**
 * Address bar with a typed URL: muted origin prefix, hash marker in amber,
 * fragment in coral, live caret. typeURL() consumes EXACTLY 1/cps·n seconds.
 */
export class AddrBar extends Node {
  public readonly pre = createRef<Txt>();
  public readonly typed = createRef<Txt>();
  public readonly caret = createRef<Rect>();
  public readonly hashLine = createRef<Rect>();
  private readonly preText: string;
  private readonly hashText = "#";
  private readonly fragText: string;
  private fullFrag = "";
  private readonly fontSize: number;

  public constructor(props?: NodeProps & { url?: string; w?: number; h?: number; fs?: number }) {
    const { url = "https://shop.example/search#<img src=x onerror=alert(document.domain)>", w = 900, h = 54, fs = 20, ...rest } = props ?? {};
    super(rest);
    const cut = url.indexOf("#");
    this.preText = url.slice(0, cut);
    this.fragText = url.slice(cut + 1);
    this.fontSize = fs;
    this.add(
      <Rect width={w} height={h} fill={C.canvas} stroke={C.rule} lineWidth={2} clip layout alignItems="center" paddingLeft={16}>
        <Txt ref={this.pre} text={this.preText} fill={C.silver} fontFamily={MONO} fontSize={fs} />
        <Txt text={this.hashText} fill={C.amber} fontFamily={MONO} fontSize={fs} fontWeight={800} />
        <Txt ref={this.typed} text="" fill={C.coral} fontFamily={MONO} fontSize={fs} />
        <Rect ref={this.caret} width={3} height={fs * 1.15} fill={C.ink} opacity={0} marginLeft={2} />
      </Rect>,
    );
    // thin marker line drawn through the hash symbol (positioned over it)
    const preW = this.preText.length * fs * 0.604;
    this.add(
      <Rect
        ref={this.hashLine}
        x={-w / 2 + 16 + preW + (this.hashText.length * fs * 0.604) / 2}
        width={this.hashText.length * fs * 0.604 + 10}
        height={3}
        fill={C.coral}
        opacity={0}
      />,
    );
  }

  /** Types n chars of the fragment; consumes exactly n/cps seconds. */
  public *typeURL(n = Infinity, cps = 18) {
    const caret = this.caret();
    caret.opacity(1);
    const total = Math.min(n, this.fragText.length);
    const per = 1 / cps;
    for (let i = 1; i <= total; i++) {
      this.fullFrag = this.fragText.slice(0, i);
      this.typed().text(this.fullFrag);
      yield* waitFor(per);
    }
  }

  /** Finished typed state (no animation). */
  public finish() {
    this.fullFrag = this.fragText;
    this.typed().text(this.fragText);
  }

  /** Blink the caret while holding (does not advance time beyond what you yield). */
  public *blink(d = 1) {
    const caret = this.caret();
    const t = Math.floor(d / 0.5);
    for (let i = 0; i < t; i++) {
      yield* caret.opacity(0.15, 0.25);
      yield* caret.opacity(1, 0.25);
    }
  }

  /** Morph the fragment into its percent-encoded form (scene 1 setup, scene 5 zoom). */
  public *morphToEncoded(d = 0.9) {
    const enc = this.fragText
      .replaceAll(" ", "%20")
      .replaceAll("<", "%3C")
      .replaceAll(">", "%3E")
      .replaceAll('"', "%22")
      .replaceAll("`", "%60");
    const from = this.typed().text();
    const steps = 24;
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const cutB = Math.floor(enc.length * k);
      const cutA = Math.min(from.length, cutB);
      // cross-fade: encoded prefix takes over, remainder of the original trails
      this.typed().text(enc.slice(0, cutB) + from.slice(cutA));
      yield* waitFor(d / steps);
    }
    this.typed().text(enc);
  }

  /** Current fragment text shown. */
  public text(): string {
    return this.typed().text();
  }
}

/** WAF gate: scanner window with a sweeping scan line + verdict strip. */
export class WafGate extends Node {
  public readonly verdict = createRef<Txt>();
  public readonly scan = createRef<Rect>();
  private readonly w: number;

  public constructor(props?: NodeProps & { w?: number; h?: number; label?: string }) {
    const { w = 300, h = 150, label = "WAF", ...rest } = props ?? {};
    super(rest);
    this.w = w;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.silver} lineWidth={2.5} clip>
        <Rect width={w} height={38} y={-h / 2 + 19} fill={C.raised}>
          <Txt text={`${FA.shieldHalved}  ${label}`} fill={C.silver} fontFamily={MONO} fontSize={18} fontWeight={700} x={-w / 2 + 14} offsetX={-1} />
        </Rect>
        <Rect ref={this.scan} width={w - 20} height={h - 96} y={10} fill={C.canvas} stroke={C.rule} lineWidth={2} clip>
          <Rect width={4} height={h - 100} x={0} y={0} fill={C.mint} opacity={0} />
        </Rect>
        <Txt
          ref={this.verdict}
          text=""
          fill={C.mint}
          fontFamily={MONO}
          fontSize={19}
          fontWeight={800}
          y={h / 2 - 22}
        />
      </Rect>,
    );
  }

  /** One scanner sweep; consumes exactly d seconds. */
  public *sweep(d = 0.7) {
    const scan = this.scan().children()[0] as Rect;
    const range = this.w - 24;
    yield* scan.position.x(-range / 2, d * 0.4);
    yield* scan.position.x(range / 2, d * 0.6);
  }

  public setVerdict(text: string, ok = true) {
    this.verdict().text(text);
    this.verdict().fill(ok ? C.mint : C.coral, 0);
  }
}

/** Request log panel that appends lines (returns the row for tweening). */
export class RequestLog extends Node {
  public readonly body = createRef<Rect>();
  private rowCount = 0;
  private readonly w: number;
  private readonly h: number;

  public constructor(props?: NodeProps & { w?: number; h?: number; title?: string }) {
    const { w = 430, h = 190, title = "REQUEST LOG", ...rest } = props ?? {};
    super(rest);
    this.w = w;
    this.h = h;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={w} height={38} y={-h / 2 + 19} fill={C.raised}>
          <Txt text={`${FA.fileLines}  ${title}`} fill={C.muted} fontFamily={MONO} fontSize={17} fontWeight={700} x={-w / 2 + 14} offsetX={-1} />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 38} fill={C.rule} />
        <Rect ref={this.body} width={w - 20} height={h - 48} y={14} fill={C.canvas} stroke={C.rule} lineWidth={1} clip />
      </Rect>,
    );
  }

  /** Appends a span-colored log line; returned row starts opacity 0. */
  public addLine(spans: { t: string; c: string }[], fs = 18): Node {
    const lh = fs + 14;
    // body area top edge: y = 14 - (h - 48) / 2; first row 22px inside it
    const topY = 14 - (this.h - 48) / 2 + 22;
    const row = new Node({ x: -this.w / 2 + 30, y: topY + this.rowCount * lh, opacity: 0 });
    this.rowCount += 1;
    let cursor = 0;
    for (const span of spans) {
      const t = new Txt({
        text: span.t,
        fill: span.c,
        fontFamily: MONO,
        fontSize: fs,
        x: cursor,
        offsetX: -1,
      });
      cursor += span.t.length * fs * 0.604;
      row.add(t);
    }
    this.body().add(row);
    return row;
  }
}

/** Requests counter chip: label + big value; set(v) updates the number. */
export class RequestCounter extends Node {
  public readonly value = createRef<Txt>();
  public readonly labelRef = createRef<Txt>();
  public constructor(props?: NodeProps & { label?: string; w?: number }) {
    const { label = "requests", w = 330, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={64} fill={C.panel} stroke={C.rule} lineWidth={2} layout alignItems="center" justifyContent="center" gap={14}>
        <Txt ref={this.value} text="0" fill={C.amber} fontFamily={MONO} fontSize={34} fontWeight={800} />
        <Txt ref={this.labelRef} text={label} fill={C.muted} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Rect>,
    );
  }
  public set(v: number) {
    this.value().text(String(v));
  }
  public setLabel(text: string) {
    this.labelRef().text(text);
  }
}

/** Flat DOM tree node box with a mono label. */
export function treeNode(label: string, color: string = C.mint, w = 190, h = 50, fs = 21) {
  return (
    <Rect width={w} height={h} fill={C.panel} stroke={color} lineWidth={2.5}>
      <Txt text={label} fill={color} fontFamily={MONO} fontSize={fs} fontWeight={700} />
    </Rect>
  );
}

/** Tree connector edge (drawable via .end()). */
export function treeEdge(x1: number, y1: number, x2: number, y2: number, color = C.rule, width = 3): Line {
  const line = new Line({
    points: [[x1, y1], [(x1 + x2) / 2, y2], [x2, y2]],
    stroke: color,
    lineWidth: width,
  }) as Line;
  line.end(0);
  return line;
}

/** One pipeline column: header chip + stacked rows (rows returned for reveal). */
export class PipelineColumn extends Node {
  public readonly rows: Node[] = [];
  private readonly w: number;
  public readonly head = createRef<Txt>();

  public constructor(props?: NodeProps & { title: string; sub?: string; color?: string; w?: number; rowH?: number }) {
    const { title, sub = "", color = C.mint, w = 480, rowH = 58, ...rest } = props ?? {};
    super(rest);
    this.w = w;
    this.add(
      <Node>
        <Rect width={w} height={56} fill={C.raised} stroke={color} lineWidth={2.5}>
          <Txt ref={this.head} text={title} fill={color} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={2} />
        </Rect>
        {sub ? (
          <Txt text={sub} fill={C.muted} fontFamily={MONO} fontSize={16} fontWeight={700} y={44} width={w} textAlign="center" />
        ) : null}
      </Node>,
    );
  }

  /** Appends a row under the header (y grows downward); row starts opacity 0. */
  public addRow(children: Node[], h = 50): Node {
    const i = this.rows.length;
    const y = 78 + i * (h + 12);
    const row = new Node({ x: 0, y, opacity: 0 });
    const plate = new Rect({ width: this.w - 16, height: h, fill: C.canvas, stroke: C.rule, lineWidth: 2, layout: true, alignItems: "center", paddingLeft: 14, gap: 10 });
    for (const child of children) plate.add(child);
    row.add(plate);
    this.add(row);
    this.rows.push(row);
    return row;
  }
}

/** Rotated verdict stamp (SAFE SINK: textContent / SERVER-SIDE REFLECTION…). */
export function Stamp({ text, color = C.mint, size = 17, rotate = -6, ...rest }: NodeProps & { text: string; color?: string; size?: number; rotate?: number }) {
  return (
    <Node {...rest} rotation={rotate} opacity={0}>
      <Rect height={42} paddingLeft={14} paddingRight={14} fill={C.canvas} stroke={color} lineWidth={3} layout alignItems="center" gap={8}>
        <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={800} letterSpacing={1} />
      </Rect>
    </Node>
  );
}

/** Quiz answer option row with letter chip; highlight() marks correctness. */
export class QuizOption extends Node {
  public readonly rowRect = createRef<Rect>();
  public readonly mark = createRef<Txt>();
  public constructor(props?: NodeProps & { letter: string; text: string; w?: number; fs?: number }) {
    const { letter = "", text = "", w = 1240, fs = 22, ...rest } = props ?? {};
    super(rest);
    const lines = wrapText(text, Math.floor((w - 200) / (fs * 0.604)));
    const h = Math.max(64, lines.split("\n").length * 30 + 26);
    this.add(
      <Rect ref={this.rowRect} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Rect width={56} height={h} x={-w / 2 + 28} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text={letter} fill={C.muted} fontFamily={MONO} fontSize={28} fontWeight={800} />
        </Rect>
        <Txt
          ref={this.mark}
          text={lines}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={fs}
          width={w - 140}
          textAlign="left"
          x={(w - 140) / 2 - w / 2 + 112}
        />
      </Rect>,
    );
  }
  public highlight(ok: boolean) {
    const color = ok ? C.safe : C.dim;
    this.rowRect().stroke(color);
    this.mark().fill(ok ? C.safe : C.dim);
    this.rowRect().lineWidth(ok ? 3.5 : 2);
  }
}

/**
 * DevTools window: title bar, left tab rail (Elements / Sources / Console /
 * Network), content area. Scenes add body content to content() and call
 * activate(i). Content node origin = content-area top-left.
 */
export class DevTools extends Node {
  public readonly content = createRef<Rect>();
  public readonly tabs: { chip: Rect; label: Txt }[] = [];
  private readonly tabChips: Rect[] = [];
  private readonly tabLabels: Txt[] = [];
  private static readonly TABS: [string, string][] = [
    [FA.code, "ELEMENTS"],
    [FA.fileCode, "SOURCES"],
    [FA.terminal, "CONSOLE"],
    [FA.towerBroadcast, "NETWORK"],
  ];

  public constructor(props?: NodeProps & { w?: number; h?: number; host?: string }) {
    const { w = 760, h = 560, host = "site.example", ...rest } = props ?? {};
    super(rest);
    const railW = 190;
    const barH = 44;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={w} height={barH} y={-h / 2 + barH / 2} fill={C.raised}>
          <Txt
            text={`${FA.bug}  DEVTOOLS — ${host}`}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={19}
            fontWeight={700}
            x={-w / 2 + 18}
            offsetX={-1}
          />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + barH} fill={C.rule} />
        <Rect ref={this.content} width={w - railW} height={h - barH} x={railW / 2} y={barH / 2} fill={C.canvas} clip />
      </Rect>,
    );
    for (let i = 0; i < DevTools.TABS.length; i++) {
      const [icon, name] = DevTools.TABS[i];
      const chip = new Rect({
        width: railW - 20,
        height: 58,
        x: -(railW / 2) + 10,
        y: -h / 2 + barH + 30 + i * 66,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
        layout: true,
        alignItems: "center",
        paddingLeft: 14,
        gap: 12,
      });
      const label = new Txt({
        text: `${icon}  ${name}`,
        fill: C.muted,
        fontFamily: MONO,
        fontSize: 17,
        fontWeight: 700,
      });
      chip.add(label);
      this.add(chip);
      this.tabChips.push(chip);
      this.tabLabels.push(label);
      this.tabs.push({ chip, label });
    }
    this.activate(0);
  }

  public activate(i: number) {
    for (let k = 0; k < this.tabChips.length; k++) {
      const active = k === i;
      this.tabChips[k].fill(active ? C.raised : C.canvas);
      this.tabChips[k].stroke(active ? C.mint : C.rule);
      this.tabLabels[k].fill(active ? C.mint : C.dim);
    }
  }
}

/** Bottom console strip: prompt chip + span-colored line (scene 5 reveal). */
export class ConsoleStrip extends Node {
  public readonly line = createRef<Txt>();
  public constructor(props?: NodeProps & { w?: number }) {
    const { w = 1500, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={58} fill={C.panel} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={16} gap={12}>
        <Txt text="> " fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={800} />
        <Txt ref={this.line} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={22} />
      </Rect>,
    );
  }
}

/** postMessage envelope: envelope glyph + payload preview. */
export function MessageEnvelope({ payload = "<img src=x onerror=alert(1)>", color = C.coral, w = 520, ...rest }: NodeProps & { payload?: string; color?: string; w?: number }) {
  return (
    <Node {...rest}>
      <Rect width={w} height={64} fill={C.raised} stroke={color} lineWidth={3} layout alignItems="center" paddingLeft={16} gap={14}>
        <Txt text={FA.envelope} fill={color} fontFamily={MONO} fontSize={26} />
        <Txt text={payload} fill={color} fontFamily={MONO} fontSize={20} fontWeight={700} />
      </Rect>
    </Node>
  );
}

/** Three-column test table (Input / Parsed origin / Result) for scene 7. */
export class TestTable extends Node {
  public readonly rows: Node[] = [];
  public constructor(props?: NodeProps & { rows?: [string, string, string][]; w?: number }) {
    const { rows = [], w = 900, ...rest } = props ?? {};
    super(rest);
    const colW = [w * 0.34, w * 0.33, w * 0.33];
    const headH = 52;
    const rowH = 58;
    const totalH = headH + rows.length * rowH + 6;
    this.add(
      <Rect width={w} height={totalH} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        {["INPUT", "PARSED ORIGIN", "RESULT"].map((h, i) => (
          <Txt
            key={String(i)}
            text={h}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={18}
            fontWeight={800}
            letterSpacing={2}
            x={-w / 2 + colW.slice(0, i).reduce((a, b) => a + b, 0) + colW[i] / 2}
            y={-totalH / 2 + headH / 2}
          />
        ))}
      </Rect>,
    );
    rows.forEach(([a, b, c], r) => {
      const row = new Node({ y: -totalH / 2 + headH + rowH * r + rowH / 2, opacity: 0 });
      const cells: [string, string][] = [
        [a, C.ink],
        [b, C.amber],
        [c, c === "allowed" ? C.mint : C.coral],
      ];
      cells.forEach(([txt, col], i) => {
        row.add(
          new Txt({
            text: txt,
            fill: col,
            fontFamily: MONO,
            fontSize: 20,
            fontWeight: i === 2 ? 800 : 600,
            x: -w / 2 + colW.slice(0, i).reduce((acc, x2) => acc + x2, 0) + colW[i] / 2,
          }),
        );
      });
      this.add(row);
      this.rows.push(row);
    });
  }
}

/** Scene 8 summary module: icon plate + caption under it. */
export function SummaryModule({ icon, title, sub, color = C.mint, w = 380, h = 260, ...rest }: NodeProps & { icon: string; title: string; sub: string; color?: string; w?: number; h?: number }) {
  return (
    <Node {...rest}>
      <Rect width={w} height={h - 64} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
        <Txt text={icon} fill={color} fontFamily={MONO} fontSize={56} y={-34} />
        <Txt text={title} fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={800} y={30} letterSpacing={1} />
      </Rect>
      <Txt
        text={wrapText(sub, Math.floor((w - 30) / (17 * 0.604)))}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={17}
        fontWeight={700}
        y={h / 2 - 12}
        width={w}
        textAlign="center"
      />
    </Node>
  );
}
