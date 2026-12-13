import { describe, expect, it } from "vitest";
import { buildQuenchCard } from "./draw-quench";

describe("draw-quench", () => {
  it("builds a static quench card ink and water wash inside LAYOUT.quench", () => {
    const card = buildQuenchCard([1480, 820, 1790, 972]);
    expect(card.ink).toBeTruthy();
    expect(card.wash).toBeTruthy();
    expect(card.grainCount).toBeGreaterThanOrEqual(5);
  });
});