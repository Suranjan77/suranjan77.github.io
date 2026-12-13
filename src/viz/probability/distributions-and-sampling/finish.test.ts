import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { DEFAULT_SEED, INSET_US, PILE_N, distributions, drawSamples, pileCounts } from "./model";
import { MIN_FALLEN, START, checkMet } from "./checks";

describe("distributions-and-sampling finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("distributions-and-sampling")).toBe(true);
  });

  it("the folder hangs together: model, checks and six steps all answer", () => {
    expect(START).toHaveLength(6);
    expect(MIN_FALLEN).toBe(1000);
    expect(checkMet({ step: 1, controls: { n: 999 }, settled: true, seen: { poured: true } })).toBe(false);
    expect(checkMet({ step: 1, controls: { n: 1000 }, settled: true, seen: { poured: true } })).toBe(true);
  });

  it("the design's numbers hold end to end across all three boards and Fig. 3", () => {
    const norm = pileCounts(drawSamples(distributions.normal, PILE_N, DEFAULT_SEED));
    expect(norm[20]).toBe(170);

    const exp = pileCounts(drawSamples(distributions.exponential, PILE_N, DEFAULT_SEED));
    expect(exp[0]).toBe(657);
    expect(exp[39]).toBe(0);

    const bi = pileCounts(drawSamples(distributions.bimodal, PILE_N, DEFAULT_SEED));
    expect(bi[12]).toBe(96);
    expect(bi[18]).toBe(24);
    expect(bi[26]).toBe(112);

    const lands = INSET_US.map((u) => distributions.bimodal.quantile(u));
    expect(lands[2] - lands[1]).toBeGreaterThan(2 * (lands[1] - lands[0]));
  });
});
