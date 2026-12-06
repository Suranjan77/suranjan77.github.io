import { describe, expect, it } from "vitest";
import { rlhfPolicy } from "./model";

describe("rlhf model", () => {
  it("increases expected reward and KL divergence as beta shrinks", () => {
    const tight = rlhfPolicy(4.0);
    const loose = rlhfPolicy(0.3);
    expect(loose.expectedReward).toBeGreaterThan(tight.expectedReward);
    expect(loose.klDiv).toBeGreaterThan(tight.klDiv);
    expect(loose.policy.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });
});
