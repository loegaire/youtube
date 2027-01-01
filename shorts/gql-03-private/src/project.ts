import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/gql-03-private?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
