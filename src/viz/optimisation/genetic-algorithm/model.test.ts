import { describe, expect, it } from "vitest";
import {
  POP_SIZE,
  RINGED_COUNT,
  SCENE_SEED,
  eliteCount,
  evolveGa,
  ringedSpread,
} from "./model";

describe("genetic-algorithm model", () => {
  it("keeps the top quartile as elites with a floor of 2", () => {
    expect(eliteCount(POP_SIZE)).toBe(8);
    expect(eliteCount(4)).toBe(2);
    expect(eliteCount(12)).toBe(3);
  });

  it("pulls the 32-bird flock into the deepest valley over 12 seasons at sigma = 0.25", () => {
    const g0 = evolveGa(POP_SIZE, 0, 0.25, SCENE_SEED);
    const g12 = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    expect(g0.pop).toHaveLength(POP_SIZE);
    expect(g0.best.loss).toBeCloseTo(0.582, 3);
    expect(g0.diversity).toBeCloseTo(1.7943, 3);

    expect(g12.best.loss).toBeCloseTo(0.4291, 3);
    expect(g12.best.loss).toBeLessThan(g0.best.loss);
    expect(g12.diversity).toBeCloseTo(0.4141, 3);
    expect(ringedSpread(g12, RINGED_COUNT)).toBeCloseTo(0.1821, 3);
    expect(ringedSpread(g12, RINGED_COUNT)).toBeLessThan(0.25);
  });

  it("separates diversity cleanly across sigma = 0.02, 0.25 and 0.85 after 8 seasons", () => {
    const low = evolveGa(POP_SIZE, 8, 0.02, SCENE_SEED);
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED);
    const high = evolveGa(POP_SIZE, 8, 0.85, SCENE_SEED);
    expect(low.diversity).toBeCloseTo(0.0357, 3);
    expect(mid.diversity).toBeCloseTo(0.3502, 3);
    expect(high.diversity).toBeCloseTo(1.0255, 3);
    expect(low.diversity).toBeLessThan(0.1);
    expect(mid.diversity).toBeGreaterThan(low.diversity);
    expect(mid.diversity).toBeLessThan(high.diversity);
    expect(high.diversity).toBeGreaterThan(0.9);
  });

  it("is deterministic for a given seed and keeps population sorted by loss", () => {
    const a = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const b = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    expect(a.best).toEqual(b.best);
    expect(a.diversity).toBe(b.diversity);
    for (let i = 1; i < a.pop.length; i++) {
      expect(a.pop[i].loss).toBeGreaterThanOrEqual(a.pop[i - 1].loss);
    }
  });
});
