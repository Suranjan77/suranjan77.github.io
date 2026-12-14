import { expect, it } from "vitest";
import { constructVelocity, snapshotCase, snapshotGeneration, swarmBests } from "./model";

it("constructs the same draws with and without inertia", () => {
  const particles = snapshotCase(1);
  const full = snapshotGeneration(particles, 1, 0, 0).moves[0];
  const muted = snapshotGeneration(particles, 1, 0, 1).moves[0];
  expect(full.proposed).toEqual([3, 0]);
  expect(muted.proposed).toEqual([1, 0]);
  expect(muted.r2).toEqual(full.r2);
  expect(snapshotGeneration(snapshotCase(2), 2, 0, 1).moves[0].proposed).toEqual([1.6, 0]);
});

it("carries no outward velocity across a clamp and keeps the best monotone", () => {
  let particles = snapshotCase(3);
  const p = particles[0];
  const move = constructVelocity(p, p.position, [1, 1], [1, 1], 0);
  expect(move.proposed).toEqual([4.9, 0]);
  expect(move.accepted).toEqual([3, 0]);
  expect(move.carried).toEqual([0, 0]);
  for (let i = 0; i < 20; i++) {
    const next = snapshotGeneration(particles, 3, i, 0).next;
    expect(swarmBests(next).bestCost).toBeLessThanOrEqual(swarmBests(particles).bestCost);
    particles = next;
  }
});
