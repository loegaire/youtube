import { makeProject } from "@motion-canvas/core";
import s1 from "./scenes/01-part1?scene";
import s2 from "./scenes/02-overrun?scene";
import s3 from "./scenes/03-substate?scene";
import s4 from "./scenes/04-detect?scene";
import s5 from "./scenes/05-fix?scene";
import s6 from "./scenes/06-recap?scene";

export default makeProject({
  scenes: [s1, s2, s3, s4, s5, s6],
  audio: "/narration-real.wav",
});
