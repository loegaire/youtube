import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/01-origin?scene";
import scene2 from "./scenes/02-anatomy?scene";
import scene3 from "./scenes/03-breaks?scene";
import scene4 from "./scenes/04-audit?scene";
import scene5 from "./scenes/05-verdict?scene";

export default makeProject({
  scenes: [scene1, scene2, scene3, scene4, scene5],
  audio: "/narration-real.wav",
});
