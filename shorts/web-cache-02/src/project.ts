import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/03-keys?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
