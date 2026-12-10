// Identity / token family — the material of "who is this?" versus "what may
// this do?": opaque token cards, token journeys, JWT inspectors, claim tables,
// scope matrices, consent sheets, session stores and the authorization gate.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { chars, cut, StageElement, statusColor, wrapText } from "./core";
import { FA } from "./house";

// -------------------------------------------------------------------- TokenCard

export class TokenCardEl extends StageElement {
  constructor(data: { title?: string; token: string; chips?: { k: string; v: string; flag?: boolean }[]; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "ACCESS TOKEN", FA.key, C.amber);
    const small = h < 240;
    const th = small ? 50 : 64;
    this.add(this.gate("token", (
      <Rect x={0} y={b.top + th / 2 + 4} width={w - 40} height={th} fill={C.canvas} stroke={C.amber} lineWidth={2}>
        <Txt text={cut(data.token, chars(w - 80, small ? 19 : 24))} fill={C.amber} fontFamily={MONO} fontSize={small ? 19 : 24} fontWeight={700} />
      </Rect>
    ), 0, b.top + th / 2 + 4, w - 40, th, "stamp"));
    const chips = (data.chips ?? []).slice(0, small ? 2 : 4);
    chips.forEach((c, i) => {
      const y = b.top + th + 22 + i * (small ? 24 : 32);
      this.add(this.gate(`chip.${i}`, (
        <Node>
          <Txt text={c.k} x={b.left} y={y} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={small ? 12 : 14} />
          <Txt text={cut(c.v, chars(w - 200, small ? 13 : 15))} x={b.left + (small ? 96 : 120)} y={y} offsetX={-1} fill={c.flag ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={small ? 13 : 15} fontWeight={c.flag ? 700 : 400} />
        </Node>
      ), 0, y, w - 36, 24, "reveal"));
    });
    if (data.note) this.add(this.gate("note", (
      <Txt text={data.note.toUpperCase()} x={b.left} y={b.bottom - 12} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={18} fontWeight={700} />
    ), 0, b.bottom - 14, w - 40, 24, "reveal"));
    this.reg("string", 0, b.top + 44, w - 40, 70);
  }
}

// ----------------------------------------------------------------- TokenJourney

export class TokenJourneyEl extends StageElement {
  constructor(data: { title?: string; stops: { label: string; sub?: string; tone?: "mint" | "amber" | "coral" }[]; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "TOKEN JOURNEY", FA.paperPlane, C.amber);
    const n = Math.min(5, data.stops.length);
    const step = (w - 60) / Math.max(1, n - 1);
    const y0 = b.top + 62;
    this.add(<Line points={[[-w / 2 + 30, y0], [w / 2 - 30, y0]]} stroke={C.rule} lineWidth={3} />);
    data.stops.slice(0, n).forEach((s, i) => {
      const x = -w / 2 + 30 + step * i;
      const col = s.tone === "coral" ? C.coral : s.tone === "amber" ? C.amber : C.mint;
      this.add(this.gate(`stop.${i}`, (
        <Node>
          <Circle x={x} y={y0} size={9} fill={col} />
          <Line points={[[x, y0], [x, y0 - 16]]} stroke={col} lineWidth={2} />
          <Txt text={wrapText(s.label, chars(step - 8, 13))} x={x} y={y0 + 26} offsetX={0} offsetY={-1} fill={C.ink} fontFamily={MONO} fontSize={13} lineHeight={16} width={step - 8} textAlign="center" />
          {s.sub ? <Txt text={cut(s.sub, chars(step - 8, 11))} x={x} y={y0 + 62} fill={C.dim} fontFamily={MONO} fontSize={11} /> : null}
        </Node>
      ), x, y0 + 34, step, 26, "snap"));
    });
    if (data.note) this.add(<Txt text={data.note} x={b.left} y={b.bottom - 12} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={14} />);
    this.reg("path", 0, y0, w - 40, 40);
  }
}

// ----------------------------------------------------------------- JwtInspector

export class JwtInspectorEl extends StageElement {
  constructor(data: { title?: string; segs: { label: string; text: string; color: string }[]; claims?: { k: string; v: string; flag?: boolean }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "SIGNED ID TOKEN", FA.fileCode, C.mint);
    const innerW = w - 36;
    let y = b.top + 20;
    data.segs.slice(0, 3).forEach((s, i) => {
      this.add(this.gate(`seg.${i}`, (
        <Rect y={y} width={innerW} height={44} fill={C.canvas} stroke={s.color} lineWidth={1.6}>
          <Txt text={s.label} x={-innerW / 2 + 10} offsetX={-1} fill={s.color} fontFamily={MONO} fontSize={12} fontWeight={700} letterSpacing={1.6} />
          <Txt text={cut(s.text, chars(innerW - 110, 14))} x={-innerW / 2 + 110} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={14} />
        </Rect>
      ), 0, y, innerW, 44, i === 0 ? "wipe" : "reveal"));
      y += 50;
    });
    (data.claims ?? []).slice(0, 4).forEach((c, i) => {
      this.add(this.gate(`claim.${i}`, (
        <Node>
          <Txt text={c.k} x={b.left} y={y + i * 26} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} />
          <Txt text={cut(c.v, chars(w - 220, 14))} x={b.left + 130} y={y + i * 26} offsetX={-1} fill={c.flag ? C.coral : C.mintSoft} fontFamily={MONO} fontSize={14} />
        </Node>
      ), 0, y + i * 26, w - 36, 22, "reveal"));
    });
    this.reg("jwt", 0, b.top + 100, innerW, 150);
  }
}

// ------------------------------------------------------------------- ClaimTable

export class ClaimTableEl extends StageElement {
  constructor(data: { title?: string; rows: { claim: string; value: string; trust: "ok" | "bad" | "warn" }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "CLAIMS", FA.listCheck, C.mint);
    const n = Math.min(5, data.rows.length);
    const rowH = Math.min(48, (b.bottom - b.top) / Math.max(1, n));
    const col = (t: string) => (t === "ok" ? C.valid : t === "bad" ? C.coral : C.amber);
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Txt text={cut(r.claim, chars(160, 17))} x={b.left} y={y + 9} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={17} fontWeight={700} />
          <Txt text={cut(r.value, chars(w - 300, 14))} x={b.left + 170} y={y + 9} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={14} />
          <Txt text={r.trust === "ok" ? "verified" : r.trust === "bad" ? "unverified" : "mutable"} x={w / 2 - 18} y={y + 9} offsetX={1} fill={col(r.trust)} fontFamily={MONO} fontSize={13} fontWeight={700} />
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.8} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, "reveal"));
    });
    this.reg("claims", 0, (b.top + b.bottom) / 2, w - 30, b.bottom - b.top);
  }
}

// ------------------------------------------------------------------ ScopeMatrix

export class ScopeMatrixEl extends StageElement {
  constructor(data: { title?: string; cols: string[]; rows: { scope: string; cells: string[] }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "SCOPES", FA.filter, C.mint);
    const cols = data.cols.slice(0, 3);
    const gridW = w - 200;
    const colW = gridW / Math.max(1, cols.length);
    const x0 = b.left + 160;
    cols.forEach((c, i) => {
      this.add(<Txt text={cut(c, 18)} x={x0 + colW * i + colW / 2} y={b.top + 4} fill={C.dim} fontFamily={MONO} fontSize={12} textAlign="center" width={colW} />);
    });
    const rowH = Math.min(52, (b.bottom - b.top - 24) / Math.max(1, data.rows.length));
    data.rows.slice(0, 4).forEach((r, ri) => {
      const y = b.top + 26 + ri * rowH;
      this.add(this.gate(`scope.${ri}`, (
        <Node>
          <Txt text={cut(r.scope, chars(150, 13))} x={b.left} y={y + 10} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} />
          {r.cells.slice(0, 3).map((cell, ci) => (
            <Rect x={x0 + colW * ci + colW / 2} y={y + 10} width={colW - 8} height={26} layout alignItems="center" fill={C.canvas} stroke={statusColor(cell)} lineWidth={1.2}>
              <Txt text={cell} fill={statusColor(cell)} fontFamily={MONO} fontSize={12} fontWeight={700} />
            </Rect>
          ))}
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, "sweep"));
    });
  }
}

// ----------------------------------------------------------------- ConsentSheet

export class ConsentSheetEl extends StageElement {
  constructor(data: { app: string; scopes: string[]; note?: string }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome("CONSENT", FA.userShield, C.mint);
    this.add(<Txt text={cut(data.app, chars(w - 60, 19))} x={b.left} y={b.top + 12} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={700} />);
    data.scopes.slice(0, 4).forEach((s, i) => {
      const y = b.top + 52 + i * 40;
      this.add(this.gate(`scope.${i}`, (
        <Node>
          <Rect x={b.left + 10} y={y} width={22} height={22} fill={C.valid} stroke={C.valid} lineWidth={1.4}>
            <Txt text={FA.check} fill={C.canvas} fontFamily={MONO} fontSize={13} fontWeight={800} />
          </Rect>
          <Txt text={cut(s, chars(w - 100, 15))} x={b.left + 44} y={y} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={15} />
        </Node>
      ), 0, y + 10, w - 40, 26, "snap"));
    });
    this.add(this.gate("allow", (
      <Rect x={0} y={b.bottom - 26} width={200} height={38} layout alignItems="center" fill={C.mint} stroke={C.mint}>
        <Txt text="Allow access" fill={C.canvas} fontFamily={MONO} fontSize={16} fontWeight={800} />
      </Rect>
    ), 0, b.bottom - 26, 200, 40, "stamp"));
    if (data.note) this.add(<Txt text={data.note} x={b.left} y={b.bottom - 60} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} />);
  }
}

// ------------------------------------------------------------------ SessionTable

export class SessionTableEl extends StageElement {
  constructor(data: { title?: string; rows: { sid: string; user: string; note?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "SERVER SESSIONS", FA.database, C.mint);
    const n = Math.min(5, data.rows.length);
    const rowH = Math.min(46, (b.bottom - b.top) / Math.max(1, n));
    data.rows.slice(0, n).forEach((r, i) => {
      const y = b.top + i * rowH;
      this.add(this.gate(`row.${i}`, (
        <Node>
          <Txt text={r.sid} x={b.left} y={y + 8} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={14} />
          <Txt text={cut(r.user, chars(w - 260, 15))} x={b.left + 150} y={y + 8} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={700} />
          {r.note ? <Txt text={cut(r.note, chars(w - 260, 12))} x={w / 2 - 18} y={y + 8} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={12} /> : null}
          <Line points={[[b.left, y + rowH - 2], [w / 2 - 16, y + rowH - 2]]} stroke={C.rule} lineWidth={0.8} />
        </Node>
      ), 0, y + rowH / 2, w - 30, rowH - 2, "reveal"));
    });
  }
}

// ---------------------------------------------------------------- GateSimulator

export class GateSimulatorEl extends StageElement {
  constructor(data: { title?: string; gate: string; lanes: { name: string; detail: string; verdict: "ALLOW" | "DENY"; note?: string }[] }, w: number, h: number, pre: string[]) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "AUTH GATE", FA.shieldHalved, C.mint);
    const gateW = 150;
    const gx = -w / 2 + 30 + gateW / 2;
    this.add(
      <Rect x={gx} y={(b.top + b.bottom) / 2} width={gateW} height={b.bottom - b.top - 8} fill={C.raised} stroke={C.mint} lineWidth={2}>
        <Txt text={wrapText(data.gate, 12)} fill={C.mint} fontFamily={MONO} fontSize={14} fontWeight={700} width={gateW - 20} lineHeight={18} />
      </Rect>,
    );
    const n = Math.min(3, data.lanes.length);
    const rowH = (b.bottom - b.top) / Math.max(1, n);
    data.lanes.slice(0, n).forEach((l, i) => {
      const y = b.top + rowH * i + rowH / 2;
      const allow = l.verdict === "ALLOW";
      const x0 = gx + gateW / 2 + 24;
      const laneW = w / 2 - 26 - x0;
      this.add(this.gate(`lane.${i}`, (
        <Node>
          <Line points={[[gx + gateW / 2, y], [x0 + laneW - 90, y]]} stroke={allow ? C.valid : C.coral} lineWidth={2} lineDash={allow ? undefined : [9, 7]} endArrow arrowSize={10} />
          <Txt text={l.name} x={x0} y={y - 20} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={700} />
          <Txt text={cut(l.detail, chars(laneW - 100, 12))} x={x0} y={y + 2} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={12} />
          <Rect x={x0 + laneW - 46} y={y} width={92} height={28} layout alignItems="center" fill={C.panel} stroke={allow ? C.valid : C.coral} lineWidth={1.6}>
            <Txt text={l.verdict} fill={allow ? C.valid : C.coral} fontFamily={MONO} fontSize={13} fontWeight={800} />
          </Rect>
        </Node>
      ), x0, y, laneW, 60, allow ? "snap" : "stamp"));
    });
    this.reg("gate", gx, (b.top + b.bottom) / 2, gateW, b.bottom - b.top - 8);
  }
}
