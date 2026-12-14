import { expect, test } from "vitest";
import { bins, combinedScore, guidedFlow, scoreTips } from "./scores";

test("guidance scales the signed interval from the unconditional tip", () => {
  expect(combinedScore(-1, 2, 2)).toBe(5);
  for (const g of [0, 1, 2, 5]) expect(scoreTips(0.8, 0, 1, 1, g).combined).toBe(-0.8);
  expect(scoreTips(0, 1, 1, 1, 0).combined).toBe(0);
  expect(scoreTips(0, 1, 1, 1, 1).combined).toBe(1);
});

test("identical scores preserve every flow sample", () => {
  expect(guidedFlow(0, 1, 4)).toEqual(guidedFlow(0, 1, 0));
  const histogram = bins(guidedFlow(2, 1, 4));
  expect(histogram.reduce((a, n) => a + n, 0)).toBe(48);
  expect(histogram[2]).toBeGreaterThan(bins(guidedFlow(2, 1, 0))[2]);
});
