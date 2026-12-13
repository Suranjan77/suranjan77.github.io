import { describe, expect, it } from "vitest";
import {
  SA_COOLING, SA_DEEP_X, SA_SEED, SA_START_X, SA_STEPS,
  energy, metropolisAccept, runAnnealing, runAnnealingDetailed,
} from "./model";

describe("simulated-annealing model", () => {
  it("pins the double-well depths and Metropolis acceptance curve", () => {
    expect(energy(SA_START_X)).toBeCloseTo(1.2678, 3);
    expect(energy(0)).toBeCloseTo(2.1797, 3);
    expect(energy(SA_DEEP_X)).toBeCloseTo(0.2422, 3);
    expect(metropolisAccept(-0.5, 0.1)).toBe(1);
    expect(metropolisAccept(0, 0.1)).toBe(1);
    expect(metropolisAccept(energy(0) - energy(SA_START_X), 0.1)).toBeLessThan(2e-4);
    expect(metropolisAccept(0.5, 0.2)).toBeLessThan(metropolisAccept(0.5, 1.6));
  });

  it("stays trapped in the shallow left hollow over 20 cold strikes at T0 = 0.1", () => {
    const trace = runAnnealingDetailed(20, 0.1, SA_COOLING, SA_SEED);
    expect(trace.xs).toHaveLength(21);
    expect(trace.proposals).toHaveLength(20);
    expect(trace.ridgeCrossings).toBe(0);
    expect(Math.max(...trace.xs)).toBeLessThan(0);
    expect(trace.xs[20]).toBeCloseTo(-1.4265, 3);
    expect(trace.refusedCount).toBe(10);
  });

  it("vaults the ridge while hot at T0 = 1.6 and settles in the deep right hollow", () => {
    const trace = runAnnealingDetailed(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    const basic = runAnnealing(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    expect(trace.xs).toEqual(basic.xs);
    expect(trace.temps).toEqual(basic.temps);
    expect(trace.acceptedUphill).toBe(28);
    expect(trace.refusedCount).toBe(64);
    expect(trace.ridgeCrossings).toBe(3);
    const crossSteps = trace.proposals.filter((p) => p.crossedRidge).map((p) => p.step);
    expect(crossSteps).toEqual([15, 16, 21]);
    expect(trace.xs[SA_STEPS]).toBeCloseTo(1.4702, 3);
    expect(trace.temps[SA_STEPS]).toBeCloseTo(0.0414, 3);
  });
});