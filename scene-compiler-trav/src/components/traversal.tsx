// Path-traversal family — the filesystem and sanitizer surfaces this episode
// needs: the recurring Path Walk, directory trees, path joins, decode stacks,
// canonicalizers, prefix checks, multipart uploads, write sandboxes, depth
// probes, OS marker cards, encoding tables, allowlists, jails, passwd output
// and the filter gate.
//
// Contract is identical to core.tsx: geometry at construction, every
// revealable group registered through gate(), one new reveal per beat.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { chars, cut, StageElement, statusColor, wrapText } from "./core";
import { FA } from "./house";

// ------------------------------------------------------------------- PathWalk

export class PathWalkEl extends StageElement {
  // Compact by design: the recurring 4-stage band sits in 110-150px rows.
  constructor(data: { title?: string; stages: { label: string; sub?: string; flag?: boolean }[]; hops?: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "THE PATH WALK", FA.sitemap, C.mint, undefined, h < 140 ? 30 : 38);
    const n = Math.min(5, data.stages.length);
    const cw = (w - 46) / n;
    const cy = b.top + Math.min(30, (b.bottom - b.top) * 0.34);
    const bw = Math.min(230, cw - 16);
    const bh = h < 140 ? 40 : 52;
    const xs = data.stages.slice(0, n).map((_s, i) => -w / 2 + 23 + cw * i + cw / 2);
    for (let i = 0; i < n - 1; i++) {
      this.add(<Line points={[[xs[i] + bw / 2 + 3, cy], [xs[i + 1] - bw / 2 - 3, cy]]} stroke={C.mint} lineWidth={2} endArrow arrowSize={8} />);
    }
    data.stages.slice(0, n).forEach((s, i) => {
      const x = xs[i];
      this.add(this.gate(`stage.${i}`, (
        <Rect x={x} y={cy} width={bw} height={bh} fill={C.raised} stroke={s.flag ? C.coral : C.mint} lineWidth={s.flag ? 2.2 : 1.4}>
          <Txt text={`${i + 1}`} x={-bw / 2 + 9} y={-bh / 2 + 10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={9} />
          <Txt text={cut(s.label, chars(bw - 20, 12))} y={s.sub ? -5 : 1} fill={C.ink} fontFamily={MONO} fontSize={12} fontWeight={700} />
          {s.sub ? <Txt text={cut(s.sub, chars(bw - 20, 9))} y={11} fill={s.flag ? C.coral : C.dim} fontFamily={MONO} fontSize={9} /> : null}
        </Rect>
      ), x, cy, bw, bh, i === 0 ? "stamp" : "reveal"));
      this.reg(`stage.${i}`, x, cy, bw, bh);
    });
    const hy = cy + bh / 2 + 8;
    this.add(this.gate("hop", (
      <Node>
        <Line points={[[xs[n - 1], hy], [xs[n - 1], hy + 10], [xs[0], hy + 10], [xs[0], hy + 2]]} stroke={C.coral} lineWidth={1.6} lineDash={[6, 5]} endArrow arrowSize={8} />
        <Txt text={cut(data.hops?.[0] ?? "..", chars(w - 60, 10))} x={0} y={hy + 22} fill={C.coral} fontFamily={MONO} fontSize={10} fontWeight={700} />
        {data.hops?.[1] && h >= 150 ? <Txt text={cut(data.hops[1], chars(w - 60, 10))} x={0} y={hy + 36} fill={C.dim} fontFamily={MONO} fontSize={10} /> : null}
      </Node>
    ), 0, hy + 12, w - 40, 44, "sweep"));
    this.reg("band", 0, cy, w - 40, bh + 30);
  }
}

// -------------------------------------------------------------------- DirTree

export class DirTreeEl extends StageElement {
  constructor(data: { title?: string; root: string; nodes: { path: string; note?: string; depth?: number; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "FILESYSTEM", FA.folder, C.mint);
    const rootX = b.left + 8;
    this.add(this.gate("root", (
      <Rect x={rootX + 80} y={b.top + 16} width={170} height={30} layout alignItems="center" fill={C.raised} stroke={C.mint} lineWidth={1.6}>
        <Txt text={data.root} fill={C.ink} fontFamily={MONO} fontSize={14} fontWeight={800} />
      </Rect>
    ), rootX + 80, b.top + 16, 170, 30, "stamp"));
    const n = Math.min(7, data.nodes.length);
    const rowH = Math.min(44, (b.bottom - b.top - 40) / Math.max(1, n));
    data.nodes.slice(0, n).forEach((d, i) => {
      const y = b.top + 44 + i * rowH;
      const depth = d.depth ?? 0;
      const x = rootX + 16 + depth * 34;
      this.add(this.gate(`node.${i}`, (
        <Node>
          <Line points={[[rootX + 80, b.top + 31], [rootX + 80, y + 14], [x - 6, y + 14]]} stroke={C.rule} lineWidth={1.4} />
          <Txt text={d.path.endsWith("/") ? FA.folder : FA.file} x={x + 8} y={y + 12} fill={d.flag ? C.coral : C.amber} fontFamily={MONO} fontSize={13} />
          <Txt text={cut(d.path, chars(w - 220 - depth * 30, 14))} x={x + 24} y={y + 4} offsetX={-1} fill={d.flag ? C.coral : C.ink} fontFamily={MONO} fontSize={14} fontWeight={d.flag ? 700 : 400} />
          {d.note ? <Txt text={cut(d.note, chars(w - 260, 11))} x={w / 2 - 16} y={y + 4} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={11} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, d.flag ? "snap" : "reveal"));
    });
    this.reg("tree", 0, (b.top + b.bottom) / 2, w - 30, b.bottom - b.top);
  }
}

// -------------------------------------------------------------------- JoinBox

export class JoinBoxEl extends StageElement {
  constructor(data: { title?: string; base: string; input: string; result: string; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "PATH JOIN", FA.code, C.amber);
    const innerW = w - 44;
    const rows: { id: string; text: string; color: string; label: string }[] = [
      { id: "base", text: data.base, color: C.mint, label: "base" },
      { id: "input", text: data.input, color: C.coral, label: "input" },
      { id: "result", text: data.result, color: C.highlight, label: "result" },
    ];
    const span = (b.bottom - b.top - 10) / 3;
    rows.forEach((r, i) => {
      const y = b.top + 6 + i * span + span / 2;
      this.add(this.gate(r.id, (
        <Node>
          <Txt text={i === 2 ? "=" : "+"} x={-innerW / 2 - 2} y={y} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={18} fontWeight={800} />
          <Rect x={0} y={y} width={innerW} height={Math.min(48, span - 10)} fill={C.canvas} stroke={r.color} lineWidth={i === 2 ? 2.2 : 1.4}>
            <Txt text={r.label.toUpperCase()} x={-innerW / 2 + 12} y={-Math.min(48, span - 10) / 2 + 12} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={9} letterSpacing={1.4} />
            <Txt text={cut(r.text, chars(innerW - 30, 14))} y={4} fill={r.color} fontFamily={MONO} fontSize={14} fontWeight={i === 2 ? 700 : 400} />
          </Rect>
        </Node>
      ), 0, y, innerW, Math.min(48, span - 8), i === 2 ? "stamp" : "wipe"));
    });
    if (data.note) this.add(this.gate("note", (
      <Txt text={cut(data.note, chars(w - 40, 12))} x={-w / 2 + 18} y={b.bottom - 10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
    ), 0, b.bottom - 10, w - 40, 20, "reveal"));
    this.reg("join", 0, (b.top + b.bottom) / 2, innerW, b.bottom - b.top);
  }
}

// ----------------------------------------------------------------- DecodeStack

export class DecodeStackEl extends StageElement {
  constructor(data: { title?: string; layers: { value: string; note?: string }[]; out: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "DECODE PASSES", FA.arrowsRotate, C.amber);
    const n = Math.min(4, data.layers.length);
    const rowH = (b.bottom - b.top - 30) / (n + 1);
    data.layers.slice(0, n).forEach((l, i) => {
      const y = b.top + 8 + i * rowH;
      this.add(this.gate(`layer.${i}`, (
        <Node>
          <Rect x={0} y={y + 15} width={w - 56} height={Math.min(46, rowH - 10)} fill={C.raised} stroke={i === 0 ? C.mint : C.amber} lineWidth={1.4}>
            <Txt text={cut(l.value, chars(w - 220, 15))} x={-(w - 56) / 2 + 12} y={-6} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={700} />
            {l.note ? <Txt text={cut(l.note, chars(w - 90, 10))} x={-(w - 56) / 2 + 12} y={12} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} /> : null}
          </Rect>
          {i < n - 1 ? <Line points={[[-24, y + Math.min(46, rowH - 10) + 15], [-24, y + rowH + 6]]} stroke={C.dim} lineWidth={1.4} endArrow arrowSize={7} /> : null}
        </Node>
      ), 0, y + 20, w - 56, Math.min(46, rowH - 8), i === 0 ? "reveal" : "snap"));
    });
    this.add(this.gate("out", (
      <Rect x={0} y={b.top + 8 + n * rowH + rowH / 2} width={w - 56} height={Math.min(44, rowH - 8)} fill="#22160F" stroke={C.coral} lineWidth={1.8}>
        <Txt text={cut(data.out, chars(w - 90, 15))} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={800} />
      </Rect>
    ), 0, b.top + 8 + n * rowH + rowH / 2, w - 56, Math.min(44, rowH - 8), "stamp"));
  }
}

// ----------------------------------------------------------------- Normalizer

export class NormalizerEl extends StageElement {
  constructor(data: { title?: string; steps: { label: string; value: string; ok?: boolean }[]; verdict: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "CANONICALIZE", FA.compass, C.mint);
    const n = Math.min(4, data.steps.length);
    const rowH = (b.bottom - b.top - 44) / Math.max(1, n);
    data.steps.slice(0, n).forEach((s, i) => {
      const y = b.top + 6 + i * rowH;
      this.add(this.gate(`step.${i}`, (
        <Node>
          <Circle x={-w / 2 + 34} y={y + rowH / 2} size={12} fill={s.ok ? C.valid : C.amber} />
          <Txt text={`${i + 1}`} x={-w / 2 + 34} y={y + rowH / 2} fill={C.canvas} fontFamily={MONO} fontSize={10} fontWeight={800} />
          <Txt text={cut(s.label, chars(w * 0.34, 12))} x={-w / 2 + 54} y={y + 10} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={12} fontWeight={700} />
          <Txt text={cut(s.value, chars(w * 0.52, 12))} x={-w / 2 + 54} y={y + 28} offsetX={-1} fill={s.ok ? C.mint : C.coral} fontFamily={MONO} fontSize={12} />
          <Txt text={s.ok ? FA.check : FA.arrowRight} x={w / 2 - 26} y={y + 18} fill={s.ok ? C.valid : C.amber} fontFamily={MONO} fontSize={14} />
          <Line points={[[-w / 2 + 20, y + rowH - 3], [w / 2 - 20, y + rowH - 3]]} stroke={C.rule} lineWidth={0.8} />
        </Node>
      ), 0, y + rowH / 2, w - 40, rowH - 4, "slide"));
    });
    this.add(this.gate("verdict", (
      <Rect x={0} y={b.bottom - 18} width={w - 40} height={30} layout alignItems="center" fill="#12211A" stroke={C.valid} lineWidth={1.4}>
        <Txt text={cut(data.verdict, chars(w - 70, 12))} fill={C.valid} fontFamily={MONO} fontSize={12} fontWeight={800} />
      </Rect>
    ), 0, b.bottom - 18, w - 40, 30, "stamp"));
  }
}

// ---------------------------------------------------------------- PrefixCheck

export class PrefixCheckEl extends StageElement {
  constructor(data: { title?: string; prefix: string; probe: string; ok?: boolean; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "PREFIX CHECK", FA.filter, C.amber);
    const innerW = w - 44;
    this.add(this.gate("prefix", (
      <Node>
        <Txt text="STARTS WITH" x={-innerW / 2 + 6} y={b.top + 14} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} letterSpacing={1.4} />
        <Rect x={0} y={b.top + 44} width={innerW} height={42} fill={C.canvas} stroke={C.mint} lineWidth={1.8}>
          <Txt text={cut(data.prefix, chars(innerW - 26, 15))} fill={C.mint} fontFamily={MONO} fontSize={15} fontWeight={700} />
        </Rect>
      </Node>
    ), 0, b.top + 34, innerW, 60, "wipe"));
    this.add(this.gate("probe", (
      <Node>
        <Txt text="INPUT" x={-innerW / 2 + 6} y={b.top + 76} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} letterSpacing={1.4} />
        <Rect x={0} y={b.top + 106} width={innerW} height={42} fill="#22160F" stroke={C.coral} lineWidth={1.8}>
          <Txt text={cut(data.probe, chars(innerW - 26, 15))} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} />
        </Rect>
      </Node>
    ), 0, b.top + 96, innerW, 62, "type"));
    this.add(this.gate("verdict", (
      <Node>
        <Rect x={0} y={b.top + 168} width={Math.min(300, innerW)} height={34} layout alignItems="center" fill={data.ok ? "#12211A" : "#22160F"} stroke={data.ok ? C.valid : C.coral} lineWidth={1.8}>
          <Txt text={data.ok ? `${FA.check}  PASSES PREFIX` : `${FA.xmark}  WALKS OUT`} fill={data.ok ? C.valid : C.coral} fontFamily={MONO} fontSize={13} fontWeight={800} />
        </Rect>
        {data.note ? <Txt text={cut(data.note, chars(w - 40, 11))} y={b.top + 196} fill={C.dim} fontFamily={MONO} fontSize={11} /> : null}
      </Node>
    ), 0, b.top + 176, w - 40, 44, "stamp"));
    this.reg("check", 0, b.top + 106, innerW, 42);
  }
}

// ----------------------------------------------------------------- UploadForm

export class UploadFormEl extends StageElement {
  constructor(data: { title?: string; url: string; fields: { k: string; v: string }[]; filename: string; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "MULTIPART UPLOAD", FA.cloud, C.amber);
    const innerW = w - 40;
    this.add(this.gate("url", (
      <Rect x={0} y={b.top + 20} width={innerW} height={34} fill={C.raised} stroke={C.rule} lineWidth={1.2}>
        <Txt text={cut(data.url, chars(innerW - 24, 14))} fill={C.ink} fontFamily={MONO} fontSize={14} fontWeight={700} />
      </Rect>
    ), 0, b.top + 20, innerW, 34, "wipe"));
    const n = Math.min(4, data.fields.length);
    const top = b.top + 46;
    const rowH = Math.min(28, (b.bottom - top - 60) / Math.max(1, n + 1));
    data.fields.slice(0, n).forEach((f, i) => {
      const y = top + i * rowH;
      this.add(this.gate(`field.${i}`, (
        <Node>
          <Txt text={f.k} x={-innerW / 2 + 10} y={y + 8} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
          <Txt text={cut(f.v, chars(innerW - 170, 12))} x={-innerW / 2 + 150} y={y + 8} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={12} />
        </Node>
      ), 0, y + rowH / 2, innerW - 10, rowH - 2, "reveal"));
    });
    this.add(this.gate("filename", (
      <Rect x={0} y={b.bottom - 46} width={innerW} height={34} fill="#22160F" stroke={C.coral} lineWidth={1.8}>
        <Txt text={cut(data.filename, chars(innerW - 24, 13))} fill={C.coral} fontFamily={MONO} fontSize={13} fontWeight={800} />
      </Rect>
    ), 0, b.bottom - 46, innerW, 34, "stamp"));
    if (data.note) this.add(<Txt text={cut(data.note, chars(w - 36, 11))} x={-w / 2 + 18} y={b.bottom - 14} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} />);
  }
}

// ----------------------------------------------------------------- SandboxMap

export class SandboxMapEl extends StageElement {
  constructor(data: { title?: string; dirs: { path: string; badge: string; note?: string; flag?: boolean }[]; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "WRITE SANDBOX", FA.folder, C.mint);
    const n = Math.min(5, data.dirs.length);
    const rowH = Math.min(64, (b.bottom - b.top - 20) / Math.max(1, n));
    data.dirs.slice(0, n).forEach((d, i) => {
      const y = b.top + 8 + i * rowH;
      this.add(this.gate(`dir.${i}`, (
        <Node>
          <Rect x={0} y={y + rowH / 2} width={w - 50} height={rowH - 12} fill={d.flag ? "#22160F" : C.raised} stroke={d.flag ? C.coral : C.rule} lineWidth={d.flag ? 1.8 : 1.2}>
            <Txt text={d.path} x={-(w - 50) / 2 + 14} y={-8} offsetX={-1} fill={d.flag ? C.coral : C.ink} fontFamily={MONO} fontSize={14} fontWeight={d.flag ? 700 : 400} />
            {d.note ? <Txt text={cut(d.note, chars(w - 210, 10))} x={-(w - 50) / 2 + 14} y={10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} /> : null}
            <Rect x={(w - 50) / 2 - 150} y={0} width={140} height={22} layout alignItems="center" fill={C.canvas} stroke={d.flag ? C.coral : C.valid} lineWidth={1.2}>
              <Txt text={cut(d.badge, 26)} fill={d.flag ? C.coral : C.valid} fontFamily={MONO} fontSize={10} fontWeight={700} />
            </Rect>
          </Rect>
          {d.flag ? <Line points={[[-28, y + rowH - 4], [-28, y + 18]]} stroke={C.coral} lineWidth={2} endArrow arrowSize={8} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 50, rowH - 10, d.flag ? "snap" : "reveal"));
    });
    if (data.note) this.add(this.gate("note", (
      <Txt text={cut(data.note, chars(w - 40, 11))} x={-w / 2 + 20} y={b.bottom - 10} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={11} />
    ), 0, b.bottom - 10, w - 40, 20, "reveal"));
  }
}

// ------------------------------------------------------------------ DepthProbe

export class DepthProbeEl extends StageElement {
  constructor(data: { title?: string; hops: { n: string; chain: string; code: string }[]; clamp: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "DEPTH PROBE", FA.arrowUp, C.coral);
    const n = Math.min(5, data.hops.length);
    const rowH = Math.min(46, (b.bottom - b.top - 36) / Math.max(1, n));
    data.hops.slice(0, n).forEach((p, i) => {
      const y = b.top + 8 + i * rowH;
      this.add(this.gate(`hop.${i}`, (
        <Node>
          <Txt text={p.n} x={b.left} y={y + 8} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} fontWeight={800} />
          <Txt text={cut(p.chain, chars(w - 190, 14))} x={b.left + 56} y={y + 8} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={14} />
          <Txt text={p.code} x={w / 2 - 18} y={y + 8} offsetX={1} fill={statusColor(p.code)} fontFamily={MONO} fontSize={14} fontWeight={700} />
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.7} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, "sweep"));
    });
    this.add(this.gate("clamp", (
      <Txt text={cut(data.clamp, chars(w - 40, 12))} x={-w / 2 + 18} y={b.bottom - 12} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={12} fontWeight={700} />
    ), 0, b.bottom - 12, w - 40, 20, "stamp"));
  }
}

// ------------------------------------------------------------------ MarkerCard

export class MarkerCardEl extends StageElement {
  constructor(data: { title?: string; platform: string; path: string; lines: string[]; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "OS MARKER", FA.fileLines, C.mint);
    this.add(this.gate("path", (
      <Node>
        <Txt text={data.platform.toUpperCase()} x={-w / 2 + 18} y={b.top + 14} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} letterSpacing={1.6} />
        <Txt text={cut(data.path, chars(w - 50, 18))} x={-w / 2 + 18} y={b.top + 44} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={18} fontWeight={800} />
      </Node>
    ), 0, b.top + 30, w - 40, 44, "wipe"));
    data.lines.slice(0, 4).forEach((ln, i) => {
      const y = b.top + 84 + i * 24;
      this.add(this.gate(`line.${i}`, (
        <Txt text={wrapText(ln, chars(w - 50, 13))} x={-w / 2 + 18} y={y} offsetX={-1} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} lineHeight={17} width={w - 44} />
      ), 0, y + 10, w - 40, 24, "type"));
    });
    if (data.note) this.add(this.gate("note", (
      <Txt text={cut(data.note, chars(w - 40, 11))} x={-w / 2 + 18} y={b.bottom - 12} offsetX={-1} fill={C.valid} fontFamily={MONO} fontSize={11} fontWeight={700} />
    ), 0, b.bottom - 12, w - 40, 20, "reveal"));
  }
}

// ----------------------------------------------------------------- EncodeTable

export class EncodeTableEl extends StageElement {
  constructor(data: { title?: string; rows: { raw: string; encoded: string; note?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "ENCODINGS", FA.code, C.amber);
    this.add(<Txt text="RAW" x={b.left} y={b.top + 2} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} letterSpacing={1.6} />);
    this.add(<Txt text="ENCODED" x={b.left + w * 0.3} y={b.top + 2} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} letterSpacing={1.6} />);
    const n = Math.min(5, data.rows.length);
    const rowH = Math.min(46, (b.bottom - b.top - 18) / Math.max(1, n));
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + 20 + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Txt text={cut(r.raw, chars(w * 0.28, 13))} x={b.left} y={y + 8} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={13} fontWeight={700} />
          <Txt text={cut(r.encoded, chars(w * 0.5, 13))} x={b.left + w * 0.3} y={y + 8} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={13} />
          {r.note ? <Txt text={cut(r.note, chars(w - 40, 10))} x={b.left} y={y + 24} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} /> : null}
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.7} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, "reveal"));
    });
  }
}

// --------------------------------------------------------------- AllowlistCard

export class AllowlistCardEl extends StageElement {
  constructor(data: { title?: string; rules: { label: string; value: string; ok?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "BASENAME ALLOWLIST", FA.listCheck, C.mint);
    const n = Math.min(5, data.rules.length);
    const rowH = Math.min(54, (b.bottom - b.top) / Math.max(1, n));
    data.rules.slice(0, n).forEach((r, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`rule.${i}`, (
        <Node>
          <Txt text={r.ok ? FA.check : FA.xmark} x={b.left} y={y + 12} offsetX={-1} fill={r.ok ? C.valid : C.coral} fontFamily={MONO} fontSize={14} fontWeight={800} />
          <Txt text={r.label} x={b.left + 30} y={y + 8} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
          <Txt text={cut(r.value, chars(w - 190, 13))} x={b.left + 30} y={y + 26} offsetX={-1} fill={r.ok ? C.mintSoft : C.coral} fontFamily={MONO} fontSize={13} fontWeight={r.ok ? 400 : 700} />
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.7} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, "reveal"));
    });
  }
}

// -------------------------------------------------------------------- JailCard

export class JailCardEl extends StageElement {
  constructor(data: { title?: string; layers: { label: string; sub?: string; ok?: boolean }[]; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "OS JAIL", FA.lock, C.mint);
    const n = Math.min(4, data.layers.length);
    const lh = Math.min(62, (b.bottom - b.top - 26) / Math.max(1, n));
    data.layers.slice(0, n).forEach((l, i) => {
      const inset = 10 + i * 14;
      const y = b.top + 6 + i * (lh + 4);
      this.add(this.gate(`layer.${i}`, (
        <Node>
          <Rect x={0} y={y + lh / 2} width={w - 40 - inset * 2} height={lh} fill={i === 0 ? C.raised : C.canvas} stroke={l.ok ? C.valid : C.amber} lineWidth={1.4}>
            <Txt text={cut(l.label, chars(w - 100 - inset * 2, 13))} y={l.sub ? -8 : 0} fill={C.ink} fontFamily={MONO} fontSize={13} fontWeight={700} />
            {l.sub ? <Txt text={cut(l.sub, chars(w - 100 - inset * 2, 11))} y={12} fill={C.dim} fontFamily={MONO} fontSize={11} /> : null}
            <Txt text={l.ok ? FA.lock : FA.ban} x={(w - 40 - inset * 2) / 2 - 20} fill={l.ok ? C.valid : C.coral} fontFamily={MONO} fontSize={14} />
          </Rect>
        </Node>
      ), 0, y + lh / 2, w - 40 - inset * 2, lh, "slide"));
    });
    if (data.note) this.add(this.gate("note", (
      <Txt text={cut(data.note, chars(w - 40, 11))} x={-w / 2 + 18} y={b.bottom - 10} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={11} />
    ), 0, b.bottom - 10, w - 40, 20, "reveal"));
  }
}

// ------------------------------------------------------------------ PasswdFile

export class PasswdFileEl extends StageElement {
  constructor(data: { title?: string; path: string; lines: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "FILE READ", FA.fileLines, C.amber);
    const innerW = w - 28;
    const innerH = h / 2 - 10 - b.top;
    this.add(
      <Rect y={b.top + innerH / 2} width={innerW} height={innerH} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        {this.gate("path", (
          <Txt text={data.path} x={-innerW / 2 + 12} y={-innerH / 2 + 20} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={15} fontWeight={800} />
        ), 0, b.top + 20, innerW - 20, 26, "wipe")}
        <Line points={[[-innerW / 2 + 10, -innerH / 2 + 38], [innerW / 2 - 10, -innerH / 2 + 38]]} stroke={C.rule} lineWidth={1} />
        {data.lines.slice(0, Math.max(3, Math.min(9, Math.floor((innerH - 60) / 22)))).map((ln, i) => {
          const ly = -innerH / 2 + 54 + i * 22;
          return this.gate(
            `line.${i}`,
            <Txt text={cut(`\u203A ${ln}`, chars(innerW - 34, 13))} x={-innerW / 2 + 12} y={ly} offsetX={-1} fill={i === 0 ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={13} />,
            0, b.top + innerH / 2 + ly, innerW - 24, 22, "type",
          );
        })}
      </Rect>,
    );
    this.reg("file", 0, b.top + innerH / 2, innerW, innerH);
  }
}

// ------------------------------------------------------------------ FilterGate

export class FilterGateEl extends StageElement {
  // Three non-overlapping columns: input | sanitizer rules | output.
  constructor(data: { title?: string; rules: { label: string; code: string }[]; in: string; out: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "SANITIZER", FA.filter, C.coral);
    const innerW = w - 36;
    const colW = innerW * 0.26;
    const ruleW = innerW * 0.38;
    const n = Math.min(3, data.rules.length);
    const ruleH = Math.min(44, (b.bottom - b.top - 8) / Math.max(1, n));
    const cy = b.top + (b.bottom - b.top) / 2;
    this.add(this.gate("in", (
      <Rect x={-innerW / 2 + colW / 2} y={cy} width={colW} height={Math.min(56, b.bottom - b.top - 10)} fill={C.canvas} stroke={C.mint} lineWidth={1.4}>
        <Txt text="IN" x={-colW / 2 + 8} y={-Math.min(56, b.bottom - b.top - 10) / 2 + 10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={9} letterSpacing={1.2} />
        <Txt text={cut(data.in, chars(colW - 16, 10))} y={4} fill={C.mintSoft} fontFamily={MONO} fontSize={10} />
      </Rect>
    ), -innerW / 2 + colW / 2, cy, colW, Math.min(56, b.bottom - b.top - 10), "reveal"));
    data.rules.slice(0, n).forEach((r, i) => {
      const y = cy - ((n - 1) * (ruleH + 4)) / 2 + i * (ruleH + 4);
      this.add(this.gate(`rule.${i}`, (
        <Rect x={0} y={y} width={ruleW} height={ruleH} fill={C.raised} stroke={C.amber} lineWidth={1.4}>
          <Txt text={cut(r.label, chars(ruleW - 16, 10))} y={-7} fill={C.ink} fontFamily={MONO} fontSize={10} fontWeight={700} />
          <Txt text={cut(r.code, chars(ruleW - 16, 10))} y={8} fill={C.amber} fontFamily={MONO} fontSize={10} />
        </Rect>
      ), 0, y, ruleW, ruleH, i === 0 ? "stamp" : "reveal"));
    });
    this.add(<Line points={[[-innerW / 2 + colW + 3, cy], [-ruleW / 2 - 3, cy]]} stroke={C.coral} lineWidth={1.4} endArrow arrowSize={7} />);
    this.add(this.gate("out", (
      <Rect x={innerW / 2 - colW / 2} y={cy} width={colW} height={Math.min(56, b.bottom - b.top - 10)} fill="#22160F" stroke={C.coral} lineWidth={1.8}>
        <Txt text="OUT" x={-colW / 2 + 8} y={-Math.min(56, b.bottom - b.top - 10) / 2 + 10} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={9} letterSpacing={1.2} />
        <Txt text={cut(data.out, chars(colW - 16, 10))} y={4} fill={C.coral} fontFamily={MONO} fontSize={10} fontWeight={800} />
      </Rect>
    ), innerW / 2 - colW / 2, cy, colW, Math.min(56, b.bottom - b.top - 10), "snap"));
    this.add(<Line points={[[ruleW / 2 + 3, cy], [innerW / 2 - colW - 3, cy]]} stroke={C.coral} lineWidth={1.4} endArrow arrowSize={7} />);
    this.reg("gate", 0, cy, innerW, Math.min(56, b.bottom - b.top - 10));
  }
}
