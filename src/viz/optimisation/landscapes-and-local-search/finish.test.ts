import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { BUDGET, GLOBAL_MIN, SCENE_SEED, firstRingHit, ruggedLoss, runSearch } from "./model";
import { START, checkMet } from "./checks";

describe("landscapes-and-local-search finish", () => {
  it("registers landscapes-and-local-search as a plate lesson", () => {
    expect(isPlateLesson("landscapes-and-local-search")).toBe(true);
  });

  it("connects model, starts and checks end to end at SCENE_SEED = 7", () => {
    const none = { sent: false, eightSelected: false };
    expect(ruggedLoss(GLOBAL_MIN[0], GLOBAL_MIN[1])).toBeCloseTo(0.4339, 3);

    const single = runSearch("hill", 1, BUDGET, SCENE_SEED);
    expect(single.bestLoss).toBeCloseTo(1.1914, 3);
    expect(firstRingHit("hill", 1, BUDGET, SCENE_SEED)).toBeNull();
    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: none })).toBe(false);
    expect(
      checkMet({ step: 0, controls: { mode: "hill", restarts: 1, progress: 1 }, settled: true, seen: none }),
    ).toBe(true);

    const eight = runSearch("hill", 8, BUDGET, SCENE_SEED);
    expect(eight.bestLoss).toBeCloseTo(0.4825, 3);
    const hit = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit?.expedition).toBe(6);
    expect(hit?.measure).toBe(112);
    expect(
      checkMet({ step: 1, controls: { mode: "hill", restarts: 8, progress: 1 }, settled: true, seen: none }),
    ).toBe(true);
  });
});
