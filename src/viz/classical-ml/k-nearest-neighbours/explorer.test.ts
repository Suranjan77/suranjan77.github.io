import { expect, it } from "vitest";
import { neighbourFixture, scaledNeighbours } from "./model";

it("retains exactly k IDs and exchanges one at the bisector", () => {
  const left = scaledNeighbours(neighbourFixture, -.01, 0, 3, 1);
  const right = scaledNeighbours(neighbourFixture, .01, 0, 3, 1);
  expect(left.neighbours).toEqual([0, 1, 2]);
  expect(right.neighbours).toEqual([0, 1, 3]);
  expect([left.label, right.label]).toEqual([1, 0]);
  const middle = scaledNeighbours(neighbourFixture, 0, 0, 3, 1);
  expect(middle.neighbours).toEqual([0, 1, 2]);
  expect(middle.distances[3]).toBe(middle.radius);
});

it("voting at k=1,3,5 and after a distant insertion gives the expected winners", () => {
  expect([1, 3, 5].map(k => scaledNeighbours(neighbourFixture, 0, 0, k, 1).label)).toEqual([0, 1, 0]);
  expect(scaledNeighbours([...neighbourFixture, { x: 3, y: 3, c: 1 }], 0, 0, 3, 1).neighbours).toEqual([0, 1, 2]);
});
