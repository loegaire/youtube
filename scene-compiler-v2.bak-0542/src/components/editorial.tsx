// Editorial family — the working surfaces of the episode: checklists, quiz
// boards, rule banners, code/terminal panels, graphs and stepped lists.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { chars, cut, fs, StageElement, statusColor, wrapText } from "./core";
import { FA } from "./house";

// -------------------------------------------------------------------- Checklist

export class ChecklistEl extends StageElement {
  constructor(data: { title: string; rows: { text: string; note?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title.toUpperCase(), FA.listCheck, C.mint);
    const n = Math.min(4, data.rows.length);
    const rowH = Math.min(84, (b.bottom - b.top) / Math.max(1, n));
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + 6 + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Line points={[[-w / 2 + 14, y + rowH - 4], [w / 2 - 14, y + rowH - 4]]} stroke={C.rule} lineWidth={1} />
          <Rect x={-w / 2 + 16} y={y + rowH / 2} width={26} height={26} fill={C.canvas} stroke={C.rule} lineWidth={1.6} />
          <Txt text={wrapText(r.text, chars(w - 110, 16))} x={-w / 2 + 58} y={y + 8} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={16} lineHeight={21} width={w - 96} />
          {r.note ? <Txt text={r.note} x={w / 2 - 18} y={y + 10} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={12} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 28, rowH - 6, "reveal"));
    });
  }
}

// --------------------------------------------------------------------- QuizCard

export class QuizCardEl extends StageElement {
  constructor(data: { question: string; options: string[]; answer: number; kicker?: string; timer?: number }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.kicker ?? "QUIZ · SPOT THE FLAW", FA.circleQuestion, C.amber, "3 OPTIONS");
    const left = b.left;
    this.add(this.gate("question", (
      <Txt text={wrapText(data.question, chars(w - 90, 20))} x={left} y={b.top + 8} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={20} lineHeight={27} width={w - 96} />
    ), 0, b.top + 70, w - 80, 140, "type"));
    const optTop = b.top + 160;
    const optH = Math.min(66, (b.bottom - optTop) / Math.max(1, data.options.length) - 8);
    data.options.slice(0, 3).forEach((o, i) => {
      const y = optTop + i * (optH + 8);
      const right = i === data.answer;
      this.add(this.gate(`option.${i}`, (
        <Rect x={0} y={y + optH / 2} width={w - 50} height={optH} fill={right ? "#1B1E15" : C.raised} stroke={right ? C.valid : C.rule} lineWidth={right ? 2.2 : 1.2}>
          <Txt text={`${i + 1}`} x={-(w - 50) / 2 + 22} fill={right ? C.valid : C.amber} fontFamily={MONO} fontSize={19} fontWeight={800} />
          <Txt text={wrapText(o, chars(w - 150, 15))} x={-(w - 50) / 2 + 52} offsetX={-1} offsetY={-1} fill={right ? C.ink : C.mintSoft} fontFamily={MONO} fontSize={15} lineHeight={20} width={w - 150} />
          {right ? <Txt text={FA.check} x={(w - 50) / 2 - 26} fill={C.valid} fontFamily={MONO} fontSize={22} fontWeight={800} /> : null}
        </Rect>
      ), 0, y + optH / 2, w - 50, optH, i === data.answer ? "snap" : "wipe"));
    });
    const timerTxt = new Txt({ text: `${data.timer ?? 6}`, fill: C.amber, fontFamily: MONO, fontSize: 40, fontWeight: 800, x: w / 2 - 74, y: b.top + 30 });
    this.add(timerTxt);
    this.reg("timer", w / 2 - 74, b.top + 30, 90, 60);
    this.counter("timer", timerTxt, data.timer ?? 6, 0, w / 2 - 74, b.top + 30, 90, 60, "s");
    this.reg("answer", 0, b.top + 300, w - 50, 70);
  }
}

// -------------------------------------------------------------------- RuleBanner

export class RuleBannerEl extends StageElement {
  constructor(data: { text: string; tag?: string; icon?: string; color?: string; source?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const color = data.color ?? C.highlight;
    this.add(
      <Rect width={w} height={h} fill="#151A12" stroke={color} lineWidth={2}>
        <Rect x={-w / 2 + 3} width={6} height={h} fill={color} />
      </Rect>,
    );
    this.add(this.gate("text", (
      <Node x={-w / 2 + 26} y={0}>
        <Txt text={data.icon ?? FA.shieldHalved} x={0} y={0} offsetX={-1} fill={color} fontFamily={MONO} fontSize={22} />
        {data.tag ? <Txt text={data.tag.toUpperCase()} x={34} y={data.tag ? -12 : 0} offsetX={-1} fill={color} fontFamily={MONO} fontSize={11} fontWeight={700} letterSpacing={1.8} /> : null}
        <Txt text={wrapText(data.text, Math.floor((w - 130) / 10.2))} x={34} y={data.tag ? 8 : 0} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={17} lineHeight={22} width={w - 120} />
      </Node>
    ), 0, 0, w - 100, h - 8, "wipe"));
    if (data.source) this.add(<Txt text={data.source} x={w / 2 - 14} y={h / 2 - 10} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={11} />);
    this.reg("banner", 0, 0, w - 20, h - 10);
  }
}

// --------------------------------------------------------------------- CodePanel

export class CodePanelEl extends StageElement {
  constructor(data: { title: string; language?: string; lines: (string | { t: string; c?: string })[]; boxed?: string; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const lines = data.lines.map((l) => (typeof l === "string" ? { t: l } : l));
    const b = this.chrome(`CODE · ${data.title}`, FA.code, C.mint, data.language?.toUpperCase());
    const innerW = w - 28;
    const innerH = h / 2 - 10 - b.top;
    const size = w < 900 ? 15 : 17;
    const charW = size * 0.6;
    const gutter = 30;
    const bodyX = -innerW / 2 + gutter + 8;
    const reserve = data.footer ? 22 : 0;
    const avail = innerH - 14 - reserve;
    const lineH = avail >= 8 * 24 ? 26 : Math.max(18, avail / Math.max(3, Math.min(8, lines.length)));
    const shown = lines.slice(0, Math.max(3, Math.min(9, Math.floor(avail / lineH))));
    this.add(
      <Rect y={b.top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        {shown.map((ln, i) => {
          const ly = -innerH / 2 + 22 + i * lineH;
          const at = data.boxed ? ln.t.toLowerCase().indexOf(data.boxed.toLowerCase()) : -1;
          return this.gate(
            `line.${i}`,
            <Node>
              {at >= 0 ? (
                <Rect x={bodyX + at * charW + (data.boxed!.length * charW) / 2} y={ly} width={data.boxed!.length * charW + 8} height={size + 6} fill={C.highlight} opacity={0.1} stroke={C.highlight} lineWidth={1.8} />
              ) : null}
              <Txt text={String(i + 1).padStart(2, " ")} x={-innerW / 2 + 8} y={ly} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={size - 2} />
              <Txt text={ln.t} x={bodyX} y={ly} offsetX={-1} fill={(ln as any).c ?? C.mintSoft} fontFamily={MONO} fontSize={size} />
            </Node>,
            0, b.top + innerH / 2 + ly, innerW - 14, lineH, "type",
          );
        })}
        {data.footer ? <Txt text={data.footer} x={-innerW / 2 + 10} y={innerH / 2 - 12} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={12} /> : null}
      </Rect>,
    );
    this.reg("code", 0, b.top + innerH / 2, innerW, innerH);
    if (data.boxed) this.reg("box", 0, b.top + innerH / 2, innerW - 20, innerH);
  }
}

// ----------------------------------------------------------------- TerminalPanel

export class TerminalPanelEl extends StageElement {
  constructor(data: { title: string; prompt: string; command: string; output: string[]; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`TERMINAL · ${data.title}`, FA.terminal, C.amber);
    const innerW = w - 28;
    const innerH = h / 2 - 10 - b.top;
    this.add(
      <Rect y={b.top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        <Txt text={data.prompt} x={-innerW / 2 + 12} y={-innerH / 2 + 22} offsetX={-1} fill={C.valid} fontFamily={MONO} fontSize={18} fontWeight={700} />
        <Txt text={data.command} x={-innerW / 2 + 14 + data.prompt.length * 11} y={-innerH / 2 + 22} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={18} />
        {data.output.slice(0, Math.max(2, Math.floor((innerH - 50) / 24))).map((ln, i) => {
          const ly = -innerH / 2 + 54 + i * 24;
          return this.gate(
            `line.${i}`,
            <Txt text={wrapText(`\u203A ${ln}`, chars(innerW - 26, 14))} x={-innerW / 2 + 12} y={ly} offsetX={-1} fill={i === 0 ? C.amber : C.mintSoft} fontFamily={MONO} fontSize={14} />,
            0, b.top + innerH / 2 + ly, innerW - 20, 24, "type",
          );
        })}
        {data.footer ? <Txt text={data.footer} x={-innerW / 2 + 12} y={innerH / 2 - 12} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} /> : null}
      </Rect>,
    );
    this.reg("cmd", 0, b.top + 22, innerW, 34);
    this.reg("output", 0, b.top + innerH / 2, innerW, innerH);
  }
}

// ------------------------------------------------------------------- GraphPanel

export class GraphPanelEl extends StageElement {
  constructor(data: { title: string; caption?: string; labels: string[]; series: { label: string; points: number[]; color?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(`GRAPH · ${data.title}`, FA.fileLines, C.mint);
    const X0 = -w / 2 + 80;
    const X1 = w / 2 - 40;
    const Y0 = b.bottom - 40;
    const Y1 = b.top + 30;
    const n = Math.max(2, data.labels.length);
    const colors = [C.mint, C.coral, C.amber];
    this.add(
      <>
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
          <Line key={`g${i}`} points={[[X0, Y0 + (Y1 - Y0) * f], [X1, Y0 + (Y1 - Y0) * f]]} stroke={C.rule} lineWidth={1} />
        ))}
        <Line points={[[X0, Y0], [X1, Y0]]} stroke={C.silver} lineWidth={2} />
        <Line points={[[X0, Y0], [X0, Y1]]} stroke={C.silver} lineWidth={2} />
      </>,
    );
    data.series.slice(0, 3).forEach((s, si) => {
      const color = s.color ?? colors[si % colors.length];
      const pts = s.points.slice(0, n).map((v, i) => [X0 + ((X1 - X0) * i) / (n - 1), Y0 + (Y1 - Y0) * v] as [number, number]);
      this.add(this.gate(`series.${si}`, (
        <Node>
          <Line points={pts} stroke={color} lineWidth={3} />
          {pts.map(([x, y], i) => <Circle key={`c${si}${i}`} x={x} y={y} size={4} fill={color} />)}
        </Node>
      ), 0, (Y0 + Y1) / 2, X1 - X0, Y1 - Y0, "wipe"));
    });
    data.labels.slice(0, n).forEach((l, i) => {
      this.add(<Txt key={`l${i}`} text={l} x={X0 + ((X1 - X0) * i) / (n - 1)} y={Y0 + 18} fill={C.muted} fontFamily={MONO} fontSize={12} />);
    });
    this.reg("plot", 0, (Y0 + Y1) / 2, X1 - X0, Y1 - Y0);
  }
}

// -------------------------------------------------------------------- StepLadder

export class StepLadderEl extends StageElement {
  constructor(data: { title?: string; steps: { n: string; label: string; sub?: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "STEPS", FA.sitemap, C.mint);
    const n = Math.min(5, data.steps.length);
    const rowH = (b.bottom - b.top) / Math.max(1, n);
    const x0 = b.left + 26;
    this.add(<Line points={[[x0, b.top + 8], [x0, b.bottom - 6]]} stroke={C.rule} lineWidth={2} />);
    data.steps.slice(0, n).forEach((s, i) => {
      const y = b.top + i * rowH + rowH / 2;
      this.add(this.gate(`step.${i}`, (
        <Node>
          <Circle x={x0} y={y} size={13} fill={s.flag ? C.coral : C.mint} />
          <Txt text={s.n} x={x0} y={y} fill={C.canvas} fontFamily={MONO} fontSize={12} fontWeight={800} />
          <Txt text={cut(s.label, chars(w - 110, 15))} x={x0 + 26} y={y - 10} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={700} />
          {s.sub ? <Txt text={cut(s.sub, chars(w - 120, 12))} x={x0 + 26} y={y + 8} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={12} /> : null}
        </Node>
      ), 0, y, w - 40, rowH, "slide"));
    });
  }
}
