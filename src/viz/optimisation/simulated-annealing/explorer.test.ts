import { expect, it } from "vitest";
import { annealingSchedule, freshEnergy, proposalDecision, toyEnergy } from "./model";

it("keeps the uniform draw fixed across temperature and barrier comparisons", () => {
  const cold = proposalDecision(toyEnergy, 0, 1, .4, 2);
  expect(cold.probability).toBeCloseTo(.368, 3);
  expect(cold.accepted).toBe(false);
  const exact = proposalDecision(toyEnergy, 0, 1, cold.probability, 2);
  expect(exact.accepted).toBe(false);
  expect(proposalDecision(freshEnergy, 0, 1, .4, 2).accepted).toBe(true);
  expect(proposalDecision(toyEnergy, 0, 1, 0, 0).accepted).toBe(false);
  expect(proposalDecision(toyEnergy, 0, -1, .4, 2).next).toBe(0);
});

it("pairs schedule steps by offset and draw even when the paths diverge", () => {
  const slow = annealingSchedule(toyEnergy, 3, .94, 30, 6);
  const fast = annealingSchedule(toyEnergy, 3, .65, 30, 6);
  expect(fast.map(d => [d.offset, d.draw])).toEqual(slow.map(d => [d.offset, d.draw]));
  expect(fast.map(d => d.next)).not.toEqual(slow.map(d => d.next));
  expect(slow.every((step, i) => i === 0 || toyEnergy[step.best] <= toyEnergy[slow[i - 1].best])).toBe(true);
});
