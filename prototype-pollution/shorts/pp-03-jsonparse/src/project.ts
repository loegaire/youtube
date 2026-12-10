import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/pp-03-jsonparse?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
