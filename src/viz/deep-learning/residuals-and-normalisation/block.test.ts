import { expect, test } from "vitest";
import { compareBlocks, norm } from "./block";

test("the same zero branch lets the bypass through before normalisation only", () => {
  const { pre, post } = compareBlocks([1, 2, 3], 0);
  expect(pre.output).toEqual([1, 2, 3]);
  expect(post.stats.mean).toBe(2);
  expect(post.stats.variance).toBeCloseTo(2 / 3);
  expect(post.output[1]).toBe(0);
  expect(norm([2, 2, 2]).values).toEqual([0, 0, 0]);
});
