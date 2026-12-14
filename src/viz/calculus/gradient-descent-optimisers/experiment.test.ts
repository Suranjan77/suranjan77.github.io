import { expect, it } from "vitest";
import { clearHistory, replay, suggest } from "./experiment";

it("keeps identical gradients at the fork, with only momentum history pushing y", () => {
  const snapshot = replay("momentum", 1, 0.05)[1];
  expect(snapshot.point[1]).toBe(0);
  const kept = suggest("momentum", snapshot, 0.05);
  const cleared = suggest("momentum", clearHistory(snapshot.point), 0.05);
  expect(kept.gradient).toEqual(cleared.gradient);
  expect(kept.next.point[1]).toBeCloseTo(-0.9);
  expect(cleared.next.point[1]).toBe(0);
});

it("distinguishes the marginal gradient step from Adam and stops runaway paths", () => {
  expect(replay("gradient", 2, 0.1).map(({ point }) => point[1])).toEqual([1, -1, 1]);
  const adam = suggest("adam", clearHistory([1, 1]), 0.05);
  expect(adam.displacement[0]).toBeCloseTo(adam.displacement[1], 7);
  expect(replay("gradient", 12, 0.2).length).toBe(2);
});

it("allows momentum to move from a zero-gradient point with retained velocity", () => {
  const snapshot = { ...clearHistory([0, 0]), first: [2, -4] as const, time: 1 };
  const past = suggest("momentum", snapshot, 0.05);
  expect(past.gradient).toEqual([0, 0]);
  expect(past.displacement[0]).toBeCloseTo(-0.09);
  expect(past.displacement[1]).toBeCloseTo(0.18);
  expect(suggest("momentum", clearHistory(snapshot.point), 0.05).next.point).toEqual([0, 0]);
});
