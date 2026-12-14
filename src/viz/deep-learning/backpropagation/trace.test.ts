import { expect, test } from "vitest";
import { nudgeWeight, traceWeight } from "./trace";

test("both readouts contribute to the same weight", () => {
  const run = nudgeWeight(1, 0.01);
  expect(run.start.returns).toEqual([1, 4]);
  expect(run.start.loss).toBe(2.5);
  expect(run.start.gradient).toBe(5);
  expect(run.predicted).toBeCloseTo(0.05);
  expect(run.measured).toBeCloseTo(0.05025);
  expect((traceWeight(1.001).loss - traceWeight(0.999).loss) / 0.002).toBeCloseTo(5);
});

test("inactive and kink conventions are distinct from crossing the kink", () => {
  expect(nudgeWeight(-1, 0.01).measured).toBe(0);
  expect(traceWeight(0).gate).toBe(0);
  expect(nudgeWeight(-0.005, 0.01).crossesKink).toBe(true);
  expect(nudgeWeight(-0.005, 0.01).measured).toBeGreaterThan(0);
  expect(traceWeight(1, 1, [2, 1.5]).gradient).toBe(0);
});
