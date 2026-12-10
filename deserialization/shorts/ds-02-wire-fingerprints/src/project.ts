import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/04-detect?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-scene.wav",
});
