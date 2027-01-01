import { expect, test } from "vitest";
import { walkerCel, type Walker } from "./folk";

const walker = (more: Partial<Walker>): Walker => ({ x: 0, y: 0, dx: 30, dy: 0, gone: 0, seed: 11, moving: true, ...more });

test("a walker shows the side they walk to, and mirrors only the side view", () => {
  expect(walkerCel(walker({ seed: 1 }))).toMatchObject({ row: 0 });
  expect(walkerCel(walker({ seed: 1 })).w).toBeGreaterThan(0);
  expect(walkerCel(walker({ seed: 1, dx: -30 })).w).toBeLessThan(0);
  expect(walkerCel(walker({ seed: 2, dx: 2, dy: 30 }))).toMatchObject({ row: 1 });
  expect(walkerCel(walker({ seed: 3, dx: -2, dy: -30 }))).toMatchObject({ row: 2 });
  expect(walkerCel(walker({ seed: 3, dx: -2, dy: -30 })).w).toBeGreaterThan(0);
});

test("a diagonal does not make a walker flicker between two views", () => {
  const seen = [20, 22, 19, 23, 20].map(dy => walkerCel(walker({ seed: 4, dx: 21, dy })).row);
  expect(new Set(seen).size).toBe(1);
});

test("steps follow the way walked, all eight in order, and stop with the walker", () => {
  const steps = Array.from({ length: 200 }, (_, i) => walkerCel(walker({ seed: 5, gone: i })).step);
  expect(new Set(steps).size).toBe(8);
  steps.forEach((s, i) => { if (i) expect([0, 1]).toContain((s - steps[i - 1] + 8) % 8); });
  expect(walkerCel(walker({ seed: 5, gone: 40, moving: false })).step).toBe(walkerCel(walker({ seed: 5, gone: 90, moving: false })).step);
});

test("six people are about", () => {
  expect(new Set(Array.from({ length: 80 }, (_, i) => walkerCel(walker({ seed: i })).who)).size).toBe(6);
});
