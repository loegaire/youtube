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
  server: "\uF233",
  boxes: "\uF468",
  box: "\uF466",
  lock: "\uF023",
  shieldHalved: "\uF132",
  fileLines: "\uF15C",
  fileCode: "\uF1C9",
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
  envelope: "\uF0E0",
  code: "\uF121",
  terminal: "\uF120",
  key: "\uF084",
  globe: "\uF0AC",
  laptop: "\uF109",
  bug: "\uF188",
  pen: "\uF304",
  bell: "\uF0F3",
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
  bolt: "\uF0E7",
  house: "\uF015",
  building: "\uF1AD",
  listCheck: "\uF0AE",
  book: "\uF02D",
  folder: "\uF07B",
  plug: "\uF1E6",
  compass: "\uF14E",
  fire: "\uF06D",
  database: "\uF1C0",
  gear: "\uF013",
  magnifier: "\uF002",
  flask: "\uF0C3",
  syringe: "\uF48E",
  puzzle: "\uF12E",
  filter: "\uF0B0",
  sliders: "\uF1DE",
  broom: "\uF51A",
  scissors: "\uF0C4",
  wand: "\uF72C",
  file: "\uF15B",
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
  series = "DESERIALIZATION EXPLAINED",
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
        fontSize={30}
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
        fontSize={30}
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
              fontSize={30}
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

/** Traveling data packet (request, payload, …). */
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
            <Txt text={label} fill={C.ink} fontFamily={MONO} fontSize={30} y={-16} />
            <Txt text={sub} fill={color} fontFamily={MONO} fontSize={30} y={18} />
          </>
        ) : (
          <Txt text={label} fill={color} fontFamily={MONO} fontSize={30} />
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

/** Typewriter into a Txt ref. */
export function* typeText(txt: Txt, text: string, cps = 42) {
  txt.text("");
  const per = 1 / cps;
  for (let i = 1; i <= text.length; i++) {
    txt.text(text.slice(0, i));
    yield* waitFor(per);
  }
}

/**
 * Split a shot's narration sentence into caption cues that fit the rail: one
 * sentence per cue, and any sentence over ~110 chars broken at a comma (or at
 * the word nearest the middle) so a cue never needs more than two lines.
 */
export function captionCues(text: string, maxChars = 110): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.?!])\s+/);
  const cues: string[] = [];
  for (const s of sentences) {
    if (s.length <= maxChars) {
      cues.push(s);
      continue;
    }
    const parts = s.split(/(?<=,;:)\s+/);
    let cur = "";
    for (const p of parts) {
      if (cur && (cur + " " + p).length > maxChars) {
        cues.push(cur);
        cur = p;
      } else {
        cur = cur ? cur + " " + p : p;
      }
    }
    if (cur) cues.push(cur);
  }
  // merge a short final cue back into its predecessor (avoids a 2-word flash)
  const out: string[] = [];
  for (const c of cues) {
    const last = out[out.length - 1];
    if (last && c.split(" ").length <= 3 && (last + " " + c).length <= maxChars * 1.6) {
      out[out.length - 1] = last + " " + c;
    } else {
      out.push(c);
    }
  }
  return out;
}

/** Burned-in narration caption rail (one cue at a time, two lines maximum). */
export class CaptionRail extends Node {
  public readonly txt = createRef<Txt>();
  private box = createRef<Rect>();
  private edge = createRef<Rect>();

  public constructor(props?: NodeProps) {
    super(props ?? {});
    this.add(
      <Rect ref={this.box} width={940} height={220} y={0} fill={"#111713B8"} lineWidth={0}>
        <Rect ref={this.edge} x={-450} width={12} height={220} fill={C.mint} />
        <Txt
          ref={this.txt}
          width={880}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={42}
          lineHeight={52}
          textAlign="center"
        />
      </Rect>,
    );
    this.opacity(0);
  }

  public set(text: string) {
    const wrapped = wrapText(text, 36);
    this.txt().text(wrapped);
    const lines = wrapped ? wrapped.split("\n").length : 0;
    const h = Math.min(240, Math.max(96, lines * 52 + 48));
    this.box().height(h).y(0); // reset the baked y=442 trap
    this.edge().height(h);
    this.y(870 - h / 2); // panel bottom edge at y=+870 (centre origin)
  }
}



/** Vertical canvas + short-only header (topic tag, index, rule). */
export function ShortBackdrop({ tag, index }: { tag: string; index: string }) {
  return (
    <>
      <Rect width={1080} height={1920} fill={C.canvas} />
      {[-330, -110, 110, 330].map((x) => (
        <Line key={String(x)} points={[[x, -960], [x, 960]]} stroke={"#26332B38"} lineWidth={1} />
      ))}
      <Rect x={-470} y={-836} width={12} height={40} fill={C.mint} />
      <Txt text={tag.toUpperCase()} x={-444} y={-816} offsetX={-1} fill={C.mint} fontFamily={MONO} fontSize={34} fontWeight={700} letterSpacing={5} />
      <Txt text={index} x={470} y={-816} offsetX={1} fill={C.muted} fontFamily={MONO} fontSize={30} fontWeight={650} letterSpacing={3} />
      <Line points={[[-470, -780], [470, -780]]} stroke={C.rule} lineWidth={2} />
    </>
  );
}
