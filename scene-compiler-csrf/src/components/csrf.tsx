// CSRF family — the stages this episode needs beyond the shared library:
// the recurring Ambient Authority Loop, the wax-seal mail clerk, the 2007
// drive-by pharming chain, the site-vs-origin matrix, the CRLF cookie lineage
// and the token-binding check.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { chars, cut, StageElement, statusColor, wrapText } from "./core";
import { FA } from "./house";

// ------------------------------------------------------- AmbientLoop (the loop)
// Six nodes on one rail. The recurring diagram: built once, recalled with flaw
// markers and shields on later blocks.
export class AmbientLoopEl extends StageElement {
  constructor(
    data: {
      title?: string;
      nodes: string[];
      flaws?: { at: number; label: string }[];
      shields?: string[];
      highlight?: number;
    },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "THE AMBIENT AUTHORITY LOOP", FA.arrowsRotate, C.amber, `${data.nodes.length} NODES`);
    const nodes = data.nodes.slice(0, 6);
    const gap = 14;
    const innerW = w - 44;
    const nodeW = Math.min(292, (innerW - gap * (nodes.length - 1)) / nodes.length);
    const railY = b.top + 74;
    const x0 = -(nodeW * nodes.length + gap * (nodes.length - 1)) / 2 + nodeW / 2;
    nodes.forEach((label, i) => {
      const x = x0 + i * (nodeW + gap);
      const hot = data.highlight === i;
      this.add(
        this.gate(
          `node.${i}`,
          <Rect x={x} y={railY} width={nodeW} height={86} fill={hot ? "#1B1E15" : C.raised} stroke={hot ? C.highlight : C.rule} lineWidth={hot ? 2.4 : 1.4}>
            <Txt text={`${i + 1}`} x={-nodeW / 2 + 14} y={-28} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={13} fontWeight={800} />
            <Txt text={wrapText(label, chars(nodeW - 22, 13))} x={0} y={14} fill={C.ink} fontFamily={MONO} fontSize={13} lineHeight={17} textAlign="center" width={nodeW - 20} />
          </Rect>,
          0,
          railY,
          nodeW,
          86,
          "reveal",
        ),
      );
      if (i < nodes.length - 1) {
        const ax = x + nodeW / 2 + 4;
        this.add(<Line points={[[ax, railY], [ax + gap - 6, railY]]} stroke={C.mint} lineWidth={2} />);
        this.add(<Line points={[[ax + gap - 12, railY - 5], [ax + gap - 6, railY], [ax + gap - 12, railY + 5]]} stroke={C.mint} lineWidth={2} />);
      }
    });
    (data.flaws ?? []).forEach((f, k) => {
      const x = x0 + Math.min(nodes.length - 1, Math.max(0, f.at)) * (nodeW + gap);
      this.add(
        this.gate(
          `flaw.${k}`,
          <Node x={x} y={railY + 74}>
            <Rect width={nodeW - 8} height={30} layout alignItems="center" fill={C.panel} stroke={C.coral} lineWidth={1.6}>
              <Txt text={cut(f.label, chars(nodeW - 30, 12))} fill={C.coral} fontFamily={MONO} fontSize={12} fontWeight={700} />
            </Rect>
          </Node>,
          0,
          railY + 74,
          nodeW - 8,
          30,
          "stamp",
        ),
      );
    });
    (data.shields ?? []).forEach((label, k) => {
      const i = Math.min(nodes.length - 1, k);
      const x = x0 + i * (nodeW + gap);
      this.add(
        this.gate(
          `shield.${k}`,
          <Node x={x} y={railY - 66}>
            <Txt text={FA.shieldHalved} y={-4} fill={C.valid} fontFamily={MONO} fontSize={20} />
            <Txt text={cut(label, chars(nodeW - 20, 11))} y={20} fill={C.valid} fontFamily={MONO} fontSize={11} fontWeight={700} />
          </Node>,
          0,
          railY - 66,
          nodeW,
          44,
          "snap",
        ),
      );
    });
    this.reg("band", 0, railY, w - 40, 190);
    this.reg("rail", 0, railY, w - 40, 86);
  }
}

// ---------------------------------------------------------------- SealClerk
// "Picture a mail clerk who stamps every outgoing envelope with your personal
// wax seal, no matter who wrote the letter."
export class SealClerkEl extends StageElement {
  constructor(data: { title?: string; seal: string; caption: string; notes?: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "THE MAIL CLERK", FA.envelope, C.mint);
    const envW = Math.min(w - 60, 330);
    const envH = Math.min(150, (b.bottom - b.top) * 0.52);
    const envY = b.top + envH / 2 + 6;
    this.add(
      this.gate("envelope", (
        <Node>
          <Rect width={envW} height={envH} fill={C.panel} stroke={C.rule} lineWidth={2} />
          <Line points={[[-envW / 2, -envH / 2], [0, 6], [envW / 2, -envH / 2]]} stroke={C.rule} lineWidth={2} />
        </Node>
      ), 0, envY, envW, envH, "reveal"),
    );
    this.add(
      this.gate("seal", (
        <Node y={envY + envH / 2 - 18}>
          <Circle size={44} fill="#3A1E1A" stroke={C.coral} lineWidth={2.4} />
          <Txt text={FA.stamp} fill={C.coral} fontFamily={MONO} fontSize={20} />
          <Txt text={data.seal} x={40} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} />
        </Node>
      ), 0, envY + envH / 2 - 18, envW + 180, 50, "stamp"),
    );
    (data.notes ?? []).slice(0, 3).forEach((n, i) => {
      const y = b.top + envH + 34 + i * 26;
      this.add(this.gate(`note.${i}`, (
        <Txt text={cut(n, chars(w - 60, 14))} x={b.left} y={y} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={14} />
      ), 0, y, w - 50, 24, "type"));
    });
    this.add(this.gate("caption", (
      <Txt text={wrapText(data.caption, chars(w - 60, 16))} x={0} y={b.bottom - 34} fill={C.amber} fontFamily={MONO} fontSize={16} fontWeight={700} textAlign="center" width={w - 50} />
    ), 0, b.bottom - 34, w - 40, 44, "wipe"));
  }
}

// ---------------------------------------------------------------- PharmChain
// malicious page -> router admin panel -> attacker DNS (Symantec / Indiana).
export class PharmChainEl extends StageElement {
  constructor(
    data: { title?: string; hops: { label: string; sub?: string }[]; quote?: string; quoteBy?: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "DRIVE-BY PHARMING", FA.house, C.coral);
    const hops = data.hops.slice(0, 4);
    const rowH = Math.min(62, (b.bottom - b.top - (data.quote ? 70 : 10)) / Math.max(1, hops.length));
    hops.forEach((hp, i) => {
      const y = b.top + 14 + i * (rowH + 10);
      this.add(this.gate(`hop.${i}`, (
        <Node>
          <Rect x={0} y={rowH / 2} width={w - 90} height={rowH} fill={C.raised} stroke={C.coral} lineWidth={1.6}>
            <Txt text={cut(hp.label, chars(w - 140, 16))} x={-(w - 120) / 2 + 14} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={16} fontWeight={700} />
            {hp.sub ? <Txt text={cut(hp.sub, chars(w - 140, 12))} x={-(w - 120) / 2 + 14} y={18} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={12} /> : null}
          </Rect>
          {i < hops.length - 1 ? <Line points={[[-(w - 120) / 2 + 18, rowH + 2], [-(w - 120) / 2 + 18, rowH + 10]]} stroke={C.coral} lineWidth={2} /> : null}
        </Node>
      ), 0, y + rowH / 2, w - 80, rowH + 12, "slide"));
    });
    if (data.quote) {
      this.add(this.gate("quote", (
        <Txt text={wrapText(`"${data.quote}"`, chars(w - 70, 14))} x={0} y={b.bottom - 34} offsetX={0} fill={C.amber} fontFamily={MONO} fontSize={14} lineHeight={19} textAlign="center" width={w - 50} />
      ), 0, b.bottom - 34, w - 40, 44, "wipe"));
    }
    if (data.quoteBy) {
      this.add(this.gate("by", (
        <Txt text={cut(data.quoteBy, chars(w - 60, 11))} x={b.right} y={b.bottom - 8} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={11} />
      ), 0, b.bottom - 8, w - 40, 20, "reveal"));
    }
  }
}

// ---------------------------------------------------------------- SiteScope
// A five-row same-site / same-origin comparison.
export class SiteScopeEl extends StageElement {
  constructor(
    data: { title?: string; rows: { pair: string; site: string; origin: string }[]; note?: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "SAME-SITE vs SAME-ORIGIN", FA.globe, C.amber, "site = TLD + 1");
    const rows = data.rows.slice(0, 5);
    const rowH = Math.min(58, (b.bottom - b.top) / Math.max(1, rows.length));
    this.add(<Txt text="REQUEST FROM  ->  REQUEST TO" x={b.left} y={b.top + 2} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} letterSpacing={1.2} />);
    this.add(<Txt text="SAME-SITE" x={b.right - 210} y={b.top + 2} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} letterSpacing={1.2} />);
    this.add(<Txt text="SAME-ORIGIN" x={b.right - 96} y={b.top + 2} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} letterSpacing={1.2} />);
    rows.forEach((r, i) => {
      const y = b.top + 26 + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Line points={[[b.left, y + rowH - 4], [b.right, y + rowH - 4]]} stroke={C.rule} lineWidth={0.8} />
          <Txt text={cut(r.pair, chars(w - 320, 15))} x={b.left} y={y + 12} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={15} />
          <Rect x={b.right - 146} y={y + 18} width={92} height={24} layout alignItems="center" fill={C.panel} stroke={statusColor(/yes/i.test(r.site) ? "200" : "400")} lineWidth={1.4}>
            <Txt text={(r.site || "-").toUpperCase()} fill={statusColor(/yes/i.test(r.site) ? "200" : "400")} fontFamily={MONO} fontSize={13} fontWeight={700} />
          </Rect>
          <Txt text={(r.origin || "-").toUpperCase()} x={b.right - 8} y={y + 18} offsetX={1} fill={statusColor(/yes/i.test(r.origin) ? "200" : "400")} fontFamily={MONO} fontSize={13} fontWeight={700} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 4, "reveal"));
    });
    if (data.note) {
      this.add(this.gate("note", (
        <Txt text={cut(data.note, chars(w - 40, 13))} x={b.left} y={b.bottom - 4} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={13} />
      ), 0, b.bottom - 4, w - 30, 22, "type"));
    }
  }
}

// ------------------------------------------------------------- CookieLineage
// How a value gets into the victim's cookie jar (CRLF Set-Cookie, double
// submit) — label + raw value per step.
export class CookieLineageEl extends StageElement {
  constructor(data: { title?: string; steps: { label: string; value: string; flag?: boolean }[]; footer?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "COOKIE LINEAGE", FA.key, C.amber);
    const steps = data.steps.slice(0, 5);
    const rowH = Math.min(64, (b.bottom - b.top - (data.footer ? 24 : 0)) / Math.max(1, steps.length));
    steps.forEach((s, i) => {
      const y = b.top + 4 + i * rowH;
      this.add(this.gate(`step.${i}`, (
        <Node>
          {s.flag ? <Rect x={b.left - 6} y={y + rowH / 2} width={4} height={rowH - 8} fill={C.coral} /> : null}
          <Txt text={`${i + 1}`} x={b.left + 6} y={y + 10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
          <Txt text={cut(s.label, chars(w - 90, 13))} x={b.left + 26} y={y + 8} offsetX={-1} fill={s.flag ? C.coral : C.mint} fontFamily={MONO} fontSize={13} fontWeight={700} />
          <Txt text={cut(s.value, chars(w - 90, 14))} x={b.left + 26} y={y + 28} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={14} />
          <Line points={[[b.left, y + rowH - 3], [b.right, y + rowH - 3]]} stroke={C.rule} lineWidth={0.8} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 6, "type"));
    });
    if (data.footer) {
      this.add(this.gate("footer", (
        <Txt text={cut(data.footer, chars(w - 40, 13))} x={b.left} y={b.bottom - 2} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={13} />
      ), 0, b.bottom - 2, w - 30, 22, "wipe"));
    }
  }
}

// ------------------------------------------------------------------ BindCheck
// The equality check itself, then what "bound" changes about it.
export class BindCheckEl extends StageElement {
  constructor(data: { title?: string; code: string[]; unbound: string; bound: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "TOKEN BINDING", FA.code, C.mint);
    const codeH = Math.min(150, (b.bottom - b.top) * 0.46);
    const cw = w - 40;
    this.add(
      <Rect y={b.top + codeH / 2 + 4} width={cw} height={codeH} fill={C.canvas} stroke={C.rule} lineWidth={1.4}>
        {data.code.slice(0, 5).map((ln, i) => (
          this.gate(`code.${i}`, (
            <Txt text={ln} x={-cw / 2 + 16} y={-codeH / 2 + 24 + i * 26} offsetX={-1} fill={i === 1 ? C.highlight : C.mintSoft} fontFamily={MONO} fontSize={17} />
          ), 0, b.top + 4 + codeH / 2 - codeH / 2 + 24 + i * 26, cw - 20, 24, "type")
        ))}
      </Rect>,
    );
    const half = (cw - 20) / 2;
    const vy = b.top + codeH + 46;
    this.add(this.gate("unbound", (
      <Node x={-cw / 4} y={vy}>
        <Rect width={half} height={84} fill={C.panel} stroke={C.coral} lineWidth={2}>
          <Txt text={wrapText(data.unbound, chars(half - 26, 14))} x={0} y={0} fill={C.coral} fontFamily={MONO} fontSize={14} lineHeight={19} textAlign="center" width={half - 22} />
        </Rect>
      </Node>
    ), -cw / 4, vy, half, 84, "stamp"));
    this.add(this.gate("bound", (
      <Node x={cw / 4} y={vy}>
        <Rect width={half} height={84} fill={C.panel} stroke={C.valid} lineWidth={2}>
          <Txt text={wrapText(data.bound, chars(half - 26, 14))} x={0} y={0} fill={C.valid} fontFamily={MONO} fontSize={14} lineHeight={19} textAlign="center" width={half - 22} />
        </Rect>
      </Node>
    ), cw / 4, vy, half, 84, "stamp"));
  }
}
