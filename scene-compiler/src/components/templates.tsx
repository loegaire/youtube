// Scene-compiler template library — ten real renderings driven by beat data.
// Nothing here draws a letter box: every template composes mastheads, chrome
// bars, axes, code gutters, message bubbles, status chips, event cards, etc.
// House theme only (C palette + MONO); square corners; opaque fills.
import { Circle, Line, Node, NodeProps, Rect, Txt } from "@motion-canvas/2d";
import { C, MONO } from "../theme";
import { FA, wrapText } from "./house";

// ---------------------------------------------------------------- plan types

export type TemplateName =
  | "ArticleCard"
  | "BrowserScreen"
  | "TerminalPanel"
  | "GraphPanel"
  | "TimelineBand"
  | "CodePanel"
  | "ChatCard"
  | "MailCard"
  | "StatusTable"
  | "QuoteBanner";

export type TransitionName = "slide" | "swap" | "zoom" | "typewriter" | "emphasize";

export interface BeatData {
  t0: number;
  t1: number;
  text: string;
  entities: string[];
  own_entities: string[];
  strong_entities: string[];
  template: TemplateName;
  highlight: string[];
  transition: TransitionName;
  part: number;
  part_title: string;
  zone: string;
  block: string;
  visual: string;
  cue_text?: string;
  index: number;
  data: any;
}

// --------------------------------------------------------------- primitives

const lh = (fs: number) => Math.round(fs * 1.42);

/** Shared frame: title strip, accent rail, opaque body. */
function Frame({
  title,
  icon = "\uF121",
  accent = C.mint,
  children,
  w = 1620,
  h = 600,
  y = -110,
}: {
  title: string;
  icon?: string;
  accent?: string;
  children?: any;
  w?: number;
  h?: number;
  y?: number;
}) {
  return (
    <Rect y={y} width={w} height={h} fill={C.panel} stroke={C.rule} lineWidth={2} clip>
      <Rect width={w} height={46} y={-h / 2 + 23} fill={C.raised}>
        <Rect x={-w / 2 + 4} width={6} height={46} fill={accent} />
        <Txt
          text={`${icon}  ${title}`}
          x={-w / 2 + 22}
          y={-h / 2 + 23}
          offsetX={-1}
          fill={accent}
          fontFamily={MONO}
          fontSize={20}
          fontWeight={700}
          letterSpacing={1.4}
        />
      </Rect>
      <Rect width={w} height={2} y={-h / 2 + 46} fill={C.rule} />
      {children}
    </Rect>
  );
}

/** Beat-local entity chips (the cue-wide set lives in EntityRail). */
function EntityTagRow({
  entities,
  carry = [],
  y = 262,
  w = 1540,
}: {
  entities: string[];
  carry?: string[];
  y?: number;
  w?: number;
}) {
  if (!entities.length) return null;
  const items = entities.slice(0, 6);
  const carryLow = new Set(carry.map((c) => c.toLowerCase()));
  return (
    <Node y={y}>
      <Txt
        text="THIS BEAT"
        x={-w / 2}
        y={0}
        offsetX={-1}
        fill={C.dim}
        fontFamily={MONO}
        fontSize={14}
        fontWeight={700}
        letterSpacing={2}
      />
      <Rect x={-w / 2 + 140} layout direction="row" gap={12} alignItems="center">
        {items.map((e, i) => {
          const hot = carryLow.has(e.toLowerCase());
          return (
            <Rect
              key={`k${i}`}
              height={30}
              paddingLeft={10}
              paddingRight={10}
              fill={hot ? "#2A2618" : C.raised}
              stroke={hot ? C.highlight : C.rule}
              lineWidth={hot ? 2 : 1.5}
              layout
              alignItems="center"
            >
              <Txt
                text={e}
                fill={hot ? C.highlight : C.mintSoft}
                fontFamily={MONO}
                fontSize={18}
              />
            </Rect>
          );
        })}
      </Rect>
    </Node>
  );
}

/** Persistent cue-context rail: every entity of the overlapping captions. */
export function EntityRail({ entities, carry }: { entities: string[]; carry: string[] }) {
  const lows = new Set(carry.map((c) => c.toLowerCase()));
  const items = entities.slice(0, 12);
  const row1 = items.slice(0, 6);
  const row2 = items.slice(6, 12);
  const chip = (e: string, i: number) => {
    const hot = lows.has(e.toLowerCase());
    return (
      <Rect
        key={`k${i}`}
        height={30}
        paddingLeft={11}
        paddingRight={11}
        fill={hot ? "#2A2618" : C.raised}
        stroke={hot ? C.highlight : C.rule}
        lineWidth={hot ? 2.2 : 1.5}
        layout
        alignItems="center"
      >
        <Txt text={e} fill={hot ? C.highlight : C.silver} fontFamily={MONO} fontSize={18} />
      </Rect>
    );
  };
  return (
    <Node y={250}>
      <Rect width={1700} height={84} fill="#0C100D" stroke={C.rule} lineWidth={1.5}>
        <Txt
          text="CONTEXT"
          x={-830}
          y={-16}
          offsetX={-1}
          fill={C.dim}
          fontFamily={MONO}
          fontSize={14}
          fontWeight={700}
          letterSpacing={2}
        />
        <Rect x={-690} y={-16} layout direction="row" gap={10} alignItems="center">
          {row1.map(chip)}
        </Rect>
        {row2.length ? (
          <Rect x={-690} y={20} layout direction="row" gap={10} alignItems="center">
            {row2.map((e, i) => chip(e, i + 20))}
          </Rect>
        ) : null}
      </Rect>
    </Node>
  );
}

// ----------------------------------------------------------- 1) ArticleCard

export function ArticleCard({
  source,
  kicker,
  title,
  body,
  date,
  entities,
  carry = [],
}: {
  source: string;
  kicker: string;
  title: string;
  body: string[];
  date: string;
  entities: string[];
  carry?: string[];
}) {
  const head = wrapText(title, 54);
  const left = wrapText(body.slice(0, Math.ceil(body.length / 2)).join(" ") || kicker, 46);
  const right = wrapText(body.slice(Math.ceil(body.length / 2)).join(" ") || "", 46);
  return (
    <Frame title={`ARTICLE  ·  ${source}`} icon={"\uF1EA"} accent={C.mint}>
      <Txt
        text={source.toUpperCase()}
        x={-760}
        y={-246}
        offsetX={-1}
        fill={C.ink}
        fontFamily={MONO}
        fontSize={34}
        fontWeight={800}
        letterSpacing={3.5}
      />
      <Txt
        text={date.toUpperCase()}
        x={760}
        y={-242}
        offsetX={1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={18}
        letterSpacing={1.6}
      />
      <Line points={[[-760, -220], [760, -220]]} stroke={C.mint} lineWidth={3} />
      <Line points={[[-760, -212], [760, -212]]} stroke={C.rule} lineWidth={1} />
      <Txt
        text={kicker.toUpperCase()}
        x={-760}
        y={-184}
        offsetX={-1}
        fill={C.amber}
        fontFamily={MONO}
        fontSize={18}
        fontWeight={700}
        letterSpacing={2}
      />
      <Txt
        text={head}
        x={-760}
        y={-146}
        offsetX={-1}
        offsetY={-1}
        fill={C.ink}
        fontFamily={MONO}
        fontSize={44}
        fontWeight={800}
        lineHeight={52}
        width={1520}
      />
      <Line points={[[-760, 26], [-40, 26]]} stroke={C.rule} lineWidth={1.5} />
      <Txt
        text={left}
        x={-760}
        y={44}
        offsetX={-1}
        offsetY={-1}
        fill={C.mintSoft}
        fontFamily={MONO}
        fontSize={23}
        lineHeight={34}
        width={680}
      />
      <Line points={[[20, -78], [20, 190]]} stroke={C.rule} lineWidth={1.5} />
      <Txt
        text={right}
        x={50}
        y={-78}
        offsetX={-1}
        offsetY={-1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={22}
        lineHeight={33}
        width={700}
      />
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// --------------------------------------------------------- 2) BrowserScreen

export function BrowserScreen({
  url,
  pageTitle,
  lines,
  entities,
  carry = [],
}: {
  url: string;
  pageTitle: string;
  lines: string[];
  entities: string[];
  carry?: string[];
}) {
  const body = wrapText(lines.join(" "), 86);
  return (
    <Frame title="BROWSER  ·  live request" icon={"\uF0AC"} accent={C.mint}>
      <Rect y={-238} width={1560} height={52} fill={C.raised} stroke={C.rule} lineWidth={1.5}>
        <Circle x={-740} size={6} fill={C.header} />
        <Circle x={-718} size={6} fill={C.warn} />
        <Circle x={-696} size={6} fill={C.valid} />
        <Rect x={-660} y={0} width={1360} height={34} fill={C.canvas} stroke={C.rule} lineWidth={1.5}>
          <Txt
            text={"\uF023"}
            x={-1330}
            fill={C.valid}
            fontFamily={MONO}
            fontSize={16}
          />
          <Txt
            text={url}
            x={-1304}
            offsetX={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={21}
          />
          <Rect x={-660 + Math.min(1300, 170 + url.length * 12)} y={0} width={3} height={22} fill={C.highlight} />
        </Rect>
      </Rect>
      <Rect y={26} width={1560} height={500} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        <Rect y={-214} width={1560} height={44} fill={C.panel}>
          <Txt
            text={pageTitle}
            x={-750}
            offsetX={-1}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={24}
            fontWeight={700}
          />
          <Txt
            text="200 OK"
            x={750}
            offsetX={1}
            fill={C.valid}
            fontFamily={MONO}
            fontSize={18}
          />
        </Rect>
        <Line points={[[-720, 96], [720, 96]]} stroke={C.rule} lineWidth={1.2} />
        <Txt
          text={body}
          x={-750}
          y={-160}
          offsetX={-1}
          offsetY={-1}
          fill={C.mintSoft}
          fontFamily={MONO}
          fontSize={25}
          lineHeight={36}
          width={1420}
        />
      </Rect>
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// -------------------------------------------------------- 3) TerminalPanel

export function TerminalPanel({
  title,
  prompt,
  command,
  output,
  entities,
  carry = [],
}: {
  title: string;
  prompt: string;
  command: string;
  output: string[];
  entities: string[];
  carry?: string[];
}) {
  return (
    <Frame title={`TERMINAL  ·  ${title}`} icon={"\uF120"} accent={C.amber}>
      <Rect y={18} width={1500} height={500} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        <Rect y={-218} width={1500} height={30} fill={C.raised}>
          <Txt text="LOG" x={-720} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
          <Txt text="bash — 100×34" x={720} offsetX={1} fill={C.dim} fontFamily={MONO} fontSize={14} />
        </Rect>
        <Txt
          text={prompt}
          x={-710}
          y={-160}
          offsetX={-1}
          fill={C.valid}
          fontFamily={MONO}
          fontSize={24}
          fontWeight={700}
        />
        <Txt
          text={command}
          x={-710 + Math.min(520, prompt.length * 15)}
          y={-160}
          offsetX={-1}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={24}
        />
        <Rect x={-680 + Math.min(520, prompt.length * 15) + Math.min(1150, command.length * 15)} y={-160} width={13} height={28} fill={C.highlight} />
        {output.slice(0, 5).map((line, i) => (
          <Txt
            key={`k${i}`}
            text={`\u203A ${line}`}
            x={-710}
            y={-104 + i * 42}
            offsetX={-1}
            fill={i === output.length - 1 ? C.amber : C.mintSoft}
            fontFamily={MONO}
            fontSize={21}
          />
        ))}
        <Line points={[[-710, 150], [710, 150]]} stroke={C.rule} lineWidth={1.2} />
        <Txt
          text="— session ready · keep the token untouched"
          x={-710}
          y={176}
          offsetX={-1}
          fill={C.dim}
          fontFamily={MONO}
          fontSize={17}
        />
        <Rect x={720} y={-110} width={4} height={372} fill={C.rule} />
      </Rect>
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// ----------------------------------------------------------- 4) GraphPanel

export function GraphPanel({
  kind,
  caption,
  labels,
  series,
  entities,
  carry = [],
}: {
  kind: string;
  caption: string;
  labels: string[];
  series: { label: string; color: string; points: number[] }[];
  entities: string[];
  carry?: string[];
}) {
  const X0 = -640;
  const X1 = 620;
  const Y0 = 170;
  const Y1 = -150;
  const n = 7;
  const toPoints = (pts: number[]): [number, number][] =>
    pts.map((v, i) => [X0 + ((X1 - X0) * i) / (n - 1), Y0 + (Y1 - Y0) * v]);
  return (
    <Frame title={`GRAPH  ·  ${kind}`} icon={"\uF201"} accent={C.mint}>
      <Txt
        text={kind.toUpperCase()}
        x={-760}
        y={-244}
        offsetX={-1}
        fill={C.ink}
        fontFamily={MONO}
        fontSize={28}
        fontWeight={800}
        letterSpacing={2}
      />
      <Txt
        text={caption}
        x={760}
        y={-240}
        offsetX={1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={18}
        width={700}
        textAlign="right"
      />
      {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
        <Line
          key={`k${i}`}
          points={[[X0, Y0 + (Y1 - Y0) * f], [X1, Y0 + (Y1 - Y0) * f]]}
          stroke={C.rule}
          lineWidth={1}
        />
      ))}
      <Line points={[[X0, Y0], [X1, Y0]]} stroke={C.silver} lineWidth={2.5} />
      <Line points={[[X0, Y0], [X0, Y1]]} stroke={C.silver} lineWidth={2.5} />
      {series.map((s, si) => (
        <Line
          key={`s${si}`}
          points={toPoints(s.points)}
          stroke={s.color}
          lineWidth={4}
          endArrow={false}
        />
      ))}
      {series.map((s, si) =>
        toPoints(s.points).map(([x, y], i) => (
          <Circle key={`${si}-${i}`} x={x} y={y} size={6} fill={s.color} />
        )),
      )}
      {(labels.length ? labels : ["2021", "2022", "2023", "2024", "2025", "2026", "2027"]).slice(0, n).map(
        (l, i) => (
          <Txt
            key={`k${i}`}
            text={l}
            x={X0 + ((X1 - X0) * i) / (n - 1)}
            y={206}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={17}
          />
        ),
      )}
      {series.map((s, i) => (
        <Rect
          key={`k${i}`}
          x={260}
          y={-196 + i * 38}
          width={340}
          height={30}
          layout
          direction="row"
          gap={12}
          alignItems="center"
        >
          <Rect width={26} height={6} fill={s.color} />
          <Txt text={s.label} fill={s.color} fontFamily={MONO} fontSize={19} />
        </Rect>
      ))}
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// -------------------------------------------------------- 5) TimelineBand

export function TimelineBand({
  caption,
  events,
  entities,
  carry = [],
}: {
  caption: string;
  events: { date: string; label: string; sub: string; active: boolean }[];
  entities: string[];
  carry?: string[];
}) {
  const evs = events.slice(0, 4);
  const step = Math.min(380, 1400 / Math.max(1, evs.length));
  const x0 = -((evs.length - 1) * step) / 2;
  return (
    <Frame title="TIMELINE  ·  disclosure band" icon={"\uF017"} accent={C.amber}>
      <Txt
        text={caption}
        x={-760}
        y={-248}
        offsetX={-1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={19}
        width={1400}
      />
      <Line points={[[-740, 30], [740, 30]]} stroke={C.silver} lineWidth={3} />
      {evs.map((ev, i) => {
        const x = x0 + i * step;
        const up = i % 2 === 0;
        const color = ev.active ? C.highlight : C.amber;
        return (
          <Node key={`k${i}`} x={x} y={30}>
            <Circle size={11} fill={color} />
            <Line
              points={[[0, 0], [0, up ? -96 : 96]]}
              stroke={color}
              lineWidth={2.5}
            />
            <Rect
              y={up ? -176 : 176}
              width={330}
              height={150}
              fill={ev.active ? "#191A12" : C.raised}
              stroke={color}
              lineWidth={ev.active ? 3 : 1.6}
            >
              <Txt
                text={ev.date}
                x={-150}
                y={-50}
                offsetX={-1}
                fill={color}
                fontFamily={MONO}
                fontSize={26}
                fontWeight={800}
              />
              <Txt
                text={wrapText(ev.label, 26)}
                x={-150}
                y={-20}
                offsetX={-1}
                offsetY={-1}
                fill={C.ink}
                fontFamily={MONO}
                fontSize={17}
                lineHeight={22}
                width={300}
              />
              <Txt
                text={wrapText(ev.sub, 38)}
                x={-150}
                y={44}
                offsetX={-1}
                fill={C.muted}
                fontFamily={MONO}
                fontSize={14}
                width={300}
              />
            </Rect>
          </Node>
        );
      })}
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// ----------------------------------------------------------- 6) CodePanel

export function CodePanel({
  title,
  language,
  lines,
  boxed,
  entities,
  carry = [],
}: {
  title: string;
  language: string;
  lines: { spans: { t: string; c: string }[] }[];
  boxed: string;
  entities: string[];
  carry?: string[];
}) {
  const fs = 23;
  const charW = fs * 0.604;
  return (
    <Frame title={`CODE  ·  ${title}`} icon={"\uF121"} accent={C.mint}>
      <Rect y={10} width={1500} height={480} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        <Rect y={-208} width={1500} height={30} fill={C.raised}>
          <Txt
            text={language.toUpperCase()}
            x={-720}
            offsetX={-1}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={14}
            letterSpacing={2}
          />
          <Txt
            text={`${lines.length} lines`}
            x={720}
            offsetX={1}
            fill={C.dim}
            fontFamily={MONO}
            fontSize={14}
          />
        </Rect>
        {lines.slice(0, 8).map((ln, i) => {
          const txt = ln.spans.map((s) => s.t).join("");
          const at = txt.toLowerCase().indexOf(boxed.toLowerCase());
          return (
            <Node key={`k${i}`} y={-156 + i * 42}>
              <Txt
                text={String(i + 1).padStart(2, " ")}
                x={-712}
                offsetX={-1}
                fill={C.dim}
                fontFamily={MONO}
                fontSize={18}
              />
              <Line points={[[-738, 20], [-738, 20]]} stroke={C.rule} lineWidth={1} />
              {ln.spans.map((s, si) => {
                const before = ln.spans.slice(0, si).map((x) => x.t).join("");
                return (
                  <Txt
                    key={`s${si}`}
                    text={s.t}
                    x={-670 + before.length * charW}
                    offsetX={-1}
                    fill={s.c}
                    fontFamily={MONO}
                    fontSize={fs}
                  />
                );
              })}
              {at >= 0 && boxed.length >= 2 ? (
                <Rect
                  x={-670 + at * charW + (boxed.length * charW) / 2}
                  y={0}
                  width={boxed.length * charW + 12}
                  height={fs + 10}
                  fill={C.highlight}
                  opacity={0.16}
                  stroke={C.highlight}
                  lineWidth={2}
                />
              ) : null}
            </Node>
          );
        })}
        <Txt
          text={`\u25B8 ${boxed || "token"}`}
          x={720}
          y={-190}
          offsetX={1}
          fill={C.highlight}
          fontFamily={MONO}
          fontSize={17}
        />
      </Rect>
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// ------------------------------------------------------------ 7) ChatCard

export function ChatCard({
  app,
  channel,
  messages,
  options = [],
  entities,
  carry = [],
}: {
  app: string;
  channel: string;
  messages: { who: "them" | "me"; name: string; text: string; time: string }[];
  options?: string[];
  entities: string[];
  carry?: string[];
}) {
  return (
    <Frame title={`CHAT  ·  ${app}`} icon={"\uF086"} accent={C.mintSoft}>
      <Rect y={4} width={1500} height={470} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        <Rect y={-198} width={1500} height={38} fill={C.raised}>
          <Circle x={-720} size={11} fill={C.mint} />
          <Txt
            text={channel}
            x={-700}
            offsetX={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={19}
            fontWeight={700}
          />
          <Txt text="online" x={720} offsetX={1} fill={C.valid} fontFamily={MONO} fontSize={15} />
        </Rect>
        {messages.slice(0, 4).map((m, i) => {
          const mine = m.who === "me";
          const cx = mine ? 260 : -260;
          return (
            <Node key={`m${i}`} y={-118 + i * 78}>
              <Circle x={mine ? 690 : -690} y={0} size={16} fill={mine ? C.amber : C.mint} />
              <Txt
                text={m.name}
                x={mine ? 660 : -660}
                y={-24}
                offsetX={mine ? 1 : -1}
                fill={mine ? C.amber : C.mint}
                fontFamily={MONO}
                fontSize={15}
              />
              <Rect
                x={cx}
                y={12}
                width={820}
                height={46}
                fill={mine ? "#1B1E15" : C.panel}
                stroke={mine ? C.amber : C.rule}
                lineWidth={1.6}
              >
                <Txt
                  text={wrapText(m.text, 72)}
                  fill={C.ink}
                  fontFamily={MONO}
                  fontSize={18}
                  width={780}
                  textAlign="center"
                />
              </Rect>
              <Txt
                text={m.time}
                x={mine ? 640 : -640}
                y={22}
                fill={C.dim}
                fontFamily={MONO}
                fontSize={13}
              />
            </Node>
          );
        })}
        {options.slice(0, 3).map((o, i) => (
          <Rect
            key={`o${i}`}
            y={168}
            x={-510 + i * 510}
            width={470}
            height={62}
            fill={C.raised}
            stroke={i === 1 ? C.valid : C.rule}
            lineWidth={i === 1 ? 2.6 : 1.4}
          >
            <Txt
              text={wrapText(`${i + 1}. ${o}`, 44)}
              fill={i === 1 ? C.valid : C.muted}
              fontFamily={MONO}
              fontSize={16}
              width={440}
            />
          </Rect>
        ))}
      </Rect>
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// ------------------------------------------------------------ 8) MailCard

export function MailCard({
  from,
  fromAddr,
  subject,
  preview,
  date,
  badge = "",
  entities,
  carry = [],
}: {
  from: string;
  fromAddr: string;
  subject: string;
  preview: string[];
  date: string;
  badge?: string;
  entities: string[];
  carry?: string[];
}) {
  return (
    <Frame title="MAIL  ·  inbox" icon={"\uF0E0"} accent={C.amber}>
      <Rect y={4} width={1500} height={470} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        <Rect y={-206} width={1500} height={52} fill={C.raised}>
          <Txt
            text={subject}
            x={-720}
            offsetX={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={24}
            fontWeight={700}
          />
          {badge ? (
            <Rect x={720} offsetX={1} width={190} height={30} fill={C.warn}>
              <Txt text={badge} fill={C.canvas} fontFamily={MONO} fontSize={16} fontWeight={800} />
            </Rect>
          ) : null}
        </Rect>
        <Line points={[[-720, -150], [720, -150]]} stroke={C.rule} lineWidth={1.2} />
        <Txt text="FROM" x={-720} y={-122} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
        <Txt text={from} x={-600} y={-122} offsetX={-1} fill={C.amber} fontFamily={MONO} fontSize={19} />
        <Txt text={`<${fromAddr}>`} x={-330} y={-122} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={18} />
        <Txt text="DATE" x={-720} y={-86} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
        <Txt text={date} x={-600} y={-86} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={18} />
        <Line points={[[-720, -50], [720, -50]]} stroke={C.rule} lineWidth={1.2} />
        <Txt
          text={wrapText(preview.join(" "), 88)}
          x={-720}
          y={-22}
          offsetX={-1}
          offsetY={-1}
          fill={C.mintSoft}
          fontFamily={MONO}
          fontSize={22}
          lineHeight={32}
          width={1440}
        />
        <Rect x={-720} y={150} width={200} height={38} fill={C.panel} stroke={C.rule} lineWidth={1.4}>
          <Txt text="REPLY" fill={C.mint} fontFamily={MONO} fontSize={16} fontWeight={700} />
        </Rect>
        <Rect x={-500} y={150} width={200} height={38} fill={C.panel} stroke={C.rule} lineWidth={1.4}>
          <Txt text="FORWARD" fill={C.muted} fontFamily={MONO} fontSize={16} />
        </Rect>
      </Rect>
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// --------------------------------------------------------- 9) StatusTable

export function StatusTable({
  caption,
  rows,
  entities,
  carry = [],
}: {
  caption: string;
  rows: { method: string; path: string; status: string; note: string }[];
  entities: string[];
  carry?: string[];
}) {
  const color = (s: string) => (s.startsWith("2") ? C.valid : s.startsWith("3") ? C.amber : C.warn);
  return (
    <Frame title="HTTP  ·  request / response" icon={"\uF0AC"} accent={C.mint}>
      <Txt
        text={caption}
        x={-760}
        y={-248}
        offsetX={-1}
        fill={C.muted}
        fontFamily={MONO}
        fontSize={19}
        width={1440}
      />
      <Rect y={10} width={1500} height={420} fill={C.canvas} stroke={C.rule} lineWidth={2}>
        <Rect y={-186} width={1500} height={36} fill={C.raised}>
          <Txt text="METHOD" x={-710} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
          <Txt text="PATH" x={-530} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
          <Txt text="STATUS" x={330} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
          <Txt text="NOTE" x={560} offsetX={-1} fill={C.dim} fontFamily={MONO} fontSize={14} letterSpacing={2} />
        </Rect>
        {rows.slice(0, 5).map((r, i) => (
          <Node key={`k${i}`} y={-132 + i * 74}>
            <Line points={[[-720, 36], [720, 36]]} stroke={C.rule} lineWidth={1} />
            <Rect x={-716} width={96} height={32} fill={C.raised} stroke={C.rule} lineWidth={1.2} layout alignItems="center">
              <Txt text={r.method} fill={C.mint} fontFamily={MONO} fontSize={17} fontWeight={700} />
            </Rect>
            <Txt text={r.path} x={-590} offsetX={-1} fill={C.ink} fontFamily={MONO} fontSize={20} width={880} />
            <Rect x={338} width={104} height={32} fill={C.panel} stroke={color(r.status)} lineWidth={1.6} layout alignItems="center">
              <Txt text={r.status} fill={color(r.status)} fontFamily={MONO} fontSize={17} fontWeight={700} />
            </Rect>
            <Txt text={wrapText(r.note, 34)} x={470} offsetX={-1} fill={C.muted} fontFamily={MONO} fontSize={15} width={250} />
          </Node>
        ))}
      </Rect>
      <EntityTagRow entities={entities} carry={carry} />
    </Frame>
  );
}

// --------------------------------------------------------- 10) QuoteBanner

export function QuoteBanner({
  quote,
  attribution,
  kicker,
  entities,
  carry = [],
}: {
  quote: string;
  attribution: string;
  kicker: string;
  entities: string[];
  carry?: string[];
}) {
  return (
    <Frame title={`PULL QUOTE  ·  ${kicker}`} icon={""} accent={C.highlight}>
      <Txt
        text={"“"}
        x={-716}
        y={-214}
        offsetX={-1}
        offsetY={-1}
        fill={C.highlight}
        fontFamily={MONO}
        fontSize={150}
        opacity={0.22}
      />
      <Rect x={-716} y={10} width={7} height={344} fill={C.highlight} />
      <Txt
        text={kicker.toUpperCase()}
        x={-676}
        y={-196}
        offsetX={-1}
        fill={C.amber}
        fontFamily={MONO}
        fontSize={17}
        fontWeight={700}
        letterSpacing={2.4}
      />
      <Txt
        text={wrapText(quote, 54)}
        x={-676}
        y={-150}
        offsetX={-1}
        offsetY={-1}
        fill={C.ink}
        fontFamily={MONO}
        fontSize={36}
        lineHeight={49}
        width={1360}
      />
      <Line points={[[-676, 150], [560, 150]]} stroke={C.rule} lineWidth={2} />
      <Txt
        text={attribution}
        x={-676}
        y={172}
        offsetX={-1}
        fill={C.amber}
        fontFamily={MONO}
        fontSize={18}
        fontWeight={700}
        width={1320}
      />
      <Txt
        text="OAUTH 2.0 — TRANSCRIPT"
        x={700}
        y={-196}
        offsetX={1}
        fill={C.dim}
        fontFamily={MONO}
        fontSize={15}
        letterSpacing={2}
      />
      <EntityTagRow entities={entities} carry={carry} y={252} />
    </Frame>
  );
}

// -------------------------------------------------------------- BeatStage

export function BeatStage({ beat }: { beat: BeatData }) {
  const d = beat.data ?? {};
  const carry = beat.highlight ?? [];
  const ents = beat.entities ?? [];
  const own = beat.own_entities && beat.own_entities.length ? beat.own_entities : ents;
  let body: any;
  switch (beat.template) {
    case "ArticleCard":
      body = (
        <ArticleCard
          source={d.source ?? "SECURITY DISPATCH"}
          kicker={d.kicker ?? beat.block}
          title={d.title ?? beat.text}
          body={d.body ?? [beat.text]}
          date={d.date ?? `PART ${beat.part}`}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "BrowserScreen":
      body = (
        <BrowserScreen
          url={d.url ?? "https://blog.example.com/auth"}
          pageTitle={d.pageTitle ?? beat.block}
          lines={d.lines ?? [beat.text]}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "TerminalPanel":
      body = (
        <TerminalPanel
          title={d.title ?? beat.block}
          prompt={d.prompt ?? "wiener@blog:~$"}
          command={d.command ?? "curl -s https://oauth-server/reg"}
          output={d.output ?? [beat.text]}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "GraphPanel":
      body = (
        <GraphPanel
          kind={d.kind ?? beat.block}
          caption={d.caption ?? beat.text}
          labels={d.labels ?? []}
          series={d.series ?? [{ label: "accounts", color: C.mint, points: [0.1, 0.2, 0.35, 0.5, 0.7, 0.85, 1] }]}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "TimelineBand":
      body = (
        <TimelineBand
          caption={d.caption ?? beat.text}
          events={d.events ?? [{ date: "2023", label: beat.block, sub: beat.text, active: true }]}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "CodePanel":
      body = (
        <CodePanel
          title={d.title ?? beat.block}
          language={d.language ?? "typescript"}
          lines={d.lines ?? [{ spans: [{ t: "// " + beat.text, c: C.dim }] }]}
          boxed={d.boxed ?? ""}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "ChatCard":
      body = (
        <ChatCard
          app={d.app ?? "oauth-connect"}
          channel={d.channel ?? beat.block}
          messages={d.messages ?? [{ who: "them", name: "system", text: beat.text, time: "now" }]}
          options={d.options ?? []}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "MailCard":
      body = (
        <MailCard
          from={d.from ?? "OAuth Provider"}
          fromAddr={d.fromAddr ?? "no-reply@provider.example"}
          subject={d.subject ?? beat.block}
          preview={d.preview ?? [beat.text]}
          date={d.date ?? "today"}
          badge={d.badge ?? ""}
          entities={own}
          carry={carry}
        />
      );
      break;
    case "StatusTable":
      body = (
        <StatusTable
          caption={d.caption ?? beat.text}
          rows={d.rows ?? [{ method: "GET", path: "/auth", status: "302", note: beat.text }]}
          entities={own}
          carry={carry}
        />
      );
      break;
    default:
      body = (
        <QuoteBanner
          quote={d.quote ?? beat.text}
          attribution={d.attribution ?? `${beat.zone} · ${beat.block}`}
          kicker={d.kicker ?? `Part ${beat.part}`}
          entities={own}
          carry={carry}
        />
      );
  }
  return (
    <Node>
      {body}
      <EntityRail entities={ents} carry={carry} />
    </Node>
  );
}
