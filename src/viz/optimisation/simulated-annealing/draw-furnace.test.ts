import { describe, expect, it } from "vitest";
import { buildFurnaceAndHammer, furnaceAngleFor } from "./draw-furnace";

describe("draw-furnace", () => {
  it("maps T0 = 0.1..1.6 linearly across [-3π/4, 3π/4]", () => {
    expect(furnaceAngleFor(0.1)).toBeCloseTo((-3 * Math.PI) / 4, 6);
    expect(furnaceAngleFor(0.85)).toBeCloseTo(0, 6);
    expect(furnaceAngleFor(1.6)).toBeCloseTo((3 * Math.PI) / 4, 6);
  });

  it("tilts the hammer downward as press goes from 0 to 1", () => {
    const rest = buildFurnaceAndHammer([260, 300, 68], [610, 310, 50], 0.1, 0);
    const strike = buildFurnaceAndHammer([260, 300, 68], [610, 310, 50], 1.6, 1);
    expect(rest.hammerTiltRad).toBeCloseTo(0, 6);
    expect(strike.hammerTiltRad).toBeCloseTo(0.55, 6);
    expect(strike.ink).toBeTruthy();
    expect(strike.wash).toBeTruthy();
  });
});