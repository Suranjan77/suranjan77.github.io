import { describe, expect, it } from "vitest";
import { buildDripWheel, dripWheelAngle } from "./draw-drip";

describe("draw-drip", () => {
  it("rotates one notch (π/6) per strike and shows the falling drop only while running", () => {
    expect(dripWheelAngle(0)).toBe(0);
    expect(dripWheelAngle(6)).toBeCloseTo(Math.PI, 6);
    expect(dripWheelAngle(12)).toBeCloseTo(2 * Math.PI, 6);

    const stopped = buildDripWheel([1500, 300, 68], 0, false);
    const running = buildDripWheel([1500, 300, 68], 12, true);
    expect(stopped.dropVisible).toBe(false);
    expect(running.dropVisible).toBe(true);
    expect(running.ink).toBeTruthy();
    expect(running.wash).toBeTruthy();
  });
});