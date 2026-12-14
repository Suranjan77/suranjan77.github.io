import { expect, it } from "vitest";
import { branchTrace } from "./experiment";

it("accumulates both outgoing uses although the first-order terms cancel", () => {
  const trace = branchTrace(-1.5, 0.1);
  expect(trace.derivative).toBe(0);
  expect(trace.firstOrder[0]).toBeCloseTo(-0.3);
  expect(trace.firstOrder[1]).toBeCloseTo(0.3);
  expect(trace.remainder).toBeCloseTo(0.01);
  expect(branchTrace(-1.5, -0.2).remainder).toBeCloseTo(0.04);
});

it("matches the nonlinear change at another input", () => {
  const start = branchTrace(0.5, -0.1);
  const end = branchTrace(0.4, 0);
  expect(end.values[3] - start.values[3]).toBeCloseTo(start.derivative * -0.1 + start.remainder);
});
