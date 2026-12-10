import { makeProject } from "@motion-canvas/core";
import s01 from "./scenes/01-hook?scene";
import s02 from "./scenes/02-cache?scene";
import s03 from "./scenes/03-keys?scene";
import s04 from "./scenes/04-quiz1?scene";
import s05 from "./scenes/05-poison?scene";
import s06 from "./scenes/06-attack?scene";
import s07 from "./scenes/07-test?scene";
import s08 from "./scenes/08-quiz2?scene";
import s09 from "./scenes/09-forms?scene";
import s10 from "./scenes/10-impact?scene";
import s11 from "./scenes/11-defense?scene";
import s12 from "./scenes/12-recap?scene";

export default makeProject({
  scenes: [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12],
  audio: "/narration-real.wav",
});
