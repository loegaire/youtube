// DEV-ONLY probe: dumps every staged element's named focus regions so the
// audit can compute the exact screen rect of each beat's cue. Not part of the
// render (never imported by project.ts); remove before archiving if desired.
import { makeElement } from "./components";
import { BLOCK as B01 } from "./stage/blocks/block01";
import { BLOCK as B02 } from "./stage/blocks/block02";
import { BLOCK as B03 } from "./stage/blocks/block03";
import { BLOCK as B04 } from "./stage/blocks/block04";
import { BLOCK as B05 } from "./stage/blocks/block05";
import { BLOCK as B06 } from "./stage/blocks/block06";
import { BLOCK as B07 } from "./stage/blocks/block07";
import { BLOCK as B08 } from "./stage/blocks/block08";
import { BLOCK as B09 } from "./stage/blocks/block09";
import { BLOCK as B10 } from "./stage/blocks/block10";
import { BLOCK as B11 } from "./stage/blocks/block11";
import { BLOCK as B12 } from "./stage/blocks/block12";
import { BLOCK as B13 } from "./stage/blocks/block13";
import { BLOCK as B14 } from "./stage/blocks/block14";
import { BLOCK as B15 } from "./stage/blocks/block15";
import { BLOCK as B16 } from "./stage/blocks/block16";

const blocks = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10, B11, B12, B13, B14, B15, B16];
const out: Record<string, unknown> = {};
for (const block of blocks) {
  const entry: Record<string, unknown> = { name: block.name, elements: {} };
  for (const spec of block.elements) {
    try {
      const el = makeElement(spec, []);
      (entry.elements as Record<string, unknown>)[spec.id] = {
        type: spec.type,
        frame: spec.frame,
        regions: el.regions,
        dataKeys: Object.keys(spec.data ?? {}),
      };
    } catch (err) {
      (entry.elements as Record<string, unknown>)[spec.id] = { type: spec.type, error: String(err) };
    }
  }
  out[`b${String(block.idx).padStart(2, "0")}`] = entry;
}
(window as any).__FOCUS_MAP__ = JSON.stringify(out);
