import { expect, it } from "vitest";
import { gainAt, splitCandidates, trayPoints, xorPoints } from "./model";

it("weights each impurity by the fraction of rows routed into that child", () => {
  const ids = [0, 1, 2, 3];
  expect(splitCandidates(trayPoints, ids, 0)).toEqual([-1, .4, 1.4]);
  expect(gainAt(trayPoints, ids, 0, -1, "gini").gain).toBeCloseTo(1 / 24);
});

it("shows zero root gain for XOR, with positive child gain left available", () => {
  const ids = [0, 1, 2, 3];
  const first = gainAt(xorPoints, ids, 0, 0, "gini");
  expect(first.gain).toBe(0);
  expect(gainAt(xorPoints, first.left, 1, 0, "gini").gain).toBe(.5);
});
