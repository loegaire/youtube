import { makeProject } from "@motion-canvas/core";
import scene from "./scenes/gql-02-hidden?scene";

export default makeProject({
  scenes: [scene],
  audio: "/narration-cut.wav",
});
