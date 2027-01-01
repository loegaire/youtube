import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/host-04-ssrf?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
