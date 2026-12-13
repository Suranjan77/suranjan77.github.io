import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { boundarySegment, costliestBasket, drawShelfDynamic, drawShelfFrame, shelfReadout } from "./draw-shelf";
import { COUNTING_FIT, LAMBDA, SHELF_BASKETS, crossEntropy, logisticFit } from "./model";

describe("draw-shelf", () => {
  it("cuts the nest shelf frame and two action plaques", () => {
    const ink = new B.Ink();
    drawShelfFrame(ink);
    expect(ink.groups()).toEqual(["shelf-frame"]);
    expect(ink.count("shelf-frame")).toBeGreaterThanOrEqual(9);
  });

  it("clips the p = 1/2 boundary segment inside the shelf plot", () => {
    const seg = boundarySegment(COUNTING_FIT);
    expect(seg).not.toBeNull();
    expect(Math.hypot(seg![1][0] - seg![0][0], seg![1][1] - seg![0][1])).toBeGreaterThan(50);
  });

  it("adds extra strokes when surprise rings are shown", () => {
    const withoutRings = new B.Ink();
    const withRings = new B.Ink();
    drawShelfDynamic(withoutRings, null, { baskets: SHELF_BASKETS, classifier: COUNTING_FIT, showRings: false });
    drawShelfDynamic(withRings, null, { baskets: SHELF_BASKETS, classifier: COUNTING_FIT, showRings: true });
    expect(withoutRings.groups()).not.toContain("shelf-rings");
    expect(withRings.groups()).toContain("shelf-rings");
    expect(withRings.count("shelf-rings")).toBeGreaterThanOrEqual(4);
  });

  it("reports true unregularised cross-entropy and identifies the costliest basket", () => {
    const best = logisticFit(SHELF_BASKETS, LAMBDA);
    const out = shelfReadout(SHELF_BASKETS, best, true);
    expect(out.lossText).toContain(crossEntropy(SHELF_BASKETS, best, 0).toFixed(2));
    const worstCounting = costliestBasket(SHELF_BASKETS, COUNTING_FIT);
    const worstBest = costliestBasket(SHELF_BASKETS, best);
    expect(worstCounting.nats).toBeGreaterThan(worstBest.nats);
  });
});
