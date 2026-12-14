import { expect, it } from "vitest";
import { derivative, secant } from "./experiment";

it("compares signed secants without assuming a tangent at a corner", () => {
  expect(secant(2, -0.5, false)).toBe(3.5);
  expect(secant(2, 0.5, false)).toBe(4.5);
  expect(secant(0, -0.1, true)).toBe(-1);
  expect(secant(0, 0.1, true)).toBe(1);
  expect(derivative(0, true)).toBeNull();
  expect(secant(2, 1e-17, false)).toBeNull();
});

it("has a persistent finite-step bias when crossing the corner away from zero", () => {
  expect(secant(0.2, -0.5, true)).toBeCloseTo(-0.2);
  expect(secant(0.2, -0.1, true)).toBeCloseTo(1);
  expect(derivative(0.2, true)).toBe(1);
});
