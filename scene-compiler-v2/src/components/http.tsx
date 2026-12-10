// HTTP mechanics family — browser surfaces, request editors, response panels,
// proxy history/timeline, header inspectors, redirect chains, URL and fragment
// breakdowns, cookie jars, status boards and probe matrices.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { body, chars, cut, fs, kvRow, StageElement, statusColor, urlSize, wrapText } from "./core";
import { FA } from "./house";

// ---------------------------------------------------------------- BrowserPage

export class BrowserPageEl extends StageElement {
  constructor(data: { url: string; title?: string; lines?: string[]; tag?: string; status?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("BROWSER", FA.globe, C.mint, data.status);
    const barW = w - 32;
    const barY = b.top + 24;
    this.add(
      this.gate("url", (
        <Rect y={barY} width={barW} height={40} fill={C.raised} stroke={C.rule} lineWidth={1.4}>
          <Circle x={-barW / 2 + 20} size={5} fill={C.header} />
          <Circle x={-barW / 2 + 38} size={5} fill={C.amber} />
          <Circle x={-barW / 2 + 56} size={5} fill={C.valid} />
          <Rect x={8} width={barW - 88} height={28} fill={C.canvas} stroke={C.rule} lineWidth={1}>
            <Txt text={FA.lock} x={-(barW - 88) / 2 + 12} fill={C.valid} fontFamily={MONO} fontSize={12} />
            <Txt text={data.url} x={-(barW - 88) / 2 + 30} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={urlSize(data.url, barW - 100)} />
          </Rect>
        </Rect>
      ), 0, barY, barW, 40, "wipe"),
    );
    const top = barY + 34;
    const pageH = h / 2 - 12 - top;
    this.add(
      <Rect y={top + pageH / 2} width={w - 28} height={pageH} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        {this.gate("title", (
          <Txt text={data.title ?? "My Account"} x={-(w - 28) / 2 + 16} y={-pageH / 2 + 22} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} />
        ), 0, top + 22, w - 44, 30, "slide")}
        {(data.lines ?? []).slice(0, 5).map((ln, i) => {
          const ly = -pageH / 2 + 60 + i * 32;
          return this.gate(
            `line.${i}`,
            <Txt text={ln} x={-(w - 28) / 2 + 16} y={ly} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={19} />,
            0, top + pageH / 2 + ly, w - 44, 30, "reveal",
          );
        })}
        {data.tag ? <Txt text={data.tag} x={(w - 28) / 2 - 14} y={pageH / 2 - 22} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={15} /> : null}
      </Rect>,
    );
    this.reg("page", 0, top + pageH / 2, w - 28, pageH);
    this.reg("chrome", 0, barY, barW, 40);
  }
}

// ------------------------------------------------------------ BrowserExchange

export class BrowserExchangeEl extends StageElement {
  constructor(data: { url: string; method: string; path: string; request: string[]; status: string; response: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("EXCHANGE", FA.globe, C.mint);
    const barW = w - 32;
    this.add(
      <Rect y={b.top + 18} width={barW} height={34} fill={C.raised} stroke={C.rule} lineWidth={1.2}>
        <Txt text={data.url} x={-barW / 2 + 14} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={urlSize(data.url, barW - 30)} />
      </Rect>,
    );
    this.reg("url", 0, b.top + 18, barW, 34);
    const paneW = (w - 44) / 2;
    const top = b.top + 44;
    const paneH = h / 2 - 12 - top;
    const mk = (x: number, label: string, head: string, lines: string[], color: string, prefix: string, status?: string) => (
      <Rect x={x} y={top + paneH / 2} width={paneW} height={paneH} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        <Txt text={label} x={-paneW / 2 + 10} y={-paneH / 2 + 14} offsetX={-1} fill={color} fontFamily={MONO} fontSize={13} fontWeight={700} letterSpacing={2} />
        <Txt text={head} x={-paneW / 2 + 10} y={-paneH / 2 + 38} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={17} fontWeight={700} />
        {status ? <Txt text={status} x={paneW / 2 - 10} y={-paneH / 2 + 14} offsetX={1} fill={statusColor(status)} fontFamily={MONO} fontSize={16} fontWeight={700} /> : null}
        {lines.slice(0, Math.max(2, Math.floor((paneH - 56) / 22))).map((ln, i) => {
          const ly = -paneH / 2 + 58 + i * 22;
          return this.gate(
            `${prefix}.${i}`,
            <Txt text={wrapText(ln, chars(paneW - 22, 15))} x={-paneW / 2 + 10} y={ly} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={15} lineHeight={19} width={paneW - 22} />,
            x, top + paneH / 2 + ly + 9, paneW - 20, 22, "reveal",
          );
        })}
      </Rect>
    );
    this.add(mk(-(paneW / 2 + 6), "REQUEST", `${data.method} ${data.path}`, data.request, C.amber, "request"));
    this.add(mk(paneW / 2 + 6, "RESPONSE", "HTTP/1.1", data.response, C.valid, "response", data.status));
    this.reg("request", -paneW / 2 - 6, top + paneH / 2, paneW, paneH);
    this.reg("response", paneW / 2 + 6, top + paneH / 2, paneW, paneH);
  }
}

// -------------------------------------------------------------- RequestEditor

export class RequestEditorEl extends StageElement {
  constructor(data: { title: string; method: string; path: string; lines: string[]; edit?: { at: number; label: string }; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`REQUEST · ${data.title}`, FA.pen, C.amber);
    const innerW = w - 30;
    const innerH = h / 2 - 10 - b.top;
    this.add(
      <Rect y={b.top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        <Txt text={`${data.method} ${data.path}`} x={-innerW / 2 + 12} y={-innerH / 2 + 22} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={18} fontWeight={700} />
        <Line points={[[-innerW / 2 + 10, -innerH / 2 + 40], [innerW / 2 - 10, -innerH / 2 + 40]]} stroke={C.rule} lineWidth={1} />
        {data.lines.slice(0, Math.max(2, Math.floor((innerH - 60) / 26))).map((ln, i) => {
          const ly = -innerH / 2 + 56 + i * 26;
          return this.gate(
            `line.${i}`,
            <Txt text={wrapText(ln, chars(innerW - 24, 16))} x={-innerW / 2 + 12} y={ly} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={16} lineHeight={21} width={innerW - 24} />,
            0, b.top + innerH / 2 + ly + 10, innerW - 24, 26, "type",
          );
        })}
        {data.edit ? this.gate("edit", (
          <Rect x={0} y={innerH / 2 - 26} width={innerW - 24} height={30} fill="#22160F" stroke={C.coral} lineWidth={1.4}>
            <Txt text={`${FA.pen}  ${data.edit.label}`} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} />
          </Rect>
        ), 0, b.top + innerH - 26, innerW - 24, 30, "stamp") : null}
        {data.footer ? <Txt text={data.footer} x={-innerW / 2 + 12} y={innerH / 2 - 14} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} /> : null}
      </Rect>,
    );
    this.reg("code", 0, b.top + innerH / 2, innerW, innerH);
    this.reg("line", 0, b.top + innerH / 2, innerW, innerH);
  }
}

// --------------------------------------------------------------- ResponsePanel

export class ResponsePanelEl extends StageElement {
  constructor(data: { title?: string; status: string; headers?: string[]; lines?: string[]; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`RESPONSE · ${data.title ?? "HTTP/1.1"}`, FA.arrowDown, C.valid);
    const innerW = w - 30;
    const innerH = h / 2 - 10 - b.top;
    const headN = (data.headers ?? []).length;
    this.add(
      <Rect y={b.top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        {this.gate("status", (
          <Txt text={data.status} x={-innerW / 2 + 12} y={-innerH / 2 + 22} offsetX={-1} fill={statusColor(data.status)} fontFamily={MONO} fontSize={20} fontWeight={800} />
        ), 0, b.top + 22, innerW - 20, 28, "stamp")}
        {(data.headers ?? []).slice(0, 6).map((ln, i) => {
          const ly = -innerH / 2 + 52 + i * 22;
          return this.gate(
            `header.${i}`,
            <Txt text={cut(ln, chars(innerW - 20, 14))} x={-innerW / 2 + 12} y={ly} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} />,
            0, b.top + innerH / 2 + ly, innerW - 20, 22, "reveal",
          );
        })}
        {(data.lines ?? []).slice(0, Math.max(2, Math.floor((innerH - 60 - headN * 22) / 24))).map((ln, i) => {
          const ly = -innerH / 2 + 56 + headN * 22 + i * 24;
          return this.gate(
            `line.${i}`,
            <Txt text={wrapText(ln, chars(innerW - 24, 15))} x={-innerW / 2 + 12} y={ly} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={15} lineHeight={19} width={innerW - 24} />,
            0, b.top + innerH / 2 + ly, innerW - 24, 24, "reveal",
          );
        })}
        {data.footer ? <Txt text={data.footer} x={innerW / 2 - 12} y={innerH / 2 - 16} offsetX={1} fill={C.amber} fontFamily={MONO} fontSize={13} /> : null}
      </Rect>,
    );
    this.reg("body", 0, b.top + innerH / 2, innerW, innerH);
  }
}

// ----------------------------------------------------------------- HttpHistory

export interface HistRow { method: string; path: string; status: string; note?: string }

export class HttpHistoryEl extends StageElement {
  constructor(data: { caption?: string; rows: HistRow[]; ordered?: boolean }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.caption ?? "PROXY · HTTP HISTORY", FA.listCheck, C.mint);
    const top = b.top + 4;
    const rowsN = Math.min(6, data.rows.length);
    const rowH = Math.min(54, (b.bottom - top) / Math.max(1, rowsN));
    data.rows.slice(0, rowsN).forEach((r, i) => {
      const y = top + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Line points={[[-w / 2 + 12, y + rowH - 2], [w / 2 - 12, y + rowH - 2]]} stroke={C.rule} lineWidth={1} />
          <Rect x={-w / 2 + 14} y={y + 15} width={64} height={24} layout alignItems="center" fill={C.raised} stroke={C.rule} lineWidth={1}>
            <Txt text={r.method} fill={C.mint} fontFamily={MONO} fontSize={14} fontWeight={700} />
          </Rect>
          <Txt text={cut(r.path, chars(w - 240, 16))} x={-w / 2 + 88} y={y + 10} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={16} />
          <Rect x={w / 2 - 130} y={y + 15} width={68} height={24} layout alignItems="center" fill={C.panel} stroke={statusColor(r.status)} lineWidth={1.4}>
            <Txt text={r.status} fill={statusColor(r.status)} fontFamily={MONO} fontSize={15} fontWeight={700} />
          </Rect>
          {r.note ? <Txt text={cut(r.note, chars(w - 240, 12))} x={-w / 2 + 88} y={y + 30} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={13} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 28, rowH - 4, "reveal"));
    });
    this.reg("table", 0, (top + b.bottom) / 2, w - 28, b.bottom - top);
  }
}

// --------------------------------------------------------------- ProxyTimeline

export class ProxyTimelineEl extends StageElement {
  constructor(data: { caption?: string; events: { t: string; method: string; path: string; status: string; flag?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.caption ?? "PROXY · TIMELINE", FA.clock, C.mint);
    const spineX = -w / 2 + 62;
    const n = Math.min(5, data.events.length);
    const rowH = (b.bottom - b.top) / Math.max(1, n);
    this.add(<Line points={[[spineX, b.top + 6], [spineX, b.bottom]]} stroke={C.rule} lineWidth={2} />);
    this.reg("spine", spineX, (b.top + b.bottom) / 2, 8, b.bottom - b.top);
    data.events.slice(0, n).forEach((e, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`event.${i}`, (
        <Node>
          <Circle x={spineX} y={y + 14} size={7} fill={e.flag ? C.coral : C.amber} />
          <Txt text={e.t} x={spineX + 16} y={y + 10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
          <Txt text={`${e.method} ${cut(e.path, chars(w - 260, 15))}`} x={spineX + 68} y={y + 8} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={15} />
          <Txt text={e.status} x={w / 2 - 20} y={y + 8} offsetX={1} fill={statusColor(e.status)} fontFamily={MONO} fontSize={15} fontWeight={700} />
          {e.flag ? <Txt text={e.flag} x={spineX + 68} y={y + 28} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={12} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 26, rowH - 2, "sweep"));
    });
  }
}

// ------------------------------------------------------------- HeaderInspector

export class HeaderInspectorEl extends StageElement {
  constructor(data: { title: string; pairs: { k: string; v: string; flag?: boolean }[]; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title, FA.sliders, C.amber);
    const n = Math.min(6, data.pairs.length);
    const rowH = Math.min(40, (b.bottom - b.top) / Math.max(1, n));
    data.pairs.slice(0, n).forEach((p, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`pair.${i}`, (
        <Node>
          <Txt text={p.k} x={b.left} y={y + 8} offsetX={-1} fill={p.flag ? C.coral : C.dim} fontFamily={MONO} fontSize={15} />
          <Txt text={cut(p.v, chars(w * 0.52, 15))} x={w / 2 - 18} y={y + 8} offsetX={1} fill={p.flag ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={15} fontWeight={p.flag ? 700 : 400} />
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.8} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, "reveal"));
    });
    if (data.footer) this.add(<Txt text={data.footer} x={b.left} y={b.bottom - 12} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} />);
  }
}

// --------------------------------------------------------------- RedirectChain

export class RedirectChainEl extends StageElement {
  constructor(data: { title?: string; hops: { status: string; url: string; note?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "REDIRECT CHAIN", FA.arrowsRotate, C.amber);
    const n = Math.min(4, data.hops.length);
    const colW = (w - 36) / n;
    data.hops.slice(0, n).forEach((hp, i) => {
      const x = -w / 2 + 18 + colW * i + colW / 2;
      this.add(this.gate(`hop.${i}`, (
        <Rect x={x} y={b.top + 56} width={colW - 16} height={104} fill={C.raised} stroke={i === n - 1 ? C.coral : C.rule} lineWidth={1.6}>
          <Txt text={hp.status} x={-(colW - 16) / 2 + 10} y={-38} offsetX={-1} fill={statusColor(hp.status)} fontFamily={MONO} fontSize={18} fontWeight={800} />
          <Txt text={wrapText(hp.url, chars(colW - 30, 13))} x={-(colW - 16) / 2 + 10} y={-16} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} lineHeight={17} width={colW - 30} />
          {hp.note ? <Txt text={hp.note} x={-(colW - 16) / 2 + 10} y={44} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} /> : null}
        </Rect>
      ), x, b.top + 56, colW - 16, 104, i === 0 ? "reveal" : "snap"));
      if (i < n - 1) {
        this.add(<Line points={[[x + colW / 2 - 8, b.top + 56], [x + colW / 2 + 6, b.top + 56]]} stroke={C.amber} lineWidth={2} endArrow arrowSize={10} />);
      }
    });
    this.reg("chain", 0, b.top + 56, w - 30, 110);
  }
}

// ----------------------------------------------------------------- UrlInspector

export class UrlInspectorEl extends StageElement {
  constructor(data: { title?: string; url: string; parts: { label: string; value: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "URL BREAKDOWN", FA.compass, C.amber);
    const barW = w - 32;
    this.add(
      this.gate("url", (
        <Rect y={b.top + 24} width={barW} height={40} fill={C.canvas} stroke={C.rule} lineWidth={1.4}>
          <Txt text={data.url} x={-barW / 2 + 14} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={urlSize(data.url, barW - 30)} />
        </Rect>
      ), 0, b.top + 24, barW, 40, "wipe"),
    );
    const n = Math.min(4, data.parts.length);
    const rowH = Math.min(46, (b.bottom - b.top - 52) / Math.max(1, n));
    data.parts.slice(0, n).forEach((p, i) => {
      const y = b.top + 54 + i * rowH;
      this.add(this.gate(`part.${i}`, (
        <Node>
          <Txt text={p.label} x={b.left} y={y + 8} offsetX={-1} fill={p.flag ? C.coral : C.dim} fontFamily={MONO} fontSize={14} letterSpacing={1} />
          <Txt text={cut(p.value, chars(w - 190, 15))} x={b.left + 110} y={y + 8} offsetX={-1} fill={p.flag ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={15} fontWeight={p.flag ? 700 : 400} />
        </Node>
      ), 0, y + rowH / 2, w - 28, rowH - 2, "reveal"));
    });
  }
}

// ---------------------------------------------------------------- FragmentViewer

export class FragmentViewerEl extends StageElement {
  constructor(data: { url: string; hash: string; lines: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("URL FRAGMENT", FA.magnifier, C.coral);
    const barW = w - 32;
    const pre1 = data.url.split("#")[0];
    const hashW = Math.min(barW * 0.52, data.hash.length * 9 + 20);
    // right-align the hash chip INSIDE the bar (it used to be centred on
    // barW/2-12 and hang 80 px past the panel edge), and register the focus
    // frame on the chip instead of on the middle of the URL.
    const hashCx = barW / 2 - 10 - hashW / 2;
    this.add(
      <Rect y={b.top + 24} width={barW} height={40} fill={C.canvas} stroke={C.rule} lineWidth={1.4}>
        <Txt text={pre1 + "#"} x={-barW / 2 + 14} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={16} />
        {this.gate("hash", (
          <Rect x={hashCx} y={0} width={hashW} height={30} layout alignItems="center" fill={C.highlight} opacity={0.12} stroke={C.highlight} lineWidth={1.6}>
            <Txt text={data.hash} fill={C.amber} fontFamily={MONO} fontSize={15} fontWeight={700} />
          </Rect>
        ), hashCx, b.top + 24, hashW, 32, "wipe")}
      </Rect>,
    );
    this.reg("url", 0, b.top + 24, barW, 40);
    data.lines.slice(0, 4).forEach((ln, i) => {
      const y = b.top + 62 + i * 30;
      this.add(this.gate(`line.${i}`, (
        <Txt text={`${FA.arrowRight} ${ln}`} x={-w / 2 + 18} y={y} offsetX={-1} fill={i === 0 ? C.amber : C.mintSoft} fontFamily={MONO} fontSize={16} />
      ), 0, y, w - 36, 28, "type"));
    });
    this.reg("fragment", 0, b.top + 24, barW, 44);
  }
}

// -------------------------------------------------------------------- CookieJar

export class CookieJarEl extends StageElement {
  constructor(data: { title?: string; cookies: { name: string; value: string; flags?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "COOKIE JAR", FA.database, C.amber);
    const n = Math.min(4, data.cookies.length);
    const rowH = Math.min(50, (b.bottom - b.top) / Math.max(1, n));
    data.cookies.slice(0, n).forEach((c, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`cookie.${i}`, (
        <Node>
          <Txt text={c.name} x={b.left} y={y + 10} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={16} fontWeight={700} />
          <Txt text={cut(c.value, chars(w - 250, 15))} x={b.left + 190} y={y + 10} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={15} />
          {c.flags ? <Txt text={c.flags} x={w / 2 - 18} y={y + 10} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={13} /> : null}
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.8} />
        </Node>
      ), 0, y + rowH / 2, w - 28, rowH - 2, "reveal"));
    });
  }
}

// ------------------------------------------------------------------ StatusTable

export class StatusTableEl extends StageElement {
  constructor(data: { caption?: string; rows: HistRow[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.caption ?? "STATUS", FA.arrowRight, C.mint);
    const n = Math.min(6, data.rows.length);
    const rowH = Math.min(52, (b.bottom - b.top) / Math.max(1, n));
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Rect x={-w / 2 + 14} y={y + 15} width={62} height={24} layout alignItems="center" fill={C.raised} stroke={C.rule} lineWidth={1}>
            <Txt text={r.method} fill={C.mint} fontFamily={MONO} fontSize={14} fontWeight={700} />
          </Rect>
          <Txt text={cut(r.path, chars(w - 230, 16))} x={-w / 2 + 86} y={y + 9} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={16} />
          <Txt text={r.status} x={w / 2 - 18} y={y + 9} offsetX={1} fill={statusColor(r.status)} fontFamily={MONO} fontSize={16} fontWeight={700} />
          {r.note ? <Txt text={cut(r.note, chars(w - 230, 12))} x={-w / 2 + 86} y={y + 28} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={12} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 26, rowH - 2, "reveal"));
    });
    this.reg("table", 0, (b.top + b.bottom) / 2, w - 26, b.bottom - b.top);
  }
}

// ------------------------------------------------------------------- ProbeTable

export class ProbeTableEl extends StageElement {
  constructor(data: { title?: string; probes: { probe: string; code: string; note: string }[]; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "PROBES", FA.flask, C.coral);
    const n = Math.min(5, data.probes.length);
    const rowH = Math.min(56, (b.bottom - b.top - (data.footer ? 20 : 0)) / Math.max(1, n));
    data.probes.slice(0, n).forEach((p, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`probe.${i}`, (
        <Node>
          <Txt text={`${i + 1}`} x={b.left} y={y + 10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} />
          <Txt text={cut(p.probe, chars(w - 210, 14))} x={b.left + 26} y={y + 8} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={14} />
          <Txt text={cut(p.note, chars(w - 210, 12))} x={b.left + 26} y={y + 26} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={12} />
          <Rect x={w / 2 - 58} y={y + 16} width={54} height={24} layout alignItems="center" fill={C.panel} stroke={statusColor(p.code)} lineWidth={1.4}>
            <Txt text={p.code} fill={statusColor(p.code)} fontFamily={MONO} fontSize={14} fontWeight={700} />
          </Rect>
        </Node>
      ), 0, y + rowH / 2, w - 26, rowH - 2, "sweep"));
    });
    if (data.footer) this.add(<Txt text={data.footer} x={b.left} y={b.bottom - 12} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={13} />);
  }
}
