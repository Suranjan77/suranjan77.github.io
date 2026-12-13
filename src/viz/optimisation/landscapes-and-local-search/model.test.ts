import { describe, expect, it } from "vitest";
import {
  BUDGET,
  GLOBAL_MIN,
  GLOBAL_RING_RADIUS,
  SCENE_SEED,
  firstRingHit,
  perExpeditionBudget,
  ruggedLoss,
  runSearch,
} from "./model";

describe("landscapes-and-local-search model", () => {
  it("places the global pit strictly deeper than the three local traps", () => {
    const globalVal = ruggedLoss(GLOBAL_MIN[0], GLOBAL_MIN[1]);
    expect(globalVal).toBeCloseTo(0.4339, 3);
    expect(ruggedLoss(-1.4, 0.9)).toBeCloseTo(1.0705, 3);
    expect(ruggedLoss(-1.1, -1.1)).toBeCloseTo(1.1914, 3);
    expect(ruggedLoss(1.1, 1.2)).toBeCloseTo(1.2618, 3);
    expect(globalVal).toBeLessThan(0.5);
  });

  it("splits the 180-evaluation budget evenly with a floor of 4", () => {
    expect(perExpeditionBudget(1, BUDGET)).toBe(180);
    expect(perExpeditionBudget(4, BUDGET)).toBe(45);
    expect(perExpeditionBudget(8, BUDGET)).toBe(22);
    expect(perExpeditionBudget(100, BUDGET)).toBe(4);
  });

  it("traps a single climber at SCENE_SEED = 7 in a shallow local basin", () => {
    const run = runSearch("hill", 1, BUDGET, SCENE_SEED);
    expect(run.paths).toHaveLength(1);
    expect(run.paths[0]).toHaveLength(6);
    expect(run.bestLoss).toBeCloseTo(1.1914, 3);
    const dist = Math.hypot(run.bestPoint[0] - GLOBAL_MIN[0], run.bestPoint[1] - GLOBAL_MIN[1]);
    expect(dist).toBeGreaterThan(2.0);
    expect(firstRingHit("hill", 1, BUDGET, SCENE_SEED)).toBeNull();
  });

  it("only accepts strictly lower steps along every hill-climbing path", () => {
    const run = runSearch("hill", 8, BUDGET, SCENE_SEED);
    expect(run.paths).toHaveLength(8);
    for (const path of run.paths) {
      for (let i = 1; i < path.length; i++) {
        expect(ruggedLoss(path[i][0], path[i][1])).toBeLessThan(
          ruggedLoss(path[i - 1][0], path[i - 1][1]),
        );
      }
    }
  });

  it("finds the global pit with 8 restarts at SCENE_SEED = 7 on expedition 6, measure 112", () => {
    const run = runSearch("hill", 8, BUDGET, SCENE_SEED);
    expect(run.bestLoss).toBeCloseTo(0.4825, 3);
    const hit = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit).not.toBeNull();
    expect(hit!.expedition).toBe(6);
    expect(hit!.measure).toBe(112);
    expect(Math.hypot(hit!.point[0] - GLOBAL_MIN[0], hit!.point[1] - GLOBAL_MIN[1])).toBeLessThanOrEqual(
      GLOBAL_RING_RADIUS,
    );
  });

  it("samples 180 blind points in random mode and stays deterministic for a seed", () => {
    const a = runSearch("random", 1, BUDGET, SCENE_SEED);
    const b = runSearch("random", 1, BUDGET, SCENE_SEED);
    expect(a.paths).toHaveLength(1);
    expect(a.paths[0]).toHaveLength(BUDGET);
    expect(a.bestLoss).toBeCloseTo(0.7631, 3);
    expect(a.bestPoint).toEqual(b.bestPoint);
    const hit = firstRingHit("random", 1, BUDGET, SCENE_SEED);
    expect(hit).not.toBeNull();
    expect(hit!.expedition).toBe(1);
    expect(hit!.measure).toBe(122);
  });
});
