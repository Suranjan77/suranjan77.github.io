import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_SEED, tracePso } from "./model";
import { buildFlagsInk, flagPins } from "./draw-flags";

const toX = (x: number) => 140 + ((x + 2.5) / 5.0) * 1280;
const toY = (y: number) => 980 - ((y + 2.1) / 4.2) * 860;

describe("draw-flags", () => {
  it("plants one flag per bird at its exact personal best", () => {
    const trace = tracePso(PSO_COUNT, 15, 0.72, PSO_C1, 1.4, PSO_SEED);
    const pins = flagPins(trace.frames[15].particles, toX, toY);
    expect(pins).toHaveLength(24);
    for (let i = 0; i < 24; i++) {
      const p = trace.frames[15].particles[i];
      expect(pins[i].flagX).toBeCloseTo(toX(p.px), 6);
      expect(pins[i].flagY).toBeCloseTo(toY(p.py), 6);
    }
  });

  it("gathers all 24 flags near the lantern by flight 60 under balanced settings", () => {
    const trace = tracePso(PSO_COUNT, 60, 0.72, PSO_C1, 1.4, PSO_SEED);
    const end = trace.frames[60];
    const gx = toX(end.gx);
    const gy = toY(end.gy);
    const pins = flagPins(end.particles, toX, toY);
    for (const pin of pins) {
      expect(Math.hypot(pin.flagX - gx, pin.flagY - gy)).toBeLessThan(12);
    }
  });

  it("builds flags ink with and without a loupe-selected bird", () => {
    const trace = tracePso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(buildFlagsInk(trace.frames[10], [trace.frames[8], trace.frames[9]], toX, toY, null)).toBeTruthy();
    expect(buildFlagsInk(trace.frames[10], [trace.frames[8], trace.frames[9]], toX, toY, 8)).toBeTruthy();
  });
});
