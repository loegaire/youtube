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
//
// BEGINNER EXPLAINER RULES (A8+A9): ALL options render at the question beat —
// the correct one is only marked after the 6 s timer. The element draws every
// option opaque from construction; correctness is a separate `answer` gate
// (green outline + tick) revealed after the countdown. The question wraps at
// <= 60 chars per line and is never smaller than 26 px.

export class QuizCardEl extends StageElement {
  constructor(data: { question: string; options: string[]; answer: number; kicker?: string; timer?: number }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.kicker ?? "QUIZ · SPOT THE FLAW", FA.circleQuestion, C.amber, `${data.options.length} OPTIONS`);
    const left = b.left;
    // question: <= 60 chars/line, never smaller than 26 px (narrow cards wrap
    // earlier than 60 rather than overflowing the panel)
    let qSize = 30;
    let qWrap = Math.min(60, chars(w - 100, qSize));
    let qLines = wrapText(data.question, qWrap).split("\n");
    if (qLines.length > 5) {
      qSize = 26;
      qWrap = Math.min(60, chars(w - 100, qSize));
      qLines = wrapText(data.question, qWrap).split("\n");
    }
    const qH = qLines.length * (qSize + 8);
    this.add(this.gate("question", (
      <Txt text={wrapText(data.question, qWrap)} x={0} y={b.top + 8} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={qSize} lineHeight={qSize + 8} width={w - 96} textAlign="center" />
    ), 0, b.top + 8 + qH / 2, w - 80, qH, "type"));
    const optTop = b.top + 24 + qH;
    const optH = Math.min(70, (b.bottom - optTop) / Math.max(1, data.options.length) - 8);
    data.options.slice(0, 3).forEach((o, i) => {
      const y = optTop + i * (optH + 8);
      // neutral row — identical for right and wrong at the question beat
      this.add(this.gate(`option.${i}`, (
        <Rect x={0} y={y + optH / 2} width={w - 50} height={optH} fill={C.raised} stroke={C.rule} lineWidth={1.2}>
          <Txt text={`${i + 1}`} x={-(w - 50) / 2 + 26} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={800} />
          <Txt text={wrapText(o, chars(w - 150, 20))} x={-(w - 50) / 2 + 58} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={20} lineHeight={26} width={w - 150} />
        </Rect>
      ), 0, y + optH / 2, w - 50, optH, "wipe"));
    });
    // the reveal: outline + tick on the correct row, only after the timer
    const ay = optTop + data.answer * (optH + 8) + optH / 2;
    this.add(this.gate("answer", (
      <Node>
        <Rect x={0} y={ay} width={w - 50} height={optH} fill={"#12211A"} opacity={0.34} stroke={C.valid} lineWidth={2.6} />
        <Txt text={FA.check} x={(w - 50) / 2 - 30} y={ay} fill={C.valid} fontFamily={MONO} fontSize={26} fontWeight={800} />
      </Node>
    ), 0, ay, w - 50, optH, "snap"));
    const timerTxt = new Txt({ text: `${data.timer ?? 6}`, fill: C.amber, fontFamily: MONO, fontSize: 44, fontWeight: 800, x: w / 2 - 74, y: b.top + 30 });
    this.add(timerTxt);
    this.reg("timer", w / 2 - 74, b.top + 30, 96, 64);
    this.counter("timer", timerTxt, data.timer ?? 6, 0, w / 2 - 74, b.top + 30, 96, 64, "s");
  }
}

// ------------------------------------------------------------------ TitleCard
// 5 s series bumper, full frame, before the premise sentence (A2).

export class TitleCardEl extends StageElement {
  constructor(data: { title: string; kicker?: string; sub?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    this.add(this.gate("kicker", (
      <Txt text={(data.kicker ?? "A PORTSWIGGER TRACK EXPLAINED").toUpperCase()} y={-150} fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={700} letterSpacing={4} />
    ), 0, -150, w - 40, 34, "wipe"));
    this.add(this.gate("title", (
      <Txt text={data.title.toUpperCase()} y={-30} fill={C.ink} fontFamily={MONO} fontSize={96} fontWeight={800} letterSpacing={6} />
    ), 0, -30, w - 40, 130, "reveal"));
    this.add(this.gate("rule", (
      <Node>
        <Line points={[[-w / 2 + 220, 60], [w / 2 - 220, 60]]} stroke={C.mint} lineWidth={3} />
        <Rect x={-w / 2 + 220} y={60} width={10} height={10} fill={C.mint} />
        <Rect x={w / 2 - 220} y={60} width={10} height={10} fill={C.mint} />
      </Node>
    ), 0, 60, w - 300, 20, "sweep"));
    if (data.sub) this.add(this.gate("sub", (
      <Txt text={data.sub} y={120} fill={C.muted} fontFamily={MONO} fontSize={30} />
    ), 0, 120, w - 60, 40, "reveal"));
  }
}

// ------------------------------------------------------------------ PremiseCard
// 4 s full-frame premise sentence, plain words (A1): the first thing a complete
// beginner reads. One sentence, giant type, nothing else on screen.

export class PremiseCardEl extends StageElement {
  constructor(data: { text: string; tag?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    this.add(this.gate("tag", (
      <Txt text={(data.tag ?? "THE WHOLE IDEA IN ONE SENTENCE").toUpperCase()} y={-250} fill={C.mint} fontFamily={MONO} fontSize={24} fontWeight={700} letterSpacing={3} />
    ), 0, -250, w - 40, 32, "wipe"));
    const lines = wrapText(data.text, 44);
    const n = lines.split("\n").length;
    const size = n <= 3 ? 64 : n === 4 ? 54 : 46;
    this.add(this.gate("text", (
      <Txt text={lines} y={0} fill={C.ink} fontFamily={MONO} fontSize={size} lineHeight={size + 20} textAlign="center" width={w - 260} />
    ), 0, 0, w - 260, n * (size + 20), "type"));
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
