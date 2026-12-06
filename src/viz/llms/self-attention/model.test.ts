import { describe, expect, it } from "vitest";
import { attentionWeights } from "./model";

describe("self-attention model", () => {
  it("produces softmax weights summing to 1 and respects causal masking", () => {
    const w = attentionWeights(2, 1, false);
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    const cw = attentionWeights(2, 1, true);
    expect(cw[3]).toBe(0);
    expect(cw[6]).toBe(0);
    expect(cw.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });
});
