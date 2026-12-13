import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawBenchDynamic, drawBenchFrame } from "./draw-bench";
import { BENCH_ROUNDS, fitLine } from "./model";

describe("draw-bench", () => {
  it("cuts the bench frame with border and axis ticks", () => {
    const ink = new B.Ink();
    drawBenchFrame(ink);
    expect(ink.groups()).toEqual(["bench-frame"]);
    expect(ink.count("bench-frame")).toBeGreaterThan(20);
  });

  it("cuts squares, tree rounds, straightedge and chalk trail into ink", () => {
    const ink = new B.Ink();
    const fit = fitLine(BENCH_ROUNDS);
    drawBenchDynamic(ink, null, {
      rounds: BENCH_ROUNDS,
      line: { slope: 0.1, intercept: 1.7 },
      trail: [fit],
    });
    expect(ink.groups()).toEqual(["bench-squares", "bench-trail", "bench-rounds", "bench-edge"]);
    expect(ink.count("bench-squares")).toBeGreaterThan(20);
    expect(ink.count("bench-rounds")).toBeGreaterThan(40);
    expect(ink.count("bench-edge")).toBeGreaterThan(6);
  });

  it("cuts fewer square strokes when the line is exact on collinear rounds", () => {
    const collinear: [number, number][] = [[1, 1], [3, 2], [5, 3], [7, 4]];
    const inkExact = new B.Ink();
    const inkOff = new B.Ink();
    drawBenchDynamic(inkExact, null, { rounds: collinear, line: { slope: 0.5, intercept: 0.5 }, trail: [] });
    drawBenchDynamic(inkOff, null, { rounds: collinear, line: { slope: -0.2, intercept: 3.0 }, trail: [] });
    expect(inkOff.count("bench-squares")).toBeGreaterThan(inkExact.count("bench-squares"));
  });
});
