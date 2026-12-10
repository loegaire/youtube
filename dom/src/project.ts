import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/01-hash?scene";
import scene2 from "./scenes/02-dom?scene";
import scene3 from "./scenes/03-model?scene";
import scene4 from "./scenes/04-paths?scene";
import scene5 from "./scenes/05-quiz2?scene";
import scene6 from "./scenes/06-checks?scene";
import scene7 from "./scenes/07-audit?scene";
import scene8 from "./scenes/08-map?scene";

export default makeProject({
  scenes: [scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8],
  audio: "/narration-real.wav",
});
