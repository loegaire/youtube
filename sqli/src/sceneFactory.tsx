import { Line, Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import {
  all,
  createRef,
  createSignal,
  linear,
  makeRef,
  sequence,
  waitFor,
} from "@motion-canvas/core";
import { beats, type Beat } from "./data/beats";
import {
  controlAttempt,
  solutionOf,
  vulnerablePhpLines,
  fixedPhpLines,
} from "./data/evidence";
import { cliProvenance, cliRound3Lines } from "./data/cli";
import {
  Backdrop,
  CaptionRail,
  DatabaseEngine,
  FilterCard,
  GauntletDoor,
  LaneStage,
  LoginField,
  Panel,
  QueryTile,
  SlotTile,
  TerminalSurface,
  type TerminalLine,
  SourceSurface,
  cameraTravel,
  cascadeIn,
  enterStage,
  exitStage,
  fanIn,
  prepareEntrance,
  ribbonLayout,
  typeInto,
} from "./components";
import { C, MONO, SANS } from "./theme";

// A large terminal camera move keeps every scene moving through its final third.
function bodyShare(beat: Beat) {
  return Math.max(0.32 * (beat.duration - 1.4), 1.2);
}

function* captionTrack(
  caption: ReturnType<typeof createSignal<string>>,
  captions: string[],
  duration: number,
) {
  const slice = duration / captions.length;
  for (let index = 0; index < captions.length; index += 1) {
    if (index > 0) yield* caption(captions[index], 0.22);
    yield* waitFor(Math.max(0.1, slice - (index > 0 ? 0.22 : 0)));
  }
}

function evidenceTerminal(round: number): TerminalLine[] {
  const attempt = solutionOf(round);
  const lines: TerminalLine[] = [
    {
      text: `LAB > run_lab.py > evidence.json > round ${round} > solution`,
      tone: "muted",
    },
    { text: `filter   : ${attempt.filter.join("  ")}`, tone: "amber" },
    { text: `username : ${attempt.username}`, tone: "mint" },
    { text: `password : ${attempt.password}`, tone: "mint" },
    { text: `query    : ${attempt.final_query}`, tone: "amber" },
  ];
  if (attempt.driver_note)
    lines.push({ text: `driver   : ${attempt.driver_note}`, tone: "coral" });
  lines.push(
    { text: `rows     : [${attempt.rows?.[0]?.join(", ")}]`, tone: "mint" },
    {
      text: `login    : ${attempt.login_success ? "SUCCESS" : "FAILURE"}`,
      tone: attempt.login_success ? "mint" : "coral",
    },
  );
  return lines;
}

function cliTerminal(): TerminalLine[] {
  const lines: TerminalLine[] = cliRound3Lines.map((text) => {
    let tone: TerminalLine["tone"] = "muted";
    if (/admin/.test(text)) tone = "mint";
    else if (/Error/.test(text)) tone = "coral";
    return { text, tone } as TerminalLine;
  });
  return [{ text: cliProvenance, tone: "muted" }, ...lines];
}

function bannedWords(round: number): string[] {
  return solutionOf(round).filter;
}

function* animateBeat(stage: Node, beat: Beat, clock: () => number) {
  // Ambient layer: a thin scanline drifting down the stage for the whole beat.
  const scanline = createRef<Rect>();
  stage.add(
    <Rect
      ref={scanline}
      x={0}
      y={() => -560 + ((clock() % 1.4) / 1.4) * 1120}
      width={1920}
      height={3}
      fill={"#8CCB9A0F"}
      opacity={0.9}
    />,
  );
  if (beat.kind === "hook") {
    const userField = createRef<Rect>();
    const passField = createRef<Rect>();
    const banner = createRef<Rect>();
    const engine = createRef<Rect>();
    const scanning = createSignal(false);
    const userText = createSignal("");
    const cursorOn = createSignal(true);
    stage.add(
      <>
        <Rect
          width={720}
          height={460}
          radius={6}
          fill={C.panel}
          stroke={C.rule}
          lineWidth={2}
        >
          <Rect y={-203} width={720} height={54} fill={C.raised} />
          <Txt
            text={"\u{F023}  LOGIN — restricted area"}
            x={-330}
            y={-203}
            offsetX={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={800}
          />
          <LoginField
            ref={userField}
            label={"USERNAME"}
            value={userText}
            showCursor={cursorOn}
            x={0}
            y={-60}
            width={620}
          />
          <LoginField
            ref={passField}
            label={"PASSWORD"}
            value={""}
            x={0}
            y={70}
            width={620}
          />
          <Rect
            y={195}
            width={180}
            height={56}
            radius={4}
            fill={C.raised}
            stroke={C.mint}
            lineWidth={3}
          >
            <Txt
              text={"ENTER"}
              fill={C.mint}
              fontFamily={MONO}
              fontSize={20}
              fontWeight={800}
            />
          </Rect>
        </Rect>
        <DatabaseEngine ref={engine} scanning={scanning} x={560} y={60} />
        <Rect
          ref={banner}
          x={-390}
          y={260}
          width={620}
          height={96}
          radius={6}
          fill={C.raised}
          stroke={C.mint}
          lineWidth={3}
        >
          <Txt
            text={"Welcome, admin."}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={38}
            fontWeight={900}
          />
        </Rect>
      </>,
    );
    banner().opacity(0);
    engine().opacity(0);
    cursorOn(true);
    yield* userField().opacity(1, 0.5);
    yield* typeInto(userText, "' or 1=1 --", 2.2);
    cursorOn(false);
    yield* all(engine().opacity(1, 0.6), scanning(true, 0.4));
    yield* waitFor(0.8);
    yield* all(banner().opacity(1, 0.5), banner().scale(1.05, 0.5));
    yield* banner().scale(1, 0.3);
    yield* all(stage.position.x(-180, 1.1), scanning(false, 0.4));
    yield* waitFor(1.0);
    yield* cameraTravel(stage, "push", Math.max(1.2, bodyShare(beat)));
  }

  if (beat.kind === "lanes") {
    const recipeTokens = [
      "SELECT",
      "*",
      "FROM",
      "users",
      "WHERE",
      "username='···'",
      "AND",
      "password='···'",
    ];
    const xs = ribbonLayout(recipeTokens);
    const tiles: Rect[] = [];
    const engine = createRef<Rect>();
    const scanning = createSignal(false);
    const result = createRef<Rect>();
    const hopTile = createRef<Rect>();
    stage.add(
      <>
        <LaneStage ref={createRef<Rect>()}>
          {recipeTokens.map((token, i) => (
            <QueryTile
              ref={makeRef(tiles, i)}
              text={token}
              x={xs[i] > 300 ? 300 : xs[i]}
              y={-90}
              tone={C.amber}
            />
          ))}
          <DatabaseEngine ref={engine} scanning={scanning} x={640} y={-90} />
          <SlotTile
            x={xs[5] > 300 ? 300 : xs[5]}
            y={110}
            width={190}
            label={"username?"}
            ref={createRef<Rect>()}
          />
          <QueryTile
            ref={hopTile}
            text={"hunter2"}
            x={-500}
            y={110}
            tone={C.mint}
          />
          <Rect
            ref={result}
            x={640}
            y={110}
            width={230}
            height={54}
            radius={4}
            fill={C.raised}
            stroke={C.mintSoft}
            lineWidth={2}
            opacity={0}
          >
            <Txt
              text={"rows → app"}
              fill={C.mintSoft}
              fontFamily={MONO}
              fontSize={19}
              fontWeight={700}
            />
          </Rect>
        </LaneStage>
      </>,
    );
    for (const tile of tiles) {
      tile.opacity(0);
      tile.position.y(-130);
    }
    hopTile().opacity(0);
    yield* sequence(
      0.14,
      ...tiles.map((tile) =>
        all(tile.opacity(1, 0.4), tile.position.y(-90, 0.4)),
      ),
    );
    yield* hopTile().opacity(1, 0.5);
    yield* all(
      hopTile().position.x(xs[5] > 300 ? 300 : xs[5], 1.1),
      hopTile().position.y(80, 1.1),
    );
    yield* all(
      hopTile().position.y(110, 0.5),
      scanning(true, 0.4),
      engine().scale(1.06, 0.5),
    );
    yield* all(
      result().opacity(1, 0.5),
      scanning(false, 0.3),
      engine().scale(1, 0.3),
    );
    yield* cameraTravel(stage, "track-right", Math.max(1.2, bodyShare(beat)));
  }

  if (beat.kind === "crime") {
    const active = createSignal(2);
    const scroll = createSignal(0);
    const glue = createRef<Rect>();
    const fixedTile = createRef<Rect>();
    const userTile = createRef<Rect>();
    const fused = createRef<Rect>();
    stage.add(
      <>
        <SourceSurface
          source={vulnerablePhpLines}
          activeLine={active}
          scrollLine={scroll}
          title={"login.php — local teaching rebuild"}
          width={1180}
          height={330}
          y={-240}
        />
        <Rect
          ref={glue}
          y={90}
          width={1240}
          height={280}
          radius={6}
          fill={C.panel}
          stroke={C.rule}
          lineWidth={2}
        >
          <Txt
            text={"THE GLUE MACHINE"}
            x={-570}
            y={-105}
            offsetX={-1}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={16}
            fontWeight={800}
            letterSpacing={1.3}
          />
          <Rect
            ref={fixedTile}
            x={-400}
            y={0}
            width={420}
            height={64}
            radius={4}
            fill="#D8BE7318"
            stroke={C.amber}
            lineWidth={2}
          >
            <Txt
              text={"\"SELECT … username='"}
              x={-8}
              fill={C.amber}
              fontFamily={MONO}
              fontSize={21}
              fontWeight={700}
            />
          </Rect>
          <Rect
            ref={userTile}
            x={0}
            y={0}
            width={220}
            height={64}
            radius={4}
            fill="#8CCB9A14"
            stroke={C.mint}
            lineWidth={2}
          >
            <Txt
              text={"$user input"}
              fill={C.mint}
              fontFamily={MONO}
              fontSize={21}
              fontWeight={700}
            />
          </Rect>
          <Rect
            x={400}
            y={0}
            width={380}
            height={64}
            radius={4}
            fill="#D8BE7318"
            stroke={C.amber}
            lineWidth={2}
          >
            <Txt
              text={"' AND password='\""}
              fill={C.amber}
              fontFamily={MONO}
              fontSize={21}
              fontWeight={700}
            />
          </Rect>
          <Rect
            ref={fused}
            y={155}
            width={1000}
            height={58}
            radius={4}
            fill={C.raised}
            stroke={C.coral}
            lineWidth={2}
            opacity={0}
          >
            <Txt
              text={"one finished string → the database"}
              x={-10}
              fill={C.coral}
              fontFamily={MONO}
              fontSize={21}
              fontWeight={800}
            />
          </Rect>
        </Rect>
      </>,
    );
    fixedTile().opacity(0);
    userTile().opacity(0);
    yield* active(2, 0.3);
    yield* waitFor(0.9);
    yield* all(fixedTile().opacity(1, 0.5), fixedTile().position.x(-330, 0.5));
    yield* all(userTile().opacity(1, 0.5), userTile().position.x(-30, 0.5));
    yield* all(
      fixedTile().position.x(-400, 0.5),
      userTile().position.x(0, 0.5),
    );
    yield* all(
      fixedTile().position.x(-240, 0.7),
      userTile().position.x(-240, 0.7),
      fixedTile().scale(0.72, 0.7),
      userTile().scale(0.72, 0.7),
    );
    yield* all(
      fused().opacity(1, 0.6),
      fixedTile().opacity(0.15, 0.6),
      userTile().opacity(0.15, 0.6),
    );
    yield* all(
      fixedTile().position.x(-400, 0.6),
      userTile().position.x(0, 0.6),
      fixedTile().scale(1, 0.6),
      userTile().scale(1, 0.6),
      fixedTile().opacity(1, 0.6),
      userTile().opacity(1, 0.6),
    );
    yield* cameraTravel(stage, "push", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "quote") {
    const quoteTile = createRef<Rect>();
    const streamTiles: Rect[] = [];
    const grammar = createRef<Rect>();
    const chars = ["a", "d", "m", "i", "n", "'", "o", "r"];
    const xs = ribbonLayout(chars.map((c) => `'${c}'`));
    stage.add(
      <>
        <Txt
          text={"the input stream"}
          x={-700}
          y={-180}
          offsetX={-1}
          fill={C.muted}
          fontFamily={MONO}
          fontSize={20}
          fontWeight={700}
        />
        {chars.map((char, i) => {
          let tone: string = C.mint;
          if (i === 5) tone = C.coral;
          else if (i > 5) tone = C.amber;
          return (
            <QueryTile
              ref={makeRef(streamTiles, i)}
              text={char === "'" ? "'" : char}
              x={xs[i] * 0.9}
              y={-40}
              tone={tone}
            />
          );
        })}
        <Rect
          ref={quoteTile}
          x={xs[5] * 0.9}
          y={110}
          width={64}
          height={64}
          radius={4}
          fill="#F0786E18"
          stroke={C.coral}
          lineWidth={3}
          opacity={0}
        >
          <Txt
            text={"'"}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={38}
            fontWeight={900}
          />
        </Rect>
        <Panel ref={grammar} y={300} width={980} height={140} stroke={C.amber}>
          <Txt
            text={"' … '   a string literal"}
            x={-440}
            y={-30}
            offsetX={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={24}
            fontWeight={700}
          />
          <Txt
            text={"--      comment until end of line"}
            x={-440}
            y={40}
            offsetX={-1}
            fill={C.ink}
            fontFamily={MONO}
            fontSize={24}
            fontWeight={700}
          />
        </Panel>
      </>,
    );
    grammar().opacity(0);
    for (const tile of streamTiles) {
      tile.opacity(0);
      tile.position.y(-90);
    }
    yield* sequence(
      0.1,
      ...streamTiles.map((tile, i) =>
        all(
          tile.opacity(1, 0.35),
          tile.position.y(-40, 0.35),
          tile.scale(1.15, 0.2),
          tile.scale(i === 5 ? 1.15 : 1, 0.2),
        ),
      ),
    );
    yield* quoteTile().opacity(1, 0.5);
    yield* all(quoteTile().scale(1.5, 0.6), quoteTile().rotation(8, 0.6));
    yield* all(quoteTile().scale(1, 0.4), quoteTile().rotation(0, 0.4));
    yield* grammar().opacity(1, 0.6);
    yield* cameraTravel(stage, "tilt-left", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "tautology") {
    const active = createSignal(-1);
    const terminal = createRef<Rect>();
    const falseZone = createRef<Rect>();
    const orArm = createRef<Line>();
    const trueZone = createRef<Rect>();
    const commentZone = createRef<Rect>();
    const banner = createRef<Rect>();
    const partXs = [-620, -140, 40, 260];
    stage.add(
      <>
        <Rect
          ref={falseZone}
          x={partXs[0]}
          y={-40}
          width={760}
          height={80}
          radius={5}
          fill="#F0786E14"
          stroke={C.coral}
          lineWidth={2}
          opacity={0}
        >
          <Txt
            text={"username=''"}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={24}
            fontWeight={750}
          />
        </Rect>
        <Rect ref={orArm} x={-140} y={-40} />
        <Rect
          ref={trueZone}
          x={150}
          y={-40}
          width={220}
          height={80}
          radius={5}
          fill="#8CCB9A18"
          stroke={C.mint}
          lineWidth={2}
          opacity={0}
        >
          <Txt
            text={"1=1"}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={26}
            fontWeight={800}
          />
        </Rect>
        <Rect
          ref={commentZone}
          x={620}
          y={-40}
          width={520}
          height={80}
          radius={5}
          fill={C.panel}
          stroke={C.rule}
          lineWidth={2}
          opacity={0}
        >
          <Txt
            text={"--' AND password=''"}
            fill={C.dim}
            fontFamily={MONO}
            fontSize={22}
            fontWeight={650}
          />
        </Rect>
        <TerminalSurface
          ref={terminal}
          title={"LAB > run_lab.py > round 0 — no filter"}
          lines={evidenceTerminal(0)}
          active={active}
          width={1300}
          height={330}
          y={260}
          context={"captured local evidence"}
        />
        <Rect
          ref={banner}
          x={0}
          y={-200}
          width={520}
          height={90}
          radius={6}
          fill={C.raised}
          stroke={C.mint}
          lineWidth={3}
          opacity={0}
        >
          <Txt
            text={"login: SUCCESS"}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={34}
            fontWeight={900}
          />
        </Rect>
      </>,
    );
    yield* all(falseZone().opacity(1, 0.5));
    yield* waitFor(0.5);
    yield* all(orArm().scale(1.2, 0.5));
    yield* all(trueZone().opacity(1, 0.5), orArm().scale(1, 0.3));
    yield* all(
      commentZone().opacity(1, 0.5),
      commentZone().position.x(660, 0.5),
    );
    yield* waitFor(0.5);
    yield* all(terminal().opacity(1, 0.6), banner().opacity(1, 0.6));
    for (const [i, wait] of [
      [0, 0.3],
      [1, 0.3],
      [4, 0.3],
      [6, 0.3],
    ] as const) {
      yield* all(active(i, 0.25), waitFor(wait));
    }
    yield* cameraTravel(stage, "push", Math.max(1.2, bodyShare(beat)));
  }

  if (beat.kind === "gauntlet") {
    const doors: Rect[] = [];
    const opens = Array.from({ length: 6 }, () => createSignal(0));
    const filter = createRef<Rect>();
    const blocked = createSignal<string[]>([]);
    const words = bannedWords(1);
    stage.add(
      <>
        {Array.from({ length: 6 }, (_, i) => (
          <GauntletDoor
            ref={makeRef(doors, i)}
            round={i + 1}
            label={i === 5 ? "FLAG" : `R${i + 1}`}
            x={-750 + i * 300}
            y={40}
            open={opens[i]}
          />
        ))}
        <Txt
          text={"picoCTF — WEB GAUNTLET"}
          y={-280}
          fill={C.ink}
          fontFamily={SANS}
          fontSize={40}
          fontWeight={850}
        />
        <FilterCard
          ref={filter}
          words={words}
          blocked={blocked}
          x={520}
          y={-40}
        />
      </>,
    );
    for (const door of doors) door.opacity(0);
    filter().opacity(0);
    stage.position.x(0);
    yield* sequence(0.12, ...doors.map((door) => door.opacity(1, 0.45)));
    yield* filter().opacity(1, 0.6);
    blocked(["or"]);
    yield* all(filter().scale(1.06, 0.35), filter().stroke(C.coral, 0.35));
    yield* filter().scale(1, 0.3);
    yield* all(stage.position.x(180, 1.4));
    yield* cameraTravel(stage, "pull", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "round1") {
    const active = createSignal(-1);
    const userText = createSignal("");
    const passText = createSignal("");
    const cursorOn = createSignal(true);
    const terminal = createRef<Rect>();
    const amputated = createRef<Rect>();
    const attempt = solutionOf(1);
    const queryTokens = [
      "SELECT * FROM users WHERE username='admin'",
      "--",
      "' AND password='123'",
    ];
    const tokenXs = [-480, 90, 260];
    stage.add(
      <>
        <LoginField
          label={"USERNAME"}
          value={userText}
          showCursor={cursorOn}
          x={-520}
          y={-160}
          width={520}
        />
        <LoginField
          label={"PASSWORD"}
          value={passText}
          x={-520}
          y={-40}
          width={520}
        />
        <Rect
          ref={amputated}
          x={tokenXs[2]}
          y={60}
          width={520}
          height={56}
          radius={4}
          fill={C.panel}
          stroke={C.rule}
          lineWidth={2}
          opacity={0}
        >
          <Txt
            text={"--' AND password='123'  ← amputated"}
            x={-10}
            fill={C.dim}
            fontFamily={MONO}
            fontSize={19}
            fontWeight={650}
          />
        </Rect>
        <QueryTile
          text={queryTokens[0]}
          x={tokenXs[0]}
          y={60}
          tone={C.amber}
          width={720}
          ref={createRef<Rect>()}
        />
        <QueryTile
          text={queryTokens[1]}
          x={tokenXs[1]}
          y={60}
          tone={C.coral}
          width={80}
          ref={createRef<Rect>()}
        />
        <TerminalSurface
          ref={terminal}
          title={"LAB > run_lab.py > evidence.json > round 1 > solution"}
          lines={evidenceTerminal(1)}
          active={active}
          width={760}
          height={430}
          x={430}
          y={150}
          context={"captured local evidence"}
        />
      </>,
    );
    terminal().opacity(0);
    yield* typeInto(userText, attempt.username, 1.6);
    cursorOn(false);
    yield* typeInto(passText, attempt.password, 0.8);
    yield* all(
      amputated().opacity(1, 0.5),
      amputated().position.x(520, 0.7),
      amputated().opacity(0.3, 0.5),
    );
    yield* all(terminal().opacity(1, 0.6));
    yield* active(4, 0.3);
    yield* waitFor(0.6);
    yield* active(6, 0.3);
    yield* cameraTravel(stage, "track-right", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "round2") {
    const active = createSignal(-1);
    const userText = createSignal("");
    const cursorOn = createSignal(true);
    const terminal = createRef<Rect>();
    const trailingQuote = createRef<Rect>();
    const attempt = solutionOf(2);
    stage.add(
      <>
        <LoginField
          label={"USERNAME"}
          value={userText}
          showCursor={cursorOn}
          x={-520}
          y={-200}
          width={640}
        />
        <Rect
          ref={trailingQuote}
          x={-190}
          y={-60}
          width={380}
          height={90}
          radius={5}
          fill="#D8BE7314"
          stroke={C.amber}
          lineWidth={3}
          opacity={0}
        >
          <Txt
            text={"payload ends: where '1"}
            x={-10}
            fill={C.amber}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={750}
          />
          <Txt
            text={"program appends: ' AND password='123'"}
            x={-10}
            y={30}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={16}
            fontWeight={650}
          />
        </Rect>
        <Txt
          text={attempt.final_query ?? ""}
          y={40}
          width={1600}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={21}
          fontWeight={650}
          textAlign={"center"}
        />
        <TerminalSurface
          ref={terminal}
          title={"LAB > run_lab.py > evidence.json > round 2 > solution"}
          lines={evidenceTerminal(2)}
          active={active}
          width={760}
          height={430}
          x={430}
          y={230}
          context={"captured local evidence"}
        />
      </>,
    );
    terminal().opacity(0);
    yield* typeInto(userText, attempt.username, 2.0);
    cursorOn(false);
    yield* trailingQuote().opacity(1, 0.6);
    yield* waitFor(0.6);
    yield* terminal().opacity(1, 0.6);
    yield* active(4, 0.3);
    yield* waitFor(0.5);
    yield* active(6, 0.3);
    yield* cameraTravel(stage, "push", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "round3") {
    const active = createSignal(-1);
    const userText = createSignal("");
    const cursorOn = createSignal(true);
    const terminal = createRef<Rect>();
    const cliPanel = createRef<Rect>();
    const splitLine = createRef<Line>();
    const statement1 = createRef<Rect>();
    const trailing = createRef<Rect>();
    const attempt = solutionOf(3);
    stage.add(
      <>
        <LoginField
          label={"USERNAME"}
          value={userText}
          showCursor={cursorOn}
          x={-620}
          y={-230}
          width={480}
        />
        <Txt
          text={attempt.final_query ?? ""}
          y={-90}
          width={1700}
          fill={C.ink}
          fontFamily={MONO}
          fontSize={22}
          fontWeight={700}
          textAlign={"center"}
        />
        <Line
          ref={splitLine}
          points={[
            [0, -30],
            [0, 60],
          ]}
          stroke={C.coral}
          lineWidth={4}
          endArrow
          arrowSize={16}
        />
        <Rect
          ref={statement1}
          x={-420}
          y={110}
          width={640}
          height={70}
          radius={4}
          fill="#8CCB9A14"
          stroke={C.mint}
          lineWidth={2}
        >
          <Txt
            text={"statement 1: username='admin'"}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={700}
          />
        </Rect>
        <Rect
          ref={trailing}
          x={420}
          y={110}
          width={640}
          height={70}
          radius={4}
          fill={C.panel}
          stroke={C.rule}
          lineWidth={2}
        >
          <Txt
            text={"trailing text: never executed"}
            fill={C.dim}
            fontFamily={MONO}
            fontSize={20}
            fontWeight={650}
          />
        </Rect>
        <TerminalSurface
          ref={terminal}
          title={"LAB > run_lab.py > evidence.json > round 3 > solution"}
          lines={evidenceTerminal(3)}
          active={active}
          width={820}
          height={430}
          x={-380}
          y={360}
          context={"captured local evidence"}
        />
        <TerminalSurface
          ref={cliPanel}
          title={cliProvenance}
          lines={cliTerminal()}
          width={700}
          height={430}
          x={480}
          y={360}
          context={"real CLI output"}
        />
      </>,
    );
    terminal().opacity(0);
    cliPanel().opacity(0);
    yield* typeInto(userText, attempt.username, 1.2);
    cursorOn(false);
    yield* all(splitLine().opacity(1, 0.5));
    yield* all(statement1().scale(1.05, 0.5));
    yield* all(statement1().scale(1, 0.3));
    yield* all(terminal().opacity(1, 0.6), cliPanel().opacity(1, 0.6));
    yield* active(5, 0.3);
    yield* waitFor(0.5);
    yield* active(6, 0.3);
    yield* cameraTravel(stage, "tilt-right", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "round45") {
    const active4 = createSignal(-1);
    const userText = createSignal("");
    const cursorOn = createSignal(true);
    const terminal4 = createRef<Rect>();
    const weld = createRef<Rect>();
    const filter45 = createRef<Rect>();
    const blocked45 = createSignal<string[]>([]);
    const halfTiles: Rect[] = [];
    stage.add(
      <>
        <LoginField
          label={"USERNAME — round 4"}
          value={userText}
          showCursor={cursorOn}
          x={-560}
          y={-230}
          width={560}
        />
        <QueryTile
          ref={makeRef(halfTiles, 0)}
          text={"ad"}
          x={-260}
          y={-70}
          tone={C.mint}
          width={80}
        />
        <Txt
          text={"||"}
          x={-160}
          y={-70}
          fill={C.amber}
          fontFamily={MONO}
          fontSize={34}
          fontWeight={900}
        />
        <QueryTile
          ref={makeRef(halfTiles, 1)}
          text={"min"}
          x={-60}
          y={-70}
          tone={C.mint}
          width={110}
        />
        <Rect
          ref={weld}
          x={-160}
          y={-70}
          width={120}
          height={60}
          radius={5}
          fill="#D8BE7314"
          stroke={C.amber}
          lineWidth={3}
          opacity={0}
        >
          <Txt
            text={"glue"}
            fill={C.amber}
            fontFamily={MONO}
            fontSize={18}
            fontWeight={800}
          />
        </Rect>
        <Rect
          x={240}
          y={-70}
          width={300}
          height={60}
          radius={5}
          fill="#8CCB9A18"
          stroke={C.mint}
          lineWidth={2}
        >
          <Txt
            text={"→ admin"}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={26}
            fontWeight={800}
          />
        </Rect>
        <FilterCard
          ref={filter45}
          words={bannedWords(5)}
          blocked={blocked45}
          x={640}
          y={-120}
        />
        <TerminalSurface
          ref={terminal4}
          title={"LAB > run_lab.py > evidence.json > round 4 > solution"}
          lines={evidenceTerminal(4)}
          active={active4}
          width={860}
          height={400}
          x={-260}
          y={320}
          context={"captured local evidence"}
        />
      </>,
    );
    terminal4().opacity(0);
    filter45().opacity(0);
    for (const tile of halfTiles) tile.opacity(0);
    yield* typeInto(userText, "ad'||'min';", 1.4);
    cursorOn(false);
    yield* sequence(0.16, ...halfTiles.map((tile) => tile.opacity(1, 0.4)));
    yield* all(weld().opacity(1, 0.5), weld().scale(1.2, 0.5));
    yield* weld().scale(1, 0.3);
    yield* filter45().opacity(1, 0.5);
    for (const word of [
      "or",
      "and",
      "=",
      "like",
      ">",
      "<",
      "--",
      "union",
      "admin",
    ]) {
      blocked45(() => [
        ...bannedWords(5).slice(0, bannedWords(5).indexOf(word) + 1),
      ]);
      yield* waitFor(0.07);
    }
    yield* terminal4().opacity(1, 0.6);
    yield* active4(4, 0.3);
    yield* waitFor(0.4);
    yield* active4(6, 0.3);
    yield* waitFor(0.4);
    yield* cameraTravel(stage, "push", Math.max(1.2, bodyShare(beat)));
  }

  if (beat.kind === "blocklists") {
    const wall: Rect[] = [];
    const leaks: Rect[] = [];
    const shield = createRef<Rect>();
    const words = bannedWords(5);
    stage.add(
      <>
        {words.map((word, i) => (
          <Rect
            key={`wall-${word}`}
            ref={makeRef(wall, i)}
            x={-190 + (i % 3) * 150}
            y={-90 + Math.floor(i / 3) * 80}
            width={130}
            height={62}
            radius={4}
            fill="#F0786E20"
            stroke={C.coral}
            lineWidth={2}
          >
            <Txt
              text={word}
              fill={C.coral}
              fontFamily={MONO}
              fontSize={20}
              fontWeight={800}
            />
          </Rect>
        ))}
        {[
          "uni/**/on",
          "OR → ||",
          "ad'||'min",
          "case",
          "hex",
          "comments",
          "concat",
          "…",
        ].map((trick, i) => (
          <Rect
            key={`leak-${trick}`}
            ref={makeRef(leaks, i)}
            x={-850 + i * 215}
            y={230}
            width={190}
            height={64}
            radius={4}
            fill={C.raised}
            stroke={C.mint}
            lineWidth={2}
          >
            <Txt
              text={trick}
              fill={C.mint}
              fontFamily={MONO}
              fontSize={19}
              fontWeight={750}
            />
          </Rect>
        ))}
        <Rect
          ref={shield}
          x={0}
          y={-20}
          width={520}
          height={360}
          radius={6}
          fill="#00000000"
          stroke={C.mintSoft}
          lineWidth={4}
          opacity={0}
        >
          <Txt
            text={"\u{F3ED}"}
            y={-110}
            fill={C.mintSoft}
            fontFamily={MONO}
            fontSize={54}
          />
          <Txt
            text={"the wall stays the same size"}
            y={100}
            fill={C.muted}
            fontFamily={MONO}
            fontSize={17}
          />
        </Rect>
      </>,
    );
    for (const tile of wall) {
      tile.opacity(0);
      tile.position.y(-160);
    }
    for (const tile of leaks) tile.opacity(0);
    yield* cascadeIn(wall, 0.09, 0.4);
    yield* sequence(
      0.07,
      ...leaks.map((tile) =>
        all(
          tile.opacity(1, 0.35),
          tile.position.y(tile.position.y() - 26, 0.35),
        ),
      ),
    );
    yield* sequence(
      0.05,
      ...leaks.map((tile) =>
        tile.position.y(-160 + Math.floor(words.indexOf("or") / 3) * 80, 0.9),
      ),
    );
    yield* all(shield().opacity(1, 0.6));
    yield* cameraTravel(stage, "pull", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "fix") {
    const active = createSignal(-1);
    const scroll = createSignal(0);
    const lanes = createRef<Rect>();
    const payload = createRef<Rect>();
    const shatter = createRef<Rect>();
    const control = controlAttempt();
    const slotTiles: Rect[] = [];
    stage.add(
      <>
        <SourceSurface
          source={fixedPhpLines}
          activeLine={active}
          scrollLine={scroll}
          title={"login.php — the fix"}
          width={900}
          height={280}
          x={-420}
          y={-240}
          context={"the one-line patch, as a lane wall"}
        />
        <LaneStage ref={lanes} y={120} height={400} width={1500}>
          <QueryTile
            text={"SELECT * FROM users WHERE username=? AND password=?"}
            x={-400}
            y={-90}
            tone={C.amber}
            width={820}
            ref={createRef<Rect>()}
          />
          <QueryTile
            ref={makeRef(slotTiles, 0)}
            text={"?"}
            x={110}
            y={-90}
            tone={C.mintSoft}
            width={56}
          />
          <QueryTile
            ref={makeRef(slotTiles, 1)}
            text={"?"}
            x={170}
            y={-90}
            tone={C.mintSoft}
            width={56}
          />
          <Rect
            ref={payload}
            x={-500}
            y={110}
            width={340}
            height={64}
            radius={4}
            fill="#8CCB9A14"
            stroke={C.mint}
            lineWidth={2}
          >
            <Txt
              text={"admin' --"}
              fill={C.mint}
              fontFamily={MONO}
              fontSize={22}
              fontWeight={800}
            />
          </Rect>
          <Rect
            ref={shatter}
            x={330}
            y={110}
            width={500}
            height={110}
            radius={5}
            fill={C.raised}
            stroke={C.coral}
            lineWidth={3}
            opacity={0}
          >
            <Txt
              text={"rows: []  ·  login: FAILURE"}
              y={-20}
              fill={C.coral}
              fontFamily={MONO}
              fontSize={24}
              fontWeight={800}
            />
            <Txt
              text={"same payload, lane wall holds"}
              y={28}
              fill={C.muted}
              fontFamily={MONO}
              fontSize={16}
              fontWeight={650}
            />
          </Rect>
        </LaneStage>
        <TerminalSurface
          title={
            "LAB > run_lab.py > evidence.json > control (parameterized fix)"
          }
          lines={[
            { text: `query    : ${control.final_query}`, tone: "amber" },
            {
              text: `payload  : ${control.username}  /  ${control.password}`,
              tone: "mint",
            },
            { text: `rows     : []`, tone: "coral" },
            {
              text: `login    : ${control.login_success ? "SUCCESS" : "FAILURE"}`,
              tone: "coral",
            },
          ]}
          width={620}
          height={210}
          x={560}
          y={-280}
          context={"captured control run"}
          ref={createRef<Rect>()}
        />
      </>,
    );
    lanes().opacity(0);
    payload().opacity(0);
    yield* active(2, 0.3);
    yield* waitFor(0.8);
    yield* all(lanes().opacity(1, 0.6));
    yield* payload().opacity(1, 0.5);
    yield* all(payload().position.x(240, 0.9), payload().scale(0.7, 0.9));
    yield* all(
      payload().opacity(0.2, 0.4),
      payload().rotation(14, 0.4),
      shatter().opacity(1, 0.5),
    );
    yield* active(4, 0.3);
    yield* cameraTravel(stage, "push", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "moral") {
    const rungs: Rect[] = [];
    const triangle: Rect[] = [];
    const overlay = createRef<Rect>();
    const ladder = [
      ["' or 1=1 --", "tautology"],
      ["admin' --", "comment"],
      ["' union …", "merge"],
      ["admin';", "end early"],
      ["ad'||'min';", "concatenate"],
    ];
    stage.add(
      <>
        {ladder.map((rung, i) => (
          <Rect
            key={rung[0]}
            ref={makeRef(rungs, i)}
            x={-620 + (i % 3) * 620}
            y={-150 + Math.floor(i / 3) * 200}
            width={560}
            height={160}
            radius={6}
            fill={C.raised}
            stroke={C.mint}
            lineWidth={3}
          >
            <Txt
              text={rung[0]}
              y={-40}
              fill={C.amber}
              fontFamily={MONO}
              fontSize={30}
              fontWeight={850}
            />
            <Txt
              text={rung[1]}
              y={40}
              fill={C.muted}
              fontFamily={MONO}
              fontSize={20}
              fontWeight={650}
            />
          </Rect>
        ))}
        <Rect
          ref={makeRef(triangle, 0)}
          x={-520}
          y={330}
          width={280}
          height={70}
          radius={5}
          fill={C.raised}
          stroke={C.mint}
          lineWidth={2}
        >
          <Txt
            text={"TEXT"}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={26}
            fontWeight={850}
          />
        </Rect>
        <Rect
          ref={makeRef(triangle, 1)}
          x={0}
          y={330}
          width={280}
          height={70}
          radius={5}
          fill={C.raised}
          stroke={C.amber}
          lineWidth={2}
        >
          <Txt
            text={"RECIPE"}
            fill={C.amber}
            fontFamily={MONO}
            fontSize={26}
            fontWeight={850}
          />
        </Rect>
        <Rect
          ref={makeRef(triangle, 2)}
          x={520}
          y={330}
          width={280}
          height={70}
          radius={5}
          fill={C.raised}
          stroke={C.coral}
          lineWidth={2}
        >
          <Txt
            text={"CONTROL"}
            fill={C.coral}
            fontFamily={MONO}
            fontSize={26}
            fontWeight={850}
          />
        </Rect>
        <Line
          points={[
            [-380, 330],
            [-140, 330],
          ]}
          stroke={C.muted}
          lineWidth={3}
          endArrow
          arrowSize={14}
        />
        <Line
          points={[
            [140, 330],
            [380, 330],
          ]}
          stroke={C.muted}
          lineWidth={3}
          endArrow
          arrowSize={14}
        />
        <Rect
          ref={overlay}
          y={-380}
          width={1240}
          height={100}
          radius={6}
          fill={C.panel}
          stroke={C.coral}
          lineWidth={3}
          opacity={0}
        >
          <Txt
            text={
              "The database was never hacked. It followed the recipe it was given."
            }
            fill={C.ink}
            fontFamily={MONO}
            fontSize={30}
            fontWeight={800}
          />
        </Rect>
      </>,
    );
    for (const rung of rungs) {
      rung.opacity(0);
      rung.scale(0.85);
    }
    for (const node of triangle) node.opacity(0);
    yield* fanIn(rungs, 0.9);
    yield* sequence(0.2, ...triangle.map((node) => node.opacity(1, 0.5)));
    yield* all(overlay().opacity(1, 0.7), overlay().scale(1.03, 0.7));
    yield* overlay().scale(1, 0.3);
    yield* cameraTravel(stage, "push", Math.max(1.2, bodyShare(beat)));
  }

  if (beat.kind === "checklist") {
    const items: Rect[] = [];
    const labels = [
      ["find the glue", "quotes around interpolated input"],
      ["probe with one quote '", "error, weird result, or literal print"],
      ["observe the failure", "error messages are a map, not noise"],
      ["read the filter", "it usually tells you honestly"],
      ["pick the bypass verb", "comment / union / semicolon / concat"],
      ["verify with the app", "the app's success signal is your oracle"],
      ["close the lane", "ship the parameterized query"],
    ];
    stage.add(
      <>
        {labels.map((row, i) => (
          <Rect
            key={row[0]}
            ref={makeRef(items, i)}
            x={i % 2 === 0 ? -460 : 460}
            y={-230 + Math.floor(i / 2) * 150}
            width={880}
            height={120}
            radius={5}
            fill={C.raised}
            stroke={i === 6 ? C.mint : C.rule}
            lineWidth={2}
          >
            <Txt
              text={"\u{F00C}"}
              x={-400}
              fill={C.mint}
              fontFamily={MONO}
              fontSize={26}
              fontWeight={800}
            />
            <Txt
              text={row[0]}
              x={-350}
              y={-24}
              offsetX={-1}
              fill={C.ink}
              fontFamily={MONO}
              fontSize={26}
              fontWeight={800}
            />
            <Txt
              text={row[1]}
              x={-350}
              y={30}
              offsetX={-1}
              fill={C.muted}
              fontFamily={MONO}
              fontSize={18}
              fontWeight={600}
            />
          </Rect>
        ))}
      </>,
    );
    const targets = items.map((item) => item.position.x());
    items.forEach((item: Rect, i: number) => {
      item.opacity(0);
      item.position.x(targets[i] + (targets[i] < 0 ? -200 : 200));
    });
    yield* sequence(
      0.16,
      ...items.map((item, i) =>
        all(item.opacity(1, 0.5), item.position.x(targets[i], 0.5)),
      ),
    );
    yield* cameraTravel(stage, "pull", Math.max(1.1, bodyShare(beat)));
  }

  if (beat.kind === "outro") {
    const recipe = createRef<Rect>();
    const data = createRef<Rect>();
    const cursor = createRef<Rect>();
    const title = createRef<Rect>();
    stage.add(
      <>
        <Rect
          ref={recipe}
          y={-70}
          width={720}
          height={90}
          radius={5}
          fill="#D8BE7318"
          stroke={C.amber}
          lineWidth={3}
        >
          <Txt
            text={"RECIPE — CODE"}
            fill={C.amber}
            fontFamily={MONO}
            fontSize={30}
            fontWeight={850}
          />
        </Rect>
        <Rect
          ref={data}
          y={70}
          width={720}
          height={90}
          radius={5}
          fill="#8CCB9A14"
          stroke={C.mint}
          lineWidth={3}
        >
          <Txt
            text={"INGREDIENTS — DATA"}
            fill={C.mint}
            fontFamily={MONO}
            fontSize={30}
            fontWeight={850}
          />
        </Rect>
        <Rect ref={cursor} x={0} y={0} width={26} height={64} fill={C.mint} />
        <Rect
          ref={title}
          y={280}
          width={1100}
          height={110}
          radius={6}
          fill={C.panel}
          stroke={C.rule}
          lineWidth={2}
          opacity={0}
        >
          <Txt
            text={"SQL INJECTION — WHEN THE USER WRITES THE RECIPE"}
            y={0}
            fill={C.ink}
            fontFamily={SANS}
            fontSize={40}
            fontWeight={850}
          />
        </Rect>
      </>,
    );
    recipe().opacity(0);
    data().opacity(0);
    yield* all(recipe().opacity(1, 0.5), data().opacity(1, 0.5));
    yield* all(
      recipe().position.y(-240, 0.8),
      data().position.y(240, 0.8),
      cursor().opacity(0, 0.8),
    );
    yield* all(title().opacity(1, 0.7));
    yield* waitFor(1.5);
  }
}

export function createSqliScene(id: string) {
  const index = beats.findIndex((beat) => beat.id === id);
  const beat = beats[index];
  if (!beat) throw new Error(`Unknown beat ${id}`);
  return makeScene2D(function* (view) {
    const stage = createRef<Node>();
    const caption = createSignal(beat.captions[0]);
    const clock = createSignal(0);
    view.add(
      <>
        <Backdrop
          chapter={beat.chapter}
          title={beat.title}
          index={index}
          clock={clock}
        />
        <Node ref={stage} />
        <CaptionRail text={caption} clock={clock} />
      </>,
    );
    prepareEntrance(stage(), index % 2 === 0 ? "track-right" : "track-left");
    yield* enterStage(stage(), 0.7);
    const bodyDuration = Math.max(2, beat.duration - 1.4);
    yield* all(
      animateBeat(stage(), beat, clock),
      captionTrack(caption, beat.captions, bodyDuration),
      clock(bodyDuration, bodyDuration, linear),
    );
    yield* exitStage(
      stage(),
      index % 2 === 0 ? "track-left" : "track-right",
      0.7,
    );
  });
}
