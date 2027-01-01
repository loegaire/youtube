import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/host-03-bypass?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
