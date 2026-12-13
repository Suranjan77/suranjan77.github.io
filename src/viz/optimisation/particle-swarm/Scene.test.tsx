import { describe, expect, it } from "vitest";
import ParticleSwarmScene, { LAYOUT, fieldX, fieldY } from "./Scene";

describe("particle-swarm scene frame", () => {
  it("exports ParticleSwarmScene as default", () => {
    expect(typeof ParticleSwarmScene).toBe("function");
  });

  it("maps field coordinates inside LAYOUT.fields with positive clearances", () => {
    const [x0, y0, x1, y1] = LAYOUT.fields;
    expect(fieldX(-2.5)).toBe(x0);
    expect(fieldX(2.5)).toBe(x1);
    expect(fieldY(-2.1)).toBe(y1);
    expect(fieldY(2.1)).toBe(y0);
    expect(LAYOUT.ledger[0]).toBeGreaterThan(x1);
    expect(LAYOUT.ledger[2]).toBeLessThan(LAYOUT.border[2]);
    expect(LAYOUT.steeple[0]).toBeGreaterThan(x1);
  });
});