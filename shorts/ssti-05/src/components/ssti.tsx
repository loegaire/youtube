// SSTI domain primitives: announce form app (the picoCTF-style single-input
// Flask app), template-engine pipeline stage boxes, engine syntax cards,
// payload chain line, subclass terminal, quiz option rows, chips, stamps.
// All flat house theme — square corners, opaque fills.
import { Circle, Line, Node, NodeProps, Rect, Txt, TxtProps } from "@motion-canvas/2d";
import { createRef, waitFor } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";
import type { Span } from "./kit";

export type { Span };

/** Literal curly-brace token (FA has no free glyph). */
export function braces(size = 24, color = C.coral, props: Partial<TxtProps> = {}) {
  return <Txt text={"{ }"} fontFamily={MONO} fontSize={size} fill={color} {...props} />;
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

/** Rotated verdict stamp (JINJA2 CONFIRMED / FILTERED / RCE …). */
export function Stamp({ text, color = C.mint, size = 17, rotate = -6, ...rest }: NodeProps & { text: string; color?: string; size?: number; rotate?: number }) {
  return (
    <Node {...rest} rotation={rotate} opacity={0}>
      <Rect height={42} paddingLeft={14} paddingRight={14} fill={C.canvas} stroke={color} lineWidth={3} layout alignItems="center" gap={8}>
        <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={800} letterSpacing={1} />
      </Rect>
    </Node>
  );
}

/** Quiz answer option row with number chip; highlight() marks correctness. */
export class QuizOption extends Node {
  public readonly rowRect = createRef<Rect>();
  public readonly mark = createRef<Txt>();
  public constructor(props?: NodeProps & { n: string; text: string; w?: number; fs?: number }) {
    const { n = "", text = "", w = 1240, fs = 22, ...rest } = props ?? {};
    super(rest);
    const lines = wrapText(text, Math.floor((w - 200) / (fs * 0.604)));
    const h = Math.max(64, lines.split("\n").length * 30 + 26);
    this.add(
      <Rect ref={this.rowRect} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Rect width={56} height={h} x={-w / 2 + 28} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text={n} fill={C.muted} fontFamily={MONO} fontSize={28} fontWeight={800} />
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
 * The announce app: label, one-line input box with typed text + caret, an
 * Ok button, and a response area. typeInto() consumes EXACTLY n/cps seconds;
 * respond() swaps the response line's colored spans.
 */
export class FormApp extends Node {
  public readonly typed = createRef<Txt>();
  public readonly caret = createRef<Rect>();
  public readonly response = createRef<Node>();
  public readonly responseBox = createRef<Rect>();
  public readonly spanHolder = createRef<Node>();
  public readonly ok = createRef<Rect>();
  public readonly inputBox = createRef<Rect>();
  private responseNodeRefs: Txt[] = [];
  private readonly boxW: number;

  public constructor(props?: NodeProps & { w?: number; label?: string; fs?: number }) {
    const { w = 760, label = "What do you want to announce?", fs = 24, ...rest } = props ?? {};
    super(rest);
    const boxW = w - 60;
    this.boxW = boxW;
    this.add(
      <Node>
        <Rect width={w} height={44} y={-102} fill={C.canvas}>
          <Txt text={`${FA.bell}  ${label}`} fill={C.mintSoft} fontFamily={MONO} fontSize={21} x={-w / 2 + 8} offsetX={-1} />
        </Rect>
        <Rect ref={this.inputBox} width={boxW} height={58} y={-34} fill={C.panel} stroke={C.rule} lineWidth={2} clip layout alignItems="center" paddingLeft={16}>
          <Txt ref={this.typed} text="" fill={C.coral} fontFamily={MONO} fontSize={fs} />
          <Rect ref={this.caret} width={3} height={fs * 1.1} fill={C.ink} opacity={0} marginLeft={2} />
        </Rect>
        <Rect ref={this.ok} width={120} height={50} x={-boxW / 2 + 60 + 70} y={40} fill={C.mint}>
          <Txt text="Ok" fill={C.canvas} fontFamily={MONO} fontSize={23} fontWeight={800} />
        </Rect>
        <Rect width={boxW} height={64} y={110} fill={C.panel} stroke={C.rule} lineWidth={1}>
          <Txt text="RESPONSE" fill={C.dim} fontFamily={MONO} fontSize={14} fontWeight={800} letterSpacing={3} x={-boxW / 2 + 70} y={-22} />
        </Rect>
        <Node ref={this.response} y={110}>
          <Rect ref={this.responseBox} width={boxW - 20} height={40} fill={C.canvas}>
            <Node ref={this.spanHolder} x={-(boxW - 20) / 2 + 14} />
          </Rect>
        </Node>
      </Node>,
    );
  }

  /** Types n chars; consumes exactly n/cps seconds. */
  public *typeInto(text: string, cps = 12) {
    const caret = this.caret();
    caret.opacity(1);
    for (let i = 1; i <= text.length; i++) {
      this.typed().text(text.slice(0, i));
      yield* waitFor(1 / cps);
    }
  }

  /** Clears the input instantly (next submission). */
  public clearInput() {
    this.typed().text("");
  }

  /** Press animation on the Ok button (consumes exactly 0.3 s). */
  public *press() {
    yield* this.ok().scale(0.92, 0.12);
    yield* this.ok().scale(1, 0.18);
  }

  /** Sets the response line as colored spans (built imperatively). */
  public setResponse(spans: { t: string; c: string }[], fs = 26) {
    const holder = this.spanHolder();
    for (const t of this.responseNodeRefs) t.remove();
    this.responseNodeRefs = [];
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
      holder.add(t);
      this.responseNodeRefs.push(t);
      cursor += span.t.length * fs * 0.604;
    }
  }

  /** Typewriter the response as one colored run (for output reveals). */
  public *typeResponse(text: string, color: string, cps = 16, fs = 26) {
    const holder = this.spanHolder();
    for (const t of this.responseNodeRefs) t.remove();
    this.responseNodeRefs = [];
    const t = new Txt({ text: "", fill: color, fontFamily: MONO, fontSize: fs, offsetX: -1 });
    holder.add(t);
    this.responseNodeRefs.push(t);
    for (let i = 1; i <= text.length; i++) {
      t.text(text.slice(0, i));
      yield* waitFor(1 / cps);
    }
  }

  public responseWidth(): number {
    return this.boxW - 20;
  }
}

/** One template-engine pipeline stage: numbered box that brightens/dims. */
export class StageBox extends Node {
  public readonly shell = createRef<Rect>();
  public readonly title = createRef<Txt>();
  public readonly sub = createRef<Txt>();

  public constructor(props?: NodeProps & { n: string; title: string; sub?: string; w?: number; h?: number; color?: string }) {
    const { n, title, sub = "", w = 300, h = 150, color = C.mint, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Rect ref={this.shell} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
          <Rect width={w} height={34} y={-h / 2 + 17} fill={C.raised}>
            <Txt text={n} fill={C.dim} fontFamily={MONO} fontSize={18} fontWeight={800} x={-w / 2 + 24} />
          </Rect>
          <Txt ref={this.title} text={title} fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={800} y={sub ? -12 : 6} />
          {sub ? (
            <Txt ref={this.sub} text={sub} fill={C.muted} fontFamily={MONO} fontSize={16} y={28} width={w - 24} textAlign="center" />
          ) : null}
        </Rect>
      </Node>,
    );
  }

  public brighten(color: string = C.mint) {
    this.shell().stroke(color, 0);
    this.shell().lineWidth(3.5, 0);
    this.title().fill(C.ink, 0);
  }

  public dim(color?: string) {
    this.shell().stroke(C.rule, 0);
    this.shell().lineWidth(2.5, 0);
    this.title().fill(C.muted, 0);
    if (this.sub()) this.sub().fill(C.dim, 0);
  }
}

/** Engine syntax card: engine name chip + syntax lines (identify step). */
export class EngineCard extends Node {
  public readonly shell = createRef<Rect>();
  public constructor(props?: NodeProps & { name: string; sample: string; note?: string; w?: number; color?: string }) {
    const { name, sample, note = "", w = 560, color = C.mint, ...rest } = props ?? {};
    super(rest);
    const h = note ? 150 : 120;
    this.add(
      <Rect ref={this.shell} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5}>
        <Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>
          <Txt text={`${FA.flask}  ${name}`} fill={color} fontFamily={MONO} fontSize={21} fontWeight={800} x={-w / 2 + 18} offsetX={-1} />
        </Rect>
        <Txt text={sample} fill={C.code} fontFamily={MONO} fontSize={22} y={note ? 0 : 14} />
        {note ? (
          <Txt text={note} fill={C.muted} fontFamily={MONO} fontSize={16} y={44} />
        ) : null}
      </Rect>,
    );
  }
}

/** Small numbered circle badge (chain step, checklist index). */
export function NumberBadge({ n, color = C.amber, size = 46, ...rest }: NodeProps & { n: string; color?: string; size?: number }) {
  return (
    <Circle {...rest} width={size} height={size} fill={C.raised} stroke={color} lineWidth={2.5}>
      <Txt text={n} fill={color} fontFamily={MONO} fontSize={size * 0.44} fontWeight={800} />
    </Circle>
  );
}

/** Subclass-list terminal row (scrolls the class list). */
export class SubclassList extends Node {
  public readonly body = createRef<Rect>();
  private rowCount = 0;
  public constructor(props?: NodeProps & { w?: number; h?: number; title?: string }) {
    const { w = 760, h = 420, title = "''.__class__.__mro__[2].__subclasses__()", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.canvas} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={w} height={40} y={-h / 2 + 20} fill={C.raised}>
          <Txt text={title} fill={C.mint} fontFamily={MONO} fontSize={18} fontWeight={700} x={-w / 2 + 16} offsetX={-1} />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 40} fill={C.rule} />
        <Rect ref={this.body} width={w - 20} height={h - 44} y={22} fill={C.canvas} clip />
      </Rect>,
    );
  }
  /** Appends a span-colored row; returns the row node (opacity 0). */
  public addRow(spans: Span[], fs = 20): Node {
    const lh = fs + 12;
    const topY = 22 - (this.body().height() / 2) + 20;
    const row = new Node({ x: -this.body().width() / 2 + 22, y: topY + this.rowCount * lh, opacity: 0 });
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

/** Simple flat person figure (head + torso + name tag). */
export function Figure({
  name,
  color = C.mint,
  scale = 1,
  ...rest
}: NodeProps & { name: string; color?: string; scale?: number }) {
  return (
    <Node {...rest} scale={scale}>
      <Circle width={62} height={62} y={-74} fill={C.panel} stroke={color} lineWidth={3.5} />
      <Txt text={FA.user} fontFamily={MONO} fontSize={30} fill={color} y={-74} />
      <Rect width={116} height={104} y={-6} fill={C.panel} stroke={color} lineWidth={3.5} />
      <Txt text={FA.user} fontFamily={MONO} fontSize={34} fill={color} y={-10} />
      <Rect width={150} height={44} y={76} fill={C.canvas} stroke={color} lineWidth={2}>
        <Txt text={name} fill={color} fontFamily={MONO} fontSize={22} />
      </Rect>
    </Node>
  );
}
