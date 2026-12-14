import { expect, it } from "vitest";
import { meanHistogram, meanSd, observation, rowMean } from "./experiment";

it("sums exact retained sample prefixes and halves the theoretical spread", () => {
  const first = rowMean(2, 16, false);
  const total = Array.from({ length: 64 }, (_, i) => observation(2, i, false)).reduce((a, b) => a + b);
  expect(rowMean(2, 64, false)).toBeCloseTo(total / 64);
  expect(rowMean(2, 16, false)).toBe(first);
  expect(meanSd(16)).toBe(0.25);
  expect(meanSd(64)).toBe(0.125);
});

it("retains the total when regrouping the same draws and accounts for overflow", () => {
  const draws = Array.from({ length: 1024 }, (_, i) => observation(Math.floor(i / 64), i % 64, false));
  const groupMean = (size: number) => {
    const groups = Array.from({ length: draws.length / size }, (_, i) => draws.slice(i*size, (i+1)*size).reduce((a,b) => a+b) / size);
    return groups.reduce((a,b) => a+b) / groups.length;
  };
  expect(groupMean(64)).toBeCloseTo(groupMean(16));
  expect(meanHistogram([-2, 0, 1, 2, 9], 0, 2, 2)).toEqual({ bins: [1, 2], below: 1, above: 1 });
});
