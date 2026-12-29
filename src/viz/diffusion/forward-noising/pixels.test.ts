import { expect, test } from "vitest";
import { alphaAt, fixtureIndex, forwardChain, noiseField, pixelTerms, portrait, side } from "./pixels";

test("the portrait fills its square", () => {
  expect(portrait).toHaveLength(side * side);
  expect(portrait.every(v => v >= -1 && v <= 1)).toBe(true);
});

test("the unclipped reading shows exact cancellation and independent model coefficients", () => {
  const i = fixtureIndex;
  expect(portrait[i]).toBe(1);
  expect(noiseField(19, true)[i]).toBe(-1);
  expect(pixelTerms(1, -1, 0.5).value).toBe(0);
  expect(pixelTerms(1, -1, 0.49).value).toBeLessThan(0);
  expect(pixelTerms(1, -1, 0.51).value).toBeGreaterThan(0);
  expect(pixelTerms(1, 0, 0.25).value).toBe(0.5);
  expect(pixelTerms(-1, 3, 1).value).toBe(-1);
  expect(alphaAt(1, 1)).toBe(0);
  expect(forwardChain(i, 7, 0.5, 1)).toEqual(forwardChain(i, 7, 0.5, 1));
});

test("the constructed noise changes only one field entry and a chain uses its previous state", () => {
  const exact = noiseField(19, true);
  const random = noiseField(19, false);
  expect(exact.flatMap((v, i) => v === random[i] ? [] : [i])).toEqual([fixtureIndex]);
  const last = forwardChain(0, 19, 0.45, 0);
  const next = forwardChain(0, 19, 0.5, 0);
  expect(next.step).toBe(10);
  expect(next.previous).toBe(last.value);
  expect(next.innovation).not.toBe(last.innovation);
  expect(next.signal + next.noise).toBe(next.value);
});
