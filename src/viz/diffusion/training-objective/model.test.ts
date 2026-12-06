import { describe, expect, it } from "vitest";
import { collectOrigins } from "./model";

describe("diffusion training-objective model", () => {
  it("produces normalized posterior weights and non-negative irreducible MSE", () => {
    const res = collectOrigins("cosine", 0.5, [0.2, -0.1]);
    const totalW = res.candidates.reduce((acc, c) => acc + c.weight, 0);
    expect(totalW).toBeCloseTo(1, 5);
    expect(res.irreducibleMse).toBeGreaterThanOrEqual(0);
  });
});
