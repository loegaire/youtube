// Diagram family — the structural stages: the recurring OAuth Dance, the two
// delivery lanes, the valet keyring, the identity badge reader, the audit
// route, the lock-up bench, the sign-off board and an actor graph.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { chars, cut, StageElement, statusColor, wrapText } from "./core";
import { FA } from "./house";

// -------------------------------------------------------------------- DanceBand

export class DanceBandEl extends StageElement {
  constructor(data: { title?: string; nodes: string[]; flaws?: { at: number; label: string }[]; highlight?: number }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "THE OAUTH DANCE", FA.shuffle, C.mint);
    const nodes = data.nodes.slice(0, 6);
    const horizontal = w > 1100;
    if (horizontal) {
      const usable = w - 100;
      const step = usable / Math.max(1, nodes.length - 1);
      const x0 = -usable / 2;
      const cy = b.top + (b.bottom - b.top) * 0.42;
      this.add(<Line points={[[x0 - 40, cy], [x0 + usable + 40, cy]]} stroke={C.rule} lineWidth={2} />);
      nodes.forEach((nl, i) => {
        const x = x0 + i * step;
        this.add(this.gate(`node.${i}`, (
          <Node>
            <Rect x={x} y={cy} width={Math.min(230, step - 18)} height={64} fill={C.raised} stroke={i === (data.highlight ?? -1) ? C.highlight : C.mint} lineWidth={i === (data.highlight ?? -1) ? 2.6 : 1.8}>
              <Txt text={`${i + 1}`} x={-(Math.min(230, step - 18)) / 2 + 10} y={-18} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} />
              <Txt text={wrapText(nl, Math.floor((Math.min(230, step - 18) - 34) / 8.6))} x={-(Math.min(230, step - 18)) / 2 + 26} y={-12} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={14} lineHeight={18} width={Math.min(230, step - 18) - 34} />
            </Rect>
            {i < nodes.length - 1 ? <Line points={[[x + Math.min(230, step - 18) / 2 + 2, cy], [x + step - Math.min(230, step - 18) / 2 - 2, cy]]} stroke={C.mint} lineWidth={1.8} endArrow arrowSize={8} /> : null}
          </Node>
        ), x, cy, Math.min(230, step - 18), 66, "reveal"));
        this.reg(`node.${i}`, x, cy, Math.min(230, step - 18), 66);
      });
      (data.flaws ?? []).slice(0, 2).forEach((f, i) => {
        const x = x0 + f.at * step;
        this.add(this.gate(`flaw.${i}`, (
          <Node>
            <Line points={[[x, cy + 34], [x, b.bottom - 30]]} stroke={C.coral} lineWidth={1.6} lineDash={[6, 5]} />
            <Rect x={x} y={b.bottom - 16} width={Math.min(300, f.label.length * 7.4 + 20)} height={24} layout alignItems="center" fill="#22160F" stroke={C.coral} lineWidth={1.2}>
              <Txt text={cut(f.label, 40)} fill={C.coral} fontFamily={MONO} fontSize={11} fontWeight={700} />
            </Rect>
          </Node>
        ), x, b.bottom - 16, 300, 26, "stamp"));
      });
      this.reg("band", 0, cy, w - 60, 110);
      return;
    }
    const n = nodes.length;
    const rowH = (b.bottom - b.top) / Math.max(1, n);
    const x0 = -w / 2 + 46;
    this.add(<Line points={[[x0, b.top + 8], [x0, b.bottom - 4]]} stroke={C.rule} lineWidth={2} />);
    nodes.forEach((nl, i) => {
      const y = b.top + i * rowH + rowH / 2;
      this.add(this.gate(`node.${i}`, (
        <Node>
          <Circle x={x0} y={y} size={11} fill={C.mint} />
          <Txt text={`${i + 1}`} x={x0} y={y} fill={C.canvas} fontFamily={MONO} fontSize={10} fontWeight={800} />
          <Rect x={x0 + 100} y={y} width={w - 160} height={Math.min(46, rowH - 6)} layout alignItems="center" fill={C.raised} stroke={C.mint} lineWidth={1.4}>
            <Txt text={cut(nl, chars(w - 200, 13))} fill={C.ink} fontFamily={MONO} fontSize={13} />
          </Rect>
        </Node>
      ), x0 + 100, y, w - 160, Math.min(46, rowH - 6), "reveal"));
    });
  }
}

// -------------------------------------------------------------------- FlowLanes

export class FlowLanesEl extends StageElement {
  constructor(data: { left: { title: string; tone?: "amber" | "mint"; lines: string[] }; right: { title: string; tone?: "amber" | "mint"; lines: string[] } }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("TOKEN DELIVERY", FA.arrowsRotate, C.amber);
    const paneW = (w - 44) / 2;
    const paneH = b.bottom - b.top - 4;
    const mk = (x: number, side: { title: string; tone?: "amber" | "mint"; lines: string[] }, sx: string) => {
      const col = side.tone === "mint" ? C.mint : C.amber;
      return (
        <Rect x={x} y={b.top + paneH / 2} width={paneW} height={paneH} fill={C.canvas} stroke={col} lineWidth={1.6}>
          <Txt text={cut(side.title, chars(paneW - 24, 14))} x={-paneW / 2 + 10} y={-paneH / 2 + 14} offsetX={-1} fill={col} fontFamily={MONO} fontSize={14} fontWeight={800} />
          {side.lines.slice(0, Math.max(2, Math.floor((paneH - 40) / 26))).map((ln, i) => {
            const ly = -paneH / 2 + 44 + i * 26;
            return this.gate(
              `${sx}.${i}`,
              <Txt text={wrapText(ln, chars(paneW - 24, 13))} x={-paneW / 2 + 10} y={ly} offsetX={-1} offsetY={-1} fill={i === 0 ? C.ink : C.mintSoft} fontFamily={MONO} fontSize={13} lineHeight={17} width={paneW - 24} />,
              x, b.top + paneH / 2 + ly, paneW - 20, 24, "reveal",
            );
          })}
        </Rect>
      );
    };
    this.add(mk(-(paneW / 2 + 5), data.left, "left"));
    this.add(mk(paneW / 2 + 5, data.right, "right"));
    this.reg("lanes", 0, b.top + paneH / 2, w - 30, paneH);
  }
}

// ------------------------------------------------------------------ KeyringScene

export class KeyringSceneEl extends StageElement {
  constructor(data: { key: { label: string; sub: string }; blocked: { label: string; sub: string }; ring: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("VALET KEY", FA.key, C.valet);
    const cy = b.top + (b.bottom - b.top) * 0.42;
    this.add(this.gate("key", (
      <Node>
        <Rect x={-w / 4} y={cy} width={Math.min(320, w * 0.4)} height={86} fill={C.raised} stroke={C.valid} lineWidth={2.4}>
          <Txt text={data.key.label} fill={C.ink} fontFamily={MONO} fontSize={18} fontWeight={800} y={-16} />
          <Txt text={data.key.sub} fill={C.valid} fontFamily={MONO} fontSize={13} y={16} />
        </Rect>
        <Rect x={-w / 4 - Math.min(320, w * 0.4) / 2 - 8} y={cy} width={8} height={86} fill={C.valid} />
      </Node>
    ), -w / 4, cy, Math.min(320, w * 0.4), 88, "slide"));
    this.add(this.gate("blocked", (
      <Node>
        <Rect x={w / 4} y={cy + 40} width={Math.min(300, w * 0.38)} height={72} fill="#22160F" stroke={C.coral} lineWidth={1.8}>
          <Txt text={FA.ban} x={-Math.min(300, w * 0.38) / 2 + 20} fill={C.coral} fontFamily={MONO} fontSize={18} />
          <Txt text={data.blocked.label} x={-Math.min(300, w * 0.38) / 2 + 46} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} />
          <Txt text={data.blocked.sub} x={0} y={18} fill={C.muted} fontFamily={MONO} fontSize={12} />
        </Rect>
      </Node>
    ), w / 4, cy + 40, Math.min(300, w * 0.38), 74, "stamp"));
    this.add(this.gate("ring", (
      <Txt text={`${FA.key}  ${data.ring}`} x={w / 4} y={cy - 30} fill={C.dim} fontFamily={MONO} fontSize={14} />
    ), w / 4, cy - 30, 300, 26, "reveal"));
    this.add(<Line points={[[-w / 4 + Math.min(320, w * 0.4) / 2 + 6, cy], [w / 4 - Math.min(300, w * 0.38) / 2 - 6, cy + 40]]} stroke={C.rule} lineWidth={1.6} lineDash={[7, 6]} />);
    this.reg("scene", 0, cy, w - 40, b.bottom - b.top - 10);
  }
}

// -------------------------------------------------------------------- GateScene

export class GateSceneEl extends StageElement {
  constructor(data: { token: { label: string; sub: string }; slot: string; id: { label: string; sub: string }; banner: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("IDENTITY GATE", FA.userShield, C.mint);
    const cy = b.top + (b.bottom - b.top) * 0.38;
    this.add(this.gate("token", (
      <Rect x={-w / 4 - 60} y={cy} width={300} height={78} fill={C.raised} stroke={C.amber} lineWidth={2.2}>
        <Txt text={data.token.label} fill={C.ink} fontFamily={MONO} fontSize={17} fontWeight={700} y={-14} />
        <Txt text={data.token.sub} fill={C.amber} fontFamily={MONO} fontSize={12} y={16} />
      </Rect>
    ), -w / 4 - 60, cy, 300, 78, "slide"));
    this.add(this.gate("slot", (
      <Node>
        <Rect x={0} y={cy} width={210} height={104} fill={C.canvas} stroke={C.coral} lineWidth={2.4}>
          <Txt text={data.slot} y={-22} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={800} />
          <Txt text={FA.xmark} y={18} fill={C.coral} fontFamily={MONO} fontSize={22} />
        </Rect>
        <Line points={[[-w / 4 - 60 + 150, cy], [-105, cy]]} stroke={C.coral} lineWidth={2} endArrow arrowSize={10} />
      </Node>
    ), 0, cy, 210, 104, "snap"));
    this.add(this.gate("id", (
      <Rect x={w / 4 + 40} y={cy} width={300} height={94} fill="#12211A" stroke={C.valid} lineWidth={2.4}>
        <Txt text={FA.userShield} y={-24} fill={C.valid} fontFamily={MONO} fontSize={18} />
        <Txt text={data.id.label} y={2} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={700} />
        <Txt text={data.id.sub} y={24} fill={C.valid} fontFamily={MONO} fontSize={12} />
      </Rect>
    ), w / 4 + 40, cy, 300, 94, "stamp"));
    this.add(this.gate("banner", (
      <Rect x={0} y={b.bottom - 24} width={w - 50} height={40} fill="#22160F" stroke={C.coral} lineWidth={1.6}>
        <Txt text={data.banner} fill={C.coral} fontFamily={MONO} fontSize={14} fontWeight={700} />
      </Rect>
    ), 0, b.bottom - 24, w - 50, 40, "wipe"));
  }
}

// ------------------------------------------------------------------- RouteScene

export class RouteSceneEl extends StageElement {
  constructor(data: { passes: { n: string; title: string; sub: string }[]; checkpoints: { label: string; sub?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("AUDIT ROUTE", FA.compass, C.mint);
    const leftW = w * 0.56;
    const n = Math.min(4, data.passes.length);
    const rowH = (b.bottom - b.top) / Math.max(1, n);
    data.passes.slice(0, n).forEach((p, i) => {
      const y = b.top + i * rowH + rowH / 2;
      this.add(this.gate(`pass.${i}`, (
        <Rect x={-w / 2 + leftW / 2 + 10} y={y} width={leftW - 20} height={rowH - 10} fill={C.raised} stroke={C.mint} lineWidth={1.4}>
          <Txt text={p.n} x={-(leftW - 20) / 2 + 12} y={-14} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={11} />
          <Txt text={cut(p.title, chars(leftW - 60, 13))} x={-(leftW - 20) / 2 + 32} y={-16} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={13} fontWeight={700} />
          <Txt text={cut(p.sub, chars(leftW - 60, 11))} x={-(leftW - 20) / 2 + 32} y={8} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={11} />
        </Rect>
      ), -w / 2 + leftW / 2 + 10, y, leftW - 20, rowH - 10, "slide"));
      const cp = data.checkpoints[i];
      if (cp) {
        const cxp = w / 2 - 120;
        this.add(this.gate(`check.${i}`, (
          <Node>
            <Rect x={cxp} y={y} width={200} height={44} layout alignItems="center" fill={C.canvas} stroke={C.amber} lineWidth={1.4}>
              <Txt text={cut(cp.label, 24)} fill={C.amber} fontFamily={MONO} fontSize={12} fontWeight={700} />
            </Rect>
            <Line points={[[-w / 2 + leftW - 10, y], [cxp - 100, y]]} stroke={C.rule} lineWidth={1.2} lineDash={[5, 5]} endArrow arrowSize={7} />
          </Node>
        ), cxp, y, 200, 44, "snap"));
      }
    });
    this.reg("route", 0, (b.top + b.bottom) / 2, w - 40, b.bottom - b.top);
  }
}

// -------------------------------------------------------------------- LockBench

export class LockBenchEl extends StageElement {
  constructor(data: { joints: { label: string; sub: string }[]; transport: string[]; identity: string[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("LOCK-UP BENCH", FA.lock, C.mint);
    const n = Math.min(3, data.joints.length);
    const cw = (w - 60) / n;
    data.joints.slice(0, n).forEach((j, i) => {
      const x = -w / 2 + 30 + cw * i + cw / 2;
      this.add(this.gate(`joint.${i}`, (
        <Rect x={x} y={b.top + 34} width={cw - 18} height={58} fill={C.raised} stroke={C.valid} lineWidth={2}>
          <Txt text={FA.lock} x={-(cw - 18) / 2 + 14} fill={C.valid} fontFamily={MONO} fontSize={15} />
          <Txt text={cut(j.label, chars(cw - 60, 12))} x={-(cw - 18) / 2 + 38} y={-10} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={12} fontWeight={700} />
          <Txt text={cut(j.sub, chars(cw - 60, 10))} x={-(cw - 18) / 2 + 38} y={10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={10} />
        </Rect>
      ), x, b.top + 34, cw - 18, 58, "snap"));
    });
    const paneW = (w - 44) / 2;
    const top = b.top + 78;
    const ph = b.bottom - top;
    const mk = (x: number, title: string, lines: string[], color: string, px: string) => (
      <Rect x={x} y={top + ph / 2} width={paneW} height={ph} fill={C.canvas} stroke={C.rule} lineWidth={1.4}>
        <Txt text={title} x={-paneW / 2 + 10} y={-ph / 2 + 12} offsetX={-1} fill={color} fontFamily={MONO} fontSize={12} fontWeight={800} letterSpacing={1.4} />
        {lines.slice(0, Math.max(2, Math.floor((ph - 36) / 22))).map((ln, i) => {
          const ly = -ph / 2 + 36 + i * 22;
          return this.gate(
            `${px}.${i}`,
            <Txt text={cut(ln, chars(paneW - 20, 12))} x={-paneW / 2 + 10} y={ly} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={12} />,
            x, top + ph / 2 + ly, paneW - 18, 20, "reveal",
          );
        })}
      </Rect>
    );
    this.add(mk(-(paneW / 2 + 5), "TRANSPORT", data.transport, C.mint, "transport"));
    this.add(mk(paneW / 2 + 5, "IDENTITY", data.identity, C.amber, "identity"));
  }
}

// ------------------------------------------------------------------ SignoffBoard

export class SignoffBoardEl extends StageElement {
  constructor(data: { title: string; rows: { n: string; text: string }[]; stamp?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title.toUpperCase(), FA.stamp, C.mint);
    this.add(<Txt text={data.title} x={b.left} y={b.top + 14} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={800} letterSpacing={1.2} />);
    const n = Math.min(4, data.rows.length);
    const rowH = Math.min(96, (b.bottom - b.top - 50) / Math.max(1, n));
    // a short panel (160-210 px) leaves ~20-27 px per row: scale the type to
    // the row so the label stays INSIDE its rect (and inside the focus cue).
    const fRow = Math.max(10, Math.min(15, rowH - 8));
    const fNum = Math.max(13, Math.min(22, rowH - 5));
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + 56 + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Rect x={0} y={y + rowH / 2} width={w - 70} height={rowH - 8} fill={C.raised} stroke={C.rule} lineWidth={1.2}>
            <Txt text={r.n} x={-(w - 70) / 2 + 20} fill={C.amber} fontFamily={MONO} fontSize={fNum} fontWeight={800} />
            <Txt text={wrapText(r.text, chars(w - 190, fRow))} x={-(w - 70) / 2 + 56} y={0} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={fRow} lineHeight={fRow + 4} width={w - 190} />
            <Rect x={(w - 70) / 2 - 34} width={24} height={24} fill={C.canvas} stroke={C.rule} lineWidth={1.6} />
          </Rect>
        </Node>
      ), 0, y + rowH / 2, w - 70, rowH - 8, "reveal"));
    });
    if (data.stamp) this.add(this.gate("stamp", (
      <Rect x={w / 2 - 180} y={b.bottom - 12} width={200} height={34} layout alignItems="center" fill="#1B1E15" stroke={C.valid} lineWidth={2} rotation={-2}>
        <Txt text={data.stamp} fill={C.valid} fontFamily={MONO} fontSize={14} fontWeight={800} letterSpacing={1.6} />
      </Rect>
    ), w / 2 - 180, b.bottom - 12, 200, 34, "stamp"));
  }
}

// ------------------------------------------------------------------- ActorGraph

export class ActorGraphEl extends StageElement {
  constructor(data: { title?: string; actors: { id: string; label: string; sub?: string; tone?: "mint" | "amber" | "coral" }[]; edges: { from: string; to: string; label?: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "ACTORS", FA.users, C.mint);
    const n = Math.min(4, data.actors.length);
    const spot: Record<string, [number, number]> = {};
    const cx = 0;
    const cy = (b.top + b.bottom) / 2;
    data.actors.slice(0, n).forEach((a, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      spot[a.id] = [cx + Math.cos(ang) * (w * 0.33), cy + Math.sin(ang) * Math.min(120, (b.bottom - b.top) * 0.38)];
    });
    data.edges.forEach((e, i) => {
      const a = spot[e.from];
      const z = spot[e.to];
      if (!a || !z) return;
      this.add(this.gate(`edge.${i}`, (
        <Node>
          <Line points={[a, z]} stroke={e.flag ? C.coral : C.rule} lineWidth={e.flag ? 2 : 1.2} lineDash={e.flag ? [7, 5] : undefined} endArrow arrowSize={8} />
          {e.label ? <Txt text={cut(e.label, 22)} x={(a[0] + z[0]) / 2} y={(a[1] + z[1]) / 2 - 12} fill={e.flag ? C.coral : C.dim} fontFamily={MONO} fontSize={10} /> : null}
        </Node>
      ), (a[0] + z[0]) / 2, (a[1] + z[1]) / 2, 60, 20, "wipe"));
    });
    data.actors.slice(0, n).forEach((a, i) => {
      const [x, y] = spot[a.id];
      const col = a.tone === "coral" ? C.coral : a.tone === "amber" ? C.amber : C.mint;
      this.add(this.gate(`actor.${i}`, (
        <Rect x={x} y={y} width={190} height={54} fill={C.raised} stroke={col} lineWidth={1.6}>
          <Txt text={cut(a.label, 26)} y={-8} fill={C.ink} fontFamily={MONO} fontSize={13} fontWeight={700} />
          {a.sub ? <Txt text={cut(a.sub, 30)} y={12} fill={C.dim} fontFamily={MONO} fontSize={10} /> : null}
        </Rect>
      ), x, y, 190, 54, "snap"));
    });
  }
}
