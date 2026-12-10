import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/05-fix?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-scene.wav",
});
