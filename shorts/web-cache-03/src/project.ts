import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/06-attack?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
