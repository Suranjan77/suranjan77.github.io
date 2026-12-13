import { describe, expect, it } from "vitest";
import SimulatedAnnealingScene, { LAYOUT, railX, railY } from "./Scene";
import { SA_DEEP_X, SA_START_X, energy } from "./model";

describe("simulated-annealing scene frame", () => {
  it("exports SimulatedAnnealingScene as default", () => {
    expect(typeof SimulatedAnnealingScene).toBe("function");
  });

  it("maps the double-well groove inside LAYOUT.rail with deep hollow lower on canvas than shallow", () => {
    expect(railX(-3)).toBe(160);
    expect(railX(3)).toBe(1760);
    const yShallow = railY(energy(SA_START_X));
    const yRidge = railY(energy(0));
    const yDeep = railY(energy(SA_DEEP_X));
    expect(yRidge).toBeLessThan(yShallow);
    expect(yShallow).toBeLessThan(yDeep);
    expect(yDeep).toBeLessThan(LAYOUT.rail[3]);
    expect(LAYOUT.quench[2]).toBeLessThan(LAYOUT.border[2]);
  });
});