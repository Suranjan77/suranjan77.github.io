import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawInsetDynamic, drawInsetFrame, insetReadout } from "./draw-inset";
import { BENCH_ROUNDS, fitLine, predict } from "./model";

describe("draw-inset", () => {
  it("cuts the inset border frame", () => {
    const ink = new B.Ink();
    drawInsetFrame(ink);
    expect(ink.groups()).toEqual(["inset-frame"]);
    expect(ink.count("inset-frame")).toBeGreaterThanOrEqual(2);
  });

  it("cuts a larger square when the far round moves away from the line", () => {
    const fit = fitLine(BENCH_ROUNDS);
    const near = new B.Ink();
    const far = new B.Ink();
    drawInsetDynamic(near, null, [10.2, predict(fit, 10.2) + 0.1], fit);
    drawInsetDynamic(far, null, [10.2, predict(fit, 10.2) - 2.5], fit);
    expect(far.count("inset-body")).toBeGreaterThan(near.count("inset-body"));
  });

  it("reports the exact side and squared area as arithmetic", () => {
    const line = { slope: 0.3, intercept: 0.5 };
    const out = insetReadout([10, 1.5], line); // predicted 3.5 → miss 2.0 → area 4.00
    expect(out.sideText).toBe("side 2.00");
    expect(out.areaText).toBe("2.00 × 2.00 = 4.00");
  });
});
