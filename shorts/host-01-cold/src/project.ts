import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/host-01-cold?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
