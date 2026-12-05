import { describe, expect, it } from "vitest";
import { identity3, type Mat3 } from "@/viz/kit/math/mat3";
import { correct, PER_CLASS, readout, shells, SLAB_NORMAL, slabs } from "./data";

/** A matrix whose first row reads straight across the slabs. */
const across: Mat3 = [SLAB_NORMAL[0], SLAB_NORMAL[1], SLAB_NORMAL[2], 0, 1, 0, 0, 0, 1];

describe("the data a layer reshapes", () => {
  it("is seeded and balanced", () => {
    const a = slabs();
    expect(slabs().points).toEqual(a.points);
    expect(a.labels.filter((l) => l === 0).length).toBe(PER_CLASS);
    expect(a.labels.filter((l) => l === 1).length).toBe(PER_CLASS);
  });

  it("tangles the slabs along x but lets a matrix separate them", () => {
    const data = slabs();
    expect(readout(identity3, data).accuracy).toBeLessThan(0.8);
    const score = readout(across, data);
    expect(score.accuracy).toBeGreaterThanOrEqual(0.995);
    expect(correct(across, data, 0, score.polarity)).toBe(true);
  });

  it("reports the polarity that suits the neuron and the same accuracy either way", () => {
    const data = slabs();
    const flipped = across.map((v, k) => (k < 3 ? -v : v)) as unknown as Mat3;
    expect(readout(across, data).polarity).toBe(-readout(flipped, data).polarity);
    expect(readout(flipped, data).accuracy).toBeCloseTo(readout(across, data).accuracy, 12);
  });

  it("merges the classes when the layer flattens the separating direction away", () => {
    // x′ reads only within the slabs' own plane: the gap between them is gone.
    const flat: Mat3 = [-SLAB_NORMAL[1], SLAB_NORMAL[0], 0, 0, 1, 0, 0, 0, 1];
    expect(readout(flat, slabs()).accuracy).toBeLessThan(0.7);
  });

  it("keeps the shells near a coin toss under any matrix", () => {
    const data = shells();
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const m: Mat3 = [Math.cos(a) * (1 + k / 10), Math.sin(a), 0.3 * Math.cos(3 * a), -Math.sin(a), 2 - k / 20, 0.4, 0.2, -0.5, 1];
      expect(readout(m, data).accuracy).toBeLessThan(0.62);
    }
  });
});
