import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/06-recap?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-scene.wav",
});
