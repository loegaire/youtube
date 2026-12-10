import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/pp-02-recipe?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
