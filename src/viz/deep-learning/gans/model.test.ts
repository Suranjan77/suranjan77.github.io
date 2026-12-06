import { describe, expect, it } from "vitest";
import { discriminator, jsDivergence } from "./model";

describe("gans model", () => {
  it("converges toward D(x) = 0.5 and low JS divergence without mode collapse", () => {
    const early = jsDivergence({ step: 0, collapse: 0 });
    const late = jsDivergence({ step: 100, collapse: 0 });
    expect(late).toBeLessThan(early * 0.25);
    expect(discriminator(1.5, { step: 100, collapse: 0 })).toBeCloseTo(0.5, 1);
  });

  it("leaves high discriminator confidence on the dropped mode during mode collapse", () => {
    const collapsed = discriminator(-1.5, { step: 100, collapse: 1 });
    expect(collapsed).toBeGreaterThan(0.9);
  });
});
