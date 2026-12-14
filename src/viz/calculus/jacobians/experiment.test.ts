import { expect, it } from "vitest";
import { det } from "@/viz/kit/math/mat2";
import { stampPoint } from "./experiment";

it("quarters the fixed-coordinate error and preserves the local area factor", () => {
  const full = stampPoint([1, 1], [0.5, 0], false);
  const half = stampPoint([1, 1], [0.25, 0], false);
  expect(full.error).toBe(0.25);
  expect(half.error).toBe(0.0625);
  expect(det(full.jacobian)).toBe(1);
  expect(Math.hypot(...full.predicted) / 0.5).toBeCloseTo(Math.sqrt(5));
});

it("shows rank loss at the fold despite finite thickness", () => {
  const stamp = stampPoint([1, 0], [0.5, -0.5], true);
  expect(det(stamp.jacobian)).toBe(0);
  expect(stamp.predicted).toEqual([0.5, 0]);
  expect(stamp.actual).toEqual([0.5, 0.25]);
});

it("checks the same determinant with a different local stretch", () => {
  const positive = stampPoint([0.5, 1], [0.25, 0], false);
  expect(det(positive.jacobian)).toBe(1);
  expect(Math.hypot(...positive.predicted) / 0.25).toBeCloseTo(Math.sqrt(2));
  expect(positive.error).toBe(0.0625);
});
