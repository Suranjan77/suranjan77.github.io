import { expect, it } from "vitest";
import { fitByQr, makeSample, predict, predictionError, trainError, truth } from "./model";

it("fits a quadratic exactly and lowers training error with an extra degree", () => {
  const x = [-1, -.5, 0, .5, 1];
  const fit = fitByQr({ x, y: x.map(value => 1 + value - value ** 2) }, 2);
  expect(predict(fit, .3)).toBeCloseTo(1.21, 12);
  const sample = makeSample(14, 14);
  expect(trainError(fitByQr(sample, 9), sample)).toBeLessThan(trainError(fitByQr(sample, 3), sample));
});

it("preserves spread even at zero bias and decomposes expected squared error", () => {
  expect(predictionError([1, 3], 2, .25)).toEqual({ mean: 2, biasSquared: 0, variance: 1, noiseVariance: .25, expectedError: 1.25 });
  const values = [1, 3, 5, 3];
  const target = truth(.6);
  const direct = values.reduce((sum, p) => sum + (p - target) ** 2, 0) / values.length;
  expect(predictionError(values, target, 0).expectedError).toBeCloseTo(direct, 12);
});
