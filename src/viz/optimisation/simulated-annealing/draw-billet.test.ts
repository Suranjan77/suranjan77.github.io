import { describe, expect, it } from "vitest";
import { SA_DEEP_X, SA_START_X, energy } from "./model";
import { BILLET_RADIUS, billetHeat, buildBillet } from "./draw-billet";

const toX = (x: number) => 160 + ((x + 3.0) / 6.0) * 1600;
const toY = (e: number) => 760 - ((e - 0.1) / 2.7) * 200;

describe("draw-billet", () => {
  it("rests tangent to the groove and increases shimmer count with heat", () => {
    const cold = buildBillet(SA_START_X, 0.05, toX, toY);
    const hot = buildBillet(SA_DEEP_X, 1.6, toX, toY);
    expect(cold.cy).toBeCloseTo(toY(energy(SA_START_X)) - BILLET_RADIUS, 6);
    expect(hot.cy).toBeCloseTo(toY(energy(SA_DEEP_X)) - BILLET_RADIUS, 6);
    expect(billetHeat(1.6)).toBeCloseTo(1, 6);
    expect(billetHeat(0.01)).toBeCloseTo(0, 6);
    expect(cold.shimmerCount).toBe(0);
    expect(hot.shimmerCount).toBe(5);
    expect(hot.ink).toBeTruthy();
    expect(hot.wash).toBeTruthy();
  });
});