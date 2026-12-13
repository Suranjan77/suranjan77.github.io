import { describe, expect, it } from "vitest";
import { GLOBAL_MIN } from "../landscapes-and-local-search/model";
import { buildFields, fieldRichness } from "./draw-fields";

describe("draw-fields", () => {
  it("scores the global hollow richer than local traps and outer edges", () => {
    const deep = fieldRichness(GLOBAL_MIN[0], GLOBAL_MIN[1]);
    const trap = fieldRichness(-1.4, 0.9);
    const edge = fieldRichness(-2.4, -2.0);
    expect(deep).toBeGreaterThan(0.9);
    expect(deep).toBeGreaterThan(trap);
    expect(trap).toBeGreaterThan(edge);
    expect(edge).toBeGreaterThanOrEqual(0);
    expect(deep).toBeLessThanOrEqual(1);
  });

  it("builds a non-empty static fields ink and wash within [140, 120, 1420, 980]", () => {
    const built = buildFields({ rect: [140, 120, 1420, 980] });
    expect(built.ink).toBeTruthy();
    expect(built.wash).toBeTruthy();
    expect(built.sampleCount).toBeGreaterThan(0);
  });
});
