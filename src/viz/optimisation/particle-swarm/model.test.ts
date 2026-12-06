import { describe, expect, it } from "vitest";
import { runPso } from "./model";

describe("particle-swarm model", () => {
  it("converges toward lower loss over swarm steps", () => {
    const s0 = runPso(24, 0, 0.72, 1.4, 1.4, 1);
    const s30 = runPso(24, 30, 0.72, 1.4, 1.4, 1);
    expect(s30.gLoss).toBeLessThanOrEqual(s0.gLoss);
  });
});
