import { describe, expect, it } from "vitest";
import { SA_COOLING, SA_SEED, SA_STEPS, runAnnealingDetailed } from "./model";
import { buildTrailInk } from "./draw-trail";

const toX = (x: number) => 160 + ((x + 3.0) / 6.0) * 1600;
const toY = (e: number) => 760 - ((e - 0.1) / 2.7) * 200;

describe("draw-trail", () => {
  it("counts accepted, refused and ridge-vault notches exactly for cold and hot runs", () => {
    const cold = runAnnealingDetailed(20, 0.1, SA_COOLING, SA_SEED);
    const coldTrail = buildTrailInk(cold.proposals, 20, toX, toY);
    expect(coldTrail.acceptedCount).toBe(10);
    expect(coldTrail.refusedCount).toBe(10);
    expect(coldTrail.ridgeVaultCount).toBe(0);

    const hot = runAnnealingDetailed(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    const hotTrail = buildTrailInk(hot.proposals, SA_STEPS, toX, toY);
    expect(hotTrail.acceptedCount).toBe(56);
    expect(hotTrail.refusedCount).toBe(64);
    expect(hotTrail.ridgeVaultCount).toBe(3);
    expect(hotTrail.ink).toBeTruthy();
  });
});