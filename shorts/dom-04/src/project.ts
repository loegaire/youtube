import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/short-1?scene";

export default makeProject({
  scenes: [scene1],
  audio: "/narration-cut.wav",
});
