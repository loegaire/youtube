import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/gql-01-cold?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
