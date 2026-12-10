// Race-condition domain stages.
//
// The centrepiece is the Dual-Lane State Box (the script's recurring diagram):
// Request A | Request B lanes feeding one Shared State Box
// [1. Read State] -> [Interleaving Gap] -> [2. Write State], with the
// sub-state in the gap and the atomic collapse that seals it.
// Everything else is the material the script's VISUAL lines name: the storefront
// cart, Burp Repeater tab groups, jittered packets vs one TCP packet, exchange
// ledgers, handler sub-states, SQL traces, the session-lock turnstile and the
// airport kiosks that print two passes for one seat.
import { Circle, Line, Node, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { chars, cut, StageElement, statusColor } from "./core";
import { FA, wrapText } from "./house";

const mono = (t: string, x: number, y: number, size = 14, color: string = C.mintSoft, w = 0) => (
  <Txt
    text={t}
    x={x}
    y={y}
    offsetX={-1}
    offsetY={-1}
    fill={color}
    fontFamily={MONO}
    fontSize={size}
    lineHeight={size + 5}
    width={w || undefined}
  />
);

// ------------------------------------------------------------- DualLaneStateBox

export class DualLaneEl extends StageElement {
  constructor(
    data: {
      title?: string;
      laneA: { label: string; sub: string };
      laneB: { label: string; sub: string };
      read: { label: string; sub?: string };
      gap: { label: string; sub?: string };
      write: { label: string; sub?: string };
      sub?: string;
      atom?: string;
      note?: string;
    },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "THE DUAL-LANE STATE BOX", FA.arrowsRotate, C.mint);
    const laneW = 262;
    const laneX = -w / 2 + laneW / 2 + 18;
    const boxX0 = -w / 2 + laneW + 46;
    const boxW = w - laneW - 70;
    const boxX = boxX0 + boxW / 2;
    const boxH = b.bottom - b.top - 6;
    const cy = b.top + boxH / 2;
    const colW = (boxW - 34) / 3;
    const col = (i: number) => boxX0 + 17 + colW / 2 + i * colW;
    const rowA = cy - 78;
    const rowB = cy + 78;

    const lane = (x: number, y: number, d: { label: string; sub: string }, col0: string) => (
      <Rect x={x} y={y} width={laneW} height={126} fill={C.raised} stroke={col0} lineWidth={2}>
        <Txt text={d.label} y={-24} fill={C.ink} fontFamily={MONO} fontSize={19} fontWeight={800} />
        <Txt text={cut(d.sub, chars(laneW - 30, 13))} y={10} fill={col0} fontFamily={MONO} fontSize={13} />
        <Rect x={laneW / 2 + 12} y={0} width={12} height={126} fill={col0} opacity={0.5} />
      </Rect>
    );
    this.add(this.gate("laneA", lane(laneX, rowA, data.laneA, C.mint), laneX, rowA, laneW, 128, "reveal"));
    this.add(this.gate("laneB", lane(laneX, rowB, data.laneB, C.amber), laneX, rowB, laneW, 128, "slide"));

    this.add(
      <Rect x={boxX} y={cy} width={boxW} height={boxH} fill={C.panel} stroke={C.rule} lineWidth={2}>
        {mono("SHARED STATE BOX", boxX0 + 14, b.top + 10, 12, C.dim)}
      </Rect>,
    );

    const colCard = (i: number, d: { label: string; sub?: string }, color: string) => (
      <Rect x={col(i)} y={cy + 10} width={colW} height={boxH - 74} fill={C.canvas} stroke={color} lineWidth={2}>
        <Txt text={d.label} y={-((boxH - 74) / 2) + 34} fill={color} fontFamily={MONO} fontSize={16} fontWeight={800} />
        {d.sub ? (
          <Txt
            text={wrapText(d.sub, chars(colW - 24, 13))}
            y={-((boxH - 74) / 2) + 84}
            offsetY={-1}
            fill={C.mintSoft}
            fontFamily={MONO}
            fontSize={13}
            lineHeight={18}
            width={colW - 24}
          />
        ) : null}
      </Rect>
    );
    this.add(this.gate("read", colCard(0, data.read, C.mint), col(0), cy + 10, colW, boxH - 74, "reveal"));
    this.add(this.gate("gap", colCard(1, data.gap, C.amber), col(1), cy + 10, colW, boxH - 74, "reveal"));
    this.add(this.gate("write", colCard(2, data.write, C.mint), col(2), cy + 10, colW, boxH - 74, "reveal"));

    this.add(
      this.gate(
        "overlap",
        <Rect x={col(1)} y={cy - (boxH - 74) / 2 + 22} width={colW - 16} height={10} fill={C.coral} />,
        col(1),
        cy - (boxH - 74) / 2 + 22,
        colW - 16,
        12,
        "pulse",
      ),
    );
    if (data.sub) {
      this.add(
        this.gate(
          "sub",
          <Rect x={col(1)} y={cy + (boxH - 74) / 2 - 36} width={colW - 8} height={54} fill="#22160F" stroke={C.coral} lineWidth={1.8}>
            <Txt text={cut(data.sub, chars(colW - 22, 12))} x={-(colW - 8) / 2 + 10} offsetX={-1} offsetY={-1} fill={C.coral} fontFamily={MONO} fontSize={12} width={colW - 26} lineHeight={16} />
          </Rect>,
          col(1),
          cy + (boxH - 74) / 2 - 36,
          colW - 8,
          54,
          "stamp",
        ),
      );
    }
    if (data.atom) {
      this.add(
        this.gate(
          "atom",
          <Rect x={boxX} y={cy + 10} width={boxW - 12} height={boxH - 74} fill="rgba(0,0,0,0)" stroke={C.valid} lineWidth={5} lineDash={[14, 8]}>
            <Rect x={0} y={-(boxH - 74) / 2 + 26} width={360} height={34} layout alignItems="center" fill="#12211A" stroke={C.valid} lineWidth={2}>
              <Txt text={data.atom} fill={C.valid} fontFamily={MONO} fontSize={14} fontWeight={800} letterSpacing={1.2} />
            </Rect>
          </Rect>,
          boxX,
          cy + 10,
          boxW,
          boxH - 74,
          "stamp",
        ),
      );
    }
    if (data.note) {
      this.add(
        this.gate(
          "note",
          <Rect x={boxX} y={b.bottom - 22} width={boxW - 12} height={34} layout alignItems="center" fill="#22160F" stroke={C.coral} lineWidth={1.6}>
            <Txt text={cut(data.note, chars(boxW - 40, 14))} fill={C.coral} fontFamily={MONO} fontSize={14} fontWeight={700} />
          </Rect>,
          boxX,
          b.bottom - 22,
          boxW - 12,
          34,
          "wipe",
        ),
      );
    }
    this.reg("box", boxX, cy, boxW, boxH);
  }
}

// --------------------------------------------------------------------- CartStore

export class CartStoreEl extends StageElement {
  constructor(
    data: {
      store: string;
      credit: string;
      item: string;
      price: string;
      coupon: string;
      seq: { req: string; status: string };
      tabs: string[];
      totals: string[];
      order?: string;
    },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome(data.store.toUpperCase(), FA.house, C.mint, "STORE CREDIT");
    const leftW = w * 0.52;
    const lx = -w / 2 + 20;
    this.add(this.gate("credit", (
      <Rect x={lx + leftW / 2} y={b.top + 30} width={leftW - 10} height={48} fill={C.raised} stroke={C.amber} lineWidth={1.8}>
        <Txt text={`CREDIT  ${data.credit}`} fill={C.amber} fontFamily={MONO} fontSize={20} fontWeight={800} />
      </Rect>
    ), lx + leftW / 2, b.top + 30, leftW - 10, 48, "reveal"));
    this.add(this.gate("item", (
      <Rect x={lx + leftW / 2} y={b.top + 104} width={leftW - 10} height={86} fill={C.canvas} stroke={C.rule} lineWidth={1.6}>
        <Txt text={cut(data.item, chars(leftW - 30, 15))} x={-(leftW - 10) / 2 + 14} y={-26} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={700} />
        <Txt text={data.price} x={(leftW - 10) / 2 - 14} y={16} offsetX={1} fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={800} />
      </Rect>
    ), lx + leftW / 2, b.top + 104, leftW - 10, 86, "reveal"));
    this.add(this.gate("coupon", (
      <Rect x={lx + leftW / 2} y={b.top + 186} width={leftW - 10} height={46} fill={C.raised} stroke={C.mint} lineWidth={1.6}>
        <Txt text={`PROMO CODE  ${data.coupon}`} fill={C.mint} fontFamily={MONO} fontSize={17} fontWeight={800} />
      </Rect>
    ), lx + leftW / 2, b.top + 186, leftW - 10, 46, "wipe"));
    this.add(this.gate("seq", (
      <Rect x={lx + leftW / 2} y={b.top + 258} width={leftW - 10} height={62} fill="#22160F" stroke={C.coral} lineWidth={1.6}>
        <Txt text={cut(data.seq.req, chars(leftW - 30, 13))} x={-(leftW - 10) / 2 + 12} y={-12} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={13} />
        <Txt text={data.seq.status} x={-(leftW - 10) / 2 + 12} y={12} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={800} />
      </Rect>
    ), lx + leftW / 2, b.top + 258, leftW - 10, 62, "stamp"));

    // total column
    const rx = w / 2 - (w - leftW) / 2 - 6;
    const rw = w - leftW - 26;
    this.add(this.gate("total", (
      <Rect x={rx} y={b.top + 78} width={rw} height={112} fill={C.canvas} stroke={C.rule} lineWidth={1.8}>
        <Txt text="ORDER TOTAL" y={-30} fill={C.dim} fontFamily={MONO} fontSize={13} letterSpacing={1.6} />
        <Txt text={data.price} y={10} fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={800} />
      </Rect>
    ), rx, b.top + 78, rw, 112, "count"));

    const n = Math.min(12, data.tabs.length);
    const tw = (rw - (n - 1) * 6) / n;
    this.add(this.gate("tabs", (
      <Node>
        <Txt text="20x POST /cart/coupon  ·  SEND GROUP IN PARALLEL" x={rx - rw / 2} y={b.top + 152} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={13} fontWeight={700} letterSpacing={0.6} />
        {data.tabs.slice(0, n).map((t, i) => (
          <Rect x={rx - rw / 2 + tw / 2 + i * (tw + 6)} y={b.top + 186} width={tw} height={40} fill={C.raised} stroke={statusColor(t)} lineWidth={1.4}>
            <Txt text={t} fill={statusColor(t)} fontFamily={MONO} fontSize={12} fontWeight={700} />
          </Rect>
        ))}
      </Node>
    ), rx, b.top + 170, rw, 62, "pulse"));

    this.add(this.gate("drop", (
      <Node>
        {data.totals.slice(0, 4).map((t, i) => (
          <Rect x={rx - rw / 2 + (rw / 4) * (i + 0.5)} y={b.bottom - 74} width={rw / 4 - 10} height={52} fill={C.canvas} stroke={i === data.totals.length - 1 ? C.valid : C.rule} lineWidth={1.6}>
            <Txt text={t} fill={i === Math.min(3, data.totals.length - 1) ? C.valid : C.mintSoft} fontFamily={MONO} fontSize={15} fontWeight={700} />
          </Rect>
        ))}
      </Node>
    ), rx, b.bottom - 74, rw, 52, "stamp"));
    if (data.order) {
      this.add(this.gate("order", (
        <Rect x={rx} y={b.bottom - 18} width={rw} height={40} layout alignItems="center" fill="#12211A" stroke={C.valid} lineWidth={2.4}>
          <Txt text={data.order} fill={C.valid} fontFamily={MONO} fontSize={18} fontWeight={800} letterSpacing={1.4} />
        </Rect>
      ), rx, b.bottom - 18, rw, 40, "snap"));
    }
  }
}

// ------------------------------------------------------------------ RepeaterTabs

export class RepeaterTabsEl extends StageElement {
  constructor(
    data: { url: string; tabs: { name: string; body: string; status: string }[]; button?: string; note?: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome("BURP REPEATER · TAB GROUP", FA.arrowsRotate, C.amber);
    this.add(this.gate("url", (
      <Rect x={0} y={b.top + 24} width={w - 40} height={40} fill={C.canvas} stroke={C.rule} lineWidth={1.4}>
        <Txt text={cut(data.url, chars(w - 80, 15))} x={-(w - 40) / 2 + 12} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={15} />
      </Rect>
    ), 0, b.top + 24, w - 40, 40, "wipe"));
    const n = Math.min(6, data.tabs.length);
    const cw = (w - 44) / n;
    data.tabs.slice(0, n).forEach((t, i) => {
      const x = -w / 2 + 22 + cw * i + cw / 2;
      this.add(this.gate(`tab.${i}`, (
        <Rect x={x} y={b.top + 116} width={cw - 12} height={92} fill={C.raised} stroke={i === 0 ? C.highlight : C.rule} lineWidth={i === 0 ? 2.2 : 1.4}>
          <Txt text={t.name} y={-24} fill={C.ink} fontFamily={MONO} fontSize={13} fontWeight={700} />
          <Txt text={cut(t.body, chars(cw - 30, 10))} y={2} fill={C.muted} fontFamily={MONO} fontSize={10} />
          <Txt text={t.status} y={28} fill={statusColor(t.status)} fontFamily={MONO} fontSize={13} fontWeight={800} />
        </Rect>
      ), x, b.top + 116, cw - 12, 92, "reveal"));
    });
    this.add(this.gate("send", (
      <Rect x={0} y={b.top + 196} width={Math.min(760, w - 60)} height={44} layout alignItems="center" fill="#1B1E15" stroke={C.mint} lineWidth={2.4}>
        <Txt text={data.button ?? "Send group in parallel"} fill={C.mint} fontFamily={MONO} fontSize={17} fontWeight={800} />
      </Rect>
    ), 0, b.top + 196, Math.min(760, w - 60), 44, "snap"));
    if (data.note) {
      this.add(this.gate("note", (
        <Txt text={wrapText(data.note, chars(w - 60, 15))} x={0} y={b.bottom - 44} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={15} lineHeight={21} width={w - 60} />
      ), 0, b.bottom - 44, w - 60, 54, "wipe"));
    }
  }
}

// -------------------------------------------------------------------- PacketRace

export class PacketRaceEl extends StageElement {
  constructor(
    data: { jitter: string; packets: string[]; window: string; streams: string[]; packet: string; spread: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome("BEATING NETWORK JITTER", FA.towerBroadcast, C.coral);
    const paneW = (w - 50) / 2;
    const paneH = b.bottom - b.top - 8;
    const L = -paneW / 2 - 6;
    const R = paneW / 2 + 6;
    this.add(
      <Rect x={L} y={b.top + paneH / 2} width={paneW} height={paneH} fill={C.canvas} stroke={C.coral} lineWidth={1.8}>
        <Txt text="STANDARD PARALLEL REQUESTS" x={-paneW / 2 + 12} y={-paneH / 2 + 12} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={14} fontWeight={800} letterSpacing={1.2} />
      </Rect>,
    );
    this.add(
      <Rect x={R} y={b.top + paneH / 2} width={paneW} height={paneH} fill={C.canvas} stroke={C.mint} lineWidth={1.8}>
        <Txt text="SINGLE-PACKET ATTACK · HTTP/2" x={-paneW / 2 + 12} y={-paneH / 2 + 12} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={14} fontWeight={800} letterSpacing={1.2} />
      </Rect>,
    );
    // left: jittered packets on a timeline
    const ty = b.top + paneH * 0.52;
    this.add(<Line points={[[L - paneW / 2 + 30, ty], [L + paneW / 2 - 30, ty]]} stroke={C.rule} lineWidth={2} />);
    const n = Math.min(8, data.packets.length);
    data.packets.slice(0, n).forEach((p, i) => {
      const jitter = [0.06, 0.22, 0.12, 0.34, 0.48, 0.28, 0.6, 0.42][i] ?? 0.2;
      const x = L - paneW / 2 + 40 + (paneW - 90) * jitter;
      const y = ty + (i % 2 ? -34 : 34);
      this.add(this.gate(`pkt.${i}`, (
        <Node>
          <Rect x={x} y={y} width={62} height={26} fill={C.raised} stroke={C.coral} lineWidth={1.2}>
            <Txt text={cut(p, 8)} fill={C.coral} fontFamily={MONO} fontSize={11} />
          </Rect>
          <Line points={[[x, y + (i % 2 ? 13 : -13)], [x, ty]]} stroke={C.coral} lineWidth={1} lineDash={[4, 4]} />
        </Node>
      ), x, y, 62, 26, "reveal"));
    });
    this.add(this.gate("window", (
      <Rect x={L + paneW / 2 - 92} y={ty} width={16} height={170} fill={C.amber} opacity={0.85}>
        <Txt text={data.window} rotation={0} y={-96} fill={C.amber} fontFamily={MONO} fontSize={12} fontWeight={800} />
      </Rect>
    ), L + paneW / 2 - 92, ty, 16, 170, "pulse"));
    this.add(this.gate("jitter", (
      <Txt text={data.jitter} x={L} y={b.bottom - 26} fill={C.coral} fontFamily={MONO} fontSize={14} fontWeight={700} />
    ), L, b.bottom - 26, paneW - 20, 24, "wipe"));

    // right: one connection, pre-loaded streams, one packet
    const cy = b.top + paneH * 0.42;
    this.add(this.gate("conn", (
      <Rect x={R} y={cy} width={paneW - 40} height={paneH * 0.42} fill="rgba(0,0,0,0)" stroke={C.mint} lineWidth={2} lineDash={[12, 8]}>
        <Txt text="ONE TLS CONNECTION" x={-(paneW - 40) / 2 + 10} y={-(paneH * 0.42) / 2 + 8} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={12} fontWeight={700} />
      </Rect>
    ), R, cy, paneW - 40, paneH * 0.42, "reveal"));
    const m = Math.min(5, data.streams.length);
    data.streams.slice(0, m).forEach((s, i) => {
      const x = R - (paneW - 80) / 2 + ((paneW - 80) / Math.max(1, m - 1)) * i;
      this.add(this.gate(`stream.${i}`, (
        <Rect x={x} y={cy + 6} width={(paneW - 100) / m} height={54} fill={C.raised} stroke={C.mint} lineWidth={1.4}>
          <Txt text={s} fill={C.mintSoft} fontFamily={MONO} fontSize={11} />
        </Rect>
      ), x, cy + 6, (paneW - 100) / m, 54, "reveal"));
    });
    this.add(this.gate("packet", (
      <Node>
        <Rect x={R} y={cy + paneH * 0.28} width={paneW - 120} height={46} layout alignItems="center" fill="#12211A" stroke={C.valid} lineWidth={2.6}>
          <Txt text={data.packet} fill={C.valid} fontFamily={MONO} fontSize={15} fontWeight={800} />
        </Rect>
        <Line points={[[R, cy + paneH * 0.28 - 23], [R, cy + 34]]} stroke={C.valid} lineWidth={2} endArrow arrowSize={10} />
      </Node>
    ), R, cy + paneH * 0.28, paneW - 120, 46, "snap"));
    this.add(this.gate("spread", (
      <Txt text={data.spread} x={R} y={b.bottom - 26} fill={C.valid} fontFamily={MONO} fontSize={14} fontWeight={700} />
    ), R, b.bottom - 26, paneW - 20, 24, "stamp"));
  }
}

// ------------------------------------------------------------------- LedgerBoard

export class LedgerBoardEl extends StageElement {
  constructor(
    data: { acct: string; rows: { label: string; value: string; tone?: string }[]; meter: { label: string; pct: string }; callout?: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome("EXCHANGE LEDGER", FA.database, C.amber, data.acct);
    const rows = data.rows.slice(0, 5);
    const rowH = Math.min(78, (b.bottom - b.top - 96) / Math.max(1, rows.length));
    rows.forEach((r, i) => {
      const y = b.top + 18 + i * rowH;
      const col = r.tone === "coral" ? C.coral : r.tone === "valid" ? C.valid : C.mintSoft;
      this.add(this.gate(`row.${i}`, (
        <Rect x={0} y={y + rowH / 2} width={w - 60} height={rowH - 12} fill={i % 2 ? C.canvas : C.raised} stroke={C.rule} lineWidth={1.2}>
          <Txt text={cut(r.label, chars((w - 60) * 0.56, 15))} x={-(w - 60) / 2 + 16} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={15} />
          <Txt text={r.value} x={(w - 60) / 2 - 16} offsetX={1} fill={col} fontFamily={MONO} fontSize={16} fontWeight={700} />
        </Rect>
      ), 0, y + rowH / 2, w - 60, rowH - 12, i === rows.length - 1 ? "stamp" : "reveal"));
    });
    const barW = w - 70;
    const y = b.bottom - 52;
    const pct = Math.max(0, Math.min(100, parseFloat(data.meter.pct) || 100));
    this.add(this.gate("meter", (
      <Node>
        <Rect x={-barW / 2} y={y} width={barW} height={26} fill={C.canvas} stroke={C.rule} lineWidth={1.4}>
          <Rect x={-barW / 2 + 2} y={y} width={(barW - 4) * (pct / 100)} height={22} fill={C.amber} />
        </Rect>
        <Txt text={data.meter.label} x={-barW / 2} y={y - 34} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={13} />
        <Txt text={data.meter.pct} x={barW / 2} y={y - 34} offsetX={1} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={800} />
      </Node>
    ), 0, y, barW, 30, "count"));
    if (data.callout) {
      this.add(this.gate("callout", (
        <Rect x={0} y={b.bottom + 26} width={w - 50} height={40} layout alignItems="center" fill="#22160F" stroke={C.coral} lineWidth={1.6}>
          <Txt text={cut(data.callout, chars(w - 80, 14))} fill={C.coral} fontFamily={MONO} fontSize={14} fontWeight={700} />
        </Rect>
      ), 0, b.bottom + 26, w - 50, 40, "wipe"));
    }
  }
}

// --------------------------------------------------------------- SubstateTimeline

export class SubstateTimelineEl extends StageElement {
  constructor(
    data: {
      title?: string;
      steps: { label: string; sub: string; tone?: string }[];
      slot: { name: string; value: string };
      swap?: string;
      mail?: string;
    },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome(data.title ?? "REQUEST HANDLER", FA.code, C.mint);
    const leftW = w * 0.6;
    const n = Math.min(5, data.steps.length);
    const rowH = (b.bottom - b.top - 20) / Math.max(1, n);
    const x0 = -w / 2 + 34;
    this.add(<Line points={[[x0 + 12, b.top + 18], [x0 + 12, b.bottom - 12]]} stroke={C.rule} lineWidth={2} />);
    data.steps.slice(0, n).forEach((s, i) => {
      const y = b.top + 24 + i * rowH + rowH / 2;
      const col = s.tone === "coral" ? C.coral : s.tone === "amber" ? C.amber : C.mint;
      this.add(this.gate(`step.${i}`, (
        <Node>
          <Circle x={x0 + 12} y={y} size={12} fill={col} />
          <Rect x={x0 + 30} y={y} width={leftW - 60} height={rowH - 12} fill={C.raised} stroke={col} lineWidth={col === C.mint ? 1.2 : 2}>
            <Txt text={cut(s.label, chars(leftW - 90, 14))} x={-(leftW - 60) / 2 + 12} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={14} fontWeight={700} />
            <Txt text={cut(s.sub, chars(leftW - 90, 11))} x={-(leftW - 60) / 2 + 12} y={18} offsetX={-1} fill={col} fontFamily={MONO} fontSize={11} />
          </Rect>
        </Node>
      ), x0 + 30 + (leftW - 60) / 2, y, leftW - 60, rowH - 12, i === 1 ? "stamp" : "reveal"));
    });
    const sx = w / 2 - (w - leftW) / 2 - 6;
    const sw = w - leftW - 26;
    this.add(this.gate("slot", (
      <Rect x={sx} y={b.top + 62} width={sw} height={92} fill={C.canvas} stroke={C.amber} lineWidth={2.2}>
        <Txt text={data.slot.name} y={-24} fill={C.dim} fontFamily={MONO} fontSize={12} letterSpacing={1.2} />
        <Txt text={cut(data.slot.value, chars(sw - 24, 14))} y={10} fill={C.amber} fontFamily={MONO} fontSize={14} fontWeight={700} />
      </Rect>
    ), sx, b.top + 62, sw, 92, "reveal"));
    if (data.swap) {
      this.add(this.gate("swap", (
        <Rect x={sx} y={b.top + 168} width={sw} height={72} fill="#22160F" stroke={C.coral} lineWidth={2}>
          <Txt text="OVERWRITTEN MID-FLIGHT" y={-16} fill={C.coral} fontFamily={MONO} fontSize={11} letterSpacing={1.1} />
          <Txt text={cut(data.swap, chars(sw - 24, 13))} y={10} fill={C.coral} fontFamily={MONO} fontSize={13} fontWeight={700} />
        </Rect>
      ), sx, b.top + 168, sw, 72, "stamp"));
    }
    if (data.mail) {
      this.add(this.gate("mail", (
        <Rect x={sx} y={b.bottom - 62} width={sw} height={96} fill="#12211A" stroke={C.valid} lineWidth={1.8}>
          <Txt text={FA.envelope} x={-sw / 2 + 14} y={-22} offsetX={-1} fill={C.valid} fontFamily={MONO} fontSize={16} />
          <Txt text={wrapText(data.mail, chars(sw - 30, 12))} x={-sw / 2 + 12} y={4} offsetX={-1} offsetY={-1} fill={C.valid} fontFamily={MONO} fontSize={12} lineHeight={17} width={sw - 28} />
        </Rect>
      ), sx, b.bottom - 62, sw, 96, "wipe"));
    }
  }
}

// ------------------------------------------------------------------- AtomicBench

export class AtomicBenchEl extends StageElement {
  constructor(
    data: { gap: { label: string; ms: string }; cards: { title: string; code: string[]; tone?: string }[] },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome("CLOSING THE CHECK-TO-WRITE GAP", FA.lock, C.valid);
    this.add(this.gate("gap", (
      <Node>
        <Rect x={0} y={b.top + 34} width={w - 60} height={54} fill="#22160F" stroke={C.coral} lineWidth={1.8}>
          <Txt text={`BEFORE  ${data.gap.label}`} x={-(w - 60) / 2 + 14} offsetX={-1} fill={C.coral} fontFamily={MONO} fontSize={15} fontWeight={700} />
          <Txt text={data.gap.ms} x={(w - 60) / 2 - 14} offsetX={1} fill={C.coral} fontFamily={MONO} fontSize={16} fontWeight={800} />
        </Rect>
      </Node>
    ), 0, b.top + 34, w - 60, 54, "wipe"));
    const n = Math.min(4, data.cards.length);
    const cw = (w - 56) / n;
    data.cards.slice(0, n).forEach((c, i) => {
      const x = -w / 2 + 20 + cw * i + cw / 2;
      const col = c.tone === "coral" ? C.coral : c.tone === "amber" ? C.amber : C.valid;
      this.add(this.gate(`card.${i}`, (
        <Rect x={x} y={b.top + 78 + (b.bottom - b.top - 96) / 2} width={cw - 14} height={b.bottom - b.top - 96} fill={C.canvas} stroke={col} lineWidth={1.8}>
          <Txt text={cut(c.title, chars(cw - 30, 14))} y={-(b.bottom - b.top - 96) / 2 + 18} fill={col} fontFamily={MONO} fontSize={14} fontWeight={800} />
          {c.code.slice(0, Math.floor((b.bottom - b.top - 150) / 19)).map((ln, j) => (
            <Txt
              text={cut(ln, chars(cw - 30, 11))}
              x={-(cw - 14) / 2 + 10}
              y={-(b.bottom - b.top - 96) / 2 + 54 + j * 19}
              offsetX={-1}
              offsetY={-1}
              fill={j === 0 ? C.mintSoft : C.muted}
              fontFamily={MONO}
              fontSize={11}
              lineHeight={15}
            />
          ))}
        </Rect>
      ), x, b.top + 78 + (b.bottom - b.top - 96) / 2, cw - 14, b.bottom - b.top - 96, i === 0 ? "stamp" : "reveal"));
    });
  }
}

// ---------------------------------------------------------------------- Turnstile

export class TurnstileEl extends StageElement {
  constructor(
    data: { single: { label: string; queue: string }; multi: { label: string; sub: string }; lock?: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome("SESSION-LAYER LOCKING", FA.userShield, C.amber);
    const cy = (b.top + b.bottom) / 2 - 8;
    this.add(this.gate("lock", (
      <Rect x={0} y={cy} width={260} height={180} fill={C.raised} stroke={C.amber} lineWidth={2.6}>
        <Txt text={FA.lock} y={-44} fill={C.amber} fontFamily={MONO} fontSize={30} />
        <Txt text="ONE SESSION COOKIE" y={8} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={800} />
        <Txt text={cut(data.lock ?? "PHP serialize()s concurrent requests", chars(240, 11))} y={38} fill={C.muted} fontFamily={MONO} fontSize={11} />
      </Rect>
    ), 0, cy, 260, 180, "stamp"));
    this.add(this.gate("single", (
      <Rect x={-w * 0.3} y={cy + 10} width={250} height={70} fill={C.canvas} stroke={C.coral} lineWidth={1.6}>
        <Txt text={cut(data.single.label, chars(230, 13))} y={-12} fill={C.ink} fontFamily={MONO} fontSize={13} />
        <Txt text={data.single.queue} y={12} fill={C.coral} fontFamily={MONO} fontSize={12} fontWeight={700} />
      </Rect>
    ), -w * 0.3, cy + 10, 250, 70, "reveal"));
    this.add(this.gate("queue", (
      <Node>
        <Line points={[[-w * 0.3 + 130, cy - 40], [-140, cy - 40]]} stroke={C.coral} lineWidth={2} endArrow arrowSize={10} lineDash={[8, 6]} />
        <Txt text="QUEUED" x={-w * 0.3 + 60} y={cy - 66} fill={C.coral} fontFamily={MONO} fontSize={12} fontWeight={800} letterSpacing={1.4} />
      </Node>
    ), -w * 0.3 + 60, cy - 66, 200, 26, "pulse"));
    this.add(this.gate("multi", (
      <Rect x={w * 0.3} y={cy} width={280} height={150} fill="#12211A" stroke={C.valid} lineWidth={2}>
        <Txt text={cut(data.multi.label, chars(260, 14))} y={-32} fill={C.valid} fontFamily={MONO} fontSize={14} fontWeight={800} />
        <Txt text={wrapText(data.multi.sub, chars(260, 11))} y={-2} offsetY={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={11} lineHeight={16} width={260} />
      </Rect>
    ), w * 0.3, cy, 280, 150, "snap"));
  }
}

// ---------------------------------------------------------------------- KioskPair

export class KioskPairEl extends StageElement {
  constructor(
    data: { kioskA: string; kioskB: string; seat: string; passA: string; passB: string; stamp?: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome("TWO KIOSKS · ONE SEAT", FA.laptop, C.mint);
    const cy = b.top + (b.bottom - b.top) * 0.42;
    const kiosk = (x: number, label: string) => (
      <Rect x={x} y={cy} width={220} height={180} fill={C.raised} stroke={C.mint} lineWidth={2}>
        <Txt text={FA.laptop} y={-52} fill={C.mint} fontFamily={MONO} fontSize={26} />
        <Txt text={label} y={-6} fill={C.ink} fontFamily={MONO} fontSize={15} fontWeight={700} />
        <Txt text="CHECK-IN" y={26} fill={C.dim} fontFamily={MONO} fontSize={12} />
      </Rect>
    );
    this.add(this.gate("kioskA", kiosk(-w * 0.35, data.kioskA), -w * 0.35, cy, 220, 180, "reveal"));
    this.add(this.gate("kioskB", kiosk(w * 0.35, data.kioskB), w * 0.35, cy, 220, 180, "slide"));
    this.add(this.gate("seat", (
      <Rect x={0} y={cy - 46} width={260} height={84} fill={C.canvas} stroke={C.amber} lineWidth={2.4}>
        <Txt text="SHARED SEAT MAP" y={-18} fill={C.dim} fontFamily={MONO} fontSize={11} letterSpacing={1.4} />
        <Txt text={data.seat} y={16} fill={C.amber} fontFamily={MONO} fontSize={20} fontWeight={800} />
      </Rect>
    ), 0, cy - 46, 260, 84, "pulse"));
    this.add(this.gate("passA", (
      <Rect x={-w * 0.35} y={cy + 140} width={230} height={62} fill="#12211A" stroke={C.coral} lineWidth={1.8}>
        <Txt text={data.passA} y={-8} fill={C.coral} fontFamily={MONO} fontSize={13} fontWeight={700} />
        <Txt text={data.seat} y={16} fill={C.mintSoft} fontFamily={MONO} fontSize={12} />
      </Rect>
    ), -w * 0.35, cy + 140, 230, 62, "stamp"));
    this.add(this.gate("passB", (
      <Rect x={w * 0.35} y={cy + 140} width={230} height={62} fill="#12211A" stroke={C.coral} lineWidth={1.8}>
        <Txt text={data.passB} y={-8} fill={C.coral} fontFamily={MONO} fontSize={13} fontWeight={700} />
        <Txt text={data.seat} y={16} fill={C.mintSoft} fontFamily={MONO} fontSize={12} />
      </Rect>
    ), w * 0.35, cy + 140, 230, 62, "stamp"));
    if (data.stamp) {
      this.add(this.gate("stamp", (
        <Rect x={w / 2 - 210} y={b.bottom - 14} width={210} height={34} layout alignItems="center" fill="#1B1E15" stroke={C.coral} lineWidth={2} rotation={-2}>
          <Txt text={data.stamp} fill={C.coral} fontFamily={MONO} fontSize={13} fontWeight={800} letterSpacing={1.4} />
        </Rect>
      ), w / 2 - 210, b.bottom - 14, 210, 34, "snap"));
    }
  }
}

// ---------------------------------------------------------------------- SqlTrace

export class SqlTraceEl extends StageElement {
  constructor(
    data: { statements: { sql: string; state: string; tone?: string }[]; peek?: string },
    w: number,
    h: number,
    pre: string[],
  ) {
    super(w, h, pre);
    const b = this.chrome("TWO-STEP CREATION · TOKEN SUB-STATE", FA.database, C.amber);
    const n = Math.min(4, data.statements.length);
    const rowH = (b.bottom - b.top - (data.peek ? 66 : 16)) / Math.max(1, n);
    data.statements.slice(0, n).forEach((s, i) => {
      const y = b.top + 10 + i * rowH + rowH / 2;
      const col = s.tone === "coral" ? C.coral : s.tone === "valid" ? C.valid : C.mintSoft;
      this.add(this.gate(`stmt.${i}`, (
        <Rect x={-w / 2 + (w - 60) * 0.3 + 21} y={y} width={(w - 60) * 0.56} height={rowH - 12} fill={C.canvas} stroke={C.rule} lineWidth={1.2}>
          <Txt text={`${i + 1}`} x={-((w - 60) * 0.56) / 2 + 10} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={12} />
          <Txt text={cut(s.sql, chars((w - 60) * 0.56 - 44, 12))} x={-((w - 60) * 0.56) / 2 + 32} offsetX={-1} fill={C.mintSoft} fontFamily={MONO} fontSize={12} />
        </Rect>
      ), 0, y, w - 60, rowH - 12, i === 1 ? "stamp" : "reveal"));
      this.add(this.gate(`state.${i}`, (
        <Rect x={w / 2 - (w - 60) * 0.24 + 6} y={y} width={(w - 60) * 0.36} height={rowH - 12} fill={C.raised} stroke={col} lineWidth={1.6}>
          <Txt text={cut(s.state, chars((w - 60) * 0.36 - 20, 12))} fill={col} fontFamily={MONO} fontSize={12} fontWeight={700} />
        </Rect>
      ), 0, y, (w - 60) * 0.36, rowH - 12, "reveal"));
    });
    if (data.peek) {
      this.add(this.gate("peek", (
        <Rect x={0} y={b.bottom - 22} width={w - 50} height={44} layout alignItems="center" fill="#22160F" stroke={C.coral} lineWidth={1.8}>
          <Txt text={cut(data.peek, chars(w - 90, 14))} fill={C.coral} fontFamily={MONO} fontSize={14} fontWeight={700} />
        </Rect>
      ), 0, b.bottom - 22, w - 50, 44, "pulse"));
    }
  }
}
