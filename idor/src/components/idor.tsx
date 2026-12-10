// IDOR domain primitives: browser window, auth bouncer, authorization podium,
// database, vault, invoice documents, code panels, firewall gate, stamps.
// All flat house theme — square corners, opaque fills, semantic strokes.
import { Circle, Layout, Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { all, createRef, createSignal, easeInCubic, easeOutCubic, sequence, waitFor } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA } from "./house";

export type Span = { t: string; c: string };

/** Browser window with traffic dots, address bar (prefix/id/suffix) and viewport. */
export class Browser extends Node {
  public readonly pre = createRef<Txt>();
  public readonly id = createRef<Txt>();
  public readonly suf = createRef<Txt>();
  public readonly viewport = createRef<Rect>();
  public readonly flash = createRef<Rect>();
  public readonly caret = createRef<Rect>();

  public constructor(props?: NodeProps & { url?: string; w?: number; h?: number }) {
    const { url = "https://bankapp.com/invoices/1042", w = 1140, h = 620, ...rest } = props ?? {};
    const cut = url.lastIndexOf("/");
    const pre = url.slice(0, cut + 1);
    const id = url.slice(cut + 1);
    super(rest);
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
        {/* chrome */}
        <Rect width={w} height={58} y={-h / 2 + 29} fill={C.raised}>
          <Rect x={-w / 2 + 34} y={0} width={14} height={14} fill={C.muted} />
          <Rect x={-w / 2 + 62} y={0} width={14} height={14} fill={C.muted} />
          <Rect x={-w / 2 + 90} y={0} width={14} height={14} fill={C.muted} />
          <Rect
            x={90}
            width={w - 180}
            height={38}
            fill={C.canvas}
            stroke={C.rule}
            lineWidth={2}
            clip
            layout
            direction="row"
            alignItems="center"
            paddingLeft={18}
          >
            <Txt ref={this.pre} text={pre} fill={C.mintSoft} fontFamily={MONO} fontSize={23} />
            <Txt ref={this.id} text={id} fill={C.amber} fontFamily={MONO} fontSize={23} />
            <Rect ref={this.caret} width={3} height={26} fill={C.amber} opacity={0} marginLeft={4} />
            <Txt ref={this.suf} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={23} />
          </Rect>
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 58} fill={C.rule} />
        {/* viewport */}
        <Rect ref={this.viewport} width={w - 4} height={h - 60} y={30} fill={C.canvas} clip />
        <Rect ref={this.flash} width={w} height={h} fill={C.mint} opacity={0} />
      </Rect>,
    );
  }

  public setUrl(pre: string, id: string, suf = "") {
    this.pre().text(pre);
    this.id().text(id);
    this.suf().text(suf);
  }
}

/** Invoice document with owner chip. */
export function InvoiceDoc({
  invId = "#1042",
  owner = "ALICE",
  ownerColor = C.mint,
  ...rest
}: NodeProps & { invId?: string; owner?: string; ownerColor?: string }) {
  return (
    <Node {...rest}>
      <Rect width={300} height={330} fill={C.panel} stroke={C.mintSoft} lineWidth={2.5} clip>
        <Txt text={FA.fileInvoice} fontFamily={MONO} fontSize={54} fill={C.mintSoft} y={-104} />
        <Txt text="INVOICE" fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={4} y={-46} />
        <Txt text={invId} fill={C.ink} fontFamily={MONO} fontSize={38} fontWeight={700} y={-4} />
        {[-2, -1, 0, 1].map((i) => (
          <Rect width={200} height={4} y={52 + i * 26} fill={C.rule} />
        ))}
        <Rect width={230} height={44} y={118} fill={C.raised} stroke={ownerColor} lineWidth={2}>
          <Txt
            text={`OWNER: ${owner}`}
            fill={ownerColor}
            fontFamily={MONO}
            fontSize={21}
            fontWeight={700}
          />
        </Rect>
      </Rect>
    </Node>
  );
}

/** Web-server chassis with status rails. */
export function ServerNode({ ...rest }: NodeProps) {
  return (
    <Node {...rest}>
      <Rect width={340} height={240} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
        <Rect width={340} height={46} y={-97} fill={C.raised}>
          <Txt text={`${FA.server}  WEB SERVER`} fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} x={-152} offsetX={-1} />
        </Rect>
        <Rect width={340} height={2} y={-74} fill={C.rule} />
        {[0, 1, 2].map((i) => (
          <Rect width={260} height={30} y={-38 + i * 44} fill={C.canvas} stroke={C.rule} lineWidth={2}>
            <Rect width={12} height={12} x={-108} fill={C.mint} />
            <Txt text={["route: /api/*", "session: cookie", "auth: ???"][i]} fill={C.mintSoft} fontFamily={MONO} fontSize={17} x={40} />
          </Rect>
        ))}
      </Rect>
    </Node>
  );
}

/** AUTHENTICATION station: bouncer with clipboard, flips to check/xmark verdicts. */
export class Bouncer extends Node {
  public readonly mark = createRef<Txt>();
  public readonly status = createRef<Txt>();

  public constructor(props?: NodeProps) {
    super(props ?? {});
    this.add(
      <Rect width={400} height={250} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
        <Rect width={400} height={46} y={-250 / 2 + 23} fill={C.raised}>
          <Txt
            text={`${FA.userShield}  AUTHENTICATION`}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={700}
            x={-200 + 18}
            offsetX={-1}
          />
        </Rect>
        <Rect width={400} height={2} y={-250 / 2 + 46} fill={C.rule} />
        <Txt text={FA.clipboardList} fontFamily={MONO} fontSize={44} fill={C.mintSoft} x={-120} y={26} />
        <Txt ref={this.mark} text="" fontFamily={MONO} fontSize={40} fill={C.mint} x={-44} y={26} />
        <Txt
          ref={this.status}
          text="…"
          fill={C.ink}
          fontFamily={MONO}
          fontSize={24}
          y={86}
          width={360}
          textAlign="center"
        />
      </Rect>,
    );
  }

  public *verdict(ok: boolean, msg: string) {
    this.mark().text(ok ? FA.check : FA.xmark);
    this.mark().fill(ok ? C.mint : C.coral);
    this.status().text(msg);
    this.status().fill(ok ? C.mint : C.coral);
    yield* all(
      this.mark().scale(1.5, 0.14, easeOutCubic),
      this.status().opacity(0, 0),
    );
    yield* all(
      this.mark().scale(1, 0.18, easeOutCubic),
      this.status().opacity(1, 0.2),
    );
  }
}

/** AUTHORIZATION podium — empty, cobwebbed, the question nobody asks. */
export class AuthPodium extends Node {
  public readonly webs = createRef<Node>();
  public readonly status = createRef<Txt>();

  public constructor(props?: NodeProps & { question?: string }) {
    const { question = "DOES ALICE OWN #1043?", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        {/* pedestal */}
        <Rect width={420} height={28} y={112} fill={C.raised} stroke={C.muted} lineWidth={2} />
        <Rect width={120} height={78} y={62} fill={C.panel} stroke={C.muted} lineWidth={2} />
        {/* sign */}
        <Rect width={420} height={168} y={-40} fill={C.panel} stroke={C.muted} lineWidth={2.5}>
          <Txt
            text={`${FA.eyeSlash}  AUTHORIZATION`}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={24}
            fontWeight={700}
            y={-52}
          />
          <Txt
            text={question}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={22}
            y={4}
            width={380}
            textAlign="center"
          />
          <Txt
            ref={this.status}
            text="NOBODY HOME"
            fill={C.coral}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={700}
            y={56}
            letterSpacing={2}
          />
        </Rect>
        {/* cobwebs */}
        <Node ref={this.webs} x={-190} y={-104}>
          {[
            [[0, 0], [64, 8], [104, 40], [112, 88]],
            [[0, 0], [10, 60], [42, 96], [88, 112]],
            [[0, 0], [36, 30], [70, 46], [112, 52]],
            [[0, 0], [28, 44], [58, 66], [96, 96]],
          ].map((pts) => (
            <Line
              points={pts as [number, number][]}
              stroke={C.muted}
              lineWidth={2}
              opacity={0.85}
            />
          ))}
        </Node>
      </Node>,
    );
  }

  public *sweep(d = 0.6) {
    yield* all(
      this.webs().opacity(0, d * 0.5, easeInCubic),
      this.webs().position.x(this.webs().position.x() - 60, d, easeInCubic),
      this.status().text("ON DUTY", 0),
      this.status().fill(C.mint, 0),
    );
    this.webs().opacity(0);
  }
}

/** Database rack with per-row owners; fetch(id) highlights a row. */
export class DatabaseStack extends Node {
  private rowRects: Record<string, Rect> = {};

  public constructor(props?: NodeProps & { entries?: [string, string][] }) {
    const { entries = [["#1042", "ALICE"], ["#1043", "BOB"], ["#1044", "CAROL"]], ...rest } = props ?? {};
    super(rest);
    const panel = new Rect({
      width: 430,
      height: 330,
      fill: C.panel,
      stroke: C.mintSoft,
      lineWidth: 2.5,
      clip: true,
      children: [
        new Rect({
          width: 430,
          height: 46,
          y: -330 / 2 + 23,
          fill: C.raised,
          children: [
            new Txt({
              text: `${FA.database}  DATABASE`,
              fill: C.mintSoft,
              fontFamily: MONO,
              fontSize: 22,
              fontWeight: 700,
              x: -430 / 2 + 18,
              offsetX: -1,
            }),
          ],
        }),
        new Rect({ width: 430, height: 2, y: -330 / 2 + 46, fill: C.rule }),
      ],
    });
    this.add(panel);
    const col = new Node({ y: 30 });
    panel.add(col);
    for (let i = 0; i < entries.length; i++) {
      const [id, owner] = entries[i];
      const row = new Rect({
        width: 386,
        height: 58,
        y: -68 + i * 68,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
        children: [
          new Txt({ text: id, fill: C.amber, fontFamily: MONO, fontSize: 24, fontWeight: 700, x: -150 }),
          new Txt({ text: `owner: ${owner}`, fill: C.mintSoft, fontFamily: MONO, fontSize: 22, x: 105 }),
        ],
      });
      col.add(row);
      this.rowRects[id] = row;
    }
  }

  public *fetch(id: string, color: string = C.amber) {
    const row = this.rowRects[id];
    if (!row) return;
    row.stroke(color, 0);
    yield* row.lineWidth(4, 0.2);
    yield* waitFor(0.4);
    yield* row.lineWidth(2, 0.3);
  }
}

/** Vault door labeled DATABASE — spokes + handle; unlock() spins the handle. */
export class VaultDoor extends Node {
  public readonly handle = createRef<Node>();
  public readonly door = createRef<Node>();

  public constructor(props?: NodeProps & { label?: string }) {
    const { label = "DATABASE", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node ref={this.door}>
        <Circle width={300} height={300} fill={C.raised} stroke={C.amber} lineWidth={6} />
        <Circle width={220} height={220} stroke={C.rule} lineWidth={3} fill={C.panel} />
        <Node ref={this.handle}>
          {[0, 45, 90, 135].map((a) => (
            <Rect
              width={240}
              height={8}
              rotation={a}
              fill={C.amber}
            />
          ))}
          <Circle width={64} height={64} fill={C.canvas} stroke={C.amber} lineWidth={5} />
        </Node>
        <Txt
          text={`${FA.lock}  ${label}`}
          fill={C.amber}
          fontFamily={MONO}
          fontSize={28}
          fontWeight={700}
          y={196}
        />
      </Node>,
    );
  }

  public *unlock(d = 1.0) {
    for (let i = 0; i < 2; i++) {
      yield* this.handle().rotation(180 * (i + 1), d / 2, easeInCubic);
    }
  }
}

/** Numbered ingredient block. */
export function IngredientBlock({
  n,
  icon,
  title,
  sub,
  accent = C.mint,
  ...rest
}: NodeProps & { n: string; icon: string; title: string; sub: string; accent?: string }) {
  return (
    <Node {...rest}>
      <Rect width={480} height={250} fill={C.panel} stroke={accent} lineWidth={3} clip>
        <Txt text={n} fill={accent} fontFamily={MONO} fontSize={30} fontWeight={700} x={-190} y={-88} offsetX={-1} />
        <Txt text={icon} fontFamily={MONO} fontSize={46} fill={accent} x={170} y={-84} />
        <Txt text={title} fill={C.ink} fontFamily={MONO} fontSize={32} fontWeight={700} y={-30} />
        <Txt text={sub} fill={C.mintSoft} fontFamily={MONO} fontSize={22} y={28} width={420} textAlign="center" />
      </Rect>
    </Node>
  );
}

/** Code panel with token-colored lines. */
export class CodePanel extends Node {
  public readonly body = createRef<Node>();
  public readonly box = createRef<Rect>();
  private lineRefs: any[][] = [];

  public constructor(props?: NodeProps & { w?: number; h?: number; title?: string; accent?: string }) {
    const { w = 760, h = 400, title = "", accent = C.rule, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.box} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
        <Rect width={w} height={46} y={-h / 2 + 23} fill={C.raised}>
          <Txt
            text={title}
            fill={accent}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={700}
            x={-w / 2 + 18}
            offsetX={-1}
          />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 46} fill={C.rule} />
        <Node ref={this.body} x={-w / 2 + 30} y={-h / 2 + 100} />
      </Rect>,
    );
  }

  public setLines(lines: Span[][]) {
    this.lineRefs = [];
    for (let i = 0; i < lines.length; i++) {
      const rowNode = new Node({ y: i * 48 });
      const texts: Txt[] = [];
      let cursor = 0;
      for (const span of lines[i]) {
        const t = new Txt({
          text: span.t,
          fill: span.c,
          fontFamily: MONO,
          fontSize: 27,
          x: cursor,
          offsetX: -1,
        });
        cursor += span.t.length * 16.2;
        rowNode.add(t);
        texts.push(t);
      }
      this.body().add(rowNode);
      this.lineRefs.push(texts);
    }
  }

  public *revealLines(d = 1.2) {
    for (const row of this.lineRefs) {
      for (const t of row) {
        t.opacity(0);
      }
    }
    const per = d / Math.max(1, this.lineRefs.length);
    for (const row of this.lineRefs) {
      yield* all(...row.map((t) => t.opacity(1, per * 0.7)));
      yield* waitFor(per * 0.3);
    }
  }
}

/** Firewall gate — coral bars that slam down over the authorization podium. */
export class FirewallGate extends Node {
  public constructor(props?: NodeProps & { w?: number; h?: number }) {
    const { w = 460, h = 330, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Rect width={w} height={26} y={-h / 2} fill={C.coral} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Rect width={16} height={h} x={-w / 2 + 34 + i * ((w - 68) / 4)} fill={C.coral} opacity={0.85} />
        ))}
        <Rect width={w} height={8} y={-h / 2 + 60} fill={C.coral} opacity={0.6} />
        <Rect width={w} height={8} y={h / 2 - 90} fill={C.coral} opacity={0.6} />
        <Txt
          text={`${FA.shieldHalved} AUTHORIZED ONLY`}
          fill={C.coral}
          fontFamily={MONO}
          fontSize={24}
          fontWeight={700}
          y={-h / 2 + 40}
        />
      </Node>,
    );
  }
}

/** Rubber stamp (DENIED / 403 FORBIDDEN). */
export function Stamp({
  text,
  color = C.coral,
  w = 430,
  ...rest
}: NodeProps & { text: string; color?: string; w?: number }) {
  return (
    <Node {...rest}>
      <Rect width={w} height={104} stroke={color} lineWidth={7} />
      <Rect width={w - 18} height={88} stroke={color} lineWidth={2} />
      <Txt
        text={`${FA.stamp}  ${text}`}
        fill={color}
        fontFamily={MONO}
        fontSize={44}
        fontWeight={700}
        letterSpacing={4}
        rotation={-4}
      />
    </Node>
  );
}

/** "Hard to guess" shield badge. */
export function ShieldBadge({ text = "HARD TO GUESS", ...rest }: NodeProps & { text?: string }) {
  return (
    <Node {...rest}>
      <Rect width={330} height={120} fill={C.panel} stroke={C.mint} lineWidth={2.5}>
        <Txt text={FA.shieldHalved} fontFamily={MONO} fontSize={44} fill={C.mint} x={-90} />
        <Txt text={text} fill={C.mint} fontFamily={MONO} fontSize={26} fontWeight={700} x={38} />
      </Rect>
    </Node>
  );
}

/** Leak pipe: shared links / referrers / logs drip the secret id out. */
export class LeakPipe extends Node {
  public readonly drops = createRef<Layout>();

  public constructor(props?: NodeProps & { label?: string }) {
    const { label = "SHARED LINK  ·  REFERRER  ·  LOGS", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Rect width={620} height={64} fill={C.panel} stroke={C.muted} lineWidth={2.5}>
          <Txt text={label} fill={C.muted} fontFamily={MONO} fontSize={22} fontWeight={700} />
          <Txt text={FA.link} fontFamily={MONO} fontSize={28} fill={C.muted} x={-250} />
        </Rect>
        <Layout ref={this.drops} direction="column" gap={18} y={92} />
      </Node>,
    );
  }

  public *drip(text: string) {
    const drop = createRef<Rect>();
    this.drops().add(
      <Rect
        ref={drop}
        width={430}
        height={50}
        fill={C.raised}
        stroke={C.amber}
        lineWidth={2}
        opacity={0}
      >
        <Txt text={text} fill={C.amber} fontFamily={MONO} fontSize={22} />
      </Rect>,
    );
    yield* drop().opacity(1, 0.3);
  }
}

/** OWASP Top 10 stack with A01 highlighted. */
export class OwaspStack extends Node {
  private rowRects: Record<string, Rect> = {};

  public constructor(props?: NodeProps) {
    super(props ?? {});
    const col = new Node({});
    this.add(col);
    const entries: [string, string][] = [
      ["A01", "Broken Access Control"],
      ["A02", "Cryptographic Failures"],
      ["A03", "Injection"],
      ["A04", "Insecure Design"],
      ["A05", "Security Misconfiguration"],
      ["A06", "Vulnerable Components"],
    ];
    for (let i = 0; i < entries.length; i++) {
      const [code, name] = entries[i];
      const hot = code === "A01";
      const row = new Rect({
        width: 720,
        height: 62,
        y: -190 + i * 76,
        fill: hot ? C.raised : C.panel,
        stroke: hot ? C.amber : C.rule,
        lineWidth: hot ? 3 : 2,
        children: [
          new Txt({
            text: code,
            fill: hot ? C.amber : C.muted,
            fontFamily: MONO,
            fontSize: 24,
            fontWeight: 700,
            x: -320,
            offsetX: -1,
          }),
          new Txt({
            text: name,
            fill: hot ? C.ink : C.muted,
            fontFamily: MONO,
            fontSize: 24,
            x: -270,
            offsetX: -1,
          }),
        ],
      });
      if (hot) {
        row.add(
          new Txt({
            text: `${FA.bug} IDOR LIVES HERE`,
            fill: C.coral,
            fontFamily: MONO,
            fontSize: 20,
            fontWeight: 700,
            x: 190,
          }),
        );
      }
      col.add(row);
      this.rowRects[code] = row;
    }
  }

  public row(code: string): Rect {
    return this.rowRects[code];
  }

  public allRows(): Node[] {
    return Object.values(this.rowRects);
  }
}
