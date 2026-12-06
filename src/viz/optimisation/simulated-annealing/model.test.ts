import { describe, expect, it } from "vitest";
import { energy, metropolisAccept, runAnnealing } from "./model";

describe("simulated-annealing model", () => {
  it("always accepts downhill moves and lowers uphill acceptance as T drops", () => {
    expect(metropolisAccept(-0.5, 0.1)).toBe(1);
    expect(metropolisAccept(0.5, 0.2)).toBeLessThan(metropolisAccept(0.5, 2.0));
    expect(energy(1.55)).toBeLessThan(energy(-1.65));
    const trace = runAnnealing(120, 1.5, 0.97, 3);
    expect(trace.xs.length).toBe(121);
  });
});
