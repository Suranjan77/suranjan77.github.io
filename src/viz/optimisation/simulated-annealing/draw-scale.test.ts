import { describe, expect, it } from "vitest";
import { metropolisAccept } from "./model";
import { buildAcceptanceScale, scaleNeedleAngle } from "./draw-scale";

const SCALE = [1000, 260, 120] as const;
const TRAY = [910, 360, 1090, 412] as const;

describe("draw-scale", () => {
  it("pins the needle angle to metropolisAccept(dE, T) exactly", () => {
    const pCold = metropolisAccept(0.9, 0.1);
    const pHot = metropolisAccept(0.9, 1.6);
    const cold = buildAcceptanceScale(SCALE, TRAY, 0.9, 0.1, 10);
    const hot = buildAcceptanceScale(SCALE, TRAY, 0.9, 1.6, 4);
    expect(cold.prob).toBeCloseTo(pCold, 12);
    expect(hot.prob).toBeCloseTo(pHot, 12);
    expect(cold.needleAngle).toBeCloseTo(scaleNeedleAngle(pCold), 9);
    expect(hot.needleAngle).toBeCloseTo(scaleNeedleAngle(pHot), 9);
    expect(hot.needleAngle).toBeGreaterThan(cold.needleAngle);
    expect(cold.chipCount).toBe(10);
    expect(cold.ink).toBeTruthy();
    expect(cold.wash).toBeTruthy();
  });

  it("swings all the way to 1 on any downhill move", () => {
    const down = buildAcceptanceScale(SCALE, TRAY, -0.4, 0.1, 0);
    expect(down.prob).toBe(1);
    expect(down.needleAngle).toBeCloseTo(0, 9);
  });
});