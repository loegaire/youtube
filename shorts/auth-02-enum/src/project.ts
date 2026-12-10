import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/02-enum?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
