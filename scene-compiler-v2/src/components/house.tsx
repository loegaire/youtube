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
  // long unbroken tokens (URLs, JSON keys, paths) are hard-split so they can
  // never run past the panel edge
  const out: string[] = [];
  for (const l of lines) {
    let rest = l;
    while (rest.length > max) {
      // break long tokens at a natural boundary near the limit
      let cutAt = -1;
      for (let k = max; k > Math.floor(max * 0.6); k--) {
        if (",/;?&=_-".includes(rest[k - 1])) {
          cutAt = k;
          break;
        }
      }
      if (cutAt < 0) cutAt = max;
      out.push(rest.slice(0, cutAt));
      rest = rest.slice(cutAt);
    }
    if (rest) out.push(rest);
  }
  return out.join("\n");
}

/** Canvas + faint grid + masthead.
 *
 * BEGINNER EXPLAINER RULES (A2): the HUD shows CONTENT, never template names.
 * Left chip = the chapter name only ("1 · THE FLAW"). Right chip = a static
 * "BLOCK n OF 15". No beat counters (they strobed), no PART/zone/layout words
 * (LOWER THIRD / L/R SPLIT / FULL / QUIZ CARD never appear on screen).
 */
export function Backdrop({
  chapter,
  blockNo,
  totalBlocks,
  context = "",
  series = "OAUTH EXPLAINED",
}: {
  chapter: string;
  blockNo: number;
  totalBlocks: number;
  context?: string;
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
        text={chapter.toUpperCase()}
        x={-826}
        y={-484}
        offsetX={-1}
        fill={C.mint}
        fontFamily={MONO}
        fontSize={20}
        fontWeight={700}
        letterSpacing={2}
      />
      {context ? (
        <Txt
          text={context}
          x={-826}
          y={-456}
          offsetX={-1}
          fill={C.amber}
          fontFamily={MONO}
          fontSize={24}
          fontWeight={600}
        />
      ) : null}
      <Txt
        text={blockNo > 0 ? `${series}  ·  BLOCK ${blockNo} OF ${totalBlocks}` : series}
        x={850}
        y={-484}
        offsetX={1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={17}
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

/** Burned-in narration caption rail: the captions.srt CUE (full sentence), two
 *  lines maximum at 44 px on a dark plate (A10). The beat's own text fragment
 *  NEVER lands here — only the cue text the emitter passes in. */
export class CaptionRail extends Node {
  public readonly txt = createRef<Txt>();

  public constructor(props?: NodeProps) {
    super(props ?? {});
    this.add(
      <Rect width={1800} height={124} y={398} fill={"#0C110D"} stroke={C.rule} lineWidth={2}>
        <Rect x={-892} width={10} height={124} fill={C.mint} />
        <Txt
          ref={this.txt}
          width={1710}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={42}
          lineHeight={50}
          textAlign="center"
        />
      </Rect>,
    );
    this.opacity(0);
  }

  public set(text: string) {
    // 44 px mono fits ~62 chars across the 1710 px rail; two lines is the hard
    // maximum, so a cue that would need three lines is trimmed at a word.
    // 42 px mono fits ~66 chars across the 1710 px rail; the emitter already
    // paginates a long cue into <=132-char clauses, so two lines never clip.
    const lines = wrapText(text, 66).split("\n");
    if (lines.length > 2) lines[1] = lines[1].replace(/[.,;:]?$/, "…");
    this.txt().text(lines.slice(0, 2).join("\n"));
  }
}
