import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/01-part1?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-scene.wav",
});
