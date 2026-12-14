import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { GLOBAL_MIN } from "../landscapes-and-local-search/model";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_SEED, runPso } from "./model";
import { START, checkMet } from "./checks";

describe("particle-swarm finish", () => {
  it("stands registered as a plate lesson", () => {
    expect(isPlateLesson("particle-swarm")).toBe(true);
  });

  it("joins START, model convergence, and step checks end to end", () => {
    expect(START).toHaveLength(4);
    const converged = runPso(PSO_COUNT, PSO_FLIGHTS, START[0].w, PSO_C1, START[0].c2, PSO_SEED);
    expect(converged.gLoss).toBeCloseTo(0.4282, 3);
    expect(Math.hypot(converged.gx - GLOBAL_MIN[0], converged.gy - GLOBAL_MIN[1])).toBeLessThan(0.1);
    expect(
      checkMet({
        step: 0,
        controls: { w: START[0].w, c2: START[0].c2, flight: PSO_FLIGHTS },
        settled: true,
        seen: { flown: true, tuned: false },
      }),
    ).toBe(true);

    const collapsed = runPso(PSO_COUNT, PSO_FLIGHTS, 0.2, PSO_C1, 2.8, PSO_SEED);
    expect(collapsed.gLoss).toBeCloseTo(1.0604, 3);
    expect(
      checkMet({
        step: 1,
        controls: { w: 0.2, c2: 2.8, flight: PSO_FLIGHTS },
        settled: true,
        seen: { flown: true, tuned: true },
      }),
    ).toBe(true);
  });
});