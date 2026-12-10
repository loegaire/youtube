// GraphQL family — the topic-specific components for the GraphQL explainer.
//
// Every class is a StageElement: geometry is drawn once at construction from
// the plan's data, every revealable group is registered through gate() with a
// region so a beat can focus it, and groups already revealed in `pre` build at
// opacity 1 (the accumulated composition of earlier beats).
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { StageElement } from "./core";
import { FA, wrapText } from "./house";

const chars = (w: number, size: number) => Math.max(8, Math.floor(w / (size * 0.62)));
const cut = (t: string, n: number) => (t.length <= n ? t : t.slice(0, Math.max(3, n - 1)).trimEnd() + "…");

const toneColor = (t?: string) =>
  t === "amber" ? C.amber : t === "coral" ? C.coral : t === "dim" ? C.dim : C.mint;

interface PathNode { label: string; sub?: string; tone?: string }
interface PathSat { label: string; at: number; sub?: string }

/**
 * The GraphQL Request Path — the recurring diagram: five nodes joined by
 * arrows, with satellites (__schema above validation, suggestions on the
 * error output). Built once in Part 1 and re-lit at the recap.
 */
export class RequestPathEl extends StageElement {
  constructor(data: { title?: string; nodes: PathNode[]; sats?: PathSat[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`PATH · ${data.title ?? "The GraphQL Request Path"}`, FA.arrowsRotate, C.mint);
    const nodes = data.nodes;
    const n = nodes.length;
    const pad = 26;
    const gap = 34;
    const nodeW = Math.min(300, (w - pad * 2 - gap * (n - 1)) / n);
    const y = b.top + 44;
    const nodeH = 92;
    const start = -((nodeW * n + gap * (n - 1)) / 2) + nodeW / 2;
    nodes.forEach((nd, i) => {
      const x = start + i * (nodeW + gap);
      const col = toneColor(nd.tone);
      this.add(
        <Node x={x} y={y}>
          {i > 0 ? (
            <Line points={[[-nodeW / 2 - gap + 6, 0], [-nodeW / 2 - 8, 0]]} stroke={C.dim} lineWidth={2.4} endArrow arrowSize={12} />
          ) : null}
          {this.gate(`node.${i}`, (
            <Rect width={nodeW} height={nodeH} fill={C.raised} stroke={col} lineWidth={2}>
              <Txt text={wrapText(nd.label, chars(nodeW - 24, 20))} y={nd.sub ? -12 : 0} fill={col} fontFamily={MONO} fontSize={20} fontWeight={700} />
              {nd.sub ? <Txt text={wrapText(nd.sub, chars(nodeW - 24, 14))} y={24} fill={C.muted} fontFamily={MONO} fontSize={14} /> : null}
            </Rect>
          ), x, y, nodeW, nodeH, "reveal")}
        </Node>,
      );
    });
    (data.sats ?? []).forEach((s, i) => {
      const base = nodes[s.at] ?? nodes[nodes.length - 1];
      const idx = nodes.indexOf(base);
      const x = start + idx * (nodeW + gap);
      this.add(
        <Node x={x} y={y + nodeH / 2 + 40}>
          <Line points={[[0, -nodeH / 2 - 4], [0, -14]]} stroke={C.amber} lineWidth={2} lineDash={[8, 6]} />
          {this.gate(`sat.${i}`, (
            <Rect width={Math.min(nodeW + 40, 300)} height={44} fill={C.panel} stroke={C.amber} lineWidth={2}>
              <Txt text={cut(s.label, chars(Math.min(nodeW + 40, 300) - 16, 17))} fill={C.amber} fontFamily={MONO} fontSize={17} fontWeight={700} />
            </Rect>
          ), x, y + nodeH / 2 + 40, Math.min(nodeW + 40, 300), 44, "pulse")}
          {s.sub ? <Txt text={cut(s.sub, 40)} y={34} fill={C.muted} fontFamily={MONO} fontSize={13} /> : null}
        </Node>,
      );
    });
    this.reg("path", 0, y, w - 40, nodeH + 90);
  }
}

interface SchemaField { name: string; type?: string; flag?: boolean }
interface SchemaType { name: string; fields: SchemaField[] }

/** SchemaTree — the introspection result as a type tree with field rows. */
export class SchemaTreeEl extends StageElement {
  constructor(data: { title?: string; types: SchemaType[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`SCHEMA · ${data.title ?? "__schema"}`, FA.sitemap, C.amber);
    const left = -w / 2 + 18;
    const innerW = w - 36;
    let y = b.top + 10;
    const lineH = Math.min(34, Math.max(20, (b.bottom - y) / Math.max(4, data.types.length * 2.4)));
    let flat = 0;
    data.types.forEach((t, ti) => {
      const ty = y;
      const tTxt = (
        <Txt text={`type ${t.name}`} x={left} y={ty} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={Math.min(23, lineH)} fontWeight={700} />
      );
      this.add(tTxt);
      this.gate(`type.${ti}`, tTxt, 0, ty, innerW, lineH, "reveal");
      y += lineH;
      t.fields.forEach((f) => {
        const fy = y;
        const col = f.flag ? C.coral : C.mintSoft;
        const fn = (
          <Node>
            <Line points={[[left + 8, fy - lineH / 2 + 3], [left + 8, fy - 2]]} stroke={C.rule} lineWidth={1.6} />
            <Txt text={f.name} x={left + 26} y={fy} offsetX={-1} fill={col} fontFamily={MONO} fontSize={17} fontWeight={f.flag ? 700 : 500} />
            {f.type ? <Txt text={f.type} x={innerW / 2 - 6} y={fy} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={15} /> : null}
          </Node>
        );
        this.add(fn);
        this.gate(`field.${flat}`, fn, 0, fy, innerW, lineH, "reveal");
        y += lineH;
        flat += 1;
      });
      y += 8;
    });
  }
}

interface AliasSpec {
  title?: string;
  header?: string;
  /** alias name prefix — rows are generated `prefix0 .. prefix(total-1)` */
  aliasPrefix: string;
  /** body template; `$password` is substituted per row */
  body: string;
  passwords: string[];
  total?: number;
  footer?: string;
  stamp?: string;
}

/** AliasBatch — the aliased-operation block multiplying one request. */
export class AliasBatchEl extends StageElement {
  constructor(data: AliasSpec, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`MUTATION · ${data.title ?? "aliases"}`, FA.sitemap, C.coral, data.header);
    const left = -w / 2 + 16;
    const innerW = w - 32;
    const top = b.top + 4;
    const pw = data.passwords;
    const n = pw.length;
    const total = data.total ?? 100;
    const rowH = Math.min(42, Math.max(18, (b.bottom - top - 18) / Math.max(1, n)));
    pw.forEach((pass, i) => {
      const idx = n === 1 ? 0 : Math.round((i * (total - 1)) / (n - 1));
      const y = top + i * rowH;
      const ok = pass === pw[pw.length - 1] && data.stamp;
      const alias = `${data.aliasPrefix}${idx}`;
      const bodyTxt = data.body.replace("$password", pass);
      this.add(
        this.gate(`alias.${i}`, (
          <Node>
            {ok ? <Rect width={innerW} height={rowH - 2} y={0} fill={C.highlight} opacity={0.1} /> : null}
            <Txt text={cut(alias, chars(innerW * 0.24, 15))} x={left} y={y} offsetX={-1} fill={ok ? C.amber : C.dim} fontFamily={MONO} fontSize={15} fontWeight={700} />
            <Txt text={cut(bodyTxt, chars(innerW * 0.75, 15))} x={left + innerW * 0.25} y={y} offsetX={-1} fill={ok ? C.valid : C.mintSoft} fontFamily={MONO} fontSize={15} />
          </Node>
        ), left + innerW / 2, y, innerW, rowH - 2, "reveal"),
      );
    });
    if (data.footer) this.add(<Txt text={cut(data.footer, chars(innerW, 14))} x={left} y={b.bottom - 4} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} />);
    if (data.stamp) {
      this.add(this.gate("stamp", (
        <Node x={w / 2 - 92} y={-h / 2 + 26} rotation={-2}>
          <Rect width={170} height={38} fill={C.panel} stroke={C.coral} lineWidth={2.2}>
            <Txt text={data.stamp} fill={C.coral} fontFamily={MONO} fontSize={17} fontWeight={700} />
          </Rect>
        </Node>
      ), w / 2 - 92, -h / 2 + 26, 170, 38, "stamp"));
    }
  }
}

/** QueryConsole — the request query above its JSON response. */
export class QueryConsoleEl extends StageElement {
  constructor(data: { title?: string; request: string[]; response: string[]; status?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`CONSOLE · ${data.title ?? "graphql"}`, FA.terminal, C.mint, data.status);
    const innerW = w - 32;
    const left = -w / 2 + 18;
    const half = (b.bottom - b.top) / 2;
    const reqH = half - 6;
    this.add(<Txt text="REQUEST" x={left} y={b.top + 4} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} fontWeight={700} letterSpacing={1.4} />);
    const size = w > 700 ? 17 : 15;
    const lineH = Math.min(26, reqH / Math.max(2, data.request.length + 1));
    data.request.forEach((ln, i) => {
      const y = b.top + 24 + i * lineH;
      this.add(this.gate(`req.${i}`, (
        <Txt text={cut(ln, chars(innerW, size))} x={left} y={y} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={size} />
      ), 0, y, innerW, lineH, "type"));
    });
    const rTop = b.top + reqH + 10;
    this.add(<Line points={[[-w / 2 + 12, rTop - 6], [w / 2 - 12, rTop - 6]]} stroke={C.rule} lineWidth={1.4} />);
    this.add(<Txt text="RESPONSE" x={left} y={rTop + 2} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={14} fontWeight={700} letterSpacing={1.4} />);
    const rLineH = Math.min(26, (b.bottom - rTop - 26) / Math.max(2, data.response.length));
    data.response.forEach((ln, i) => {
      const y = rTop + 24 + i * rLineH;
      this.add(this.gate(`resp.${i}`, (
        <Txt text={cut(ln, chars(innerW, size))} x={left} y={y} offsetX={-1} fill={ln.includes("true") || ln.includes("\"data\"") ? C.valid : C.mintSoft} fontFamily={MONO} fontSize={size} fontWeight={ln.includes("true") ? 700 : 500} />
      ), 0, y, innerW, rLineH, "reveal"));
    });
    if (data.status) this.gate("status", <Node />, 0, rTop, innerW, 20, "stamp");
  }
}

/** MenuBoard — "a restaurant with no fixed menu" (abstract mechanism). */
export class MenuBoardEl extends StageElement {
  constructor(data: { title?: string; order: string[]; kitchen: { name: string; available?: boolean }[]; caption?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`NO FIXED MENU · ${data.title ?? "you write the order"}`, FA.book, C.amber);
    const halfW = (w - 60) / 2;
    const leftC = -w / 2 + 18 + halfW / 2;
    const rightC = w / 2 - 18 - halfW / 2;
    const top = b.top + 10;
    const cardH = Math.min(210, b.bottom - top);
    this.add(this.gate("order", (
      <Node x={leftC} y={top + cardH / 2}>
        <Rect width={halfW} height={cardH} fill={C.raised} stroke={C.amber} lineWidth={2}>
          <Txt text="ORDER CARD" y={-cardH / 2 + 22} fill={C.amber} fontFamily={MONO} fontSize={16} fontWeight={700} letterSpacing={1.4} />
          {data.order.map((ln, i) => (
            <Txt key={String(i)} text={cut(ln, chars(halfW - 24, 17))} x={-halfW / 2 + 14} y={-cardH / 2 + 56 + i * 28} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={17} />
          ))}
        </Rect>
      </Node>
    ), leftC, top + cardH / 2, halfW, cardH, "type"));
    const items = data.kitchen;
    const rowH = Math.min(40, (cardH - 44) / Math.max(1, items.length));
    this.add(<Txt text="KITCHEN · INGREDIENT LIST" x={rightC - halfW / 2 + 10} y={top + 2} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={16} fontWeight={700} letterSpacing={1.2} />);
    items.forEach((it, i) => {
      const y = top + 34 + i * rowH;
      this.add(this.gate(`item.${i}`, (
        <Node x={rightC} y={y + rowH / 2}>
          <Txt text={it.name} x={-halfW / 2 + 10} offsetX={-1} fill={it.available === false ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={17} />
          <Txt text={it.available === false ? "x" : "ok"} x={halfW / 2 - 12} offsetX={1} fill={it.available === false ? C.coral : C.valid} fontFamily={MONO} fontSize={16} fontWeight={700} />
        </Node>
      ), rightC, y + rowH / 2, halfW - 20, rowH, "reveal"));
    });
    if (data.caption) this.add(<Txt text={cut(data.caption, chars(w - 40, 14))} y={b.bottom - 4} fill={C.muted} fontFamily={MONO} fontSize={14} />);
  }
}

/** EndpointProbe — a candidate-path list with its verified response. */
export class EndpointProbeEl extends StageElement {
  constructor(data: { title?: string; paths: { path: string; code: string; note?: string; hit?: boolean }[]; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`ENDPOINTS · ${data.title ?? "common suffixes"}`, FA.compass, C.mint);
    const left = -w / 2 + 16;
    const innerW = w - 32;
    const top = b.top + 4;
    const n = data.paths.length;
    const rowH = Math.min(52, (b.bottom - top - 20) / Math.max(1, n));
    data.paths.forEach((p, i) => {
      const y = top + i * rowH;
      this.add(this.gate(`path.${i}`, (
        <Node>
          {p.hit ? <Rect width={innerW} height={rowH - 4} y={0} fill={C.highlight} opacity={0.08} /> : null}
          <Txt text={p.path} x={left} y={y} offsetX={-1} fill={p.hit ? C.amber : C.mintSoft} fontFamily={MONO} fontSize={18} fontWeight={p.hit ? 700 : 500} />
          <Rect x={w / 2 - 130} y={y} width={70} height={26} layout alignItems="center" fill={C.panel} stroke={/^2/.test(p.code) ? C.valid : C.coral} lineWidth={1.4}>
            <Txt text={p.code} fill={/^2/.test(p.code) ? C.valid : C.coral} fontFamily={MONO} fontSize={16} fontWeight={700} />
          </Rect>
          {p.note ? <Txt text={cut(p.note, chars(w * 0.5, 14))} x={-w / 2 + 150} y={y} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={14} /> : null}
        </Node>
      ), 0, y, innerW, rowH - 4, "reveal"));
    });
    if (data.footer) this.add(<Txt text={cut(data.footer, chars(innerW, 14))} x={left} y={b.bottom - 2} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} />);
  }
}

/** ErrorTrace — the "Did you mean" error box and the fields it leaks. */
export class ErrorTraceEl extends StageElement {
  constructor(data: { title?: string; error: string; chips: string[]; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`ERROR · ${data.title ?? "suggestions"}`, FA.triangleExclamation, C.coral);
    const innerW = w - 40;
    const boxH = Math.min(150, (b.bottom - b.top) / 2);
    this.add(this.gate("error", (
      <Node y={b.top + boxH / 2}>
        <Rect width={innerW} height={boxH} fill={C.canvas} stroke={C.coral} lineWidth={2}>
          <Rect x={-innerW / 2 + 3} width={6} height={boxH} fill={C.coral} />
          <Txt text={wrapText(data.error, chars(innerW - 40, 20))} x={-innerW / 2 + 22} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={20} />
        </Rect>
      </Node>
    ), 0, b.top + boxH / 2, innerW, boxH, "type"));
    const n = data.chips.length;
    const chipW = Math.min(300, (innerW - 12 * (n - 1)) / Math.max(1, n));
    const cw = innerW / Math.max(1, n);
    data.chips.forEach((c, i) => {
      const x = -innerW / 2 + cw / 2 + i * cw;
      const y = b.top + boxH + 54;
      this.add(this.gate(`chip.${i}`, (
        <Node x={x} y={y}>
          <Rect width={Math.min(chipW, cw - 10)} height={46} fill={C.raised} stroke={C.amber} lineWidth={1.8}>
            <Txt text={cut(c, chars(Math.min(chipW, cw - 10) - 14, 17))} fill={C.amber} fontFamily={MONO} fontSize={17} fontWeight={700} />
          </Rect>
        </Node>
      ), x, y, Math.min(chipW, cw - 10), 46, "pulse"));
    });
    if (data.note) this.add(this.gate("note", (
      <Txt text={cut(data.note, chars(innerW, 15))} y={b.bottom - 2} fill={C.muted} fontFamily={MONO} fontSize={15} />
    ), 0, b.bottom - 2, innerW, 22, "reveal"));
  }
}
