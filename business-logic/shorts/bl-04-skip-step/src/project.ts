import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/03-workflow?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-scene.wav",
});
