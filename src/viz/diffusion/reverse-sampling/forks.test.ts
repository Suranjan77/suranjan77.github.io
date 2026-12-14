import { expect, test } from "vitest";
import { fork, predecessor } from "./forks";

test("final uncertainty is component choice, not within-component variation", () => {
  const p = predecessor(1, 0);
  expect(p.variance).toBe(0);
  expect(p.centres).toEqual([-1, 1]);
  expect(p.mean).toBe(0);
  expect(fork(1, 0, 3, 7, 1).value).toBe(fork(1, 0, 3, 7, 2).value);
  const early = fork(5, 0, 3, 7, 1);
  const moved = fork(5, 0, 3, 7, 2);
  expect(early.centre).toBe(moved.centre);
  expect(early.value).not.toBe(moved.value);
});

test("reproducible forks approximate the analytic mixture moments", () => {
  const t = 4, x = 0.4;
  const p = predecessor(t, x);
  const values = Array.from({length: 4000}, (_, branch) => fork(t, x, branch, 7, 4).value);
  const mean = values.reduce((a, v) => a + v, 0) / values.length;
  const variance = values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length;
  const exactVariance = p.variance + p.left * (1 - p.left) * (p.centres[0] - p.centres[1]) ** 2;
  expect(Math.abs(mean - p.mean)).toBeLessThan(0.03);
  expect(Math.abs(variance - exactVariance)).toBeLessThan(0.03);
});
