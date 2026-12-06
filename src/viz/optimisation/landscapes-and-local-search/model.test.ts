import { describe, expect, it } from "vitest";
import { GLOBAL_MIN, ruggedLoss, runSearch } from "./model";

describe("landscapes-and-local-search model", () => {
  it("finds deeper valleys with multi-restart hill climbing", () => {
    expect(ruggedLoss(GLOBAL_MIN[0], GLOBAL_MIN[1])).toBeLessThan(0.5);
    const run = runSearch("hill", 8, 160, 1);
    expect(run.bestLoss).toBeLessThan(1.1);
  });
});
