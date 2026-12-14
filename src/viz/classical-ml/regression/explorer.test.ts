import { expect, it } from "vitest";
import { binaryCases, binaryReadout, binaryRows, fitBinaryRows, fitLine } from "./model";

it("keeps a row's cost tied to the score when the gate changes", () => {
  const baseline = binaryReadout({ slope: 0, intercept: 0 }, [0, 1], .5);
  expect(baseline.assigned).toBe(.5);
  expect(baseline.log).toBeCloseTo(Math.LN2);
  const wrong = binaryReadout({ slope: 0, intercept: -4 }, [0, 1], .5);
  expect(wrong.assigned).toBeCloseTo(.018, 3);
  expect(wrong.log).toBeCloseTo(4.018, 3);
  const fresh = binaryReadout({ slope: 1, intercept: 0 }, binaryCases[2][4], .99);
  expect(fresh.decision).toBe(0);
  expect(fresh.log).toBeCloseTo(3.049, 3);
  expect(fresh.log).toEqual(binaryReadout({ slope: 1, intercept: 0 }, [3, 0], .5).log);
});

it("fits the same fixture by least squares and bounded regularised log loss", () => {
  expect(fitLine(binaryRows)).toEqual({ slope: .3, intercept: .5 });
  const fit = fitBinaryRows(binaryRows);
  expect(fit.intercept).toBeCloseTo(0);
  expect(fit.slope).toBeGreaterThan(1);
  expect(fit.converged).toBe(true);
  const separable = binaryCases[3];
  const loss = (slope: number) => separable.reduce((sum, row) => sum + binaryReadout({ slope, intercept: 0 }, row, .5).log, 0);
  expect(loss(4)).toBeLessThan(loss(2));
  expect(fitBinaryRows(separable).converged).toBe(true);
});
