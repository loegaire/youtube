import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/01-hook?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
