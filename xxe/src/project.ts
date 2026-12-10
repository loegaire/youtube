import { makeProject } from "@motion-canvas/core";
import s1 from "./scenes/01-part1?scene";
import s2 from "./scenes/02-origin?scene";
import s3 from "./scenes/03-quiz1?scene";
import s4 from "./scenes/04-blind?scene";
import s5 from "./scenes/05-checklist?scene";
import s6 from "./scenes/06-quiz2?scene";
import s7 from "./scenes/07-ctf?scene";
import s8 from "./scenes/08-outro?scene";

export default makeProject({
  scenes: [s1, s2, s3, s4, s5, s6, s7, s8],
  audio: "/narration-real.wav",
});
