import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/01-hook?scene";
import scene2 from "./scenes/02-history?scene";
import scene3 from "./scenes/03-engine?scene";
import scene4 from "./scenes/04-quiz1?scene";
import scene5 from "./scenes/05-traversal?scene";
import scene6 from "./scenes/06-detect?scene";
import scene7 from "./scenes/07-quiz2?scene";
import scene8 from "./scenes/08-ctf?scene";
import scene9 from "./scenes/09-checklist?scene";
import scene10 from "./scenes/10-outro?scene";

export default makeProject({
  scenes: [scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10],
  audio: "/narration-real.wav",
});
