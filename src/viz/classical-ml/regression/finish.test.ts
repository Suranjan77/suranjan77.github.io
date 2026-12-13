import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { START, checkMet } from "./checks";
import { LAYOUT } from "./layout";
import {
  BENCH_ROUNDS,
  COUNTING_FIT,
  LAMBDA,
  LINEAR_GD_RATE,
  SHELF_BASKETS,
  crossEntropy,
  descendLinear,
  fitLine,
  gdStep,
  logisticFit,
  meanPoint,
  sigmoid,
  squaredError,
  surprise,
} from "./model";

describe("regression finish", () => {
  it("the page renders as a plate lesson", () => {
    expect(isPlateLesson("regression")).toBe(true);
  });

  it("the folder hangs together: model, checks, layout and five steps all answer", () => {
    expect(typeof fitLine).toBe("function");
    expect(typeof squaredError).toBe("function");
    expect(typeof gdStep).toBe("function");
    expect(typeof sigmoid).toBe("function");
    expect(typeof logisticFit).toBe("function");
    expect(typeof crossEntropy).toBe("function");
    expect(typeof checkMet).toBe("function");
    expect(START).toHaveLength(5);
    expect(LAYOUT.bench).toEqual([100, 140, 1180, 620]);
    expect(LAYOUT.pan).toEqual([1260, 140, 1830, 380]);
    expect(LAYOUT.inset).toEqual([1260, 420, 1830, 620]);
    expect(LAYOUT.shelf).toEqual([100, 680, 1830, 1000]);
  });

  it("the design's numbers hold end to end", () => {
    const best = fitLine(BENCH_ROUNDS);
    const [mx, my] = meanPoint(BENCH_ROUNDS);
    expect(best.slope * mx + best.intercept).toBeCloseTo(my, 12);

    const walked = descendLinear(BENCH_ROUNDS, START[1].line, LINEAR_GD_RATE, 4000);
    expect(walked.slope).toBeCloseTo(best.slope, 6);
    expect(walked.intercept).toBeCloseTo(best.intercept, 6);

    expect(sigmoid(0)).toBe(0.5);
    expect(surprise({ w: [1, 0], b: 0 }, [5, 0], 0)).toBeGreaterThan(
      surprise({ w: [1, 0], b: 0 }, [0.2, 0], 0) * 5,
    );

    const logBest = logisticFit(SHELF_BASKETS, LAMBDA);
    expect(crossEntropy(SHELF_BASKETS, logBest, 0)).toBeLessThan(
      crossEntropy(SHELF_BASKETS, COUNTING_FIT, 0),
    );
  });
});
