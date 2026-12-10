import { makeProject } from "@motion-canvas/core";
import s01 from "./scenes/01-hook?scene";
import s02 from "./scenes/02-pipeline?scene";
import s03 from "./scenes/03-body-end?scene";
import s04 from "./scenes/04-desync?scene";
import s05 from "./scenes/05-clte?scene";
import s06 from "./scenes/06-tecl?scene";
import s07 from "./scenes/07-tete?scene";
import s08 from "./scenes/08-bypass?scene";
import s09 from "./scenes/09-h2?scene";
import s10 from "./scenes/10-defense?scene";
import s11 from "./scenes/11-recap?scene";

export default makeProject({
  scenes: [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11],
  audio: "/narration-real.wav",
});
