// Path-traversal scene primitives: a filesystem tree, the storefront product
// card, and the nested-room "hallway" the mail clerk walks (Part 1 analogy).
// Flat house theme, square corners, opaque fills.
import { Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, easeInOutCubic, easeOutCubic, type ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA } from "./house";

export type Row = { label: string; depth: number; color?: string; icon?: string; note?: string };

/**
 * Indented filesystem tree. Rows are drawn with connector rules; each row's
 * text is held so scenes can recolour/underline the node they walk into.
 */
export class Tree extends Node {
  public readonly texts: Txt[] = [];
  public readonly nodes: Node[] = [];
  public readonly bars: Rect[] = [];
  private rowH: number;

  public constructor(
    props?: NodeProps & { rows?: Row[]; w?: number; rowH?: number; fs?: number; title?: string },
  ) {
    const { rows = [], w = 640, rowH = 52, fs = 23, title = "", ...rest } = props ?? {};
    super(rest);
    this.rowH = rowH;
    this.add(
      new Rect({ width: w, height: rows.length * rowH + (title ? 48 : 18), fill: C.panel, stroke: C.rule, lineWidth: 2 }),
    );
    if (title) {
      this.add(
        new Txt({
          text: title,
          fill: C.muted,
          fontFamily: MONO,
          fontSize: 17,
          letterSpacing: 3,
          x: -w / 2 + 20,
          y: -(rows.length * rowH) / 2 - 4,
          offsetX: -1,
        }),
      );
    }
    rows.forEach((r, i) => {
      const y = -(rows.length * rowH) / 2 + rowH / 2 + i * rowH;
      const indent = 26 + r.depth * 34;
      const node = new Node({ y });
      if (r.depth > 0) {
        node.add(
          new Line({
            points: [
              [-w / 2 + indent - 18, -rowH / 2],
              [-w / 2 + indent - 18, 0],
              [-w / 2 + indent - 6, 0],
            ],
            stroke: C.rule,
            lineWidth: 2,
          }),
        );
      }
      const bar = new Rect({
        x: -w / 2 + indent - 20,
        width: 4,
        height: rowH - 8,
        fill: "transparent",
      });
      const icon = new Txt({
        text: r.icon ?? (r.depth === 0 ? FA.house : r.label.endsWith("/") ? FA.folder : FA.file),
        fill: r.color ?? C.root,
        fontFamily: MONO,
        fontSize: fs - 2,
        x: -w / 2 + indent + 4,
        offsetX: -1,
      });
      const txt = new Txt({
        text: r.label,
        fill: r.color ?? C.mintSoft,
        fontFamily: MONO,
        fontSize: fs,
        x: -w / 2 + indent + 36,
        offsetX: -1,
      });
      node.add(bar);
      node.add(icon);
      node.add(txt);
      if (r.note) {
        node.add(
          new Txt({
            text: r.note,
            fill: C.dim,
            fontFamily: MONO,
            fontSize: 15,
            x: w / 2 - 18,
            offsetX: 1,
          }),
        );
      }
      this.add(node);
      this.nodes.push(node);
      this.texts.push(txt);
      this.bars.push(bar);
    });
  }

  public rowY(i: number): number {
    return -(this.nodes.length * this.rowH) / 2 + this.rowH / 2 + i * this.rowH;
  }

  public *mark(i: number, color: string, d = 0.3): ThreadGenerator {
    yield* all(this.texts[i].fill(color, d), this.bars[i].fill(color, d));
  }

  public *dimExcept(keep: number[], opacity = 0.32, d = 0.4): ThreadGenerator {
    yield* all(
      ...this.nodes.map((n, i) => n.opacity(keep.includes(i) ? 1 : opacity, d)),
    );
  }
}

/** Storefront product card: image tile + title + price + buy button. */
export function ProductCard({
  x = 0,
  y = 0,
  w = 460,
  h = 520,
  title = "Alpine Winter Coat",
  price = "$189.00",
  file = "24.jpg",
  broken = false,
  ...rest
}: NodeProps & {
  w?: number;
  h?: number;
  title?: string;
  price?: string;
  file?: string;
  broken?: boolean;
}) {
  return (
    <Rect {...rest} x={x} y={y} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
      <Rect width={w - 36} height={h - 230} y={-h / 2 + (h - 230) / 2 + 18} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        {broken ? (
          <>
            <Txt text={FA.ban} fill={C.coral} fontFamily={MONO} fontSize={92} />
            <Txt text="broken image" fill={C.coral} fontFamily={MONO} fontSize={19} y={92} />
          </>
        ) : (
          <>
            <Txt text={FA.snowflake} fill={C.mintSoft} fontFamily={MONO} fontSize={150} />
            <Txt text="/image?filename=" fill={C.dim} fontFamily={MONO} fontSize={16} y={110} />
            <Txt text={file} fill={C.mintSoft} fontFamily={MONO} fontSize={20} fontWeight={700} y={140} />
          </>
        )}
      </Rect>
      <Txt text={title} fill={C.ink} fontFamily={MONO} fontSize={27} fontWeight={700} x={-w / 2 + 20} y={h / 2 - 150} offsetX={-1} />
      <Txt text="Free delivery  ·  ★★★★★" fill={C.muted} fontFamily={MONO} fontSize={16} x={-w / 2 + 20} y={h / 2 - 116} offsetX={-1} />
      <Txt text={price} fill={C.amber} fontFamily={MONO} fontSize={30} fontWeight={800} x={-w / 2 + 20} y={h / 2 - 74} offsetX={-1} />
      <Rect width={w - 40} height={52} y={h / 2 - 30} fill={C.raised} stroke={C.mint} lineWidth={2}>
        <Txt text="ADD TO CART" fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={700} letterSpacing={2} />
      </Rect>
    </Rect>
  );
}

/**
 * Nested-room hallway for the mail-clerk analogy: four rooms drawn as nested
 * frames (`/` > `var/` > `www/` > `images/`), a clerk figure inside the
 * innermost one, and ../ sticky notes on the doors. step(n) walks the clerk
 * back out one room per call.
 */
export class Hall extends Node {
  public readonly frames: Rect[] = [];
  public readonly tags: Txt[] = [];
  public readonly clerk: Node;
  public readonly notes: Txt[] = [];
  private levels = 4;

  public constructor(props?: NodeProps & { w?: number; h?: number }) {
    const { w = 860, h = 620, ...rest } = props ?? {};
    super(rest);
    const labels = ["/  (root)", "var/", "www/", "images/"];
    for (let i = 0; i < this.levels; i++) {
      const fw = w - i * 118;
      const fh = h - i * 92;
      const frame = new Rect({
        width: fw,
        height: fh,
        x: -i * 26,
        fill: i % 2 === 0 ? C.panel : C.canvas,
        stroke: i === this.levels - 1 ? C.app : C.root,
        lineWidth: i === 0 ? 3 : 2,
      });
      const tag = new Txt({
        text: labels[i],
        fill: i === this.levels - 1 ? C.app : C.root,
        fontFamily: MONO,
        fontSize: 21,
        fontWeight: 700,
        x: -fw / 2 + 16,
        y: -fh / 2 + 24,
        offsetX: -1,
      });
      frame.add(tag);
      this.add(frame);
      this.frames.push(frame);
      this.tags.push(tag);
    }
    // sticky notes on each inner door
    for (let i = 1; i < this.levels; i++) {
      const note = new Txt({
        text: "../",
        fill: C.hop,
        fontFamily: MONO,
        fontSize: 24,
        fontWeight: 800,
        x: -i * 26 + (w - i * 118) / 2 - 46,
        y: -(h - i * 92) / 2 + 30,
        opacity: 0,
      });
      this.add(note);
      this.notes.push(note);
    }
    this.clerk = new Node({ x: 40, y: 100 });
    this.clerk.add(
      new Txt({ text: FA.user, fill: C.mintSoft, fontFamily: MONO, fontSize: 58 }),
    );
    this.clerk.add(
      new Txt({ text: "mail clerk", fill: C.muted, fontFamily: MONO, fontSize: 15, y: 48 }),
    );
    this.add(this.clerk);
  }

  /** Walk the clerk out of room `levels-1` toward the root, one door per call. */
  public *stepBack(d = 0.5): ThreadGenerator {
    const x = this.clerk.x();
    const y = this.clerk.y();
    yield* all(
      this.clerk.position([x + 26, y - 92], d, easeInOutCubic),
    );
  }

  public resetClerk() {
    this.clerk.position([40, 100]);
  }

  /** Reveal the sticky note on room `level` (1 = var/, 3 = images/). */
  public *noteIn(level: number, d = 0.3): ThreadGenerator {
    const note = this.notes[level - 1];
    if (note) yield* note.opacity(1, d, easeOutCubic);
  }
}

/** Small file token that rides a tree row or a rail. */
export class FileToken extends Node {
  public readonly label = new Txt({ text: "", fill: C.file, fontFamily: MONO, fontSize: 20, fontWeight: 700 });
  public constructor(props?: NodeProps & { text?: string; color?: string }) {
    super(props ?? {});
    const color = props?.color ?? C.file;
    this.add(new Rect({ width: 188, height: 40, fill: C.canvas, stroke: color, lineWidth: 2.5 }));
    this.label.fill(color);
    this.add(this.label);
  }
  public set(text: string, color?: string) {
    this.label.text(text);
    if (color) this.label.fill(color, 0);
  }
}
