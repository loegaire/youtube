// Disclosure family — researched facsimiles of the real pages the narration
// names: press articles, lab cards, advisories, quotes, dated timelines,
// source rails, vendor notices, mail and chat surfaces.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { body, chars, cut, StageElement, wrapText } from "./core";
import { FA } from "./house";

// ------------------------------------------------------------------ ArticleCard

export class ArticleCardEl extends StageElement {
  constructor(data: { source: string; date: string; kicker: string; headline: string; lines?: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`ARTICLE · ${data.source}`, FA.fileLines, C.mint);
    const left = b.left + 4;
    const head = wrapText(data.headline, Math.floor((w - 48) / 11.4));
    const headLines = Math.max(1, head.split("\n").length);
    this.add(this.gate("masthead", (
      <Txt text={data.source.toUpperCase()} x={left} y={b.top + 10} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={800} letterSpacing={2.2} />
    ), 0, b.top + 10, w - 60, 28, "stamp"));
    this.add(this.gate("date", (
      <Txt text={data.date.toUpperCase()} x={w / 2 - 20} y={b.top + 10} offsetX={1} fill={C.muted} fontFamily={MONO} fontSize={14} letterSpacing={1.2} />
    ), w / 2 - 170, b.top + 10, 150, 24, "wipe"));
    this.add(<Line points={[[left, b.top + 26], [w / 2 - 20, b.top + 26]]} stroke={C.mint} lineWidth={2.2} />);
    this.add(this.gate("kicker", (
      <Txt text={data.kicker.toUpperCase()} x={left} y={b.top + 46} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={13} fontWeight={700} letterSpacing={1.4} />
    ), 0, b.top + 46, w - 50, 22, "reveal"));
    this.add(this.gate("headline", (
      <Txt text={head} x={left} y={b.top + 70} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={23} fontWeight={800} lineHeight={29} width={w - 44} />
    ), 0, b.top + 70 + (headLines * 29) / 2, w - 44, headLines * 29, "reveal"));
    const bodyY = b.top + 76 + headLines * 29;
    (data.lines ?? []).slice(0, 3).forEach((ln, i) => {
      this.add(this.gate(`line.${i}`, (
        <Txt text={wrapText(ln, Math.floor((w - 50) / 9.6))} x={left} y={bodyY + i * 40} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={15} lineHeight={21} width={w - 44} />
      ), 0, bodyY + i * 40, w - 44, 38, "reveal"));
    });
    this.reg("body", 0, (bodyY + h / 2 - 16) / 2, w - 44, Math.max(30, h / 2 - 20 - bodyY));
  }
}

// ---------------------------------------------------------------------- LabCard

export class LabCardEl extends StageElement {
  constructor(data: { title: string; difficulty: string; blurb: string; creds?: string; cta?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("WEB SECURITY ACADEMY", FA.flask, C.mint);
    this.add(this.gate("title", (
      <Txt text={wrapText(data.title, chars(w - 60, 20))} x={b.left} y={b.top + 6} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={20} fontWeight={800} lineHeight={26} width={w - 60} />
    ), 0, b.top + 30, w - 50, 54, "reveal"));
    this.add(this.gate("difficulty", (
      <Rect x={b.left + 44} y={b.top + 76} width={Math.max(90, data.difficulty.length * 9 + 24)} height={24} layout alignItems="center" fill={C.raised} stroke={C.amber} lineWidth={1.4}>
        <Txt text={data.difficulty} fill={C.amber} fontFamily={MONO} fontSize={12} fontWeight={800} letterSpacing={1.2} />
      </Rect>
    ), b.left + 44, b.top + 76, 150, 26, "stamp"));
    this.add(this.gate("blurb", body(data.blurb, b.left, b.top + 108, w - 54, 14, C.mintSoft, 19), 0, b.top + 108, w - 50, 70, "reveal"));
    if (data.creds) this.add(this.gate("creds", (
      <Txt text={data.creds} x={b.left} y={b.bottom - 34} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} />
    ), 0, b.bottom - 34, w - 40, 22, "wipe"));
    if (data.cta) this.add(this.gate("cta", (
      <Rect x={w / 2 - 110} y={b.bottom - 26} width={150} height={32} layout alignItems="center" fill={C.mint}>
        <Txt text={data.cta} fill={C.canvas} fontFamily={MONO} fontSize={13} fontWeight={800} />
      </Rect>
    ), w / 2 - 110, b.bottom - 26, 150, 34, "snap"));
  }
}

// ----------------------------------------------------------------- CveAdvisory

export class CveAdvisoryEl extends StageElement {
  constructor(data: { id: string; severity: string; product: string; summary: string; fix?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("ADVISORY", FA.shieldHalved, C.coral);
    this.add(this.gate("id", (
      <Txt text={data.id} x={b.left} y={b.top + 8} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={1.4} />
    ), 0, b.top + 8, w - 50, 34, "stamp"));
    this.add(this.gate("severity", (
      <Rect x={w / 2 - 120} y={b.top + 10} width={104} height={26} layout alignItems="center" fill="#22160F" stroke={C.coral} lineWidth={1.6}>
        <Txt text={data.severity.toUpperCase()} fill={C.coral} fontFamily={MONO} fontSize={12} fontWeight={800} letterSpacing={1.2} />
      </Rect>
    ), w / 2 - 120, b.top + 10, 104, 28, "snap"));
    this.add(this.gate("product", (
      <Txt text={data.product} x={b.left} y={b.top + 46} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={15} />
    ), 0, b.top + 46, w - 50, 24, "reveal"));
    this.add(this.gate("summary", body(data.summary, b.left, b.top + 74, w - 54, 14, C.mintSoft, 19), 0, b.top + 74, w - 50, 60, "reveal"));
    if (data.fix) this.add(this.gate("fix", (
      <Txt text={wrapText(data.fix, chars(w - 60, 14))} x={b.left} y={b.bottom - 20} offsetX={-1} offsetY={1} fill={C.valid} fontFamily={MONO} fontSize={14} lineHeight={18} width={w - 50} />
    ), 0, b.bottom - 30, w - 50, 34, "wipe"));
  }
}

// ---------------------------------------------------------------- ResearchQuote

export class ResearchQuoteEl extends StageElement {
  constructor(data: { kicker: string; quote: string; attribution: string; source?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`QUOTE · ${data.kicker}`, FA.book, C.highlight);
    this.add(<Rect x={-w / 2 + 16} y={b.top + 42} width={6} height={h / 2 - b.top - 60} fill={C.highlight} />);
    this.add(this.gate("quote", (
      <Txt text={wrapText(data.quote, Math.floor((w - 80) / 10.6))} x={b.left + 12} y={b.top + 16} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={21} lineHeight={29} width={w - 70} />
    ), 0, b.top + 60, w - 60, 120, "type"));
    this.add(this.gate("attribution", (
      <Txt text={data.attribution} x={b.left + 12} y={b.bottom - 16} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} fontWeight={700} />
    ), 0, b.bottom - 16, w - 50, 22, "reveal"));
    if (data.source) this.add(<Txt text={data.source} x={w / 2 - 18} y={b.bottom - 16} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={12} />);
  }
}

// ----------------------------------------------------------------- TimelineBand

export class TimelineBandEl extends StageElement {
  constructor(data: { caption?: string; events: { date: string; label: string; sub?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.caption ?? "DISCLOSURE TIMELINE", FA.clock, C.amber);
    const evs = data.events.slice(0, 4);
    const n = Math.max(1, evs.length);
    const step = (w - 80) / Math.max(1, n - 0.2);
    const axisY = b.top + 40;
    this.add(<Line points={[[-w / 2 + 30, axisY], [w / 2 - 30, axisY]]} stroke={C.silver} lineWidth={2.4} />);
    evs.forEach((ev, i) => {
      const x = -w / 2 + 46 + step * i;
      const cw = Math.min(step - 14, w - 60);
      this.add(this.gate(`card.${i}`, (
        <Node>
          <Circle x={x} y={axisY} size={8} fill={i === 0 ? C.highlight : C.amber} />
          <Line points={[[x, axisY], [x + cw / 2 - 10, axisY]]} stroke={C.amber} lineWidth={1.6} />
          <Rect x={x + cw / 2 - 6} y={axisY + 56} width={cw} height={96} fill={C.raised} stroke={i === 0 ? C.highlight : C.amber} lineWidth={1.6}>
            <Txt text={ev.date} x={-cw / 2 + 10} y={-36} offsetX={-1} fill={i === 0 ? C.highlight : C.amber} fontFamily={MONO} fontSize={17} fontWeight={800} />
            <Txt text={wrapText(ev.label, chars(cw - 20, 13))} x={-cw / 2 + 10} y={-12} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={13} lineHeight={17} width={cw - 20} />
            {ev.sub ? <Txt text={cut(ev.sub, chars(cw - 20, 11))} x={-cw / 2 + 10} y={36} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} /> : null}
          </Rect>
        </Node>
      ), x + cw / 2, axisY + 56, cw, 100, i === 0 ? "stamp" : "reveal"));
    });
    this.reg("axis", 0, axisY, w - 60, 20);
  }
}

// ------------------------------------------------------------------- SourceRail

export class SourceRailEl extends StageElement {
  constructor(data: { title?: string; sources: { name: string; date: string; tag?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "SOURCES", FA.folder, C.dim, undefined, 34);
    const n = Math.min(4, data.sources.length);
    const cw = (w - 36) / n;
    data.sources.slice(0, n).forEach((s, i) => {
      const x = -w / 2 + 18 + cw * i + cw / 2;
      this.add(this.gate(`src.${i}`, (
        <Rect x={x} y={(b.top + b.bottom) / 2} width={cw - 12} height={Math.min(84, b.bottom - b.top)} fill={C.raised} stroke={C.rule} lineWidth={1.2}>
          <Txt text={cut(s.name, chars(cw - 24, 13))} x={-(cw - 12) / 2 + 10} y={-24} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={13} fontWeight={700} />
          <Txt text={cut(s.date, chars(cw - 24, 11))} x={-(cw - 12) / 2 + 10} y={-4} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={11} />
          {s.tag ? <Txt text={cut(s.tag, chars(cw - 24, 10))} x={-(cw - 12) / 2 + 10} y={18} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={10} /> : null}
        </Rect>
      ), x, (b.top + b.bottom) / 2, cw - 12, 86, "sweep"));
    });
  }
}

// ----------------------------------------------------------------- VendorNotice

export class VendorNoticeEl extends StageElement {
  constructor(data: { vendor: string; title: string; date: string; lines: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.vendor.toUpperCase(), FA.building, C.amber);
    this.add(this.gate("title", (
      <Txt text={wrapText(data.title, chars(w - 50, 16))} x={b.left} y={b.top + 4} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={16} fontWeight={700} lineHeight={21} width={w - 50} />
    ), 0, b.top + 26, w - 44, 46, "reveal"));
    this.add(this.gate("date", (
      <Txt text={data.date} x={w / 2 - 18} y={b.top + 6} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={12} />
    ), w / 2 - 150, b.top + 6, 132, 20, "wipe"));
    data.lines.slice(0, 3).forEach((ln, i) => {
      this.add(this.gate(`line.${i}`, (
        <Txt text={wrapText(`${FA.arrowRight} ${ln}`, chars(w - 50, 13))} x={b.left} y={b.top + 62 + i * 34} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} lineHeight={17} width={w - 50} />
      ), 0, b.top + 62 + i * 34, w - 44, 32, "reveal"));
    });
  }
}

// --------------------------------------------------------------------- MailCard

export class MailCardEl extends StageElement {
  constructor(data: { from: string; subject: string; date: string; preview: string[]; badge?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("MAIL · INBOX", FA.envelope, C.amber);
    this.add(this.gate("subject", (
      <Txt text={cut(data.subject, chars(w - 180, 17))} x={b.left} y={b.top + 8} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={17} fontWeight={700} />
    ), 0, b.top + 8, w - 190, 26, "reveal"));
    this.add(this.gate("from", (
      <Txt text={`${data.from}   ·   ${data.date}`} x={b.left} y={b.top + 40} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={13} />
    ), 0, b.top + 40, w - 40, 22, "reveal"));
    {data.badge ? this.add(<Rect x={w / 2 - 76} y={b.top + 12} width={104} height={22} layout alignItems="center" fill={C.coral}><Txt text={data.badge} fill={C.canvas} fontFamily={MONO} fontSize={11} fontWeight={800} /></Rect>) : null}
    {data.preview.slice(0, 2).map((ln, i) => (
      this.gate(`line.${i}`, <Txt text={wrapText(ln, chars(w - 50, 13))} x={b.left} y={b.top + 74 + i * 34} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} lineHeight={17} width={w - 50} />, 0, b.top + 74 + i * 34, w - 44, 32, "type")
    )).forEach((n) => this.add(n))}
  }
}

// --------------------------------------------------------------------- ChatCard

export class ChatCardEl extends StageElement {
  constructor(data: { app: string; messages: { name: string; text: string; time: string; me?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`CHAT · ${data.app}`, FA.envelope, C.mintSoft);
    data.messages.slice(0, 4).forEach((m, i) => {
      const bh = 34 + Math.ceil(m.text.length / 42) * 16;
      const y = b.top + 12 + i * (bh + 14);
      this.add(this.gate(`msg.${i}`, (
        <Node>
          <Txt text={`${m.name} · ${m.time}`} x={m.me ? w / 2 - 24 : -w / 2 + 24} y={y} offsetX={m.me ? 1 : -1} fill={m.me ? C.amber : C.mint} fontFamily={MONO} fontSize={11} />
          <Rect x={m.me ? w / 2 - 24 - (w * 0.58) / 2 : -w / 2 + 24 + (w * 0.58) / 2} y={y + 12 + bh / 2} width={w * 0.58} height={bh} fill={C.raised} stroke={m.me ? C.amber : C.rule} lineWidth={1.2}>
            <Txt text={wrapText(m.text, 44)} fill={C.ink} fontFamily={MONO} fontSize={13} width={w * 0.54} textAlign={m.me ? "right" : "left"} />
          </Rect>
        </Node>
      ), m.me ? w / 2 - 24 : -w / 2 + 24, y + 12 + bh / 2, w * 0.6, bh, "reveal"));
    });
  }
}
