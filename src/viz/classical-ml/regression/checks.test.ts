import { describe, expect, it } from "vitest";
import { START, angleDiffDeg, checkMet, freshSeen, recordArea } from "./checks";
import { BENCH_ROUNDS, fitLine, squaredError } from "./model";

describe("regression step checks", () => {
  it("has five steps, none met at their starting state", () => {
    expect(START).toHaveLength(5);
    START.forEach((start, step) => {
      const area = squaredError(BENCH_ROUNDS, start.line);
      expect(
        checkMet({
          step,
          controls: { line: start.line, outlier: start.outlier, classifier: start.classifier },
          settled: true,
          seen: freshSeen(area),
        }),
      ).toBe(false);
    });
  });

  it("step 1 (Misses are squares): met once the pan total falls then rises at rest", () => {
    const start = START[0];
    const startArea = squaredError(BENCH_ROUNDS, start.line);
    const bestArea = squaredError(BENCH_ROUNDS, fitLine(BENCH_ROUNDS));
    const seen = freshSeen(startArea);

    recordArea(seen, bestArea);
    expect(checkMet({ step: 0, controls: start, settled: true, seen })).toBe(false);

    recordArea(seen, bestArea + 0.8);
    expect(checkMet({ step: 0, controls: start, settled: false, seen })).toBe(false);
    expect(checkMet({ step: 0, controls: start, settled: true, seen })).toBe(true);
  });

  it("step 2 (The smallest pile): met after stepping downhill twice and pressing Least squares", () => {
    const start = START[1];
    const seen = freshSeen(squaredError(BENCH_ROUNDS, start.line));

    seen.linearGdSteps = 2;
    expect(checkMet({ step: 1, controls: start, settled: true, seen })).toBe(false);

    seen.usedLeastSquares = true;
    expect(checkMet({ step: 1, controls: start, settled: true, seen })).toBe(true);
  });

  it("step 3 (The far round): met when the highlighted round is dragged far from the line", () => {
    const start = START[2];
    const seen = freshSeen(squaredError(BENCH_ROUNDS, start.line));

    expect(
      checkMet({
        step: 2,
        controls: { ...start, outlier: [10.2, 3.3] },
        settled: true,
        seen,
      }),
    ).toBe(false);

    expect(
      checkMet({
        step: 2,
        controls: { ...start, outlier: [10.2, 1.2] },
        settled: true,
        seen,
      }),
    ).toBe(true);
  });

  it("step 4 (Half and back to none): met after turning and lengthening the arrow", () => {
    const start = START[3];
    const seen = freshSeen(squaredError(BENCH_ROUNDS, start.line));

    seen.turnedArrow = angleDiffDeg(start.classifier.w, [0.4, 1.6]) >= 20;
    expect(
      checkMet({
        step: 3,
        controls: { ...start, classifier: { w: [0.3, 0.7], b: 0 } },
        settled: true,
        seen,
      }),
    ).toBe(false);

    expect(
      checkMet({
        step: 3,
        controls: { ...start, classifier: { w: [0.6, 1.6], b: 0 } },
        settled: true,
        seen,
      }),
    ).toBe(true);
  });

  it("step 5 (Surprise rings): met after logistic Step downhill and Best fit", () => {
    const start = START[4];
    const seen = freshSeen(squaredError(BENCH_ROUNDS, start.line));

    seen.logisticGdSteps = 1;
    expect(checkMet({ step: 4, controls: start, settled: true, seen })).toBe(false);

    seen.usedBestFit = true;
    expect(checkMet({ step: 4, controls: start, settled: true, seen })).toBe(true);
  });
});
