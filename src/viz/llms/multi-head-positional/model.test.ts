import { describe, expect, it } from "vitest";
import { headWeights, ropeDot } from "./model";

describe("multi-head-positional model", () => {
  it("RoPE dot product depends only on relative offset (m - n)", () => {
    expect(ropeDot(2, 5)).toBeCloseTo(ropeDot(7, 10), 8);
    expect(ropeDot(4, 4)).toBeCloseTo(1, 8);
    const w = headWeights(0, 6, 4);
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });
});
