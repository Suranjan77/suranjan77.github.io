import { describe, expect, it } from "vitest";
import { identity, type Mat2 } from "@/viz/kit/math/mat2";
import { BAND_NORMAL, bands, coreRing, letterF, PER_CLASS, readout, shadowHistogram } from "./data";

/** A 2×2 matrix whose top row reads straight across the bands' normal. */
const across: Mat2 = [BAND_NORMAL[0], BAND_NORMAL[1], -BAND_NORMAL[1], BAND_NORMAL[0]];

describe("2D constellations for matrices in light", () => {
  it("is seeded and balanced across all three datasets", () => {
    for (const ds of [bands(), letterF(), coreRing()]) {
      expect(ds.labels.filter((l) => l === 0).length).toBe(PER_CLASS);
      expect(ds.labels.filter((l) => l === 1).length).toBe(PER_CLASS);
    }
    expect(bands().points).toEqual(bands().points);
  });

  it("overlaps slanted bands along x′ at identity, and separates them cleanly when turned", () => {
    const data = bands();
    expect(readout(identity, data).accuracy).toBeLessThan(0.75);
    const score = readout(across, data);
    expect(score.accuracy).toBeGreaterThanOrEqual(0.995);
  });

  it("keeps the core-in-ring near a coin toss under every linear map", () => {
    const data = coreRing();
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const m: Mat2 = [Math.cos(a) * (1 + k / 12), Math.sin(a), -Math.sin(a), 1.6 - k / 24];
      expect(readout(m, data).accuracy).toBeLessThan(0.58);
    }
  });

  it("bins the 1D shadow histogram accurately with overlap at identity and separation when turned", () => {
    const data = bands();
    const h0 = shadowHistogram(identity, data, 48, -2, 2);
    let overlap0 = 0;
    for (let i = 0; i < 48; i++) if (h0.cyan[i] > 0 && h0.coral[i] > 0) overlap0++;
    expect(overlap0).toBeGreaterThan(8);

    const h1 = shadowHistogram(across, data, 48, -2, 2);
    let overlap1 = 0;
    for (let i = 0; i < 48; i++) if (h1.cyan[i] > 0 && h1.coral[i] > 0) overlap1++;
    expect(overlap1).toBe(0);
  });
});
