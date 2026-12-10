import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/02-lab?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-scene.wav",
});
