// SQLi-specific reusable primitives for the recipe/ingredients lane metaphor.
import { Line, Rect, Txt } from "@motion-canvas/2d";
import type { ReferenceReceiver } from "@motion-canvas/core";
import { waitFor } from "@motion-canvas/core";
import type { SimpleSignal } from "@motion-canvas/core";
import { C, MONO } from "../theme";
import { Panel } from "./house";

// At MONO fontSize 21 an advance is ~12.6px; 13.6 gives comfortable tile padding.
export function tileWidth(text: string) {
  return text.length * 13.6 + 10;
}

// Contiguous ribbon layout: centers of adjacent tiles, total width centered on 0.
export function ribbonLayout(texts: string[], gap = 8) {
  const widths = texts.map(tileWidth);
  const total =
    widths.reduce((sum, width) => sum + width, 0) + gap * (texts.length - 1);
  let edge = -total / 2;
  return texts.map((_, i) => {
    const x = edge + widths[i] / 2;
    edge += widths[i] + gap;
    return x;
  });
}

// Type text into a signal char by char — the typing effect used in every field.
export function* typeInto(
  field: SimpleSignal<string>,
  text: string,
  seconds: number,
) {
  const per = seconds / Math.max(1, text.length);
  for (let i = 1; i <= text.length; i += 1) {
    field(text.slice(0, i));
    yield* waitFor(per);
  }
}

// A single token tile of the query ribbon. `tone` is a color signal: tiles
// start mint (ingredients) and tween amber as they cross into the recipe lane.
function toneFill(tone: string) {
  const fills: Record<string, string> = {
    [C.amber]: "#D8BE7318",
    [C.coral]: "#F0786E18",
    [C.mintSoft]: "#B3D8C214",
  };
  return fills[tone] ?? "#8CCB9A14";
}

export function QueryTile({
  text,
  x = 0,
  y = 0,
  tone = C.mint,
  width = 0,
  ref,
}: {
  text: string | (() => string);
  x?: number;
  y?: number;
  tone?: string | (() => string);
  width?: number;
  ref?: ReferenceReceiver<Rect>;
}) {
  const toneOf = () => (typeof tone === "function" ? tone() : tone);
  const textOf = () => (typeof text === "function" ? text() : text);
  return (
    <Rect
      ref={ref}
      x={x}
      y={y}
      width={width || tileWidth(textOf())}
      height={44}
      radius={4}
      fill={() => toneFill(toneOf())}
      stroke={() => toneOf()}
      lineWidth={2}
    >
      <Txt
        text={textOf}
        fill={() => toneOf()}
        fontFamily={MONO}
        fontSize={21}
        fontWeight={750}
      />
    </Rect>
  );
}

// The two-lane metaphor: amber RECIPE lane above, mint INGREDIENTS lane below.
export function LaneStage({
  y = 0,
  labelRecipe = "RECIPE — CODE",
  labelData = "INGREDIENTS — DATA",
  width = 1560,
  height = 560,
  ref,
  children,
}: {
  y?: number;
  labelRecipe?: string;
  labelData?: string;
  width?: number;
  height?: number;
  ref?: ReferenceReceiver<Rect>;
  children?: any;
}) {
  return (
    <Rect
      ref={ref}
      y={y}
      width={width}
      height={height}
      radius={6}
      fill={C.panel}
      stroke={C.rule}
      lineWidth={2}
    >
      <Line
        points={[
          [-width / 2 + 30, -90],
          [width / 2 - 30, -90],
        ]}
        stroke={C.amber}
        lineWidth={3}
      />
      <Line
        points={[
          [-width / 2 + 30, 110],
          [width / 2 - 30, 110],
        ]}
        stroke={C.mint}
        lineWidth={3}
      />
      <Txt
        text={labelRecipe}
        x={-width / 2 + 40}
        y={-132}
        offsetX={-1}
        fill={C.amber}
        fontFamily={MONO}
        fontSize={17}
        fontWeight={800}
        letterSpacing={1.4}
      />
      <Txt
        text={labelData}
        x={-width / 2 + 40}
        y={152}
        offsetX={-1}
        fill={C.mint}
        fontFamily={MONO}
        fontSize={17}
        fontWeight={800}
        letterSpacing={1.4}
      />
      {children}
    </Rect>
  );
}

// The database engine block: a blind chef that reads recipes and emits rows.
export function DatabaseEngine({
  x = 0,
  y = 0,
  scanning = () => false,
  ref,
}: {
  x?: number;
  y?: number;
  scanning?: boolean | (() => boolean);
  ref?: ReferenceReceiver<Rect>;
}) {
  const scanningOf = () =>
    typeof scanning === "function" ? scanning() : scanning;
  return (
    <Rect
      ref={ref}
      x={x}
      y={y}
      width={250}
      height={190}
      radius={6}
      fill={C.raised}
      stroke={C.mintSoft}
      lineWidth={3}
    >
      <Txt
        text={"\u{F1C0}"}
        y={-46}
        fill={C.mintSoft}
        fontFamily={MONO}
        fontSize={52}
      />
      <Txt
        text={"SQL ENGINE"}
        y={16}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={15}
        fontWeight={800}
        letterSpacing={1.5}
      />
      <Rect y={56} width={170} height={10} radius={5} fill={C.rule}>
        <Rect
          x={() => -85 + (scanningOf() ? 68 : 0)}
          width={34}
          height={10}
          radius={5}
          fill={C.mint}
        />
      </Rect>
      <Txt
        text={() => (scanningOf() ? "reading recipe" : "idle")}
        y={92}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={13}
      />
    </Rect>
  );
}

// A hard-edged login input field with label, value signal, and blinking cursor.
export function LoginField({
  label,
  value = () => "",
  x = 0,
  y = 0,
  width = 520,
  showCursor = () => false,
  ref,
}: {
  label: string;
  value?: string | (() => string);
  x?: number;
  y?: number;
  width?: number;
  showCursor?: boolean | (() => boolean);
  ref?: ReferenceReceiver<Rect>;
}) {
  const currentText = () => (typeof value === "function" ? value() : value);
  const cursorOf = () =>
    typeof showCursor === "function" ? showCursor() : showCursor;
  return (
    <Rect
      ref={ref}
      x={x}
      y={y}
      width={width}
      height={92}
      radius={4}
      fill={C.raised}
      stroke={C.rule}
      lineWidth={2}
    >
      <Txt
        text={label}
        x={-width / 2 + 24}
        y={-28}
        offsetX={-1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={15}
        fontWeight={700}
      />
      <Txt
        text={() => currentText() + (cursorOf() ? "\u258C" : "")}
        x={-width / 2 + 24}
        y={16}
        offsetX={-1}
        fill={C.ink}
        fontFamily={MONO}
        fontSize={28}
        fontWeight={700}
      />
    </Rect>
  );
}

function slotFill(word: string | undefined, blocked: boolean) {
  if (word === undefined) return "#00000000";
  return blocked ? "#F0786E30" : C.raised;
}

function slotStroke(word: string | undefined, blocked: boolean) {
  if (word === undefined) return "#26332B88";
  return blocked ? C.coral : C.rule;
}

function slotText(word: string | undefined, blocked: boolean) {
  if (word === undefined) return C.dim;
  return blocked ? C.coral : C.muted;
}

// The filter gate: a fixed 3×3 ban grid; banned slots glow coral as rounds accumulate.
export function FilterCard({
  words,
  x = 0,
  y = 0,
  blocked = () => [],
  ref,
}: {
  words: string[];
  x?: number;
  y?: number;
  blocked?: () => string[];
  ref?: ReferenceReceiver<Rect>;
}) {
  return (
    <Panel ref={ref} x={x} y={y} width={560} height={360} stroke={C.amber}>
      <Txt
        text={"FILTER — banned this round"}
        x={-256}
        y={-140}
        offsetX={-1}
        fill={C.amber}
        fontFamily={MONO}
        fontSize={17}
        fontWeight={800}
        letterSpacing={1.2}
      />
      {Array.from({ length: 9 }, (_, i) => {
        const word = words[i];
        const isBlocked = () => word !== undefined && blocked().includes(word);
        return (
          <Rect
            key={`slot-${i}`}
            x={-256 + 60 + (i % 3) * 160}
            y={-64 + Math.floor(i / 3) * 84}
            width={140}
            height={64}
            radius={4}
            fill={() => slotFill(word, isBlocked())}
            stroke={() => slotStroke(word, isBlocked())}
            lineWidth={2}
          >
            <Txt
              text={word ?? "·"}
              fill={() => slotText(word, isBlocked())}
              fontFamily={MONO}
              fontSize={20}
              fontWeight={800}
            />
          </Rect>
        );
      })}
    </Panel>
  );
}

// One gauntlet door: two halves slide apart as `open` goes 0 → 1.
export function GauntletDoor({
  round,
  label,
  x = 0,
  y = 0,
  open = () => 0,
  ref,
}: {
  round: number;
  label: string;
  x?: number;
  y?: number;
  open?: number | (() => number);
  ref?: ReferenceReceiver<Rect>;
}) {
  const openOf = () => (typeof open === "function" ? open() : open);
  return (
    <Rect ref={ref} x={x} y={y} width={260} height={430}>
      <Line
        points={[
          [0, -215],
          [0, 215],
        ]}
        stroke={C.rule}
        lineWidth={2}
        opacity={0.5}
      />
      <Rect
        x={() => -65 - openOf() * 118}
        width={130}
        height={430}
        fill={C.raised}
        stroke={C.rule}
        lineWidth={2}
      >
        <Txt
          text={round === 6 ? "\u{F09B}" : "\u{F023}"}
          y={-140}
          fill={round === 6 ? C.amber : C.mint}
          fontFamily={MONO}
          fontSize={44}
        />
      </Rect>
      <Rect
        x={() => 65 + openOf() * 118}
        width={130}
        height={430}
        fill={C.raised}
        stroke={C.rule}
        lineWidth={2}
      >
        <Txt
          text={label}
          y={-140}
          fill={round === 6 ? C.amber : C.mint}
          fontFamily={MONO}
          fontSize={26}
          fontWeight={800}
        />
      </Rect>
    </Rect>
  );
}

// An empty slot tile: dashed-feeling placeholder where an ingredient lands.
export function SlotTile({
  x = 0,
  y = 0,
  width = 64,
  label = "\u00B7\u00B7\u00B7\u00B7",
  ref,
}: {
  x?: number;
  y?: number;
  width?: number;
  label?: string;
  ref?: ReferenceReceiver<Rect>;
}) {
  return (
    <Rect
      ref={ref}
      x={x}
      y={y}
      width={width}
      height={44}
      radius={4}
      fill={C.panel}
      stroke={C.rule}
      lineWidth={2}
    >
      <Txt
        text={label}
        fill={C.dim}
        fontFamily={MONO}
        fontSize={19}
        fontWeight={700}
      />
    </Rect>
  );
}
