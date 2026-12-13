import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { INSET_US, distributions } from "./model";
import { INSET, drawInset, xInInset, yInInset } from "./draw-inset";

describe("draw-inset (Fig. 3)", () => {
  it("stays inside the plate's right border and maps WINDOW / u cleanly", () => {
    expect(INSET.x0).toBe(1560);
    expect(INSET.x1).toBe(1834);
    expect(1841 - INSET.x1).toBe(7); // clears inner border rule by 7 px
    expect(xInInset(-4)).toBe(1600);
    expect(xInInset(0)).toBe(1712.5);
    expect(xInInset(4)).toBe(1825);
    expect(yInInset(0)).toBe(355);
    expect(yInInset(1)).toBe(195);
  });

  it("cuts exactly 19 entries (frame, u-line, x-axis, curve, and 5 drops × 3)", () => {
    const ink = new B.Ink();
    drawInset(ink);
    expect(ink.count()).toBe(19);
  });

  it("places equal u-gaps at visibly unequal pixel gaps on the inset axis", () => {
    const xs = INSET_US.map((u) => xInInset(distributions.bimodal.quantile(u)));
    const gaps = [xs[1] - xs[0], xs[2] - xs[1], xs[3] - xs[2], xs[4] - xs[3]];
    // Middle gap across the flat stretch is more than twice the steep-stretch gaps
    expect(gaps[1]).toBeGreaterThan(2 * gaps[0]);
    expect(gaps[1]).toBeGreaterThan(2 * gaps[2]);
  });
});
