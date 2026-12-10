import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/08-bypass?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
