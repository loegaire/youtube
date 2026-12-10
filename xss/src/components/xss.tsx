// XSS domain primitives: palace gate + scrolls, cookie jar / storage vault,
// conveyor + HTML parser head + mode switch, DevTools window, route chambers,
// filter gate, quiz options, verification checklist, alert box, focus ring,
// incognito badge, glass case, nonce seal. All flat house theme — square
// corners, opaque fills, semantic strokes (script.md color code).
import {
  Circle,
  Line,
  Node,
  NodeProps,
  Rect,
  Txt,
  TxtProps,
} from "@motion-canvas/2d";
import { createRef } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";

// Font Awesome 6 (free solid) codepoints added for this video — eyeball in QA
export const FAX = {
  scroll: "\uF70F",
  gear: "\uF013",
  glasses: "\uF530",
  magnifier: "\uF002",
  crown: "\uF521",
  cookie: "\uF563",
  archive: "\uF187",
  flask: "\uF0C3",
  rook: "\uF447",
  landmark: "\uF66F",
  chess: "\uF437",
} as const;

export function xglyph(
  cp: string,
  size = 40,
  color: string = C.mint,
  props: Partial<TxtProps> = {},
) {
  return <Txt text={cp} fontFamily={MONO} fontSize={size} fill={color} {...props} />;
}

/** Label chip: small raised box with bold mono text. */
export function Chip({
  text,
  color = C.mint,
  size = 20,
  w,
  fill = C.raised,
  ...rest
}: NodeProps & { text: string; color?: string; size?: number; w?: number; fill?: string }) {
  return (
    <Rect
      {...rest}
      height={44}
      paddingLeft={16}
      paddingRight={16}
      fill={fill}
      stroke={color}
      lineWidth={2}
      layout
      alignItems="center"
      gap={10}
    >
      <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} fontWeight={700} width={w} />
    </Rect>
  );
}

/** Ornate palace gate: towers, crenellations, portcullis bars, royal seal. */
export class PalaceGate extends Node {
  public readonly portcullis = createRef<Rect>();
  public readonly seal = createRef<Node>();
  public readonly arch = createRef<Rect>();

  public constructor(props?: NodeProps & { w?: number; h?: number; label?: string }) {
    const { w = 660, h = 600, label = "THE BROWSER", ...rest } = props ?? {};
    super(rest);
    const towerW = 110;
    const archW = w - 2 * towerW - 40;
    const archH = h - 180;
    this.add(
      <Node>
        {/* side towers with crenellations */}
        {[-1, 1].map((s) => (
          <Node x={s * (w / 2 - towerW / 2)}>
            <Rect width={towerW} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5} />
            {[-2, -1, 0, 1, 2].map((k) => (
              <Rect width={16} height={22} x={k * 22} y={-h / 2 - 11} fill={C.panel} stroke={C.rule} lineWidth={2} />
            ))}
            <Txt text={FAX.rook} fill={C.dim} fontFamily={MONO} fontSize={40} y={-h / 2 + 60} />
            <Txt text={FAX.rook} fill={C.dim} fontFamily={MONO} fontSize={40} y={h / 2 - 60} />
          </Node>
        ))}
        {/* wall behind the arch */}
        <Rect width={archW + 40} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5} />
        {/* arch opening + portcullis */}
        <Rect
          ref={this.arch}
          width={archW}
          height={archH}
          y={40}
          fill={C.canvas}
          stroke={C.rule}
          lineWidth={3}
          clip
        >
          <Rect ref={this.portcullis} width={archW} height={archH} y={0} fill={C.canvas}>
            {[-2, -1, 0, 1, 2].map((k) => (
              <Rect width={9} height={archH} x={k * (archW / 5.2)} fill={C.rule} />
            ))}
            <Rect width={archW} height={8} y={-60} fill={C.rule} />
            <Rect width={archW} height={8} y={40} fill={C.rule} />
          </Rect>
        </Rect>
        {/* royal seal above the arch */}
        <Node ref={this.seal} y={-h / 2 + 74}>
          <Circle width={104} height={104} fill={C.panel} stroke={C.seal} lineWidth={3.5} />
          <Txt text={FAX.crown} fill={C.seal} fontFamily={MONO} fontSize={42} y={-6} />
          <Txt text="DECREES" fill={C.seal} fontFamily={MONO} fontSize={13} letterSpacing={2} y={26} />
        </Node>
        <Node y={h / 2 - 26}>
          <Chip text={label} color={C.mint} size={19} />
        </Node>
      </Node>,
    );
  }
}

/** Royal decree scroll: parchment panel, text rules, wax seal. */
export function ScrollDecree({ w = 320, seal = true, ...rest }: NodeProps & { w?: number; seal?: boolean }) {
  const h = 190;
  return (
    <Node {...rest}>
      <Rect width={w} height={h} fill={C.raised} stroke={C.mintSoft} lineWidth={2.5}>
        <Rect width={w} height={18} y={-h / 2 + 9} fill={C.panel} />
        <Rect width={w} height={18} y={h / 2 - 9} fill={C.panel} />
        {[0, 1, 2].map((k) => (
          <Rect width={w - 110} height={9} x={-18} y={-38 + k * 30} fill={C.mintSoft} />
        ))}
        <Rect width={w - 170} height={9} x={-38} y={52} fill={C.mintSoft} />
        <Txt text={FAX.scroll} fill={C.mint} fontFamily={MONO} fontSize={30} x={w / 2 - 62} y={-46} />
      </Rect>
      {seal ? (
        <Node x={w / 2 - 44} y={h / 2 - 44}>
          <Circle width={52} height={52} fill={C.coral} stroke={C.canvas} lineWidth={3} />
          <Txt text={FAX.crown} fill={C.canvas} fontFamily={MONO} fontSize={22} />
        </Node>
      ) : null}
    </Node>
  );
}

/** Cookie jar: lid, jar body, three cookies, label. */
export class CookieJar extends Node {
  public constructor(props?: NodeProps & { label?: string }) {
    const { label = "SESSION", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Rect width={250} height={230} y={20} fill={C.panel} stroke={C.mint} lineWidth={3} clip>
          {[-1, 0, 1].map((k) => (
            <Node x={k * 62} y={k === 0 ? 46 : k * 30}>
              <Circle width={74} height={74} fill={C.raised} stroke={C.amber} lineWidth={3} />
              <Txt text={FAX.cookie} fill={C.amber} fontFamily={MONO} fontSize={34} />
            </Node>
          ))}
        </Rect>
        <Rect width={280} height={38} y={-108} fill={C.raised} stroke={C.mint} lineWidth={3} />
        <Node y={168}>
          <Chip text={`${FA.lock}  ${label}`} color={C.mint} size={19} />
        </Node>
      </Node>,
    );
  }
}

/** Storage vault: circular door with spokes, label. */
export class StorageVault extends Node {
  public constructor(props?: NodeProps & { label?: string }) {
    const { label = "LOCALSTORAGE", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Rect width={270} height={250} y={10} fill={C.panel} stroke={C.silver} lineWidth={3}>
          <Circle width={130} height={130} fill={C.canvas} stroke={C.amber} lineWidth={3.5} />
          <Txt text={FA.key} fill={C.amber} fontFamily={MONO} fontSize={40} />
          {[0, 45, 90, 135].map((a) => (
            <Line
              points={[
                [52 * Math.cos((a * Math.PI) / 180), 52 * Math.sin((a * Math.PI) / 180)],
                [64 * Math.cos((a * Math.PI) / 180), 64 * Math.sin((a * Math.PI) / 180)],
              ]}
              stroke={C.amber}
              lineWidth={4}
            />
          ))}
        </Rect>
        <Node y={158}>
          <Chip text={`${FA.database}  ${label}`} color={C.silver} size={19} />
        </Node>
      </Node>,
    );
  }
}

/** Conveyor belt with rollers. Items are added by scenes on top. */
export function Conveyor({ w = 1500, y = 200, ...rest }: NodeProps & { w?: number }) {
  return (
    <Node y={y} {...rest}>
      <Rect width={w} height={26} fill={C.raised} stroke={C.rule} lineWidth={2.5} />
      {Array.from({ length: Math.floor(w / 90) }, (_, i) => (
        <Circle width={18} height={18} x={-w / 2 + 45 + i * 90} y={22} fill={C.canvas} stroke={C.rule} lineWidth={2} />
      ))}
      {[-1, 1].map((s) => (
        <Rect width={14} height={44} x={s * (w / 2 - 40)} y={54} fill={C.panel} stroke={C.rule} lineWidth={2} />
      ))}
    </Node>
  );
}

/** Parser reading head scanning a character strip; carries a mode lever. */
export class ParserHead extends Node {
  public readonly lever = createRef<Node>();
  public constructor(props?: NodeProps & {}) {
    super(props ?? {});
    this.add(
      <Node>
        <Rect width={120} height={78} fill={C.panel} stroke={C.mint} lineWidth={3}>
          <Txt text={FAX.magnifier} fill={C.mint} fontFamily={MONO} fontSize={34} y={-4} />
        </Rect>
        <Line points={[[0, 39], [0, 64]]} stroke={C.mint} lineWidth={4} />
      </Node>,
    );
  }
}

/** DevTools window: title bar, left tab rail (Elements/Console/Application/Network),
 *  content area. Scenes add body content to `content()` and call activate(i). */
export class DevTools extends Node {
  public readonly content = createRef<Rect>();
  public readonly tabs: { chip: Rect; label: Txt }[] = [];
  private readonly tabChips: Rect[] = [];
  private readonly tabLabels: Txt[] = [];
  private static readonly TABS: [string, string][] = [
    [FA.code, "ELEMENTS"],
    [FA.terminal, "CONSOLE"],
    [FA.database, "APPLICATION"],
    [FA.towerBroadcast, "NETWORK"],
  ];

  public constructor(props?: NodeProps & { w?: number; h?: number; host?: string }) {
    const { w = 760, h = 560, host = "app.example.com", ...rest } = props ?? {};
    super(rest);
    const railW = 190;
    const barH = 44;
    this.add(
      <Rect width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2.5} clip>
        <Rect width={w} height={barH} y={-h / 2 + barH / 2} fill={C.raised}>
          <Txt
            text={`${FA.bug}  DEVTOOLS — ${host}`}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={19}
            fontWeight={700}
            x={-w / 2 + 18}
            offsetX={-1}
          />
        </Rect>
        <Rect width={w} height={2} y={-h / 2 + barH} fill={C.rule} />
        <Rect ref={this.content} width={w - railW} height={h - barH} x={railW / 2} y={barH / 2} fill={C.canvas} clip />
      </Rect>,
    );
    // tab rail, built imperatively (JSX-map refs are null at construction)
    for (let i = 0; i < DevTools.TABS.length; i++) {
      const [icon, name] = DevTools.TABS[i];
      const chip = new Rect({
        width: railW - 20,
        height: 58,
        x: -(railW / 2) + 10,
        y: -h / 2 + barH + 30 + i * 66,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
        layout: true,
        alignItems: "center",
        paddingLeft: 14,
        gap: 12,
      });
      const label = new Txt({
        text: `${icon}  ${name}`,
        fill: C.muted,
        fontFamily: MONO,
        fontSize: 17,
        fontWeight: 700,
      });
      chip.add(label);
      this.add(chip);
      this.tabChips.push(chip);
      this.tabLabels.push(label);
      this.tabs.push({ chip, label });
    }
    this.activate(0);
  }

  public activate(i: number) {
    for (let k = 0; k < this.tabChips.length; k++) {
      const active = k === i;
      this.tabChips[k].fill(active ? C.raised : C.canvas);
      this.tabChips[k].stroke(active ? C.mint : C.rule);
      this.tabLabels[k].fill(active ? C.mint : C.dim);
    }
  }
}

/** Attack route chamber: mirrored corridor / stone vault / glass laboratory. */
export function RouteChamber({
  variant,
  label,
  icon,
  w = 460,
  h = 360,
  ...rest
}: NodeProps & { variant: "mirror" | "vault" | "lab"; label: string; icon: string; w?: number; h?: number }) {
  const accent = variant === "mirror" ? C.mint : variant === "vault" ? C.amber : C.mintSoft;
  return (
    <Node {...rest}>
      <Rect width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2.5} clip>
        {variant === "mirror" &&
          [0, 1, 2].map((k) => (
            <Line
              points={[[w / 2 - 60 - k * 46, -h / 2 + 14], [w / 2 - 18 - k * 46, h / 2 - 14]]}
              stroke={C.rule}
              lineWidth={3}
            />
          ))}
        {variant === "vault" &&
          Array.from({ length: 4 }, (_, r) => (
            <Line points={[[-w / 2, -h / 2 + 50 + r * 88], [w / 2, -h / 2 + 50 + r * 88]]} stroke={C.rule} lineWidth={2} />
          ))}
        {variant === "lab" &&
          [-2, -1, 0, 1].map((k) => (
            <Line points={[[k * 90, -h / 2], [k * 90, h / 2]]} stroke={C.rule} lineWidth={1.5} />
          ))}
      </Rect>
      <Node y={-h / 2 + 34}>
        <Chip text={`${icon}  ${label}`} color={accent} size={20} />
      </Node>
    </Node>
  );
}

/** Iron filter gate: chains, beam with teeth, label. Move with position tweens. */
export class FilterGate extends Node {
  public constructor(props?: NodeProps & { w?: number; label?: string }) {
    const { w = 760, label = "FILTER: BLOCK <script>", ...rest } = props ?? {};
    super(rest);
    const beamH = 84;
    this.add(
      <Node>
        {[-1, 1].map((s) => (
          <Line points={[[s * (w / 2 - 60), -beamH / 2 - 160], [s * (w / 2 - 60), -beamH / 2]]} stroke={C.dim} lineWidth={5} />
        ))}
        <Rect width={w} height={beamH} fill={C.raised} stroke={C.silver} lineWidth={3}>
          {Array.from({ length: Math.floor(w / 56) }, (_, i) => (
            <Rect width={10} height={18} x={-w / 2 + 28 + i * 56} y={-beamH / 2 - 9} fill={C.silver} />
          ))}
          <Txt text={label} fill={C.coral} fontFamily={MONO} fontSize={24} fontWeight={800} y={-beamH / 2 + 24} />
          <Txt text={`${FA.ban}  DROP ZONE`} fill={C.muted} fontFamily={MONO} fontSize={17} y={beamH / 2 - 22} />
        </Rect>
      </Node>,
    );
  }
}

/** Quiz answer option row with letter chip; highlight() marks correctness. */
export class QuizOption extends Node {
  public readonly rowRect = createRef<Rect>();
  public readonly mark = createRef<Txt>();
  public constructor(props?: NodeProps & { letter: string; text: string; w?: number; fs?: number }) {
    const { letter = "", text = "", w = 1240, fs = 24, ...rest } = props ?? {};
    super(rest);
    const lines = wrapText(text, Math.floor((w - 200) / (fs * 0.604)));
    const h = Math.max(64, lines.split("\n").length * 32 + 28);
    this.add(
      <Rect ref={this.rowRect} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Rect width={56} height={h} x={-w / 2 + 28} fill={C.canvas} stroke={C.rule} lineWidth={2}>
          <Txt text={letter} fill={C.muted} fontFamily={MONO} fontSize={30} fontWeight={800} />
        </Rect>
        <Txt
          ref={this.mark}
          text={lines}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={fs}
          width={w - 140}
          textAlign="left"
          x={(w - 140) / 2 - w / 2 + 112}
        />
      </Rect>,
    );
  }
  public highlight(ok: boolean) {
    const color = ok ? C.safe : C.dim;
    this.rowRect().stroke(color);
    this.mark().fill(ok ? C.safe : C.dim);
    this.rowRect().lineWidth(ok ? 3.5 : 2);
  }
}

/** Numbered verification checklist panel with per-row activation. */
export class CheckPanel extends Node {
  public readonly rows: { box: Rect; title: Txt; sub: Txt; num: Txt; mark: Txt }[] = [];
  public constructor(props?: NodeProps & { items: [string, string][]; w?: number; rowH?: number }) {
    const { items = [], w = 560, rowH = 96, ...rest } = props ?? {};
    super(rest);
    const h = items.length * (rowH + 12) + 8;
    const shell = new Rect({
      width: w,
      height: h,
      fill: C.panel,
      stroke: C.rule,
      lineWidth: 2.5,
      clip: true,
    });
    this.add(shell);
    for (let i = 0; i < items.length; i++) {
      const [title, sub] = items[i];
      const y = -h / 2 + (rowH + 12) * i + rowH / 2 + 10;
      const box = new Rect({
        width: w - 24,
        height: rowH,
        y,
        fill: C.canvas,
        stroke: C.rule,
        lineWidth: 2,
      });
      const num = new Txt({
        text: `0${i + 1}`,
        fill: C.seal,
        fontFamily: MONO,
        fontSize: 30,
        fontWeight: 800,
        x: -w / 2 + 52,
      });
      const titleT = new Txt({
        text: title,
        fill: C.ink,
        fontFamily: MONO,
        fontSize: 23,
        fontWeight: 700,
        x: -w / 2 + 96,
        y: y - 18,
        offsetX: -1,
      });
      const subT = new Txt({
        text: sub,
        fill: C.muted,
        fontFamily: MONO,
        fontSize: 17,
        x: -w / 2 + 96,
        y: y + 16,
        offsetX: -1,
      });
      const mark = new Txt({
        text: "",
        fill: C.safe,
        fontFamily: MONO,
        fontSize: 32,
        x: w / 2 - 54,
      });
      box.add(num);
      box.add(titleT);
      box.add(subT);
      box.add(mark);
      this.add(box);
      this.rows.push({ box, title: titleT, sub: subT, num, mark });
    }
  }
  public setActive(i: number) {
    for (let k = 0; k < this.rows.length; k++) {
      this.rows[k].box.stroke(k === i ? C.mint : C.rule);
      this.rows[k].num.fill(k === i ? C.seal : C.dim);
    }
  }
  public checkOff(i: number) {
    this.rows[i].mark.text(FA.circleCheck);
  }
}

/** Native JS alert dialog: "{origin} says" + message + OK button. */
export class AlertBox extends Node {
  public readonly msg = createRef<Txt>();
  public readonly origin = createRef<Txt>();
  public constructor(props?: NodeProps & { w?: number; origin?: string; message?: string }) {
    const { w = 540, origin = "app.example.com", message = "1", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Rect width={w} height={170} fill={C.panel} stroke={C.amber} lineWidth={3}>
        <Rect width={w} height={44} y={-63} fill={C.raised}>
          <Txt ref={this.origin} text={`${FA.globe}  ${origin} says`} fill={C.muted} fontFamily={MONO} fontSize={19} x={-w / 2 + 16} offsetX={-1} />
        </Rect>
        <Txt ref={this.msg} text={message} fill={C.ink} fontFamily={MONO} fontSize={26} y={-8} />
        <Rect width={110} height={40} y={56} fill={C.raised} stroke={C.mint} lineWidth={2}>
          <Txt text="OK" fill={C.mint} fontFamily={MONO} fontSize={20} fontWeight={800} />
        </Rect>
      </Rect>,
    );
  }
}

/** Incognito badge: glasses glyph + zero-extensions note. */
export function IncognitoBadge(props: NodeProps & { w?: number }) {
  const { w = 560, ...rest } = props;
  return (
    <Node {...rest}>
      <Rect width={w} height={110} fill={C.panel} stroke={C.mintSoft} lineWidth={2.5}>
        <Txt text={FAX.glasses} fill={C.mintSoft} fontFamily={MONO} fontSize={52} x={-w / 2 + 70} />
        <Txt text="INCOGNITO WINDOW" fill={C.ink} fontFamily={MONO} fontSize={26} fontWeight={800} x={40} y={-22} offsetX={-1} />
        <Txt text="0 EXTENSIONS  ·  FRESH PROFILE" fill={C.muted} fontFamily={MONO} fontSize={18} x={40} y={20} offsetX={-1} />
      </Rect>
    </Node>
  );
}

/** Glass containment case with shine lines and a bottom label. */
export function GlassCase({
  w = 420,
  h = 240,
  label = "CONTEXT-AWARE ENCODING",
  ...rest
}: NodeProps & { w?: number; h?: number; label?: string }) {
  return (
    <Node {...rest}>
      <Rect width={w} height={h} fill={C.canvas} stroke={C.mintSoft} lineWidth={3} clip>
        <Line points={[[-w / 2 + 24, h / 2 - 30], [-w / 2 + 70, h / 2 - 90]]} stroke={C.rule} lineWidth={3} />
        <Line points={[[-w / 2 + 44, h / 2 - 18], [-w / 2 + 104, h / 2 - 96]]} stroke={C.rule} lineWidth={2} />
      </Rect>
      <Node y={h / 2 + 34}>
        <Chip text={label} color={C.mintSoft} size={18} />
      </Node>
    </Node>
  );
}

/** Burst of shatter fragments at (x, y); returns the nodes for tweening. */
export function makeFragments(world: Node, x: number, y: number, n = 12, color = C.coral): Node[] {
  const frags: Node[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random();
    const dist = 90 + Math.random() * 130;
    const size = 8 + Math.random() * 16;
    const f = new Node({ x, y, opacity: 0, rotation: Math.random() * 90 });
    f.add(new Rect({ width: size, height: size * 0.6, fill: color }));
    world.add(f);
    (f as Node & { vx: number; vy: number }).vx = Math.cos(a) * dist;
    (f as Node & { vx: number; vy: number }).vy = Math.sin(a) * dist - 60;
    frags.push(f);
  }
  return frags;
}

/** Nonce CSP seal: double ring + key glyph, ring rotates in-scene. */
export class NonceSeal extends Node {
  public readonly ring = createRef<Circle>();
  public constructor(props?: NodeProps & { label?: string }) {
    const { label = "STRICT NONCE CSP", ...rest } = props ?? {};
    super(rest);
    this.add(
      <Node>
        <Circle ref={this.ring} width={230} height={230} stroke={C.seal} lineWidth={6} lineDash={[16, 12]} />
        <Circle width={168} height={168} fill={C.panel} stroke={C.seal} lineWidth={3} />
        <Txt text={FA.key} fill={C.seal} fontFamily={MONO} fontSize={54} y={-12} />
        <Txt text="NONCE" fill={C.seal} fontFamily={MONO} fontSize={19} fontWeight={800} y={38} letterSpacing={3} />
        <Node y={148}>
          <Chip text={label} color={C.seal} size={19} />
        </Node>
      </Node>,
    );
  }
}
