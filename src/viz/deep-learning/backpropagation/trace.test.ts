import { expect, test } from "vitest";
import { nudgeOne, nudgeWeight, traceWeight } from "./trace";

test("both readouts contribute to the same weight", () => {
  const run = nudgeWeight(1, 0.01);
  expect(run.start.returns).toEqual([1, 4]);
  expect(run.start.loss).toBe(2.5);
  expect(run.start.gradient).toBe(5);
  expect(run.predicted).toBeCloseTo(0.05);
  expect(run.measured).toBeCloseTo(0.05025);
  expect((traceWeight(1.001).loss - traceWeight(0.999).loss) / 0.002).toBeCloseTo(5);
});

test("each pipe gets only the blame of its own output", () => {
  expect(nudgeOne(1, 0, 0.01).blame).toEqual([5, 1, 2]);
  for (const which of [0, 1, 2] as const) {
    const { blame, predicted, measured } = nudgeOne(1.3, which, 1e-5);
    expect(measured / 1e-5).toBeCloseTo(blame[which], 3);
    expect(predicted).toBeCloseTo(blame[which] * 1e-5, 12);
  }
  expect(nudgeOne(1, 0, 0.01).measured).toBeCloseTo(nudgeWeight(1, 0.01).measured, 12);
  expect(nudgeOne(-1, 2, 0.1).measured).toBe(0);
});

test("inactive and kink conventions are distinct from crossing the kink", () => {
  expect(nudgeWeight(-1, 0.01).measured).toBe(0);
  expect(traceWeight(0).gate).toBe(0);
  expect(nudgeWeight(-0.005, 0.01).crossesKink).toBe(true);
  expect(nudgeWeight(-0.005, 0.01).measured).toBeGreaterThan(0);
  expect(traceWeight(1, 1, [2, 1.5]).gradient).toBe(0);
});
