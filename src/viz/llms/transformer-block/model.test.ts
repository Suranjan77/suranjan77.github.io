import { describe, expect, it } from "vitest";
import { blockAttentionMatrix } from "./model";

describe("transformer-block model", () => {
  it("enforces zero future attention under causal mask and row-normalises to 1", () => {
    const M = blockAttentionMatrix(true);
    expect(M[0][1]).toBe(0);
    expect(M[1][3]).toBe(0);
    for (const row of M) expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });
});
