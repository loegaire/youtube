import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/host-02-poison?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
