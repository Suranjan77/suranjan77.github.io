// draw-sieve.ts — the shaking riddle: two parallel rails cut with the burin, the mesh
// between them as two crossing hatch families. All ink — this lesson carries no wash.
// Pure: strokes into a B.Ink under groups "sieve" and "mesh", cut once at the mount;
// the scene rocks it on ctx while the hold is down, and nothing here moves or listens.
import { B } from "@/viz/plate/engine/index.js";

/** Cut the riddle spanning [x0, y0, x1, y1] — the frozen LAYOUT.sieve rectangle. */
export function drawSieve(ink: B.Ink, span: readonly [number, number, number, number]): void {
  const [x0, y0, x1, y1] = span;
  // The rails tilt up to the right — the top edge rises 60 units over the span's width —
  // and the lower lip (the households' side) sits above the cart's mouth below it.
  const outer: [number, number][] = [[x0, y0 + 60], [x1, y0], [x1, y0 + 90], [x0, y1]];
  const inner: [number, number][] = [[x0 + 12, y0 + 64], [x1 - 12, y0 + 8], [x1 - 12, y0 + 82], [x0 + 12, y1 - 12]];
  const panel: [number, number][] = [[x0 + 20, y0 + 68], [x1 - 20, y0 + 14], [x1 - 20, y0 + 76], [x0 + 20, y1 - 22]];
  ink.group("sieve");
  B.outline(ink, outer, { w: 2.2 }); // the outer rail
  B.outline(ink, inner, { w: 1.2 }); // the inner rail — the band between them is the frame
  ink.group("mesh");
  const tilt = Math.atan2(-60, x1 - x0); // the rails' long axis
  B.hatch(ink, [panel], { angle: tilt, spacing: 10, wMax: 0.7, seed: 3 });         // along the band
  B.hatch(ink, [panel], { angle: tilt + Math.PI / 2, spacing: 10, wMax: 0.7, seed: 4 }); // across it
}
