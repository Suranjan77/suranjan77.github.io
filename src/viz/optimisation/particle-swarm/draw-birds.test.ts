import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_MAX_SPEED, PSO_SEED, runPso } from "./model";
import { MAX_TAIL_PX, birdGeometry, buildBirdsInk } from "./draw-birds";

const toX = (x: number) => 140 + ((x + 2.5) / 5.0) * 1280;
const toY = (y: number) => 980 - ((y + 2.1) / 4.2) * 860;

describe("draw-birds", () => {
  it("never draws a tail longer than MAX_TAIL_PX across a full run", () => {
    const state = runPso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(state.particles).toHaveLength(24);
    for (const p of state.particles) {
      const g = birdGeometry(p, toX, toY);
      expect(g.speed).toBeLessThanOrEqual(PSO_MAX_SPEED + 1e-12);
      expect(g.tailPx).toBeLessThanOrEqual(MAX_TAIL_PX + 1e-9);
      expect(Math.hypot(g.tailX - g.x, g.tailY - g.y)).toBeCloseTo(g.tailPx, 6);
    }
  });

  it("shortens tails as the flock settles by flight 60", () => {
    const early = runPso(PSO_COUNT, 4, 0.72, PSO_C1, 1.4, PSO_SEED);
    const late = runPso(PSO_COUNT, 60, 0.72, PSO_C1, 1.4, PSO_SEED);
    const avgEarly = early.particles.reduce((s, p) => s + birdGeometry(p, toX, toY).tailPx, 0) / 24;
    const avgLate = late.particles.reduce((s, p) => s + birdGeometry(p, toX, toY).tailPx, 0) / 24;
    expect(avgLate).toBeLessThan(avgEarly * 0.25);
  });

  it("builds a B.Ink for all 24 birds and the speed rule", () => {
    const state = runPso(PSO_COUNT, 10, 0.72, PSO_C1, 1.4, PSO_SEED);
    const ink = buildBirdsInk(state.particles, toX, toY, [140, 102, 540, 114], 0);
    expect(ink).toBeTruthy();
  });
});
