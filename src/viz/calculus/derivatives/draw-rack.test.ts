import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { H_MAX, H_MIN } from "./model";
import { LAYOUT } from "./sheet";
import { drawRack, rackCut } from "./draw-rack";

describe("draw-rack", () => {
  it("moves the pawl logarithmically from left (h=2) to right (h=0.001)", () => {
    const left = rackCut(H_MAX, 0, LAYOUT.rack, LAYOUT.tap, LAYOUT.tapRadius);
    const mid = rackCut(0.05, 0.4, LAYOUT.rack, LAYOUT.tap, LAYOUT.tapRadius);
    const right = rackCut(H_MIN, 1, LAYOUT.rack, LAYOUT.tap, LAYOUT.tapRadius);

    expect(left.u).toBeCloseTo(0, 12);
    expect(right.u).toBeCloseTo(1, 12);
    expect(left.pawlX).toBeLessThan(mid.pawlX);
    expect(mid.pawlX).toBeLessThan(right.pawlX);

    const ink = new B.Ink();
    drawRack(ink, mid);
    expect(ink.count()).toBeGreaterThan(25);
  });
});
