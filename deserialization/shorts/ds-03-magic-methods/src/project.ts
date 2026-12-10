import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/03-hooks?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-scene.wav",
});
