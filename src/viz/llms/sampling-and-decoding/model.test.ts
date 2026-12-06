import { describe, expect, it } from "vitest";
import { decodeDistribution } from "./model";

describe("sampling-and-decoding model", () => {
  it("normalises kept probabilities to 1 and lowers entropy at low temperature", () => {
    const cold = decodeDistribution(0.2, 10, 1);
    const hot = decodeDistribution(1.8, 10, 1);
    expect(cold.probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    expect(cold.entropyBits).toBeLessThan(hot.entropyBits);
  });

  it("enforces top-k truncation", () => {
    const res = decodeDistribution(1, 3, 1);
    expect(res.kept.filter(Boolean).length).toBe(3);
    expect(res.probs[4]).toBe(0);
  });
});
