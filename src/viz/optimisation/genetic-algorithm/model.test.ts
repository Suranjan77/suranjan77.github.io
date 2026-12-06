import { describe, expect, it } from "vitest";
import { evolveGa } from "./model";

describe("genetic-algorithm model", () => {
  it("improves best fitness across generations", () => {
    const g0 = evolveGa(28, 0, 0.25, 1);
    const g15 = evolveGa(28, 15, 0.25, 1);
    expect(g15.best.loss).toBeLessThanOrEqual(g0.best.loss);
  });
});
