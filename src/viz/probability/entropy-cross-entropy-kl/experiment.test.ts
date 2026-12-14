import { expect, it } from "vitest";
import { compareModels, dividedModel } from "./experiment";

it("charges a saved and gained area at the same true widths", () => {
  const result = compareModels([0.5, 0.5], dividedModel(225, 300, true));
  expect(result.entropy).toBe(1);
  expect(result.total).toBeCloseTo(1.20751875);
  expect(result.terms[0]).toBeLessThan(0);
  expect(result.terms[1]).toBeGreaterThan(0);
  expect(result.terms.reduce((a, b) => a + b)).toBeCloseTo(result.kl);
  expect(compareModels([0.75, 0.25], [0.5, 0.5]).kl).not.toBeCloseTo(result.kl, 3);
});

it("keeps zero-mass cases and interior divisor moves exact", () => {
  expect(dividedModel(150, 225, false)).toEqual([0.5, 0.25, 0.25]);
  expect(compareModels([1, 0], [1, 0]).total).toBe(0);
  expect(compareModels([0.5, 0.5], [1, 0]).kl).toBe(Infinity);
});

it("isolates the two paid costs affected by a fresh divider move", () => {
  const data = [0.5, 0.25, 0.25];
  const before = compareModels(data, dividedModel(100, 200, false));
  const after = compareModels(data, dividedModel(125, 200, false));
  expect(after.terms[0]).toBeLessThan(before.terms[0]);
  expect(after.terms[1]).toBeGreaterThan(before.terms[1]);
  expect(after.terms[2]).toBe(before.terms[2]);
});
