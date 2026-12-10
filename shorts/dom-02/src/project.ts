import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/short-1?scene";
import scene2 from "./scenes/short-2?scene";

export default makeProject({
  scenes: [scene1, scene2],
  audio: "/narration-cut.wav",
});
