// CATALOG PROBE project (dev-only): 16 fully-revealed block scenes.
import { makeProject } from "@motion-canvas/core";
import c01 from "./catalog-scenes/c01?scene";
import c02 from "./catalog-scenes/c02?scene";
import c03 from "./catalog-scenes/c03?scene";
import c04 from "./catalog-scenes/c04?scene";
import c05 from "./catalog-scenes/c05?scene";
import c06 from "./catalog-scenes/c06?scene";
import c07 from "./catalog-scenes/c07?scene";
import c08 from "./catalog-scenes/c08?scene";
import c09 from "./catalog-scenes/c09?scene";
import c10 from "./catalog-scenes/c10?scene";
import c11 from "./catalog-scenes/c11?scene";
import c12 from "./catalog-scenes/c12?scene";
import c13 from "./catalog-scenes/c13?scene";
import c14 from "./catalog-scenes/c14?scene";
import c15 from "./catalog-scenes/c15?scene";
import c16 from "./catalog-scenes/c16?scene";

export default makeProject({
  scenes: [c01, c02, c03, c04, c05, c06, c07, c08, c09, c10, c11, c12, c13, c14, c15, c16],
  audio: "/narration-real.wav",
});
