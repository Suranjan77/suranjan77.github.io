import { expect, it } from "vitest";
import { placeMeans } from "./meanDots";

it("preserves the exact mean along the horizontal axis and stacks nearby dots", () => {
  const { dots } = placeMeans([1, 1.002, 1.1], 0, 2);
  expect(dots).toEqual([
    { index: 0, x: 0.5, level: 0 },
    { index: 1, x: 0.501, level: 1 },
    { index: 2, x: 0.55, level: 0 },
  ]);
});

it("keeps earlier dots in place when adding rows and counts both tails", () => {
  const earlier = placeMeans([0, 2, -1], 0, 2);
  const later = placeMeans([0, 2, -1, 1.99, 3], 0, 2);
  expect(later.dots.slice(0, 2)).toEqual(earlier.dots);
  expect(later.dots[2]).toEqual({ index: 3, x: 0.995, level: 1 });
  expect([later.below, later.above, later.highest]).toEqual([1, 1, 1]);
});