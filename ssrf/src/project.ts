import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/01-hook?scene";
import scene2 from "./scenes/02-cors?scene";
import scene3 from "./scenes/03-lanes?scene";
import scene4 from "./scenes/04-quiz2?scene";
import scene5 from "./scenes/05-ssrf?scene";
import scene6 from "./scenes/06-endgame?scene";

export default makeProject({
  scenes: [scene1, scene2, scene3, scene4, scene5, scene6],
  audio: "/narration-real.wav",
});
