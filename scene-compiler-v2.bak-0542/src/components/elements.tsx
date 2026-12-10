// Stage elements — persistent visual material for one script block.
// Each element is a real rendering of the script's VISUAL direction: browser
// chrome + request/response panes, HTTP status table, terminal transcript,
// disclosure timeline, code listing, article card, mail card, graph, quote,
// the OAuth Dance diagram, a checklist, a quiz card and a rule banner.
//
// Elements are CLASSES (constructed imperatively) because the Stage needs
// their named regions for the per-beat focus moves. Every region is in the
// element's local coordinates (centre origin), so Stage can drive a single
// focus rect across them without touching the element internals.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { all, easeOutCubic } from "@motion-canvas/core";
import type { ThreadGenerator } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";

export interface Region { x: number; y: number; w: number; h: number }

export type ElementType =
  | "MetaphorScene"
  | "BrowserScreen" | "StatusTable" | "TerminalPanel" | "ArticleCard"
  | "TimelineBand" | "CodePanel" | "ChatCard" | "MailCard" | "GraphPanel"
  | "QuoteBanner" | "DanceBand" | "Checklist" | "QuizCard" | "RuleBanner"
  | "FieldTable";

export abstract class StageElement extends Node {
  public readonly regions: Record<string, Region> = {};
  public readonly marks: Record<string, Node> = {};
  public abstract readonly kind: ElementType;
  public readonly w: number;
  public readonly h: number;

  protected constructor(w: number, h: number) {
    super({});
    this.w = w;
    this.h = h;
  }

  /** Name a focusable area; coordinates are local to the element centre. */
  protected region(name: string, x: number, y: number, w: number, h: number) {
    this.regions[name] = { x, y, w, h };
  }

  /** A line/row/passage that can be "revealed" by a beat (starts recessed). */
  protected mark(name: string, node: Node, reveal = true) {
    if (reveal) node.opacity(0.55);
    this.marks[name] = node;
  }

  /** Beat-driven state change: reveal lifts one registered mark to full ink. */
  public *play(act: string, target?: string): ThreadGenerator {
    if (act === "reveal" && target && this.marks[target]) {
      yield* this.marks[target].opacity(1, 0.32, easeOutCubic);
    }
  }

  /** Frame with an icon + title strip. Returns body top/bottom in local y. */
  protected frame(title: string, icon: string, accent: string): { top: number; bottom: number } {
    const w = this.w;
    const h = this.h;
    const strip = 42;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
        <Rect width={w} height={strip} y={-h / 2 + strip / 2} fill={C.raised}>
          <Rect x={-w / 2 + 3} width={6} height={strip} fill={accent} />
          <Txt
            text={`${icon}  ${title}`}
            x={-w / 2 + 18}
            y={-h / 2 + strip / 2}
            offsetX={-1}
            fill={accent}
            fontFamily={MONO}
            fontSize={19}
            fontWeight={700}
            letterSpacing={1.2}
          />
        </Rect>
        <Line points={[[-w / 2, -h / 2 + strip], [w / 2, -h / 2 + strip]]} stroke={C.rule} lineWidth={1.5} />
      </Rect>,
    );
    return { top: -h / 2 + strip + 10, bottom: h / 2 - 12 };
  }
}

const fs = (t: string) => (t.length > 58 ? 17 : t.length > 40 ? 18 : 20);
/** chars that fit in `w` px at `size` px in JetBrains Mono (0.604 advance + safety). */
const chars = (w: number, size: number) => Math.max(8, Math.floor(w / (size * 0.635)));
/** Truncate to `n` chars with an ellipsis (single-line table cells). */
const cut = (t: string, n: number) => (t.length <= n ? t : t.slice(0, Math.max(3, n - 1)).trimEnd() + "…");

/** char width of the URL bar text: long real URLs shrink instead of clipping. */
const urlSize = (t: string, barW: number) =>
  t.length > 58 ? Math.max(11, Math.floor((barW - 46) / (t.length * 0.62))) : 20;

// ------------------------------------------------------------- BrowserScreen

export interface BrowserData {
  url: string;
  pageTitle?: string;
  status?: string;
  page?: string[];
  pageTag?: string;
  request?: { method: string; path: string; lines: string[] };
  response?: { status: string; lines: string[] };
}

export class BrowserScreenEl extends StageElement {
  public readonly kind = "BrowserScreen" as const;
  public constructor(data: BrowserData, w: number, h: number) {
    super(w, h);
    const { top } = this.frame("BROWSER", FA.globe, C.mint);
    const chromeY = top + 26;
    const barW = w - 36;
    this.add(
      <Rect y={chromeY} width={barW} height={44} fill={C.raised} stroke={C.rule} lineWidth={1.5}>
        <Circle x={-barW / 2 + 22} size={6} fill={C.header} />
        <Circle x={-barW / 2 + 44} size={6} fill={C.amber} />
        <Circle x={-barW / 2 + 66} size={6} fill={C.valid} />
        <Rect x={-barW / 2 + 86} y={0} width={barW - 108} height={30} fill={C.canvas} stroke={C.rule} lineWidth={1.2}>
          <Txt text={"\uF023"} x={-(barW - 108) / 2 + 14} fill={C.valid} fontFamily={MONO} fontSize={14} />
          <Txt
            text={data.url}
            x={-(barW - 108) / 2 + 34}
            offsetX={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={urlSize(data.url, barW - 108)}
          />
        </Rect>
      </Rect>,
    );
    this.region("url", 0, chromeY, barW, 44);
    this.region("chrome", 0, chromeY, barW, 52);

    const bodyTop = chromeY + 32;
    const bodyBottom = this.h / 2 - 14;

    if (data.request) {
      const paneW = (w - 48) / 2;
      const paneTop = bodyTop + 18;
      const paneH = bodyBottom - paneTop;
      this.add(
        <Txt text={data.pageTitle ?? "live request"} x={-w / 2 + 18} y={bodyTop + 2} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={16} fontWeight={700} />,
      );
      // request pane
      const rx = -w / 2 + 16 + paneW / 2;
      this.add(
        <Rect x={rx} y={paneTop + paneH / 2} width={paneW} height={paneH} fill={C.canvas} stroke={C.rule} lineWidth={1.8}>
          <Txt text="REQUEST" x={-paneW / 2 + 12} y={-paneH / 2 + 16} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} fontWeight={700} letterSpacing={2} />
          <Txt text={`${data.request.method} ${data.request.path}`} x={-paneW / 2 + 12} y={-paneH / 2 + 42} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={700} />
          {data.request.lines.slice(0, Math.max(2, Math.floor((paneH - 84) / 26))).map((ln, i) => {
            const ly = -paneH / 2 + 72 + i * 26;
            this.region(`request.${i}`, rx, paneTop + paneH / 2 + ly, paneW - 20, 25);
            return (
              <Txt key={`rq${i}`} text={wrapText(ln, chars(paneW - 26, fs(ln)))} x={-paneW / 2 + 10} y={ly} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={fs(ln)} lineHeight={22} width={paneW - 22} />
            );
          })}
        </Rect>,
      );
      this.region("request", rx, paneTop + paneH / 2, paneW, paneH);
      // response pane
      const sx = w / 2 - 16 - paneW / 2;
      const resp = data.response ?? { status: "200 OK", lines: [] };
      this.add(
        <Rect x={sx} y={paneTop + paneH / 2} width={paneW} height={paneH} fill={C.canvas} stroke={C.rule} lineWidth={1.8}>
          <Txt text="RESPONSE" x={-paneW / 2 + 12} y={-paneH / 2 + 16} offsetX={-1} fill={C.valid} fontFamily={MONO} fontSize={14} fontWeight={700} letterSpacing={2} />
          <Txt text={resp.status} x={paneW / 2 - 12} y={-paneH / 2 + 16} offsetX={1} fill={C.valid} fontFamily={MONO} fontSize={17} fontWeight={700} />
          <Line points={[[-paneW / 2 + 12, -paneH / 2 + 30], [paneW / 2 - 12, -paneH / 2 + 30]]} stroke={C.rule} lineWidth={1} />
          {resp.lines.slice(0, Math.max(2, Math.floor((paneH - 52) / 26))).map((ln, i) => {
            const ly = -paneH / 2 + 54 + i * 26;
            this.region(`response.${i}`, sx, paneTop + paneH / 2 + ly, paneW - 20, 25);
            return (
              <Txt key={`rs${i}`} text={wrapText(ln, chars(paneW - 26, fs(ln)))} x={-paneW / 2 + 10} y={ly} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={fs(ln)} lineHeight={22} width={paneW - 22} />
            );
          })}
        </Rect>,
      );
      this.region("response", sx, paneTop + paneH / 2, paneW, paneH);
      return;
    }

    // page mode: the site the user is looking at
    this.add(
      <Rect y={bodyTop + (bodyBottom - bodyTop) / 2} width={w - 32} height={bodyBottom - bodyTop} fill={C.canvas} stroke={C.rule} lineWidth={1.8}>
        <Txt text={data.pageTitle ?? "example.com"} x={-(w - 32) / 2 + 16} y={-(bodyBottom - bodyTop) / 2 + 22} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} />
        {(data.page ?? []).slice(0, 4).map((ln, i) => {
          this.region(`page.${i}`, 0, -(bodyBottom - bodyTop) / 2 + 62 + i * 34, w - 40, 32);
          return (
            <Txt key={`pg${i}`} text={ln} x={-(w - 32) / 2 + 16} y={-(bodyBottom - bodyTop) / 2 + 62 + i * 34} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={21} />
          );
        })}
        {data.pageTag ? (
          <Txt text={data.pageTag} x={-(w - 32) / 2 + 16} y={(bodyBottom - bodyTop) / 2 - 30} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={16} />
        ) : null}
      </Rect>,
    );
    this.region("page", 0, bodyTop + (bodyBottom - bodyTop) / 2, w - 32, bodyBottom - bodyTop);
    if (data.pageTag) this.region("pageTag", 0, bodyBottom - 30, w - 40, 30);
  }
}

// ---------------------------------------------------------------- StatusTable

export interface StatusRow { method: string; path: string; status: string; note?: string }

export class StatusTableEl extends StageElement {
  public readonly kind = "StatusTable" as const;
  public constructor(data: { caption?: string; rows: StatusRow[] }, w: number, h: number) {
    super(w, h);
    const { top } = this.frame("HTTP", FA.arrowRight, C.mint);
    const color = (s: string) =>
      /^(2|ALLOW|OK|TRUE|SEEN)/i.test(s) ? C.valid : /^(3|REDIR|302)/i.test(s) ? C.amber : /^(4|5|BLOCK|FAIL|MISS|401|403)/i.test(s) ? C.coral : C.muted;
    let y = top + 6;
    if (data.caption) {
      this.add(<Txt text={data.caption} x={-w / 2 + 18} y={y + 8} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={17} width={w - 36} />);
      y += 34;
    }
    const compact = w < 980;
    const availRows = Math.max(1, Math.floor((h / 2 - 14 - y) / 40));
    const shown = data.rows.slice(0, Math.min(compact ? 5 : 6, availRows));
    const rowH = Math.min(compact ? 66 : 58, (h / 2 - 14 - y) / Math.max(1, shown.length));
    shown.forEach((r, i) => {
      const ry = y + i * rowH;
      this.region(`row.${i}`, 0, ry + rowH / 2, w - 24, rowH - 4);
      const row = new Node({});
      row.add(
        <>
          <Line points={[[-w / 2 + 14, ry + rowH - 2], [w / 2 - 14, ry + rowH - 2]]} stroke={C.rule} lineWidth={1} />
          <Rect x={-w / 2 + 16} y={ry + 16} width={compact ? 62 : 78} height={28} layout alignItems="center" fill={C.raised} stroke={C.rule} lineWidth={1.2}>
            <Txt text={r.method} fill={C.mint} fontFamily={MONO} fontSize={17} fontWeight={700} />
          </Rect>
          <Txt
            text={compact ? cut(r.path, chars(w - 320, 17)) : wrapText(r.path, chars(w - 340, 19))}
            x={-w / 2 + (compact ? 88 : 106)}
            y={ry + 6}
            offsetX={-1}
            offsetY={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={compact ? 17 : 19}
            lineHeight={22}
            width={w - 300}
          />
          <Rect x={w / 2 - 150} y={ry + 16} width={104} height={28} layout alignItems="center" fill={C.panel} stroke={color(r.status)} lineWidth={1.6}>
            <Txt text={r.status} fill={color(r.status)} fontFamily={MONO} fontSize={18} fontWeight={700} />
          </Rect>
          {r.note ? (
            <Txt text={compact ? cut(r.note, chars(w - 320, 13)) : wrapText(r.note, chars(w - 340, 14))} x={-w / 2 + (compact ? 88 : 106)} y={ry + 30} offsetX={-1} offsetY={-1} fill={C.muted} fontFamily={MONO} fontSize={compact ? 13 : 14} lineHeight={18} width={w - 300} />
          ) : null}
        </>,
      );
      this.mark(`row.${i}`, row, (data as any).reveal === true);
      this.add(row);
    });
    this.region("table", 0, y, w - 24, Math.min(h - 20, data.rows.length * rowH + 10));
    this.region("title", 0, -h / 2 + 21, w - 30, 42);
    if (data.caption) this.region("caption", -w / 2 + 18, top + 24, w - 36, 26);
  }
}

// -------------------------------------------------------------- TerminalPanel

export class TerminalPanelEl extends StageElement {
  public readonly kind = "TerminalPanel" as const;
  public constructor(
    data: { title: string; prompt: string; command: string; output: string[]; footer?: string },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame(`TERMINAL · ${data.title}`, FA.terminal, C.amber);
    const innerW = w - 32;
    const innerH = h / 2 - 12 - top;
    this.add(
      <Rect y={top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.8}>
        <Txt text={data.prompt} x={-innerW / 2 + 14} y={-innerH / 2 + 24} offsetX={-1} fill={C.valid} fontFamily={MONO} fontSize={21} fontWeight={700} />
        <Txt
          text={data.command}
          x={-innerW / 2 + 20 + data.prompt.length * 13}
          y={-innerH / 2 + 24}
          offsetX={-1}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={21}
        />
        <Rect x={-innerW / 2 + 30 + (data.prompt.length + data.command.length) * 12.6} y={-innerH / 2 + 24} width={11} height={24} fill={C.highlight} />
        {data.output.slice(0, Math.max(2, Math.floor((innerH - 74) / 30))).map((ln, i) => {
          const ly = -innerH / 2 + 62 + i * 30;
          this.region(`line.${i}`, 0, top + innerH / 2 + ly, innerW - 16, 28);
          return (
            <Txt key={`o${i}`} text={wrapText(`\u203A ${ln}`, chars(innerW - 30, fs(ln) + 1))} x={-innerW / 2 + 14} y={ly} offsetX={-1} fill={i === 0 ? C.amber : C.mintSoft} fontFamily={MONO} fontSize={fs(ln) + 1} lineHeight={26} width={innerW - 30} />
          );
        })}
        {data.footer ? (
          <Txt text={data.footer} x={-innerW / 2 + 14} y={innerH / 2 - 22} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={15} />
        ) : null}
      </Rect>,
    );
    this.region("cmd", 0, top + 22, innerW, 40);
    this.region("output", 0, top + innerH / 2, innerW, innerH);
  }
}

// ---------------------------------------------------------------- ArticleCard

export class ArticleCardEl extends StageElement {
  public readonly kind = "ArticleCard" as const;
  public constructor(
    data: { source: string; date: string; kicker: string; headline: string; body: string[] },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame(`ARTICLE · ${data.source}`, FA.fileLines, C.mint);
    const left = -w / 2 + 20;
    // Real headlines wrap to 2-3 lines; push the body down instead of colliding.
    const head = wrapText(data.headline, Math.floor((w - 60) / 12));
    const headLines = Math.max(1, head.split("\n").length);
    const bodyY = top + 86 + headLines * 34 + 12;
    const headNode = new Txt({
      text: head, x: left, y: top + 86, offsetX: -1, offsetY: -1,
      fill: C.ink, fontFamily: MONO, fontSize: 27, fontWeight: 800,
      lineHeight: 34, width: w - 44,
    });
    const mast = new Txt({ text: data.source.toUpperCase(), x: left, y: top + 14, offsetX: -1, fill: C.ink, fontFamily: MONO, fontSize: 26, fontWeight: 800, letterSpacing: 2.4 });
    const dt = new Txt({ text: data.date.toUpperCase(), x: w / 2 - 20, y: top + 14, offsetX: 1, fill: C.muted, fontFamily: MONO, fontSize: 17, letterSpacing: 1.4 });
    const kick = new Txt({ text: data.kicker.toUpperCase(), x: left, y: top + 56, offsetX: -1, fill: C.amber, fontFamily: MONO, fontSize: 16, fontWeight: 700, letterSpacing: 1.6 });
    this.mark("masthead", mast);
    this.mark("date", dt);
    this.mark("kicker", kick);
    this.mark("headline", headNode);
    this.region("headline", 0, top + 86 + (headLines * 34) / 2, w - 40, headLines * 34);
    this.region("masthead", 0, top + 14, w - 40, 30);
    this.region("date", w / 2 - 150, top + 14, 140, 30);
    this.region("kicker", 0, top + 56, w - 40, 26);
    let by = bodyY;
    const bodyFs = w < 700 ? 16 : 18;
    const bodyLh = w < 700 ? 23 : 26;
    const bodyChars = Math.floor((w - 60) / (bodyFs * 0.59));
    const paras = data.body.map((p, i) => {
      const lines = wrapText(p, bodyChars).split("\n").length;
      const txt = new Txt({
        text: wrapText(p, bodyChars),
        x: left, y: by, offsetX: -1, offsetY: -1,
        fill: C.mintSoft, fontFamily: MONO, fontSize: bodyFs, lineHeight: bodyLh, width: w - 44,
      });
      this.region(`body.${i}`, 0, by + (lines * bodyLh) / 2, w - 40, lines * bodyLh + 6);
      this.mark(`body.${i}`, txt);
      by += lines * bodyLh + 8;
      return txt;
    });
    this.region("body", 0, (bodyY + h / 2 - 20) / 2, w - 40, h / 2 - 20 - bodyY);
    this.add(
      <>
        <Line points={[[left, top + 30], [w / 2 - 20, top + 30]]} stroke={C.mint} lineWidth={2.5} />
        {mast}
        {dt}
        {kick}
        {headNode}
        {paras}
      </>,
    );
  }
}

// --------------------------------------------------------------- TimelineBand

export class TimelineBandEl extends StageElement {
  public readonly kind = "TimelineBand" as const;
  public constructor(
    data: { caption?: string; events: { date: string; label: string; sub: string }[] },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top, bottom } = this.frame("TIMELINE · disclosure band", FA.clock, C.amber);
    const evs = data.events.slice(0, 4);
    if (w < 1000) {
      // narrow rail: vertical timeline (date chip column + event rows)
      const axisX = -w / 2 + 58;
      const n = Math.max(1, evs.length);
      const rowH = (bottom - top - 36) / n;
      this.add(
        <>
          {data.caption ? (
            <Txt text={data.caption} x={-w / 2 + 18} y={top + 8} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={15} />
          ) : null}
          <Line points={[[axisX, top + 30], [axisX, bottom]]} stroke={C.rule} lineWidth={2} />
        </>,
      );
      evs.forEach((ev, i) => {
        const y = top + 34 + i * rowH;
        this.region(`card.${i}`, 0, y + rowH / 2, w - 40, rowH - 6);
        this.add(
          <Node>
            <Circle x={axisX} y={y + 22} size={9} fill={i === 0 ? C.highlight : C.amber} />
            <Txt text={ev.date} x={axisX + 20} y={y + 12} offsetX={-1} fill={i === 0 ? C.highlight : C.amber} fontFamily={MONO} fontSize={20} fontWeight={800} />
            <Txt text={wrapText(ev.label, chars(w / 2 - axisX - 40, 16))} x={axisX + 20} y={y + 40} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={16} lineHeight={21} width={w / 2 - axisX - 40} />
            <Txt text={wrapText(ev.sub, chars(w / 2 - axisX - 40, 14))} x={axisX + 20} y={y + 66} offsetX={-1} offsetY={-1} fill={C.muted} fontFamily={MONO} fontSize={14} lineHeight={18} width={w / 2 - axisX - 40} />
            <Line points={[[axisX + 34, y + rowH - 4], [w / 2 - 16, y + rowH - 4]]} stroke={C.rule} lineWidth={1} />
          </Node>,
        );
      });
      this.region("axis", axisX, (top + bottom) / 2, 8, bottom - top);
      return;
    }
    const usable = w - 80;
    const step = Math.min(470, usable / Math.max(1, evs.length));
    const x0 = -((evs.length - 1) * step) / 2;
    const axisY = top + (bottom - top) * 0.48;
    this.add(
      <>
        {data.caption ? (
          <Txt text={data.caption} x={-w / 2 + 20} y={top + 8} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={17} width={w - 40} />
        ) : null}
        <Line points={[[-w / 2 + 30, axisY], [w / 2 - 30, axisY]]} stroke={C.silver} lineWidth={3} />
      </>,
    );
    evs.forEach((ev, i) => {
      const x = x0 + i * step;
      const up = evs.length === 1 ? false : i % 2 === 0;
      const cardH = Math.min(188, up ? axisY - top - 60 : bottom - axisY - 30);
      const cy = up ? axisY - 26 - cardH / 2 : axisY + 26 + cardH / 2;
      const cw = Math.min(step - 26, w - 60);
      this.add(
        <Node>
          <Circle x={x} y={axisY} size={10} fill={i === 0 ? C.highlight : C.amber} />
          <Line points={[[x, axisY], [x, up ? cy + cardH / 2 : cy - cardH / 2]]} stroke={C.amber} lineWidth={2} />
          <Rect x={x} y={cy} width={cw} height={cardH} fill={C.raised} stroke={i === 0 ? C.highlight : C.amber} lineWidth={i === 0 ? 2.4 : 1.6}>
            <Txt text={ev.date} x={-cw / 2 + 12} y={-cardH / 2 + 22} offsetX={-1} fill={i === 0 ? C.highlight : C.amber} fontFamily={MONO} fontSize={22} fontWeight={800} />
            <Txt text={wrapText(ev.label, chars(cw - 24, 16))} x={-cw / 2 + 12} y={-cardH / 2 + 50} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={16} lineHeight={21} width={cw - 24} />
            <Txt text={wrapText(ev.sub, chars(cw - 24, 14))} x={-cw / 2 + 12} y={cardH / 2 - 12} offsetX={-1} offsetY={1} fill={C.muted} fontFamily={MONO} fontSize={14} lineHeight={18} width={cw - 24} />
          </Rect>
        </Node>,
      );
      this.region(`card.${i}`, x, cy, cw, cardH);
    });
    this.region("axis", 0, axisY, w - 60, 20);
  }
}

// ------------------------------------------------------------------ CodePanel

export interface CodeLine { t: string; c?: string }

export class CodePanelEl extends StageElement {
  public readonly kind = "CodePanel" as const;
  public constructor(
    data: { title: string; language?: string; lines: (CodeLine | string)[]; boxed?: string; footer?: string; reveal?: boolean },
    w: number,
    h: number,
  ) {
    super(w, h);
    const lines: CodeLine[] = data.lines.map((l) => (typeof l === "string" ? { t: l } : l));
    const { top } = this.frame(`CODE · ${data.title}`, FA.code, C.mint);
    const innerW = w - 30;
    const innerH = h / 2 - 12 - top;
    const fsBase = w < 600 ? 15 : w < 900 ? 17 : 18;
    const charW = fsBase * 0.604;
    const gutter = 34;
    const bodyX = -innerW / 2 + gutter + 10;
    const reserve = data.footer ? 26 : 0;
    const avail = innerH - 40 - reserve;
    const lineH = avail >= 10 * 26 ? 30 : Math.max(20, avail / Math.max(3, Math.min(10, lines.length)));
    const shown = lines.slice(0, Math.max(3, Math.min(10, Math.floor(avail / lineH))));
    this.add(
      <Rect y={top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.8}>
        <Rect y={-innerH / 2 + 13} width={innerW} height={24} fill={C.raised}>
          <Txt text={(data.language ?? "text").toUpperCase()} x={-innerW / 2 + 12} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={12} letterSpacing={1.6} />
          <Txt text={`${lines.length} lines`} x={innerW / 2 - 12} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={12} />
        </Rect>
        {shown.map((ln, i) => {
          const ly = -innerH / 2 + 40 + i * lineH;
          this.region(`line.${i}`, 0, top + innerH / 2 + ly + 8, innerW - 16, lineH);
          const boxed = data.boxed && ln.t.toLowerCase().indexOf(data.boxed.toLowerCase()) >= 0;
          const at = data.boxed ? ln.t.toLowerCase().indexOf(data.boxed!.toLowerCase()) : -1;
          const row = new Node({});
          row.add(
            <>
              {boxed && at >= 0 ? (
                <Rect
                  x={bodyX + at * charW + (data.boxed!.length * charW) / 2}
                  y={ly + 8}
                  width={data.boxed!.length * charW + 10}
                  height={fsBase + 8}
                  fill={C.highlight}
                  opacity={0.09}
                  stroke={C.highlight}
                  lineWidth={2}
                />
              ) : null}
              <Txt text={String(i + 1).padStart(2, " ")} x={-innerW / 2 + 10} y={ly + 8} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={fsBase - 2} />
              <Txt text={ln.t} x={bodyX} y={ly + 8} offsetX={-1} fill={ln.c ?? C.mintSoft} fontFamily={MONO} fontSize={fsBase} />
            </>,
          );
          this.mark(`line.${i}`, row, data.reveal === true);
          return row;
        })}
        {data.footer ? (
          <Txt text={data.footer} x={-innerW / 2 + 14} y={innerH / 2 - 16} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} />
        ) : null}
      </Rect>,
    );
    if (data.boxed) this.region("box", 0, top + innerH / 2, innerW - 20, innerH);
    this.region("code", 0, top + innerH / 2, innerW, innerH);
    this.region("title", 0, -h / 2 + 21, w - 30, 42);
    this.region("lang", 0, top + 13, innerW - 20, 24);
    if (data.footer) this.region("footer", 0, top + innerH - 16, innerW - 20, 26);
  }
}

// ------------------------------------------------------------------ FieldTable

export interface FieldRow { key: string; value: string; note?: string }

export class FieldTableEl extends StageElement {
  public readonly kind = "FieldTable" as const;
  public constructor(
    data: { title: string; caption?: string; rows: FieldRow[]; reveal?: boolean },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame(`FIELDS · ${data.title}`, FA.code, C.amber);
    const innerW = w - 30;
    const innerH = h / 2 - 12 - top;
    const rows = data.rows.slice(0, 5);
    const rowH = Math.min(48, (innerH - 26) / Math.max(1, rows.length));
    const keyW = Math.min(210, (w - 60) * 0.34);
    if (data.caption) {
      this.add(<Txt text={data.caption} x={-innerW / 2 + 12} y={-innerH / 2 + 10} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={13} />);
      this.region("caption", 0, top + 12, innerW, 20);
    }
    rows.forEach((r, i) => {
      const ry = -innerH / 2 + 30 + i * rowH;
      const node = new Node({});
      node.add(
        <>
          <Line points={[[-innerW / 2 + 12, ry + rowH - 4], [innerW / 2 - 12, ry + rowH - 4]]} stroke={C.rule} lineWidth={1} />
          <Txt text={r.key} x={-innerW / 2 + 12} y={ry + 6} offsetX={-1} offsetY={-1} fill={C.amber} fontFamily={MONO} fontSize={14} fontWeight={700} width={keyW} />
          <Txt text={cut(r.value, chars(innerW - keyW - 30, 15))} x={-innerW / 2 + keyW + 18} y={ry + 6} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={15} width={innerW - keyW - 26} />
          {r.note ? (
            <Txt text={cut(r.note, chars(innerW - keyW - 30, 11))} x={-innerW / 2 + keyW + 18} y={ry + 24} offsetX={-1} offsetY={-1} fill={C.muted} fontFamily={MONO} fontSize={11} width={innerW - keyW - 26} />
          ) : null}
        </>,
      );
      this.region(`row.${i}`, 0, ry + rowH / 2, innerW - 12, rowH - 6);
      this.mark(`row.${i}`, node, data.reveal === true);
      this.add(node);
    });
    this.region("rows", 0, top + innerH / 2, innerW, innerH);
    this.region("title", 0, -h / 2 + 21, w - 30, 42);
  }
}

// ------------------------------------------------------------------- ChatCard

export class ChatCardEl extends StageElement {
  public readonly kind = "ChatCard" as const;
  public constructor(
    data: { app: string; channel: string; messages: { who: "them" | "me"; name: string; text: string; time: string }[] },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame(`CHAT · ${data.app}`, FA.envelope, C.mintSoft);
    const innerW = w - 30;
    const innerH = h / 2 - 12 - top;
    this.add(
      <Rect y={top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.8}>
        {data.messages.slice(0, 5).map((m, i) => {
          const mine = m.who === "me";
          const bh = 42 + Math.ceil(m.text.length / 48) * 20;
          const y = -innerH / 2 + 26 + i * (bh + 16);
          this.region(`msg.${i}`, 0, top + innerH / 2 + y + bh / 2, innerW - 40, bh);
          return (
            <Node key={`m${i}`}>
              <Txt text={m.name} x={mine ? innerW / 2 - 20 : -innerW / 2 + 20} y={y - 4} offsetX={mine ? 1 : -1} fill={mine ? C.amber : C.mint} fontFamily={MONO} fontSize={13} />
              <Rect x={mine ? innerW / 2 - 20 - (innerW * 0.62) / 2 : -innerW / 2 + 20 + (innerW * 0.62) / 2} y={y + bh / 2} width={innerW * 0.62} height={bh} fill={C.raised} stroke={mine ? C.amber : C.rule} lineWidth={1.4}>
                <Txt text={wrapText(m.text, 46)} fill={C.ink} fontFamily={MONO} fontSize={16} width={innerW * 0.6} textAlign={mine ? "right" : "left"} />
              </Rect>
            </Node>
          );
        })}
      </Rect>,
    );
    this.region("thread", 0, top + innerH / 2, innerW, innerH);
  }
}

// ------------------------------------------------------------------- MailCard

export class MailCardEl extends StageElement {
  public readonly kind = "MailCard" as const;
  public constructor(
    data: { from: string; fromAddr: string; subject: string; date: string; badge?: string; preview: string[] },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame("MAIL · inbox", FA.envelope, C.amber);
    const left = -w / 2 + 18;
    this.add(
      <>
        <Txt text={data.subject} x={left} y={top + 20} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={21} fontWeight={700} />
        {data.badge ? (
          <Rect x={w / 2 - 18} y={top + 20} width={170} height={26} layout alignItems="center" fill={C.coral}>
            <Txt text={data.badge} fill={C.canvas} fontFamily={MONO} fontSize={14} fontWeight={800} />
          </Rect>
        ) : null}
        <Line points={[[left, top + 38], [w / 2 - 18, top + 38]]} stroke={C.rule} lineWidth={1.2} />
        <Txt text="FROM" x={left} y={top + 58} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} letterSpacing={2} />
        <Txt text={data.from} x={left + 70} y={top + 58} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={17} />
        <Txt text={`<${data.fromAddr}>`} x={left + 70 + data.from.length * 11} y={top + 58} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={16} />
        <Txt text="DATE" x={left} y={top + 84} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} letterSpacing={2} />
        <Txt text={data.date} x={left + 70} y={top + 84} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={16} />
        <Line points={[[left, top + 100], [w / 2 - 18, top + 100]]} stroke={C.rule} lineWidth={1.2} />
        <Txt
          text={wrapText(data.preview.join(" "), Math.floor((w - 50) / 10))}
          x={left}
          y={top + 120}
          offsetX={-1}
          offsetY={-1}
          fill={C.mintSoft}
          fontFamily={MONO}
          fontSize={18}
          lineHeight={26}
          width={w - 44}
        />
      </>,
    );
    this.region("subject", 0, top + 20, w - 40, 30);
    this.region("from", 0, top + 70, w - 40, 26);
    this.region("preview", 0, top + 150, w - 40, h / 2 - top - 160);
  }
}

// ------------------------------------------------------------------ GraphPanel

export class GraphPanelEl extends StageElement {
  public readonly kind = "GraphPanel" as const;
  public constructor(
    data: {
      title: string;
      caption?: string;
      labels: string[];
      series: { label: string; points: number[]; color?: string }[];
    },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top, bottom } = this.frame(`GRAPH · ${data.title}`, FA.fileLines, C.mint);
    const X0 = -w / 2 + 90;
    const X1 = w / 2 - 40;
    const Y0 = bottom - 60;
    const Y1 = top + 40;
    const n = Math.max(2, data.labels.length);
    const colors = [C.mint, C.coral, C.amber];
    const toPoints = (pts: number[]): [number, number][] =>
      pts.slice(0, n).map((v, i) => [X0 + ((X1 - X0) * i) / (n - 1), Y0 + (Y1 - Y0) * v]);
    this.add(
      <>
        {data.caption ? <Txt text={data.caption} x={-w / 2 + 50} y={top + 10} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={16} width={w - 100} /> : null}
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
          <Line key={`g${i}`} points={[[X0, Y0 + (Y1 - Y0) * f], [X1, Y0 + (Y1 - Y0) * f]]} stroke={C.rule} lineWidth={1} />
        ))}
        <Line points={[[X0, Y0], [X1, Y0]]} stroke={C.silver} lineWidth={2} />
        <Line points={[[X0, Y0], [X0, Y1]]} stroke={C.silver} lineWidth={2} />
      </>,
    );
    data.series.forEach((s, si) => {
      const color = s.color ?? colors[si % colors.length];
      const pts = toPoints(s.points);
      this.add(<Line points={pts} stroke={color} lineWidth={3.4} />);
      this.add(pts.map(([x, y], i) => <Circle key={`c${si}-${i}`} x={x} y={y} size={5} fill={color} />));
      this.add(
        <Rect x={w / 2 - 210} y={top + 44 + si * 30} width={190} height={26} layout direction="row" gap={10} alignItems="center">
          <Rect width={22} height={5} fill={color} />
          <Txt text={s.label} fill={color} fontFamily={MONO} fontSize={15} />
        </Rect>,
      );
      this.region(`series.${si}`, 0, Y0 + (Y1 - Y0) * 0.5, X1 - X0, Y1 - Y0);
    });
    data.labels.slice(0, n).forEach((l, i) => {
      this.add(
        <Txt key={`l${i}`} text={l} x={X0 + ((X1 - X0) * i) / (n - 1)} y={Y0 + 22} fill={C.muted} fontFamily={MONO} fontSize={14} />,
      );
    });
    this.region("plot", 0, Y0 + (Y1 - Y0) / 2, X1 - X0, Y1 - Y0);
  }
}

// ------------------------------------------------------------------ QuoteBanner

export class QuoteBannerEl extends StageElement {
  public readonly kind = "QuoteBanner" as const;
  public constructor(data: { quote: string; attribution: string; kicker?: string }, w: number, h: number) {
    super(w, h);
    const { top } = this.frame(`QUOTE · ${data.kicker ?? "source"}`, FA.book, C.highlight);
    const left = -w / 2 + 34;
    this.add(
      <>
        <Rect x={-w / 2 + 18} y={top + 30} width={6} height={h / 2 - top - 46} fill={C.highlight} />
        <Txt text={"\u201C"} x={left} y={top + 4} offsetX={-1} offsetY={-1} fill={C.highlight} fontFamily={MONO} fontSize={110} opacity={0.25} />
        <Txt
          text={wrapText(data.quote, Math.floor((w - 90) / 11.5))}
          x={left}
          y={top + 46}
          offsetX={-1}
          offsetY={-1}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={24}
          lineHeight={33}
          width={w - 70}
        />
        <Line points={[[left, h / 2 - 46], [w / 2 - 30, h / 2 - 46]]} stroke={C.rule} lineWidth={1.6} />
        <Txt text={data.attribution} x={left} y={h / 2 - 28} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={17} fontWeight={700} />
      </>,
    );
    this.region("quote", 0, top + 80, w - 60, h / 2 - top - 120);
    this.region("attribution", 0, h / 2 - 26, w - 60, 28);
  }
}

// ------------------------------------------------------------------- DanceBand

export class DanceBandEl extends StageElement {
  public readonly kind = "DanceBand" as const;
  private readonly nodeEls: Node[] = [];
  public constructor(
    data: { title?: string; nodes: string[]; flaws?: { at: number; label: string }[]; muted?: number[] },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame(data.title ?? "THE OAUTH DANCE", FA.shuffle, C.mint);
    const nodes = data.nodes.slice(0, 6);
    if (w < 1000) {
      // narrow: 3 x 2 grid of dance nodes with connectors
      const cols = 3;
      const cw = (w - 70) / cols;
      const chH = 64;
      nodes.forEach((nl, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = -w / 2 + 34 + cw * col + cw / 2;
        const y = top + 22 + row * (chH + 48) + chH / 2;
        this.region(`node.${i}`, x, y, cw - 16, chH);
        const nodeEl = (
          <Node>
            <Rect x={x} y={y} width={cw - 16} height={chH} fill={C.raised} stroke={C.mint} lineWidth={2}>
              <Txt text={String(i + 1)} x={-(cw - 16) / 2 + 10} y={-16} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
              <Txt text={wrapText(nl, 20)} x={-(cw - 16) / 2 + 26} y={-12} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={15} lineHeight={19} width={cw - 40} />
            </Rect>
            {col < cols - 1 ? (
              <Line points={[[x + (cw - 16) / 2 + 4, y], [x + cw / 2 + 8, y]]} stroke={C.mint} lineWidth={2} endArrow arrowSize={10} />
            ) : null}
          </Node>
        );
        this.nodeEls.push(nodeEl);
        this.add(nodeEl);
      });
      (data.flaws ?? []).forEach((f, i) => {
        const y = this.h / 2 - 34;
        this.region(`flaw.${i}`, 0, y, w - 40, 28);
        this.add(
          <Rect x={0} y={y} width={w - 60} height={28} fill="#22160F" stroke={C.coral} lineWidth={1.4}>
            <Txt text={f.label} fill={C.coral} fontFamily={MONO} fontSize={14} fontWeight={700} />
          </Rect>,
        );
      });
      this.region("band", 0, (top + this.h / 2) / 2, w - 60, this.h / 2 - top);
      return;
    }
    const usable = w - 120;
    const chipW = Math.min(250, usable / nodes.length - 24);
    const step = usable / Math.max(1, nodes.length - 1);
    const x0 = -usable / 2;
    const cy = top + (h / 2 - 22 - top) * 0.5;
    const hot = new Set(data.muted ?? []);
    nodes.forEach((nl, i) => {
      const x = x0 + i * step;
      const isHot = !hot.has(i);
      this.region(`node.${i}`, x, cy, chipW, 76);
      const nodeEl = (
        <Node>
          <Rect x={x} y={cy} width={chipW} height={72} fill={isHot ? C.raised : C.panel} stroke={isHot ? C.mint : C.rule} lineWidth={isHot ? 2.2 : 1.4}>
            <Txt text={String(i + 1)} x={-chipW / 2 + 14} y={-20} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} />
            <Txt text={wrapText(nl, Math.floor((chipW - 40) / 9.4))} x={-chipW / 2 + 14} y={-2} offsetX={-1} offsetY={-1} fill={isHot ? C.ink : C.muted} fontFamily={MONO} fontSize={16} lineHeight={20} width={chipW - 26} />
          </Rect>
          {i < nodes.length - 1 ? (
            <Line points={[[chipW / 2 + 8, cy], [step - chipW / 2 - 8, cy]]} stroke={isHot ? C.mint : C.rule} lineWidth={2.4} endArrow arrowSize={11} />
          ) : null}
        </Node>
      );
      this.nodeEls.push(nodeEl);
      this.add(nodeEl);
    });
    (data.flaws ?? []).forEach((f, i) => {
      const x = x0 + f.at * step;
      const fy = cy + 62;
      this.region(`flaw.${i}`, x, fy, 300, 30);
      this.add(
        <Node>
          <Line points={[[x, cy + 38], [x, fy - 8]]} stroke={C.coral} lineWidth={2} />
          <Rect x={x} y={fy} width={Math.max(260, f.label.length * 9.4 + 24)} height={30} fill="#22160F" stroke={C.coral} lineWidth={1.6}>
            <Txt text={f.label} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} />
          </Rect>
        </Node>,
      );
    });
    this.region("band", 0, cy, w - 60, 120);
  }

  /** Build/pulse one node of the diagram. */
  public *play(act: string, target?: string): ThreadGenerator {
    const m = /^node\.(\d+)$/.exec(target ?? "");
    if (!m || !["build", "pulse"].includes(act)) return;
    const n = this.nodeEls[Number(m[1])];
    if (!n) return;
    if (act === "build") {
      n.opacity(0);
      n.position.y(n.position.y() + 8);
      yield* n.opacity(1, 0.24, easeOutCubic);
      yield* n.position.y(n.position.y() - 8, 0.24, easeOutCubic);
      return;
    }
    yield* n.scale(1.06, 0.16, easeOutCubic);
    yield* n.scale(1, 0.26, easeOutCubic);
  }
}

// ------------------------------------------------------------------- Checklist

export class ChecklistEl extends StageElement {
  public readonly kind = "Checklist" as const;
  private readonly rowEls: Node[] = [];
  public constructor(
    data: { title: string; rows: { text: string; state?: "todo" | "done"; note?: string }[] },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame(data.title.toUpperCase(), FA.listCheck, C.mint);
    const bottom = h / 2 - 14;
    const n = Math.min(5, Math.max(1, data.rows.length));
    const rowH = Math.min(84, (bottom - top - 10) / n);
    data.rows.slice(0, n).forEach((r, i) => {
      const y = top + 8 + i * rowH;
      const done = r.state === "done";
      this.region(`row.${i}`, 0, y + rowH / 2, w - 30, rowH - 4);
      const rowEl = (
        <Node>
          <Line points={[[-w / 2 + 16, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={1} />
          <Rect x={-w / 2 + 18} y={y + rowH / 2} width={28} height={28} fill={done ? C.valid : C.canvas} stroke={done ? C.valid : C.rule} lineWidth={1.8}>
            {done ? <Txt text={FA.check} fill={C.canvas} fontFamily={MONO} fontSize={16} fontWeight={800} /> : null}
          </Rect>
          <Txt
            text={wrapText(r.text, chars(w - 110, 18))}
            x={-w / 2 + 62}
            y={y + 8}
            offsetX={-1}
            offsetY={-1}
            fill={done ? C.ink : C.mintSoft}
            fontFamily={MONO}
            fontSize={18}
            lineHeight={24}
            width={w - 96}
          />
          {r.note ? <Txt text={r.note} x={w / 2 - 20} y={y + 16} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={14} /> : null}
        </Node>
      );
      this.rowEls.push(rowEl);
      this.add(rowEl);
    });
  }

  /** Punch one checklist row. */
  public *play(act: string, target?: string): ThreadGenerator {
    const m = /^row\.(\d+)$/.exec(target ?? "");
    if (!m || act !== "check") return;
    const n = this.rowEls[Number(m[1])];
    if (!n) return;
    yield* n.scale(1.01, 0.14, easeOutCubic);
    yield* n.scale(1, 0.22, easeOutCubic);
  }
}

// --------------------------------------------------------------------- QuizCard

export class QuizCardEl extends StageElement {
  public readonly kind = "QuizCard" as const;
  private readonly optEls: Node[] = [];
  private answered = false;
  public constructor(
    data: { question: string; options: string[]; answer: number; kicker?: string },
    w: number,
    h: number,
  ) {
    super(w, h);
    const { top } = this.frame(data.kicker ?? "QUIZ · spot the flaw", FA.circleQuestion, C.amber);
    const left = -w / 2 + 24;
    const qw = chars(w - 80, 21);
    this.add(
      <>
        <Txt text="QUESTION" x={left} y={top + 6} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} fontWeight={700} letterSpacing={2.2} />
        <Txt text={wrapText(data.question, qw)} x={left} y={top + 30} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={21} lineHeight={29} width={w - 60} />
      </>,
    );
    this.region("question", 0, top + 60, w - 50, 110);
    const optTop = top + 160;
    const optH = Math.min(64, (h / 2 - 20 - optTop) / Math.max(1, data.options.length) - 8);
    data.options.slice(0, 3).forEach((o, i) => {
      const y = optTop + i * (optH + 10);
      const right = i === data.answer;
      this.region(`option.${i}`, 0, y + optH / 2, w - 40, optH);
      const optEl = (
        <Rect x={0} y={y + optH / 2} width={w - 40} height={optH} fill={right ? "#1B1E15" : C.raised} stroke={right ? C.valid : C.rule} lineWidth={right ? 2.4 : 1.4}>
          <Txt text={`${i + 1}`} x={-(w - 40) / 2 + 22} fill={right ? C.valid : C.amber} fontFamily={MONO} fontSize={20} fontWeight={800} />
          <Txt
            text={wrapText(o, chars(w - 130, 17))}
            x={-(w - 40) / 2 + 52}
            offsetX={-1}
            offsetY={-1}
            fill={right ? C.ink : C.mintSoft}
            fontFamily={MONO}
            fontSize={17}
            lineHeight={22}
            width={w - 130}
          />
          {right ? <Txt text={FA.check} x={(w - 40) / 2 - 24} fill={C.valid} fontFamily={MONO} fontSize={22} fontWeight={800} /> : null}
        </Rect>
      );
      this.optEls.push(optEl as Node);
      this.add(optEl);
    });
  }

  /** Reveal an option / lock the answer. */
  public *play(act: string, target?: string): ThreadGenerator {
    if (act === "hold") {
      yield* this.scale(1.01, 0.18, easeOutCubic);
      yield* this.scale(1, 0.26, easeOutCubic);
      return;
    }
    const m = /^option\.(\d+)$/.exec(target ?? "");
    if (!m) return;
    const i = Number(m[1]);
    const n = this.optEls[i];
    if (!n) return;
    if (this.answered) {
      yield* n.scale(1.02, 0.12, easeOutCubic);
      yield* n.scale(1, 0.2, easeOutCubic);
      return;
    }
    if (act === "reveal" || act === "answer") {
      n.opacity(0.15);
      n.position.x(-18);
      yield* all(n.opacity(1, 0.3, easeOutCubic), n.position.x(0, 0.34, easeOutCubic));
    }
    if (act === "answer") {
      this.answered = true;
      for (const [k, o] of this.optEls.entries()) {
        if (k !== i) yield* o.opacity(0.55, 0.3);
      }
      yield* n.scale(1.03, 0.14, easeOutCubic);
      yield* n.scale(1, 0.22, easeOutCubic);
    }
  }
}

// ------------------------------------------------------------------- RuleBanner

export class RuleBannerEl extends StageElement {
  public readonly kind = "RuleBanner" as const;
  public constructor(data: { text: string; tag?: string; icon?: string; color?: string; source?: string }, w: number, h: number) {
    super(w, h);
    const color = data.color ?? C.highlight;
    this.add(
      <Rect width={w} height={h} fill="#151A12" stroke={color} lineWidth={2}>
        <Rect x={-w / 2 + 3} width={6} height={h} fill={color} />
        <Txt text={data.icon ?? FA.shieldHalved} x={-w / 2 + 28} y={0} offsetX={-1} fill={color} fontFamily={MONO} fontSize={26} />
        {data.tag ? (
          <Txt text={data.tag.toUpperCase()} x={-w / 2 + 68} y={-14} offsetX={-1} fill={color} fontFamily={MONO} fontSize={13} fontWeight={700} letterSpacing={2.2} />
        ) : null}
        <Txt text={wrapText(data.text, Math.floor((w - 110) / 10.4))} x={-w / 2 + 68} y={data.tag ? 12 : 0} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={19} lineHeight={25} width={w - 90} />
        {data.source ? (
          <Txt text={data.source} x={w / 2 - 18} y={h / 2 - 12} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={14} />
        ) : null}
      </Rect>,
    );
    this.region("text", 0, 0, w - 100, h - 10);
  }
}
