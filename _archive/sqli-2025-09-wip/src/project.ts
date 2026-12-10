import { makeProject } from "@motion-canvas/core";

import narration from "../audio/final-mix.wav";
import s00 from "./scenes/00-hook?scene";
import s01 from "./scenes/01-lanes?scene";
import s02 from "./scenes/02-crime?scene";
import s03 from "./scenes/03-quote?scene";
import s04 from "./scenes/04-tautology?scene";
import s05 from "./scenes/05-gauntlet?scene";
import s06 from "./scenes/06-round1?scene";
import s07 from "./scenes/07-round2?scene";
import s08 from "./scenes/08-round3?scene";
import s09 from "./scenes/09-round45?scene";
import s10 from "./scenes/10-blocklists?scene";
import s11 from "./scenes/11-fix?scene";
import s12 from "./scenes/12-moral?scene";
import s13 from "./scenes/13-checklist?scene";
import s14 from "./scenes/14-outro?scene";

export default makeProject({
  scenes: [
    s00,
    s01,
    s02,
    s03,
    s04,
    s05,
    s06,
    s07,
    s08,
    s09,
    s10,
    s11,
    s12,
    s13,
    s14,
  ],
  audio: narration,
});
