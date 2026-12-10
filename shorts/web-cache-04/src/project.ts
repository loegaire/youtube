import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/04-quiz1?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
