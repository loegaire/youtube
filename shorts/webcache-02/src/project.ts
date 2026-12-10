import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/05-poison?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
