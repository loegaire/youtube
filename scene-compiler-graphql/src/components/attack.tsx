// Attack-pattern family — the specific shapes attacks take: pattern cards,
// kill chains, before/after diffs, payload variants, evidence tables, DNS
// zones, CSRF iframes, impact meters, annotation callouts, counters, stamps,
// peel cards and verdict plates.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { body, chars, cut, StageElement, statusColor, wrapText } from "./core";
import { FA } from "./house";

// ------------------------------------------------------------------- AttackCard

export class AttackCardEl extends StageElement {
  constructor(data: { name: string; severity: "low" | "medium" | "high" | "critical"; precondition: string; impact: string; key?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const sev = { low: C.mint, medium: C.amber, high: C.coral, critical: C.coral }[data.severity];
    const b = this.chrome("ATTACK PATTERN", FA.bug, sev);
    this.add(this.gate("name", (
      <Txt text={wrapText(data.name, chars(w - 60, 18))} x={b.left} y={b.top + 4} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={18} fontWeight={800} lineHeight={23} width={w - 56} />
    ), 0, b.top + 26, w - 50, 48, "reveal"));
    this.add(this.gate("severity", (
      <Rect x={b.left + 40} y={b.top + 70} width={Math.max(90, data.severity.length * 10 + 30)} height={22} layout alignItems="center" fill={C.raised} stroke={sev} lineWidth={1.4}>
        <Txt text={data.severity.toUpperCase()} fill={sev} fontFamily={MONO} fontSize={11} fontWeight={800} letterSpacing={1.4} />
      </Rect>
    ), b.left + 40, b.top + 70, 120, 24, "stamp"));
    this.add(this.gate("precondition", (
      <Node>
        <Txt text="PRE" x={b.left} y={b.top + 104} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} letterSpacing={1.6} />
        <Txt text={wrapText(data.precondition, chars(w - 90, 13))} x={b.left + 40} y={b.top + 104} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} lineHeight={17} width={w - 90} />
      </Node>
    ), 0, b.top + 120, w - 50, 46, "reveal"));
    this.add(this.gate("impact", (
      <Node>
        <Txt text="IMPACT" x={b.left} y={b.bottom - 34} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} letterSpacing={1.6} />
        <Txt text={wrapText(data.impact, chars(w - 110, 13))} x={b.left + 70} y={b.bottom - 34} offsetX={-1} offsetY={-1} fill={C.coral} fontFamily={MONO} fontSize={13} lineHeight={17} width={w - 110} />
      </Node>
    ), 0, b.bottom - 40, w - 50, 44, "sweep"));
    if (data.key) this.add(<Txt text={data.key} x={w / 2 - 16} y={b.bottom - 12} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={11} />);
  }
}

// -------------------------------------------------------------------- KillChain

export class KillChainEl extends StageElement {
  constructor(data: { title?: string; steps: { label: string; sub?: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "EXPLOIT CHAIN", FA.sitemap, C.coral);
    const n = Math.min(4, data.steps.length);
    const cw = (w - 40) / n;
    data.steps.slice(0, n).forEach((s, i) => {
      const x = -w / 2 + 20 + cw * i + cw / 2;
      const cy = (b.top + b.bottom) / 2 - 6;
      this.add(this.gate(`step.${i}`, (
        <Node>
          <Rect x={x} y={cy} width={cw - 16} height={94} fill={C.raised} stroke={s.flag ? C.coral : C.rule} lineWidth={s.flag ? 2 : 1.2}>
            <Txt text={`${i + 1}`} x={-(cw - 16) / 2 + 10} y={-32} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
            <Txt text={wrapText(s.label, chars(cw - 30, 13))} x={-(cw - 16) / 2 + 26} y={-32} offsetX={-1} offsetY={-1} fill={s.flag ? C.coral : C.ink} fontFamily={MONO} fontSize={13} lineHeight={17} width={cw - 36} />
            {s.sub ? <Txt text={cut(s.sub, chars(cw - 24, 10))} x={-(cw - 16) / 2 + 10} y={34} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={10} /> : null}
          </Rect>
          {i < n - 1 ? <Line points={[[x + (cw - 16) / 2 + 2, cy], [x + cw / 2 + 4, cy]]} stroke={C.coral} lineWidth={2} endArrow arrowSize={9} /> : null}
        </Node>
      ), x, cy, cw - 16, 96, "snap"));
    });
    this.reg("chain", 0, (b.top + b.bottom) / 2, w - 30, 110);
  }
}

// -------------------------------------------------------------------- DiffPanel

export class DiffPanelEl extends StageElement {
  constructor(data: { title?: string; left: { label: string; lines: string[] }; right: { label: string; lines: string[] } }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "BEFORE / AFTER", FA.code, C.amber);
    const paneW = (w - 40) / 2;
    const paneH = b.bottom - b.top - 6;
    const mk = (x: number, label: string, lines: string[], color: string, side: "l" | "r") => (
      <Rect x={x} y={b.top + paneH / 2} width={paneW} height={paneH} fill={C.canvas} stroke={C.rule} lineWidth={1.4}>
        <Txt text={label} x={-paneW / 2 + 10} y={-paneH / 2 + 12} offsetX={-1} fill={color} fontFamily={MONO} fontSize={12} fontWeight={700} letterSpacing={1.4} />
        {lines.slice(0, Math.max(2, Math.floor((paneH - 40) / 22))).map((ln, i) => {
          const ly = -paneH / 2 + 36 + i * 22;
          return this.gate(
            `${side}.${i}`,
            <Txt text={cut(ln, chars(paneW - 20, 13))} x={-paneW / 2 + 10} y={ly} offsetX={-1} fill={color === C.coral ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={13} />,
            x, b.top + paneH / 2 + ly, paneW - 18, 20, "reveal",
          );
        })}
      </Rect>
    );
    this.add(mk(-(paneW / 2 + 5), data.left.label, data.left.lines, C.mint, "l"));
    this.add(mk(paneW / 2 + 5, data.right.label, data.right.lines, C.coral, "r"));
    this.add(<Line points={[[0, b.top + 6], [0, b.top + paneH + 6]]} stroke={C.rule} lineWidth={1} />);
  }
}

// ----------------------------------------------------------------- PayloadEditor

export class PayloadEditorEl extends StageElement {
  constructor(data: { title?: string; variants: { text: string; note?: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "PAYLOADS", FA.pen, C.coral);
    const n = Math.min(5, data.variants.length);
    const rowH = Math.min(50, (b.bottom - b.top) / Math.max(1, n));
    data.variants.slice(0, n).forEach((v, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`variant.${i}`, (
        <Node>
          <Txt text={`${i + 1}`} x={b.left} y={y + 8} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
          <Txt text={cut(v.text, chars(w - 200, 14))} x={b.left + 24} y={y + 8} offsetX={-1} fill={v.flag ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={14} fontWeight={v.flag ? 700 : 400} />
          {v.note ? <Txt text={cut(v.note, chars(w - 200, 11))} x={b.left + 24} y={y + 26} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} /> : null}
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.7} />
        </Node>
      ), 0, y + rowH / 2, w - 28, rowH - 2, "type"));
    });
  }
}

// ----------------------------------------------------------------- EvidenceTable

export class EvidenceTableEl extends StageElement {
  constructor(data: { title?: string; rows: { observed: string; means: string; tone?: "ok" | "bad" | "warn" }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "EVIDENCE", FA.magnifier, C.mint);
    const n = Math.min(5, data.rows.length);
    const rowH = Math.min(52, (b.bottom - b.top) / Math.max(1, n));
    this.add(<Txt text="OBSERVED" x={b.left} y={b.top} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} letterSpacing={1.6} />);
    this.add(<Txt text="MEANS" x={b.left + 300} y={b.top} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} letterSpacing={1.6} />);
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + 18 + i * rowH;
      const col = r.tone === "ok" ? C.valid : r.tone === "bad" ? C.coral : C.amber;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Txt text={wrapText(r.observed, chars(280, 12))} x={b.left} y={y} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={12} lineHeight={15} width={280} />
          <Txt text={wrapText(r.means, chars(w - 330, 12))} x={b.left + 300} y={y} offsetX={-1} offsetY={-1} fill={col} fontFamily={MONO} fontSize={12} lineHeight={15} width={w - 330} />
          <Line points={[[b.left, y + rowH - 6], [w / 2 - 16, y + rowH - 6]]} stroke={C.rule} lineWidth={0.7} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 4, "sweep"));
    });
  }
}

// ---------------------------------------------------------------------- DnsZone

export class DnsZoneEl extends StageElement {
  constructor(data: { zone: string; records: { name: string; type: string; value: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`DNS · ${data.zone}`, FA.sitemap, C.amber);
    const rootX = b.left + 26;
    this.add(this.gate("root", (
      <Node>
        <Rect x={rootX} y={b.top + 14} width={170} height={26} layout alignItems="center" fill={C.raised} stroke={C.amber} lineWidth={1.4}>
          <Txt text={data.zone} fill={C.amber} fontFamily={MONO} fontSize={12} fontWeight={700} />
        </Rect>
        <Line points={[[rootX, b.top + 27], [rootX, b.bottom - 10]]} stroke={C.rule} lineWidth={1.6} />
      </Node>
    ), rootX, b.top + 20, 180, 30, "stamp"));
    const n = Math.min(4, data.records.length);
    const rowH = Math.min(46, (b.bottom - b.top - 40) / Math.max(1, n));
    data.records.slice(0, n).forEach((r, i) => {
      const y = b.top + 44 + i * rowH;
      this.add(this.gate(`node.${i}`, (
        <Node>
          <Line points={[[rootX, y + 12], [rootX + 30, y + 12]]} stroke={C.rule} lineWidth={1.4} />
          <Circle x={rootX + 34} y={y + 12} size={4} fill={r.flag ? C.coral : C.amber} />
          <Txt text={cut(r.name, chars(w * 0.46, 13))} x={rootX + 46} y={y + 4} offsetX={-1} fill={r.flag ? C.coral : C.ink} fontFamily={MONO} fontSize={13} fontWeight={r.flag ? 700 : 400} />
          <Txt text={r.type} x={w / 2 - 250} y={y + 4} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} />
          <Txt text={cut(r.value, chars(w * 0.34, 12))} x={w / 2 - 200} y={y + 4} offsetX={-1} fill={r.flag ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={12} />
        </Node>
      ), 0, y + rowH / 2, w - 28, rowH - 2, "snap"));
    });
  }
}

// ------------------------------------------------------------------- CsrfFrame

export class CsrfFrameEl extends StageElement {
  constructor(data: { title?: string; target: string; iframe: string; result: string; state?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "IFRAME CSRF", FA.code, C.coral);
    const innerW = w - 44;
    this.add(this.gate("target", (
      <Rect x={0} y={b.top + 26} width={innerW} height={52} fill={C.canvas} stroke={C.rule} lineWidth={1.2}>
        <Txt text={`${FA.globe}  ${cut(data.target, chars(innerW - 40, 15))}`} fill={C.ink} fontFamily={MONO} fontSize={15} />
      </Rect>
    ), 0, b.top + 26, innerW, 52, "reveal"));
    this.add(this.gate("iframe", (
      <Rect x={0} y={b.top + 96} width={innerW - 80} height={64} fill="#1A1210" stroke={C.coral} lineWidth={1.6} lineDash={[8, 6]}>
        <Txt text="iframe" x={-(innerW - 80) / 2 + 10} y={-20} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} />
        <Txt text={cut(data.iframe, chars(innerW - 120, 13))} x={0} y={4} fill={C.coral} fontFamily={MONO} fontSize={13} />
      </Rect>
    ), 0, b.top + 96, innerW - 80, 64, "stamp"));
    if (data.state) this.add(this.gate("state", (
      <Rect x={innerW / 2 - 80} y={b.top + 128} width={150} height={28} layout alignItems="center" fill={C.raised} stroke={C.coral} lineWidth={1.4}>
        <Txt text={data.state} fill={C.coral} fontFamily={MONO} fontSize={12} fontWeight={700} />
      </Rect>
    ), innerW / 2 - 80, b.top + 128, 150, 28, "snap"));
    this.add(this.gate("result", (
      <Txt text={`${FA.arrowRight}  ${cut(data.result, chars(innerW - 40, 14))}`} x={-innerW / 2 + 10} y={b.bottom - 18} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={14} fontWeight={700} />
    ), 0, b.bottom - 18, innerW, 24, "reveal"));
  }
}

// ------------------------------------------------------------------ ImpactMeter

export class ImpactMeterEl extends StageElement {
  constructor(data: { title?: string; bars: { label: string; value: number; display: string; note?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "IMPACT", FA.fire, C.coral);
    const n = Math.min(4, data.bars.length);
    const rowH = Math.min(58, (b.bottom - b.top) / Math.max(1, n));
    const barW = w * 0.42;
    data.bars.slice(0, n).forEach((bar, i) => {
      const y = b.top + 20 + i * rowH;
      const col = bar.value > 0.66 ? C.coral : bar.value > 0.33 ? C.amber : C.mint;
      this.add(this.gate(`bar.${i}`, (
        <Node>
          <Txt text={cut(bar.label, chars(w * 0.34, 13))} x={b.left} y={y} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} />
          <Rect x={b.left + barW / 2 + 20} y={y + 4} width={barW} height={12} fill={C.canvas} stroke={C.rule} lineWidth={1}>
            <Rect x={-barW / 2} y={0} width={Math.max(6, barW * bar.value)} height={12} fill={col} offsetX={-1} />
          </Rect>
          <Txt text={bar.display} x={w / 2 - 18} y={y} offsetX={1} fill={col} fontFamily={MONO} fontSize={16} fontWeight={800} />
          {bar.note ? <Txt text={cut(bar.note, chars(w * 0.36, 10))} x={b.left} y={y + 20} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 4, "wipe"));
    });
  }
}

// --------------------------------------------------------------- AnnotationLayer

export class AnnotationLayerEl extends StageElement {
  constructor(data: { title?: string; anchor: string; notes: { key: string; text: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "ANNOTATION", FA.pen, C.highlight);
    this.add(this.gate("anchor", (
      <Node>
        <Rect x={-w / 4} y={b.top + 40} width={w / 2 - 30} height={54} fill={C.canvas} stroke={C.highlight} lineWidth={1.6} lineDash={[7, 5]}>
          <Txt text={cut(data.anchor, chars(w / 2 - 60, 13))} fill={C.ink} fontFamily={MONO} fontSize={13} />
        </Rect>
      </Node>
    ), -w / 4, b.top + 40, w / 2 - 30, 54, "reveal"));
    data.notes.slice(0, 3).forEach((note, i) => {
      const y = b.top + 116 + i * 52;
      this.add(this.gate(`note.${i}`, (
        <Node>
          <Circle x={b.left + 6} y={y + 10} size={9} fill={note.flag ? C.coral : C.highlight} />
          <Txt text={note.key} x={b.left + 22} y={y + 2} offsetX={-1} fill={note.flag ? C.coral : C.amber} fontFamily={MONO} fontSize={13} fontWeight={700} />
          <Txt text={wrapText(note.text, chars(w - 120, 12))} x={b.left + 22} y={y + 20} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={12} lineHeight={15} width={w - 120} />
        </Node>
      ), 0, y + 22, w - 30, 44, "sweep"));
    });
  }
}

// ------------------------------------------------------------------ CounterBoard

export class CounterBoardEl extends StageElement {
  constructor(data: { title?: string; stats: { label: string; from: number; to: number; suffix?: string; note?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "SCALE", FA.bolt, C.highlight);
    const n = Math.min(3, data.stats.length);
    const cw = (w - 40) / n;
    data.stats.slice(0, n).forEach((s, i) => {
      const x = -w / 2 + 20 + cw * i + cw / 2;
      const cy = (b.top + b.bottom) / 2 - 12;
      const txt = new Txt({
        text: `${s.from}`,
        x,
        y: cy - 8,
        fill: C.highlight,
        fontFamily: MONO,
        fontSize: Math.min(56, cw * 0.3),
        fontWeight: 800,
      });
      // the number is the material: it starts at `from` and the reveal counts
      // it to `to`. No gate wraps it, so the count is visible as it runs.
      this.add(
        <Node>
          {txt}
          <Txt text={cut(s.label, chars(cw - 20, 12))} x={x} y={cy + 34} fill={C.ink} fontFamily={MONO} fontSize={12} />
          {s.note ? <Txt text={cut(s.note, chars(cw - 20, 10))} x={x} y={cy + 52} fill={C.dim} fontFamily={MONO} fontSize={10} /> : null}
        </Node>,
      );
      this.reg(`stat.${i}`, x, cy, cw - 12, 90);
      this.counter(`count.${i}`, txt, s.from, s.to, x, cy - 8, cw - 12, 60, s.suffix ?? "");
    });
  }
}

// --------------------------------------------------------------------- StampCard

export class StampCardEl extends StageElement {
  constructor(data: { stamp: string; sub?: string; color?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const nameMap: Record<string, string> = { mint: C.mint, coral: C.coral, amber: C.amber, valid: C.valid, muted: C.muted };
    const color = nameMap[String(data.color ?? "")] ?? data.color ?? C.coral;
    // fit the stamp inside its own frame: a 13-char stamp at w*0.16 overflows
    // the card on a narrow (three-column) layout, and a tall font collides with
    // the sub line underneath it.
    const rectH = Math.min(120, Math.max(56, h - 40));
    const fit = (t: string, cap: number) => Math.max(13, Math.min(cap, Math.floor((w - 150) / Math.max(1, t.length * 0.63))));
    const s = fit(data.stamp.toUpperCase(), Math.min(w * 0.16, rectH * 0.40));
    this.add(this.gate("stamp", (
      <Rect x={0} y={-6} width={w - 120} height={rectH} fill="#1A1210" stroke={color} lineWidth={3} rotation={-3}>
        <Txt text={data.stamp.toUpperCase()} y={data.sub ? -rectH * 0.14 : 0} fill={color} fontFamily={MONO} fontSize={s} fontWeight={800} letterSpacing={3} />
        {data.sub ? <Txt text={data.sub} y={rectH / 2 - 16} fill={color} fontFamily={MONO} fontSize={fit(data.sub, 15)} fontWeight={700} letterSpacing={1.2} /> : null}
      </Rect>
    ), 0, -6, w - 120, rectH, "stamp"));
    this.reg("card", 0, 0, w - 20, h - 20);
  }
}

// ---------------------------------------------------------------------- PeelCard

export class PeelCardEl extends StageElement {
  constructor(data: { title: string; surface: string; under: string; underLabel?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`PEEL · ${data.title}`, FA.scissors, C.amber);
    this.add(this.gate("surface", (
      <Rect x={0} y={(b.top + b.bottom) / 2} width={w - 60} height={b.bottom - b.top - 8} fill={C.raised} stroke={C.rule} lineWidth={1.4}>
        <Txt text={wrapText(data.surface, chars(w - 90, 16))} fill={C.mintSoft} fontFamily={MONO} fontSize={16} width={w - 90} lineHeight={22} />
      </Rect>
    ), 0, (b.top + b.bottom) / 2, w - 60, b.bottom - b.top - 8, "reveal"));
    this.add(this.gate("under", (
      <Rect x={10} y={(b.top + b.bottom) / 2 + 8} width={w - 70} height={b.bottom - b.top - 24} fill="#22160F" stroke={C.coral} lineWidth={1.6}>
        <Txt text={data.underLabel ?? "underneath"} x={-(w - 70) / 2 + 12} y={-(b.bottom - b.top - 24) / 2 + 14} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={11} letterSpacing={1.6} />
        <Txt text={wrapText(data.under, chars(w - 110, 15))} fill={C.ink} fontFamily={MONO} fontSize={15} width={w - 110} lineHeight={21} />
      </Rect>
    ), 10, (b.top + b.bottom) / 2 + 8, w - 70, b.bottom - b.top - 24, "peel"));
  }
}

// ------------------------------------------------------------------- VerdictCard

export class VerdictCardEl extends StageElement {
  constructor(data: { verdict: string; reason: string; ok?: boolean; detail?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const color = data.ok ? C.valid : C.coral;
    const b = this.chrome("VERDICT", data.ok ? FA.circleCheck : FA.circleXmark, color);
    this.add(this.gate("verdict", (
      <Node>
        <Txt text={data.ok ? FA.check : FA.xmark} x={b.left + 20} y={b.top + 40} fill={color} fontFamily={MONO} fontSize={44} fontWeight={800} />
        <Txt text={data.verdict.toUpperCase()} x={b.left + 74} y={b.top + 30} offsetX={-1} fill={color} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing={2} />
      </Node>
    ), b.left + 60, b.top + 40, w - 100, 60, "stamp"));
    this.add(this.gate("reason", (
      <Txt text={wrapText(data.reason, chars(w - 60, 15))} x={b.left} y={b.top + 96} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={15} lineHeight={21} width={w - 56} />
    ), 0, b.top + 110, w - 50, 70, "type"));
    if (data.detail) this.add(this.gate("detail", (
      <Txt text={data.detail} x={b.left} y={b.bottom - 14} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
    ), 0, b.bottom - 14, w - 40, 20, "reveal"));
  }
}
