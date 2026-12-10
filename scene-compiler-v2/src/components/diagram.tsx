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
    // A6: the Dance is a LOOP, never a one-way conveyor. The provider box holds
    // Consent INSIDE it, and the access token RETURNS to the client app along a
    // labelled arrow before the client uses it. Numbering is stable 1..6 in
    // every block that reuses the band.
    const horizontal = w > 1100;
    const col = (i: number) => (i === (data.highlight ?? -1) ? C.highlight : C.mint);
    if (horizontal) {
      const cy = b.top + (b.bottom - b.top) * 0.30;
      const x1 = -w / 2 + 62;
      const x2 = -w / 2 + 300;
      const x5 = w / 2 - 300;
      const boxW = Math.min(300, w * 0.22);
      const boxH = b.bottom - b.top - 34;
      const by = b.top + 6;
      // the return path runs BELOW the provider box, never across it
      const retY = b.bottom - 24;
      // node 1 — user
      this.gateNode(0, nodes[0], x1, cy, 176, col(0), "1");
      // node 2 — client app
      this.gateNode(1, nodes[1], x2, cy, 208, col(1), "2");
      // node 3 — provider BOX with consent INSIDE (node 4)
      const boxX = 0;
      this.add(<Rect x={boxX} y={by + boxH / 2} width={boxW} height={boxH} fill={C.canvas} stroke={col(2)} lineWidth={2} />);
      this.add(<Txt text="3  OAuth provider" x={boxX} y={by + 20} fill={col(2)} fontFamily={MONO} fontSize={16} fontWeight={800} />);
      this.add(<Txt text="keeps your password" x={boxX} y={by + 44} fill={C.dim} fontFamily={MONO} fontSize={13} />);
      this.reg("node.2", boxX, by + boxH / 2, boxW, boxH);
      // node 4 — consent, inside the provider box
      this.add(this.gate("node.3", (
        <Node>
          <Rect x={boxX} y={by + boxH - 46} width={boxW - 40} height={44} fill={C.raised} stroke={col(3)} lineWidth={2}>
            <Txt text={`4  ${nodes[3] ?? "Consent"}`} y={-6} fill={C.ink} fontFamily={MONO} fontSize={17} fontWeight={700} />
            <Txt text="“read your contacts”" y={12} fill={C.dim} fontFamily={MONO} fontSize={12} />
          </Rect>
        </Node>
      ), boxX, by + boxH - 46, boxW - 40, 44, "reveal"));
      // node 5 — token
      this.gateNode(4, nodes[4] ?? "Token", x5, cy, 208, col(4), "5");
      // node 6 — client uses token, below the client app
      const cy6 = retY;
      this.gateNode(5, nodes[5] ?? "Client uses token", x2, cy6, 236, col(5), "6");
      // hand-off arrows
      this.add(<Line points={[[x1 + 88, cy], [x2 - 104, cy]]} stroke={C.mint} lineWidth={2.2} endArrow arrowSize={12} />);
      this.add(<Line points={[[x2 + 104, cy], [boxX - boxW / 2, cy]]} stroke={C.mint} lineWidth={2.2} endArrow arrowSize={12} />);
      this.add(<Line points={[[boxX + boxW / 2, cy], [x5 - 104, cy]]} stroke={C.mint} lineWidth={2.2} endArrow arrowSize={12} />);
      // the RETURN: token travels back to the client app, arrow labelled
      this.add(<Line points={[[x5, cy + 34], [x5, retY], [x2 + 130, retY]]} stroke={C.highlight} lineWidth={2.4} lineDash={[9, 7]} endArrow arrowSize={12} />);
      this.add(<Txt text={"access token returns to the client app"} x={(boxX + boxW / 2 + x5) / 2} y={retY - 16} fill={C.highlight} fontFamily={MONO} fontSize={13} fontWeight={700} />);
      (data.flaws ?? []).slice(0, 2).forEach((f, i) => {
        const fx = f.at === 2 ? boxX : f.at >= 4 ? x5 : x2;
        this.add(this.gate(`flaw.${i}`, (
          <Node>
            <Line points={[[fx, cy + 36], [fx, b.bottom - 30]]} stroke={C.coral} lineWidth={1.6} lineDash={[6, 5]} />
            <Rect x={fx} y={b.bottom - 18} width={Math.min(320, f.label.length * 7.6 + 24)} height={26} layout alignItems="center" fill="#22160F" stroke={C.coral} lineWidth={1.2}>
              <Txt text={cut(f.label, 42)} fill={C.coral} fontFamily={MONO} fontSize={12} fontWeight={700} />
            </Rect>
          </Node>
        ), fx, b.bottom - 18, 320, 28, "stamp"));
      });
      this.reg("band", 0, cy, w - 60, 120);
      return;
    }
    const n = nodes.length;
    const rowH = (b.bottom - b.top) / Math.max(1, n);
    const x0 = -w / 2 + 46;
    const rx = -w / 2 + 84;
    const rw = w - 100;
    this.add(<Line points={[[x0, b.top + 8], [x0, b.bottom - 4]]} stroke={C.rule} lineWidth={2} />);
    nodes.forEach((nl, i) => {
      const y = b.top + i * rowH + rowH / 2;
      this.add(this.gate(`node.${i}`, (
        <Node>
          <Circle x={x0} y={y} size={11} fill={col(i)} />
          <Txt text={`${i + 1}`} x={x0} y={y} fill={C.canvas} fontFamily={MONO} fontSize={10} fontWeight={800} />
          <Rect x={rx + rw / 2} y={y} width={rw} height={Math.min(46, Math.max(18, rowH - 6))} fill={C.raised} stroke={col(i)} lineWidth={1.4}>
            <Txt text={cut(nl, chars(rw - 24, 13))} x={-rw / 2 + 12} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={13} />
          </Rect>
        </Node>
      ), rx + rw / 2, y, rw, Math.min(46, Math.max(18, rowH - 6)), "reveal"));
    });
  }

  private gateNode(i: number, label: string, x: number, y: number, nw: number, color: string, num: string) {
    this.add(this.gate(`node.${i}`, (
      <Rect x={x} y={y} width={nw} height={64} fill={C.raised} stroke={color} lineWidth={2}>
        <Txt text={num} x={-nw / 2 + 10} y={-18} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
        <Txt text={wrapText(label, Math.floor((nw - 34) / 8.6))} x={-nw / 2 + 26} y={-12} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={15} lineHeight={19} width={nw - 34} />
      </Rect>
    ), x, y, nw, 64, "reveal"));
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
              x, b.top + paneH / 2 + ly + 9, paneW - 20, 24, "reveal",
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
  constructor(data: { master: { label: string; sub: string }; valet: { label: string; sub: string }; scopes: { name: string; allowed: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("THE VALET KEY", FA.key, C.valet);
    const cy = b.top + (b.bottom - b.top) * 0.34;
    // A5: metaphors must be DRAWN. Two key silhouettes, then the mapping arrows
    // master -> password / valet -> access token, then the scope chips.
    const key = (x: number, y: number, bow: number, shaft: number, teeth: number, color: string, opts: { label: string; sub: string }) => (
      <Node>
        <Circle x={x - shaft / 2 - bow} y={y} size={bow} stroke={color} lineWidth={7} fill={C.canvas} />
        <Circle x={x - shaft / 2 - bow} y={y} size={Math.max(4, bow - 16)} fill={color} />
        <Rect x={x} y={y} width={shaft} height={10} fill={color} />
        {[...Array(teeth)].map((_, i) => (
          <Rect x={x + shaft / 2 - 14 - i * 26} y={y + 14} width={12} height={18} fill={color} />
        ))}
        <Txt text={opts.label} x={x} y={y + 62} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={800} />
        <Txt text={opts.sub} x={x} y={y + 86} fill={color} fontFamily={MONO} fontSize={16} />
      </Node>
    );
    this.add(this.gate("master", (
      key(-w * 0.30, cy, 30, 128, 3, C.muted, { label: data.master.label, sub: data.master.sub })
    ), -w * 0.30, cy, w * 0.34, 140, "reveal"));
    this.add(this.gate("valet", (
      key(w * 0.30, cy, 22, 96, 1, C.valet, { label: data.valet.label, sub: data.valet.sub })
    ), w * 0.30, cy, w * 0.34, 140, "slide"));
    // mapping arrows: the metaphor's meaning, drawn
    const chipY = cy + 54;
    this.add(this.gate("mapMaster", (
      <Node>
        <Line points={[[-w * 0.30, cy + 36], [-w * 0.30, chipY - 8]]} stroke={C.muted} lineWidth={2} endArrow arrowSize={10} />
        <Rect x={-w * 0.30} y={chipY + 10} width={210} height={32} layout alignItems="center" fill={C.raised} stroke={C.muted} lineWidth={1.6}>
          <Txt text="→ PASSWORD" fill={C.muted} fontFamily={MONO} fontSize={18} fontWeight={700} />
        </Rect>
      </Node>
    ), -w * 0.30, chipY + 10, 214, 34, "stamp"));
    this.add(this.gate("mapValet", (
      <Node>
        <Line points={[[w * 0.30, cy + 36], [w * 0.30, chipY - 8]]} stroke={C.valet} lineWidth={2} endArrow arrowSize={10} />
        <Rect x={w * 0.30} y={chipY + 10} width={250} height={32} layout alignItems="center" fill={C.raised} stroke={C.valet} lineWidth={1.6}>
          <Txt text="→ ACCESS TOKEN" fill={C.valet} fontFamily={MONO} fontSize={18} fontWeight={700} />
        </Rect>
      </Node>
    ), w * 0.30, chipY + 10, 254, 34, "stamp"));
    // scope chips: what the valet key opens (glovebox/trunk)
    const chips = data.scopes.slice(0, 3);
    const scopesY = b.bottom - 34;
    const cw = (w - 60) / Math.max(1, chips.length);
    chips.forEach((s, i) => {
      const x = -w / 2 + 30 + cw * i + cw / 2;
      const col = s.allowed ? C.valid : C.coral;
      this.add(this.gate(`scope.${i}`, (
        <Rect x={x} y={scopesY} width={cw - 12} height={40} layout alignItems="center" fill={s.allowed ? "#12211A" : "#22160F"} stroke={col} lineWidth={1.8}>
          <Txt text={`${s.allowed ? FA.check : FA.ban}  ${s.name.toUpperCase()}`} fill={col} fontFamily={MONO} fontSize={19} fontWeight={700} />
        </Rect>
      ), x, scopesY, cw - 12, 40, "snap"));
    });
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
        <Txt text={wrapText(data.banner.toUpperCase(), chars(w - 80, 19))} fill={C.coral} fontFamily={MONO} fontSize={19} lineHeight={22} width={w - 80} fontWeight={700} />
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
        <Txt text={title} x={-paneW / 2 + 10} y={-ph / 2 + 12} offsetX={-1} fill={color} fontFamily={MONO} fontSize={14} fontWeight={800} letterSpacing={1.4} />
        {lines.slice(0, Math.max(2, Math.floor((ph - 36) / 22))).map((ln, i) => {
          const ly = -ph / 2 + 36 + i * 22;
          return this.gate(
            `${px}.${i}`,
            <Txt text={cut(ln, chars(paneW - 20, 14))} x={-paneW / 2 + 10} y={ly} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={14} />,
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
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + 56 + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Rect x={0} y={y + rowH / 2} width={w - 70} height={rowH - 12} fill={C.raised} stroke={C.rule} lineWidth={1.2}>
            <Txt text={r.n} x={-(w - 70) / 2 + 20} fill={C.amber} fontFamily={MONO} fontSize={22} fontWeight={800} />
            <Txt text={wrapText(r.text, chars(w - 190, 15))} x={-(w - 70) / 2 + 56} y={0} offsetX={-1} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={15} lineHeight={20} width={w - 190} />
            <Rect x={(w - 70) / 2 - 40} width={30} height={30} fill={C.canvas} stroke={C.rule} lineWidth={1.6} />
          </Rect>
        </Node>
      ), 0, y + rowH / 2, w - 70, rowH - 12, "reveal"));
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
