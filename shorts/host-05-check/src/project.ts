import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/host-05-check?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
