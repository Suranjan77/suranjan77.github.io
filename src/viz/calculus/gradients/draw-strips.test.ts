// draw-strips.test.ts — the slice strips' geometry, pinned against the frozen rects and the
// model itself: the plot area and datum sit exactly where the design places them, an east cut
// reads west to east across 121 samples, both notches ride the pin's own height, and no cut
// ever leaves its strip's band. The scene's wiring stays pinned by Scene.test.tsx; the
// composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawStrips, stripCut, stripPlot } from "./draw-strips";

const EAST: [number, number, number, number] = [140, 885, 670, 990];
const NORTH: [number, number, number, number] = [690, 885, 1220, 990];

describe("the slice strips", () => {
  it("the plot area and the datum sit where the design places them", () => {
    expect(stripPlot(EAST)).toEqual({ x0: 158, x1: 574, cy: 937.5 });
    expect(stripPlot(NORTH)).toEqual({ x0: 708, x1: 1124, cy: 937.5 });
  });

  it("the frame and the datum are exact — the rect's corners, edge to edge at the centre", () => {
    const e = stripCut(EAST, { x: -1, y: -0.8 }, "x");
    expect(e.frame).toEqual([[140, 885], [670, 885], [670, 990], [140, 990]]);
    expect(e.datum).toEqual([[158, 937.5], [574, 937.5]]);
    const n = stripCut(NORTH, { x: -1, y: -0.8 }, "y");
    expect(n.frame).toEqual([[690, 885], [1220, 885], [1220, 990], [690, 990]]);
    expect(n.datum).toEqual([[708, 937.5], [1124, 937.5]]);
  });

  it("the east cut at the origin reads west to east — 121 samples, ends on the model", () => {
    const c = stripCut(EAST, { x: 0, y: 0 }, "x");
    expect(c.profile).toHaveLength(121);
    // f(−2.2, 0) = 4.048 above the datum; f(2.2, 0) = −4.048 below it; the middle sits on
    // zero height — exactly at the datum's centre of the plot area, to the last bit.
    expect(c.profile[0][0]).toBe(158);
    expect(c.profile[0][1]).toBeCloseTo(909.164, 6);
    expect(c.profile[60]).toEqual([366, 937.5]);
    expect(c.profile[120][0]).toBe(574);
    expect(c.profile[120][1]).toBeCloseTo(965.836, 6);
  });

  it("both notches ride the pin's own height — one sheet y for both strips", () => {
    const p = { x: -1, y: -0.8 }; // step one's shoulder, where f = −0.112
    const e = stripCut(EAST, p, "x"), n = stripCut(NORTH, p, "y");
    expect(e.notch[1]).toBe(n.notch[1]); // the same expression on the same doubles — exact
    expect(e.notch[1]).toBeCloseTo(938.284, 6);
    expect(e.notch[0]).toBeCloseTo(271.454545, 6); // 1.2 of the 4.4 window, from the plot's left
    expect(n.notch[0]).toBeCloseTo(801.241379, 6); // 0.65 of the 2.9 window, from the plot's left
    expect(e.stem).toEqual([[e.notch[0], 937.5], e.notch]); // the stem stands on the datum
  });

  it("no cut ever leaves its strip's band, at any pin in the window", () => {
    for (const x of [-2.2, -1, 0, 1, 2.2]) {
      for (const y of [-1.45, -1, 0, 1, 1.45]) {
        for (const rect of [EAST, NORTH]) {
          const c = stripCut(rect, { x, y }, rect === EAST ? "x" : "y");
          for (const pt of c.profile) {
            expect(pt[1]).toBeGreaterThan(885);
            expect(pt[1]).toBeLessThan(990);
          }
        }
      }
    }
  });

  it("the deepest slices run to the band's honest edge — |f| reaches 6.048", () => {
    const deep = stripCut(EAST, { x: 0, y: 1 }, "x"); // f(x, 1) falls to −6.048 at the east edge
    expect(deep.profile[120][1]).toBeCloseTo(979.836, 6); // 937.5 + 6.048 × 7 — ten units of spare
    const high = stripCut(EAST, { x: 0, y: -1 }, "x"); // f(x, −1) rises to +6.048 at the west edge
    expect(high.profile[0][1]).toBeCloseTo(895.164, 6); // 937.5 − 6.048 × 7
  });

  it("both strips go into one ink — five strokes each, east first, all in the main group", () => {
    const ink = new B.Ink();
    drawStrips(ink, { x: -1, y: -0.8 }, EAST, NORTH);
    expect(ink.count()).toBe(10);
    expect(ink.groups()).toEqual(["main"]);
  });
});
