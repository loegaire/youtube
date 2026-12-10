import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/pp-04-lab?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
