// SSRF domain primitives: tabbed browser, HTTP header cards, cookie jar,
// origin tuple, SOP wall, quiz timer, VPC, firewall ring, importer UI,
// IAM key cards, comparison table, iris valve, code panels, stamps.
// All flat house theme — square corners, opaque fills, semantic strokes.
import {
  Circle,
  Layout,
  Line,
  Node,
  NodeProps,
  Rect,
  Txt,
} from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  waitFor,
  type ThreadGenerator,
} from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, glyph } from "./house";

export type Span = { t: string; c: string };

/** Browser window with a tab strip, address bar (full-url text + caret) and viewport. */
export class TabbedBrowser extends Node {
  public readonly url = createRef<Txt>();
  public readonly caret = createRef<Rect>();
  public readonly viewport = createRef<Rect>();
  public readonly flash = createRef<Rect>();
  public readonly page = createRef<Node>();
  public readonly tabRects: Rect[] = [];
  public readonly tabTexts: Txt[] = [];

  public constructor(
    props?: NodeProps & {
      w?: number;
      h?: number;
      tabs?: { host: string; icon: string; iconColor: string }[];
      active?: number;
      url?: string;
    },
  ) {
    const {
      w = 1240,
      h = 700,
      tabs = [{ host: "mybank.com", icon: FA.lock, iconColor: C.mint }],
      active = 0,
      url = "",
      ...rest
    } = props ?? {};
    super(rest);

    const chromeTop = -h / 2;
    const TAB_W = 330;
    const tabRowH = 52;
    const addrRowH = 48;

    const shell = new Rect({
      width: w,
      height: h,
      fill: C.panel,
      stroke: C.rule,
      lineWidth: 2,
      clip: true,
    });

    // tab strip (imperative so refs resolve immediately)
    const strip = new Rect({
      width: w,
      height: tabRowH,
      y: chromeTop + tabRowH / 2,
      fill: C.canvas,
    });
    shell.add(strip);
    tabs.forEach((t, i) => {
      const tabRect = new Rect({
        x: -w / 2 + 12 + TAB_W / 2 + i * (TAB_W + 8),
        y: 2, // strip-local (strip is already positioned at chromeTop)
        width: TAB_W,
        height: tabRowH - 8,
        fill: i === active ? C.raised : C.panel,
        stroke: i === active ? C.mint : C.rule,
        lineWidth: 2,
        layout: true,
        direction: "row",
        alignItems: "center",
        paddingLeft: 16,
        gap: 12,
      });
      tabRect.add(
        new Txt({
          text: t.icon,
          fill: t.iconColor,
          fontFamily: MONO,
          fontSize: 20,
        }),
      );
      tabRect.add(
        new Txt({
          text: t.host,
          fill: i === active ? C.ink : C.muted,
          fontFamily: MONO,
          fontSize: 20,
        }),
      );
      strip.add(tabRect);
      this.tabRects.push(tabRect);
      this.tabTexts.push(tabRect.children()[1] as Txt);
    });

    // address bar row
    const addrBg = new Rect({
      width: w,
      height: addrRowH,
      y: chromeTop + tabRowH + addrRowH / 2,
      fill: C.raised,
    });
    shell.add(addrBg);
    const addr = new Rect({
      y: chromeTop + tabRowH + addrRowH / 2,
      width: w - 60,
      height: 38,
      fill: C.canvas,
      stroke: C.rule,
      lineWidth: 2,
      clip: true,
      layout: true,
      direction: "row",
      alignItems: "center",
      paddingLeft: 18,
    });
    addr.add(new Txt({ text: FA.lock, fill: C.mint, fontFamily: MONO, fontSize: 19, marginRight: 12 }));
    const urlTxt = new Txt({ text: url, fill: C.mintSoft, fontFamily: MONO, fontSize: 23 });
    addr.add(urlTxt);
    const caretRect = new Rect({ width: 3, height: 26, fill: C.amber, opacity: 0, marginLeft: 3 });
    addr.add(caretRect);
    shell.add(addr);
    shell.add(
      new Rect({ width: w, height: 2, y: chromeTop + tabRowH + addrRowH, fill: C.rule }),
    );

    // viewport
    const viewport = new Rect({
      width: w - 4,
      height: h - tabRowH - addrRowH - 2,
      y: (tabRowH + addrRowH) / 2 + 1,
      fill: C.canvas,
      clip: true,
    });
    const pageNode = new Node({});
    viewport.add(pageNode);
    shell.add(viewport);
    const flashRect = new Rect({ width: w, height: h, fill: C.mint, opacity: 0 });
    shell.add(flashRect);

    // refs bind only through the JSX runtime — set them explicitly here
    this.url(urlTxt);
    this.caret(caretRect);
    this.viewport(viewport);
    this.page(pageNode);
    this.flash(flashRect);

    this.add(shell);
    this.setActive(active);
  }

  public setActive(i: number) {
    this.tabRects.forEach((rect, j) => {
      rect.fill(j === i ? C.raised : C.panel);
      rect.stroke(j === i ? C.mint : C.rule);
      this.tabTexts[j].fill(j === i ? C.ink : C.muted);
    });
  }

  public setUrl(text: string) {
    this.url().text(text);
  }
}

/** Standalone site chip: favicon glyph + host on a small card. */
export function SiteChip({
  host,
  icon,
  iconColor = C.mint,
  w = 380,
  h = 64,
  ...rest
}: NodeProps & { host: string; icon: string; iconColor?: string; w?: number; h?: number }) {
  return (
    <Rect {...rest} width={w} height={h} fill={C.panel} stroke={iconColor} lineWidth={2.5} layout alignItems="center" paddingLeft={18} gap={14}>
      <Txt text={icon} fill={iconColor} fontFamily={MONO} fontSize={24} />
      <Txt text={host} fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={700} />
    </Rect>
  );
}

/** HTTP request/response card with name: value header lines. */
export class HttpCard extends Node {
  public readonly lineNodes: Node[] = [];
  public readonly valueRefs: Txt[] = [];

  public constructor(
    props?: NodeProps & {
      w?: number;
      title?: string;
      titleColor?: string;
      lines?: [string, string, string][];
    },
  ) {
    const {
      w = 640,
      title = "REQUEST",
      titleColor = C.mint,
      lines = [],
      ...rest
    } = props ?? {};
    super(rest);
    const h = 74 + Math.max(1, lines.length) * 44 + 16;
    const box = new Rect({
      width: w,
      height: h,
      fill: C.panel,
      stroke: titleColor,
      lineWidth: 2.5,
      clip: true,
    });
    box.add(
      new Rect({ width: w, height: 44, y: -h / 2 + 22, fill: C.raised, children: [
        new Txt({
          text: title,
          fill: titleColor,
          fontFamily: MONO,
          fontSize: 21,
          fontWeight: 700,
          x: -w / 2 + 18,
          offsetX: -1,
          letterSpacing: 2,
        }),
      ] }),
    );
    box.add(new Rect({ width: w, height: 2, y: -h / 2 + 44, fill: C.rule }));
    const rows = new Node({ y: -h / 2 + 74 + 8 });
    lines.forEach(([name, value, color], i) => {
      const row = new Node({ y: i * 44 });
      row.add(new Txt({ text: name, fill: C.muted, fontFamily: MONO, fontSize: 22, x: -w / 2 + 24, offsetX: -1 }));
      const val = new Txt({ text: value, fill: color, fontFamily: MONO, fontSize: 22, x: -w / 2 + 330, offsetX: -1 });
      row.add(val);
      rows.add(row);
      this.lineNodes.push(row);
      this.valueRefs.push(val);
    });
    box.add(rows);
    this.add(box);
  }

  public setValue(i: number, text: string, color?: string) {
    this.valueRefs[i].text(text);
    if (color) this.valueRefs[i].fill(color);
  }

  public row(i: number): Node {
    return this.lineNodes[i];
  }
}

/** Cookie jar stamped with a domain; key slots light up when cookies land. */
export class CookieJar extends Node {
  public readonly slots: Rect[] = [];

  public constructor(props?: NodeProps & { domain?: string; slotCount?: number }) {
    const { domain = "mybank.com", slotCount = 3, ...rest } = props ?? {};
    super(rest);
    const shell = new Rect({
      width: 430,
      height: 300,
      fill: C.panel,
      stroke: C.mint,
      lineWidth: 2.5,
      clip: true,
    });
    shell.add(
      new Rect({ width: 430, height: 44, y: -128, fill: C.raised, children: [
        new Txt({
          text: `${FA.cookie}  COOKIE JAR`,
          fill: C.mint,
          fontFamily: MONO,
          fontSize: 21,
          fontWeight: 700,
          x: -197,
          offsetX: -1,
        }),
      ] }),
    );
    shell.add(new Rect({ width: 430, height: 2, y: -106, fill: C.rule }));
    shell.add(new Txt({ text: domain, fill: C.amber, fontFamily: MONO, fontSize: 26, fontWeight: 700, y: -70, letterSpacing: 1 }));
    for (let i = 0; i < slotCount; i++) {
      const slot = new Rect({
        width: 350,
        height: 44,
        y: -20 + i * 56,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
        layout: true,
        alignItems: "center",
        paddingLeft: 14,
        gap: 12,
      });
      slot.add(new Txt({ text: FA.cookie, fill: C.muted, fontFamily: MONO, fontSize: 19 }));
      slot.add(new Txt({ text: ["session", "auth", "prefs"][i] ?? "cookie", fill: C.mintSoft, fontFamily: MONO, fontSize: 19 }));
      shell.add(slot);
      this.slots.push(slot);
    }
    this.add(shell);
  }

  public *fill(i: number, label: string, color = C.amber) {
    const slot = this.slots[i];
    slot.stroke(color, 0);
    yield* slot.lineWidth(3.5, 0.25);
  }
}

/** Origin anatomy: scheme / host / port blocks (+ a path that fades out). */
export function OriginTuple({
  scheme = "https://",
  host = "mybank.com",
  port = ":443",
  path = "/dashboard",
  ...rest
}: NodeProps & { scheme?: string; host?: string; port?: string; path?: string }) {
  return (
    <Node {...rest}>
      <Txt text={`${scheme}${host}${port}${path}`} fill={C.ink} fontFamily={MONO} fontSize={40} fontWeight={700} y={-160} />
      <Node y={-20}>
        {[
          { label: "SCHEME", value: scheme, color: C.mint, x: -420 },
          { label: "HOST", value: host, color: C.amber, x: 0 },
          { label: "PORT", value: port, color: C.amber, x: 420 },
        ].map((b, i) => (
          <Node key={String(i)} x={b.x}>
            <Rect width={360} height={120} fill={C.panel} stroke={b.color} lineWidth={3}>
              <Txt text={b.label} fill={C.muted} fontFamily={MONO} fontSize={20} letterSpacing={4} y={-36} />
              <Txt text={b.value} fill={b.color} fontFamily={MONO} fontSize={36} fontWeight={700} y={16} />
            </Rect>
          </Node>
        ))}
      </Node>
      <Txt text={`path ${path} — not part of the origin`} fill={C.muted} fontFamily={MONO} fontSize={24} y={130} fontStyle="italic" />
    </Node>
  );
}

/** The Same-Origin wall: two halves that slide apart to open a glass window. */
export class SopWall extends Node {
  public readonly left = createRef<Rect>();
  public readonly right = createRef<Rect>();
  public readonly window = createRef<Rect>();

  public constructor(props?: NodeProps & { h?: number }) {
    const { h = 620, ...rest } = props ?? {};
    super(rest);
    this.add(
      <>
        <Rect
          ref={this.left}
          x={-330}
          width={330}
          height={h}
          fill={C.raised}
          stroke={C.mint}
          lineWidth={3}
        >
          <Txt text="SOP" fill={C.mint} fontFamily={MONO} fontSize={44} fontWeight={800} rotation={90} letterSpacing={10} />
          <Txt text={FA.shieldHalved} fill={C.mint} fontFamily={MONO} fontSize={40} y={-160} />
        </Rect>
        <Rect
          ref={this.right}
          x={330}
          width={330}
          height={h}
          fill={C.raised}
          stroke={C.mint}
          lineWidth={3}
        >
          <Txt text={FA.shieldHalved} fill={C.mint} fontFamily={MONO} fontSize={40} y={-160} />
        </Rect>
        <Rect
          ref={this.window}
          width={120}
          height={h}
          fill={C.panel}
          stroke={C.mint}
          lineWidth={3}
          opacity={0}
        />
      </>,
    );
  }

  public *open(d = 1.0) {
    yield* all(
      this.left().x(-560, d, easeInOutCubic),
      this.right().x(560, d, easeInOutCubic),
      this.window().opacity(1, d * 0.7, easeOutCubic),
      this.window().width(660, d, easeInOutCubic),
    );
  }
}

/** Screen dim + radial countdown ring for quiz shots. */
export class QuizTimer extends Node {
  public readonly ring = createRef<Circle>();
  public readonly num = createRef<Txt>();

  public constructor(props?: NodeProps & { seconds?: number }) {
    const { seconds = 5, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Circle ref={this.ring} width={220} height={220} fill={C.panel} stroke={C.mint} lineWidth={8} endAngle={360} />
        <Txt ref={this.num} text={String(seconds)} fill={C.ink} fontFamily={MONO} fontSize={72} fontWeight={800} />
        <Txt text="SECONDS" fill={C.muted} fontFamily={MONO} fontSize={18} letterSpacing={4} y={-84} />
      </Node>,
    );
  }

  public *run(seconds = 5) {
    const ring = this.ring();
    const settle = function* (num: Txt): ThreadGenerator {
      yield* waitFor(0.18);
      yield* num.scale(1, 0.12, easeOutCubic);
    };
    for (let i = seconds; i >= 1; i--) {
      this.num().text(String(i));
      const to = (360 * (i - 1)) / seconds;
      // exactly 1s per tick: ring drains while the number pulses and settles
      yield* all(
        ring.endAngle(to, 1, linear),
        this.num().scale(1.18, 0.18, easeOutCubic),
        settle(this.num()),
      );
    }
    this.num().text(FA.bolt);
  }
}

/** A/B/C option row for quiz shots. */
export class OptionRow extends Node {
  public readonly letter = createRef<Txt>();
  public readonly body = createRef<Rect>();

  public constructor(props?: NodeProps & { letter?: string; text?: string; w?: number }) {
    const { letter = "A", text = "", w = 1080, ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect ref={this.body} width={w} height={74} fill={C.panel} stroke={C.rule} lineWidth={2} layout alignItems="center" paddingLeft={20} gap={20}>
        <Rect width={54} height={54} fill={C.raised} stroke={C.mint} lineWidth={2.5} layout alignItems="center">
          <Txt ref={this.letter} text={letter} fill={C.mint} fontFamily={MONO} fontSize={28} fontWeight={700} />
        </Rect>
        <Txt text={text} fill={C.mintSoft} fontFamily={MONO} fontSize={23} />
      </Rect>,
    );
  }

  public *reveal(d = 0.4) {
    this.opacity(0);
    this.y(this.y() + 26);
    yield* all(this.opacity(1, d, easeOutCubic), this.y(this.y() - 26, d, easeOutCubic));
  }

  public *pick(ok = true, verdict = "") {
    const color = ok ? C.mint : C.coral;
    this.body().stroke(color, 0);
    this.letter().fill(color, 0);
    yield* all(this.body().lineWidth(4, 0.25), this.body().fill(C.raised, 0.25));
    if (verdict) {
      const chip = createRef<Rect>();
      this.body().add(
        <Rect ref={chip} x={-this.body().width() / 2 + 40} y={-62} height={44} paddingLeft={14} paddingRight={14} fill={C.canvas} stroke={color} lineWidth={2} layout>
          <Txt text={verdict} fill={color} fontFamily={MONO} fontSize={19} fontWeight={700} letterSpacing={1} />
        </Rect>,
      );
      chip().opacity(0);
      yield* chip().opacity(1, 0.3);
    }
  }
}

/** Locked internal box for the VPC shot. */
export function LockedBox({
  label,
  sub,
  icon,
  accent = C.amber,
  w = 330,
  h = 120,
  ...rest
}: NodeProps & { label: string; sub?: string; icon: string; accent?: string; w?: number; h?: number }) {
  return (
    <Rect {...rest} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5}>
      <Txt text={icon} fill={accent} fontFamily={MONO} fontSize={34} x={-w / 2 + 44} />
      <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={22} fontWeight={700} x={22} />
      {sub ? (
        <Txt text={sub} fill={accent} fontFamily={MONO} fontSize={19} x={22} y={30} />
      ) : null}
      <Txt text={FA.lock} fill={accent} fontFamily={MONO} fontSize={22} x={w / 2 - 26} y={-h / 2 + 26} />
    </Rect>
  );
}

/** Firewall ring — the boundary the SSRF victim sits behind. */
export function FirewallRing({ ...rest }: NodeProps) {
  return (
    <Node {...rest}>
      <Circle width={260} height={260} stroke={C.coral} lineWidth={10} fill={C.canvas} />
      <Circle width={300} height={300} stroke={C.coral} lineWidth={2} opacity={0.6} />
      <Circle width={220} height={220} stroke={C.coral} lineWidth={2} opacity={0.6} />
      <Txt text={FA.shieldHalved} fill={C.coral} fontFamily={MONO} fontSize={54} />
      <Rect width={300} height={52} y={-190} fill={C.panel} stroke={C.coral} lineWidth={2}>
        <Txt text="FIREWALL" fill={C.coral} fontFamily={MONO} fontSize={22} fontWeight={700} letterSpacing={3} />
      </Rect>
    </Node>
  );
}

/** Profile settings importer UI ("Import Avatar from URL"). */
export class ImporterUI extends Node {
  public readonly urlText = createRef<Txt>();
  public readonly caret = createRef<Rect>();
  public readonly avatar = createRef<Rect>();
  public readonly status = createRef<Txt>();

  public constructor(props?: NodeProps & { w?: number }) {
    const { w = 760, ...rest } = props ?? {};
    super(rest);
    const h = 340;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.mint} lineWidth={2.5} clip>
        <Rect width={w} height={46} y={-h / 2 + 23} fill={C.raised}>
          <Txt text={`${FA.user}  PROFILE SETTINGS`} fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={700} x={-w / 2 + 18} offsetX={-1} />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + 46} fill={C.rule} />
        {/* avatar preview */}
        <Rect ref={this.avatar} width={140} height={140} x={-w / 2 + 104} y={40} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text={FA.image} fill={C.muted} fontFamily={MONO} fontSize={44} />
          <Txt text="avatar" fill={C.muted} fontFamily={MONO} fontSize={17} y={44} />
        </Rect>
        <Txt text="Import Avatar from URL" fill={C.ink} fontFamily={MONO} fontSize={24} fontWeight={700} x={150} y={-58} />
        <Rect width={420} height={54} x={150} y={6} fill={C.canvas} stroke={C.mint} lineWidth={2} clip layout alignItems="center" paddingLeft={14}>
          <Txt ref={this.urlText} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={22} />
          <Rect ref={this.caret} width={3} height={24} fill={C.amber} opacity={0} marginLeft={2} />
        </Rect>
        <Rect width={200} height={50} x={150} y={92} fill={C.raised} stroke={C.mint} lineWidth={2}>
          <Txt text={`${FA.download}  IMPORT`} fill={C.mint} fontFamily={MONO} fontSize={21} fontWeight={700} />
        </Rect>
        <Txt ref={this.status} text="" fill={C.mintSoft} fontFamily={MONO} fontSize={20} x={150} y={148} />
      </Rect>,
    );
  }
}

/** Temporary cloud credentials card (canonical AWS docs example values). */
export class KeyCard extends Node {
  public constructor(props?: NodeProps & { role?: string }) {
    const { role = "prod-role", ...rest } = props ?? {};
    super(rest);
    const w = 620;
    const h = 236;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.coral} lineWidth={2.5} clip>
        <Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>
          <Txt text={`${FA.key}  IAM CREDENTIALS · ${role}`} fill={C.coral} fontFamily={MONO} fontSize={20} fontWeight={700} x={-w / 2 + 18} offsetX={-1} />
        </Rect>
        {[
          "AccessKeyId:  AKIAIOSFODNN7EXAMPLE",
          "SecretAccessKey:  wJalrXUtnFEMI/K7MDENG",
          "SessionToken:  ••••••••••••••••••••",
        ].map((line, i) => (
          <Node key={String(i)} y={-40 + i * 44}>
            <Txt text={line} fill={C.amber} fontFamily={MONO} fontSize={21} x={-w / 2 + 24} offsetX={-1} />
          </Node>
        ))}
        <Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />
      </Rect>,
    );
  }
}

/** Cheat-sheet comparison table (CORS vs SSRF), revealed row by row. */
export class CompareTable extends Node {
  public readonly rows: Node[] = [];

  public constructor(props?: NodeProps & { data?: [string, string, string][] }) {
    const { data = [], ...rest } = props ?? {};
    super(rest);
    const colW = [430, 560, 560];
    const rowH = 96;
    const headH = 60;
    const totalH = headH + data.length * rowH + 8;
    this.add(
      <Rect width={colW[0] + colW[1] + colW[2]} height={totalH} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        {/* header — column centers: L + colW[0]/2, L + colW[0] + colW[1]/2, L + colW[0] + colW[1] + colW[2]/2 */}
        <Node y={-totalH / 2 + headH / 2}>
          <Rect width={colW[0]} height={headH} x={-(colW[1] + colW[2]) / 2} fill={C.raised}>
            <Txt text="DIMENSION" fill={C.muted} fontFamily={MONO} fontSize={21} fontWeight={700} letterSpacing={2} />
          </Rect>
          <Rect width={colW[1]} height={headH} x={-colW[2] / 2 + colW[0] / 2} fill={C.raised} stroke={C.mint} lineWidth={2}>
            <Txt text={`${FA.shieldHalved}  CORS — CLIENT`} fill={C.mint} fontFamily={MONO} fontSize={23} fontWeight={700} />
          </Rect>
          <Rect width={colW[2]} height={headH} x={colW[1] / 2 + colW[0] / 2} fill={C.raised} stroke={C.coral} lineWidth={2}>
            <Txt text={`${FA.server}  SSRF — SERVER`} fill={C.coral} fontFamily={MONO} fontSize={23} fontWeight={700} />
          </Rect>
        </Node>
      </Rect>,
    );
    // rows built imperatively so this.rows holds live nodes (refs in JSX maps
    // are still null at construction time)
    const shell = this.children()[0] as Rect;
    data.forEach(([dim, cors, ssrf], i) => {
      const row = new Node({ y: -totalH / 2 + headH + rowH * i + rowH / 2 + 4 });
      row.add(
        new Rect({
          width: colW[0] + colW[1] + colW[2],
          height: rowH - 4,
          fill: i % 2 ? C.canvas : C.panel,
          stroke: C.rule,
          lineWidth: 1,
          opacity: 0.9,
        }),
      );
      row.add(
        new Txt({
          text: dim,
          fill: C.amber,
          fontFamily: MONO,
          fontSize: 22,
          fontWeight: 700,
          x: -(colW[1] + colW[2]) / 2,
          width: colW[0] - 40,
          textAlign: "left",
        }),
      );
      row.add(
        new Txt({
          text: cors,
          fill: C.mintSoft,
          fontFamily: MONO,
          fontSize: 22,
          x: -(colW[0] + colW[1] + colW[2]) / 2 + colW[0] + colW[1] / 2,
          width: colW[1] - 40,
          textAlign: "left",
        }),
      );
      const ssrfCol = new Node({
        x: -(colW[0] + colW[1] + colW[2]) / 2 + colW[0] + colW[1] + colW[2] / 2,
      });
      ssrfCol.add(
        new Txt({
          text: ssrf,
          fill: C.mintSoft,
          fontFamily: MONO,
          fontSize: 22,
          width: colW[2] - 40,
          textAlign: "left",
        }),
      );
      row.add(ssrfCol);
      shell.add(row);
      row.opacity(0);
      this.rows.push(row);
    });
  }

  public *reveal(d = 0.5) {
    for (const row of this.rows) {
      row.opacity(0);
      row.y(row.y() + 24);
      yield* all(row.opacity(1, d, easeOutCubic), row.y(row.y() - 24, d, easeOutCubic));
    }
  }
}

/** Steel iris valve that seals the vault's mail slot. */
export class IrisValve extends Node {
  public readonly blades: Rect[] = [];

  public constructor(props?: NodeProps & { r?: number }) {
    const { r = 110, ...rest } = props ?? {};
    super(rest);
    const blades: Rect[] = [];
    for (let i = 0; i < 6; i++) {
      blades.push(
        new Rect({
          rotation: i * 60,
          width: r * 2,
          height: r * 0.62,
          y: -r * 0.4,
          fill: C.panel,
          stroke: C.mint,
          lineWidth: 2.5,
        }),
      );
    }
    const hub = new Node({});
    hub.add(new Circle({ width: r * 2 + 60, height: r * 2 + 60, fill: C.raised, stroke: C.mint, lineWidth: 4 }));
    for (const b of blades) hub.add(b);
    hub.add(new Circle({ width: 26, height: 26, fill: C.canvas, stroke: C.mint, lineWidth: 3 }));
    this.blades.push(...blades);
    this.add(hub);
  }

  public *open(d = 1.0) {
    yield* all(
      ...this.blades.map((b) =>
        all(
          b.rotation(b.rotation() + 52, d, easeInOutCubic),
          b.y(b.y() - 26, d, easeInOutCubic),
          b.opacity(0.25, d, easeInOutCubic),
        ),
      ),
    );
  }
}

/** Code panel with token-colored lines (shared with idor). */
export class CodePanel extends Node {
  public readonly body = createRef<Node>();
  public readonly box = createRef<Rect>();
  private lineRefs: any[][] = [];
  private fs = 26;

  public constructor(props?: NodeProps & { w?: number; h?: number; title?: string; accent?: string; fs?: number }) {
    const { w = 760, h = 400, title = "", accent = C.rule, fs = 26, ...rest } = props ?? {};
    super(rest);
    this.fs = fs;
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
        <Node ref={this.body} x={-w / 2 + 30} y={-h / 2 + 92} />
      </Rect>,
    );
  }

  public setLines(lines: Span[][]) {
    this.lineRefs = [];
    for (let i = 0; i < lines.length; i++) {
      const rowNode = new Node({ y: i * 46 });
      const texts: Txt[] = [];
      let cursor = 0;
      for (const span of lines[i]) {
        const t = new Txt({
          text: span.t,
          fill: span.c,
          fontFamily: MONO,
          fontSize: this.fs,
          x: cursor,
          offsetX: -1,
        });
        cursor += span.t.length * this.fs * 0.604;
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

/** Rubber stamp (DENIED / 200 OK / THE HOLE …). */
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
        fontSize={40}
        fontWeight={700}
        letterSpacing={4}
        rotation={-4}
      />
    </Node>
  );
}

/** Tiny port-scan row used by the blind-SSRF card. */
export function PortRow({ port, open, ...rest }: NodeProps & { port: string; open: boolean }) {
  return (
    <Rect {...rest} width={360} height={46} fill={C.canvas} stroke={open ? C.coral : C.rule} lineWidth={2} layout alignItems="center" paddingLeft={14} gap={12}>
      <Txt text={`port ${port}`} fill={C.mintSoft} fontFamily={MONO} fontSize={20} />
      <Txt text={open ? FA.doorOpen : FA.doorClosed} fill={open ? C.coral : C.muted} fontFamily={MONO} fontSize={20} />
      <Txt text={open ? "OPEN" : "closed"} fill={open ? C.coral : C.muted} fontFamily={MONO} fontSize={18} fontWeight={700} />
    </Rect>
  );
}
