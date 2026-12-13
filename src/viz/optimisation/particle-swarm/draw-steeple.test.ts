import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_SEED, tracePso } from "./model";
import { buildSteeple } from "./draw-steeple";

const toX = (x: number) => 140 + ((x + 2.5) / 5.0) * 1280;
const toY = (y: number) => 980 - ((y + 2.1) / 4.2) * 860;

describe("draw-steeple", () => {
  it("aims the lantern beam at the flock's exact global best and rings only on record flights", () => {
    const trace = tracePso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    const improveFlight = trace.improvements[0];
    const s = trace.frames[improveFlight];
    const rung = buildSteeple({
      steepleAt: [1600, 200],
      targetX: toX(s.gx),
      targetY: toY(s.gy),
      bellRung: true,
    });
    expect(rung.notchCount).toBe(5);
    expect(rung.beamLengthPx).toBeCloseTo(Math.hypot(toX(s.gx) - 1600, toY(s.gy) - 190), 4);

    const quiet = buildSteeple({
      steepleAt: [1600, 200],
      targetX: toX(s.gx),
      targetY: toY(s.gy),
      bellRung: false,
    });
    expect(quiet.notchCount).toBe(0);
  });
});
