// Throwaway probe: reproduce the +1000px x drift seen in shot 3.
import { Node, Rect, Txt, makeScene2D } from "@motion-canvas/2d";
import { createRef, waitFor } from "@motion-canvas/core";
import { C, MONO } from "../components";
import { ParserHead } from "../components";

export default makeScene2D(function* (view) {
  const head = createRef<ParserHead>();
  const sw = createRef<Node>();
  const ctrl = createRef<Node>();
  view.add(
    <Node>
      <ParserHead ref={head} x={-700} y={110} scale={1.1} />
      <Node ref={sw} x={560} y={215}>
        <Rect width={330} height={58} x={-180} fill={C.canvas} stroke={C.mint} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text="DATA MODE" fill={C.mint} fontFamily={MONO} fontSize={22} fontWeight={800} />
        </Rect>
        <Rect width={330} height={58} x={180} fill={C.canvas} stroke={C.rule} lineWidth={2.5} layout alignItems="center" justifyContent="center">
          <Txt text="TAG EXECUTION MODE" fill={C.dim} fontFamily={MONO} fontSize={22} fontWeight={800} />
        </Rect>
      </Node>
      <Node ref={ctrl} y={-160}>
        <Rect width={320} height={46} fill={C.panel} stroke={C.mint} lineWidth={2}>
          <Txt text="CONTROL x=0" fill={C.mint} fontFamily={MONO} fontSize={20} />
        </Rect>
      </Node>
    </Node>,
  );
  yield* waitFor(3);
});
