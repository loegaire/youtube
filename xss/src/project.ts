import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/01-coldopen?scene";
import scene2 from "./scenes/02-originsin?scene";
import scene3 from "./scenes/03-routes?scene";
import scene4 from "./scenes/04-defenses?scene";
import scene5 from "./scenes/05-verify?scene";
import scene6 from "./scenes/06-fix?scene";

export default makeProject({
  scenes: [scene1, scene2, scene3, scene4, scene5, scene6],
  audio: "/narration-real.wav",
});
