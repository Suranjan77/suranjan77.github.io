import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawPanFrame, drawPanPile, panReadout } from "./draw-pan";
import { BENCH_ROUNDS, fitLine, squaredError } from "./model";

describe("draw-pan", () => {
  it("cuts the brass pan frame and two button plaques", () => {
    const ink = new B.Ink();
    drawPanFrame(ink);
    expect(ink.groups()).toEqual(["pan-frame"]);
    expect(ink.count("pan-frame")).toBeGreaterThan(15);
  });

  it("piles residual squares into the pan", () => {
    const ink = new B.Ink();
    drawPanPile(ink, null, BENCH_ROUNDS, { slope: 0.1, intercept: 1.6 });
    expect(ink.groups()).toEqual(["pan-pile"]);
    expect(ink.count("pan-pile")).toBeGreaterThan(20);
  });

  it("formats the total area, slope and intercept honestly", () => {
    const line = fitLine(BENCH_ROUNDS);
    const out = panReadout(BENCH_ROUNDS, line);
    expect(out.totalText).toContain(squaredError(BENCH_ROUNDS, line).toFixed(2));
    expect(out.eqText).toContain(line.slope.toFixed(2));
    expect(out.eqText).toContain(line.intercept.toFixed(2));
  });
});
