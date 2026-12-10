// CATALOG PROBE (dev-only): one scene per block staging every element with
// every reveal gate applied, so the focus audit can OCR the exact content each
// named region holds — including gates no beat reveals in the shipped plan.
import { makeScene2D } from "@motion-canvas/2d";
import { waitFor } from "@motion-canvas/core";
import type { BlockSpec } from "./components";
import { Backdrop, makeElement } from "./components";

export function makeCatalogScene(block: BlockSpec) {
  return makeScene2D(function* (view) {
    view.add(
      <Backdrop
        tag={`PART ${block.part} · ${block.zone}`}
        index={`CATALOG · BLOCK ${String(block.idx).padStart(2, "0")}`}
        series="RACE CONDITIONS EXPLAINED"
        context={block.context ?? ""}
      />,
    );
    const dump: Record<string, unknown> = {};
    for (const spec of block.elements) {
      const ids = makeElement(spec, []).revealIds();
      const el = makeElement(spec, ids);
      el.position([spec.frame.x, spec.frame.y]);
      el.opacity(1);
      view.add(el);
      dump[`${block.idx}:${spec.id}`] = {
        type: spec.type,
        frame: spec.frame,
        regions: el.regions,
        preview: el.gatePreview(),
        gates: ids,
      };
    }
    (window as any).__CATALOG__ = { ...((window as any).__CATALOG__ ?? {}), [block.idx]: dump };
    yield* waitFor(1);
  });
}
