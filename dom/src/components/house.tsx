// House building blocks: backdrop/masthead, caption rail, panels, glyphs,
// packets, typewriter. Flat theme — no transparency on panels, no rounded
// corners, JetBrainsMono Nerd Font everywhere.
import { Circle, Line, Node, NodeProps, Rect, Txt, TxtProps } from "@motion-canvas/2d";
import { createRef, waitFor } from "@motion-canvas/core";
import { C, MONO } from "../theme";

// Font Awesome 6 (free solid) codepoints — validated against JetBrainsMono NF
export const FA = {
  user: "\uF007",
  users: "\uF0C0",
  userShield: "\uF505",
  userSecret: "\uF21B",
  userGear: "\uF4FE",
  userClock: "\uF4FD",
  clipboardList: "\uF46D",
  clipboardCheck: "\uF46C",
  database: "\uF1C0",
  hardDrive: "\uF0A0",
  server: "\uF233",
  boxes: "\uF468",
  box: "\uF466",
  warehouse: "\uF494",
  lock: "\uF023",
  unlock: "\uF09C",
  shieldHalved: "\uF132",
  fileInvoice: "\uF15B",
  fileLines: "\uF15C",
  fileCode: "\uF1C9",
  idBadge: "\uF2C1",
  idCard: "\uF2C2",
  link: "\uF0C1",
  check: "\uF00C",
  xmark: "\uF00D",
  circleCheck: "\uF058",
  circleXmark: "\uF057",
  circleQuestion: "\uF059",
  stamp: "\uF0E3",
  ban: "\uF05E",
  arrowRight: "\uF061",
  arrowLeft: "\uF060",
  arrowUp: "\uF062",
  arrowDown: "\uF063",
  eye: "\uF06E",
  eyeSlash: "\uF070",
  envelope: "\uF0E0",
  code: "\uF121",
  terminal: "\uF120",
  key: "\uF084",
  globe: "\uF0AC",
  laptop: "\uF109",
  bug: "\uF188",
  pen: "\uF304",
  bell: "\uF0F3",
  cartShopping: "\uF07A",
  paperPlane: "\uF1D8",
  cloud: "\uF0C2",
  sitemap: "\uF0E8",
  stopwatch: "\uF2F2",
  clock: "\uF017",
  hourglass: "\uF254",
  triangleExclamation: "\uF071",
  arrowsRotate: "\uF021",
  shuffle: "\uF074",
  towerBroadcast: "\uF519",
  doorClosed: "\uF52A",
  doorOpen: "\uF52B",
  bolt: "\uF0E7",
  house: "\uF015",
  building: "\uF1AD",
  listCheck: "\uF0AE",
  book: "\uF02D",
  dice: "\uF522",
  share: "\uF064",
  upload: "\uF093",
  download: "\uF019",
  file: "\uF15B",
  folder: "\uF07B",
  plug: "\uF1E6",
  compass: "\uF14E",
  rightFromBracket: "\uF2F5",
  fire: "\uF06D",
  wifi: "\uF1EB",
} as const;

export function glyph(cp: string, size = 40, color: string = C.mint, props: Partial<TxtProps> = {}) {
  return <Txt text={cp} fontFamily={MONO} fontSize={size} fill={color} {...props} />;
}

export function wrapText(text: string, max = 74): string {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max) {
      lines.push(line.trim());
      line = w;
    } else {
      line += " " + w;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.join("\n");
}

/** Canvas + faint grid + masthead (chapter tag left, series index right). */
export function Backdrop({
  tag,
  index,
  series = "XSS EXPLAINED",
}: {
  tag: string;
  index: string;
  series?: string;
}) {
  return (
    <>
      <Rect width={1920} height={1080} fill={C.canvas} />
      {[-830, -520, -210, 100, 410, 720].map((x) => (
        <Line points={[[x, -540], [x, 540]]} stroke={"#26332B42"} lineWidth={1} />
      ))}
      <Line points={[[-850, -484], [850, -484]]} stroke={C.rule} lineWidth={2} />
      <Rect x={-850} y={-497} width={8} height={26} fill={C.mint} />
      <Txt
        text={tag.toUpperCase()}
        x={-826}
        y={-484}
        offsetX={-1}
        fill={C.mint}
        fontFamily={MONO}
        fontSize={18}
        fontWeight={700}
        letterSpacing={2}
      />
      <Txt
        text={`${series}  /  ${index}`}
        x={850}
        y={-484}
        offsetX={1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={16}
        fontWeight={650}
      />
    </>
  );
}

/** Flat panel with header strip. */
export function Panel({
  x = 0,
  y = 0,
  w = 520,
  h = 340,
  title = "",
  icon = "",
  accent = C.rule,
  ...rest
}: NodeProps & { w?: number; h?: number; title?: string; icon?: string; accent?: string }) {
  return (
    <Rect x={x} y={y} width={w} height={h} fill={C.panel} stroke={accent} lineWidth={2} clip {...rest}>
      {title ? (
        <>
          <Rect width={w} height={44} y={-h / 2 + 22} fill={C.raised}>
            <Txt
              text={icon ? `${icon}  ${title}` : title}
              fill={accent}
              fontFamily={MONO}
              fontSize={21}
              x={-w / 2 + 20}
              offsetX={-1}
            />
          </Rect>
          <Rect width={w} height={2} y={-h / 2 + 44} fill={C.rule} />
        </>
      ) : null}
    </Rect>
  );
}

export function Tag({
  text,
  color = C.muted,
  size = 22,
  ...rest
}: NodeProps & { text: string; color?: string; size?: number }) {
  return (
    <Rect {...rest} height={46} paddingLeft={18} paddingRight={18} fill={C.raised} stroke={color} lineWidth={2} layout>
      <Txt text={text} fill={color} fontFamily={MONO} fontSize={size} />
    </Rect>
  );
}

/** Traveling data packet (request, cookie, token, …). */
export function Packet({
  label,
  sub = "",
  color = C.mintSoft,
  w = 430,
  ...rest
}: NodeProps & { label: string; sub?: string; color?: string; w?: number }) {
  const h = sub ? 84 : 60;
  return (
    <Node {...rest}>
      <Rect width={w} height={h} fill={C.raised} stroke={color} lineWidth={3}>
        {sub ? (
          <>
            <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={26} y={-16} />
            <Txt text={sub} fill={color} fontFamily={MONO} fontSize={21} y={18} />
          </>
        ) : (
          <Txt text={label} fill={color} fontFamily={MONO} fontSize={25} />
        )}
      </Rect>
      <Rect width={10} height={h} x={-w / 2 - 14} fill={color} />
    </Node>
  );
}

export function arrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string = C.mint,
  width = 3.5,
  dashed = false,
) {
  return (
    <Line
      points={[[x1, y1], [x2, y2]]}
      stroke={color}
      lineWidth={width}
      endArrow
      arrowSize={16}
      lineDash={dashed ? [10, 8] : undefined}
    />
  );
}

/** Simple flat person figure (head + torso + name tag). */
export function Person({
  name,
  color = C.mint,
  scale = 1,
  ...rest
}: NodeProps & { name: string; color?: string; scale?: number }) {
  return (
    <Node {...rest} scale={scale}>
      <Circle width={62} height={62} y={-74} fill={C.panel} stroke={color} lineWidth={3.5} />
      <Txt text={FA.user} fontFamily={MONO} fontSize={30} fill={color} y={-74} />
      <Rect width={116} height={104} y={-6} fill={C.panel} stroke={color} lineWidth={3.5} />
      <Txt text={FA.user} fontFamily={MONO} fontSize={34} fill={color} y={-10} />
      <Rect width={150} height={44} y={76} fill={C.canvas} stroke={color} lineWidth={2}>
        <Txt text={name} fill={color} fontFamily={MONO} fontSize={22} />
      </Rect>
    </Node>
  );
}

/** Typewriter into a Txt ref. */
export function* typeText(txt: Txt, text: string, cps = 42) {
  txt.text("");
  const per = 1 / cps;
  for (let i = 1; i <= text.length; i++) {
    txt.text(text.slice(0, i));
    yield* waitFor(per);
  }
}

/** Burned-in narration caption rail at the bottom of the frame. */
export class CaptionRail extends Node {
  public readonly txt = createRef<Txt>();

  public constructor(props?: NodeProps) {
    super(props ?? {});
    this.add(
      <Rect width={1760} height={190} y={442} fill={C.panel} stroke={C.rule} lineWidth={2}>
        <Rect x={-872} width={10} height={190} fill={C.mint} />
        <Txt
          ref={this.txt}
          width={1680}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={23}
          lineHeight={30}
          textAlign="center"
        />
      </Rect>,
    );
    this.opacity(0);
  }

  public set(text: string) {
    this.txt().text(wrapText(text, 112));
  }
}
