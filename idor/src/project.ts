import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/01-hook?scene";
import scene2 from "./scenes/02-ingredients?scene";
import scene3 from "./scenes/03-authz?scene";
import scene4 from "./scenes/04-hiding?scene";
import scene5 from "./scenes/05-fix?scene";
import scene6 from "./scenes/06-outro?scene";

export default makeProject({
  scenes: [scene1, scene2, scene3, scene4, scene5, scene6],
  audio: "/narration.wav",
});
