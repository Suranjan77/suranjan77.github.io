import { expect, it } from "vitest";
import { treePoints } from "../decision-trees/model";
import { growVoteSlip, slipPrediction, tallyVotes } from "./model";

it("excludes a tree once even when a training ID occurs twice", () => {
  const bags = [[0, 0, 2, 3], [1, 1, 0, 3], [0, 1, 2, 2]];
  expect(tallyVotes([0, 1, 1], bags, null).winner).toBe(1);
  expect(tallyVotes([0, 1, 1], bags, 1)).toEqual({ included: [true, false, false], a: 1, b: 0, winner: 0 });
  expect(tallyVotes([1], [[0, 0]], 0).winner).toBeNull();
});

it("preserves earlier bags and votes when growing a forest", () => {
  const sample = (length: number) => Array.from({ length }, (_, i) => growVoteSlip(treePoints, 19, i));
  expect(sample(6).slice(0, 2)).toEqual(sample(2));
  expect(sample(2)[0].rows).not.toEqual(sample(2)[1].rows);
  const copied = Array.from({ length: 6 }, () => slipPrediction(sample(2)[0].node, treePoints[3]));
  expect(new Set(copied).size).toBe(1);
});
