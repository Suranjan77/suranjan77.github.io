import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawGaps, gapSlivers, largestGapText } from "./draw-gaps";
import { fitOutputLayer, maxError, targets } from "./model";

describe("drawGaps", () => {
  it("produces one sliver per hinge and flags the largest gap", () => {
    const net = fitOutputLayer([-1.5, 0.2, 1.4], targets.wave.f);
    const slivers = gapSlivers(net, "wave");
    expect(slivers).toHaveLength(3);
    expect(slivers.filter((s) => s.isLargest)).toHaveLength(1);
    const maxSliver = Math.max(...slivers.map((s) => s.gap));
    expect(maxSliver).toBeCloseTo(maxError(net, targets.wave.f), 8);
  });

  it("engraves the gap column frame and slivers", () => {
    const net = fitOutputLayer([-1.0, 1.0], targets.bump.f);
    const ink = new B.Ink();
    drawGaps(ink, net, "bump");
    expect(ink.groups()).toEqual(["gaps-frame", "gap-slivers"]);
    expect(ink.count("gap-slivers")).toBeGreaterThan(2);
    expect(largestGapText(0.062)).toBe("LARGEST GAP  0.06");
  });
});
