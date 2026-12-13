import { describe, expect, it } from "vitest";
import { GLOBAL_MIN, ruggedLoss } from "../landscapes-and-local-search/model";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_MAX_SPEED, PSO_SEED, runPso, tracePso } from "./model";

describe("particle-swarm model", () => {
  it("matches runPso at every flight and clamps every bird's speed at 0.65", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(trace.frames).toHaveLength(PSO_FLIGHTS + 1);
    expect(trace.history).toHaveLength(PSO_FLIGHTS + 1);
    const direct = runPso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(trace.frames[PSO_FLIGHTS].gLoss).toBeCloseTo(direct.gLoss, 12);
    expect(trace.frames[PSO_FLIGHTS].gx).toBeCloseTo(direct.gx, 12);
    expect(trace.frames[PSO_FLIGHTS].gy).toBeCloseTo(direct.gy, 12);

    let maxSpeed = 0;
    for (const frame of trace.frames) {
      for (const p of frame.particles) {
        const speed = Math.hypot(p.vx, p.vy);
        expect(speed).toBeLessThanOrEqual(PSO_MAX_SPEED + 1e-12);
        if (speed > maxSpeed) maxSpeed = speed;
      }
    }
    expect(maxSpeed).toBeCloseTo(PSO_MAX_SPEED, 6);
  });

  it("converges to the deepest basin with balanced w = 0.72, c2 = 1.4", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(trace.history[0]).toBeCloseTo(1.3973, 3);
    const end = trace.frames[PSO_FLIGHTS];
    expect(end.gLoss).toBeCloseTo(0.4282, 3);
    expect(Math.hypot(end.gx - GLOBAL_MIN[0], end.gy - GLOBAL_MIN[1])).toBeLessThan(0.1);
    for (const p of end.particles) {
      expect(Math.hypot(p.px - end.gx, p.py - end.gy)).toBeLessThan(0.05);
      expect(p.pLoss).toBeCloseTo(ruggedLoss(p.px, p.py), 12);
    }
  });

  it("collapses prematurely onto a shallow trap with w = 0.2, c2 = 2.8", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.2, PSO_C1, 2.8, PSO_SEED);
    const end = trace.frames[PSO_FLIGHTS];
    expect(end.gLoss).toBeCloseTo(1.0604, 3);
    expect(Math.hypot(end.gx - GLOBAL_MIN[0], end.gy - GLOBAL_MIN[1])).toBeGreaterThan(3.0);
    expect(trace.history[5]).toBeCloseTo(1.0605, 3);
  });

  it("keeps history monotonically non-increasing and records every lantern move", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    for (let s = 1; s < trace.history.length; s++) {
      expect(trace.history[s]).toBeLessThanOrEqual(trace.history[s - 1] + 1e-12);
      const improved = trace.history[s] < trace.history[s - 1];
      expect(trace.improvements.includes(s)).toBe(improved);
    }
    expect(trace.improvements).toHaveLength(29);
  });
});
