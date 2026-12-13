import { describe, expect, it } from "vitest";
import { posterior, sift, town } from "./model";

describe("town", () => {
  it("lays a thousand households and counts ten ill at 1 in 100", () => {
    const t = town(0.01);
    expect(t.n).toBe(1000);
    expect(t.lots).toHaveLength(1000);
    expect(t.ill).toBe(10);
    expect(t.well).toBe(990);
    expect(t.lots.filter(Boolean)).toHaveLength(10);
  });

  it("lays 200 ill lots at 1 in 5", () => {
    const t = town(0.2);
    expect(t.ill).toBe(200);
    expect(t.well).toBe(800);
    expect(t.lots.filter(Boolean)).toHaveLength(200);
  });

  it("is deterministic for a seed; the seed only moves which lots are ill", () => {
    const a = town(0.01, 1000, 3), c = town(0.01, 1000, 9);
    expect(town(0.01, 1000, 3).lots).toEqual(a.lots);
    expect(c.lots).not.toEqual(a.lots);
    expect(c.lots.filter(Boolean)).toHaveLength(10);
  });
});

describe("sift", () => {
  it("lets 9 of the 10 ill through and 50 of the 990 well — the cart holds 59", () => {
    const s = sift(town(0.01).lots);
    expect(s.ill).toBe(9);
    expect(s.well).toBe(50);
    expect(s.missed).toBe(1);
    expect(s.quiet).toBe(940);
    expect(s.inCart).toHaveLength(1000);
    expect(s.inCart.filter(Boolean)).toHaveLength(59);
  });

  it("fills the cart with 180 ill of 220 at 1 in 5", () => {
    const s = sift(town(0.2).lots);
    expect(s.ill).toBe(180);
    expect(s.missed).toBe(20);
    expect(s.well).toBe(40);
    expect(s.inCart.filter(Boolean)).toHaveLength(220);
  });

  it("sifts the cart a second time with independent errors: 8 ill of 11", () => {
    const t = town(0.01);
    const first = sift(t.lots);
    const survivors = t.lots.filter((_, i) => first.inCart[i]);
    expect(survivors).toHaveLength(59);
    const second = sift(survivors);
    // 9 × 0.9 = 8.1 → 8 ill; 50 × 0.05 = 2.5 → 3 well (halves go up).
    expect(second.ill).toBe(8);
    expect(second.well).toBe(3);
    expect(second.inCart.filter(Boolean)).toHaveLength(11);
  });

  it("honours the sensitivities and specificities it is given", () => {
    const s = sift(town(0.01).lots, 1, 1);
    expect(s.ill).toBe(10);
    expect(s.well).toBe(0);
    expect(s.missed).toBe(0);
  });

  it("is deterministic for a seed", () => {
    const lots = town(0.01).lots;
    expect(sift(lots, 0.9, 0.95, 4).inCart).toEqual(sift(lots, 0.9, 0.95, 4).inCart);
  });
});

describe("posterior", () => {
  it("is about 9 of 59 at 1 in 100", () => {
    expect(posterior(0.01, 0.9, 0.95)).toBeCloseTo(9 / 59, 2);
    expect(posterior(0.01, 0.9, 0.95)).toBeCloseTo(0.1538, 3);
  });

  it("matches the counted cart to within the rounding", () => {
    const s = sift(town(0.01).lots, 0.9, 0.95, 5);
    expect(s.ill / (s.ill + s.well)).toBeCloseTo(posterior(0.01, 0.9, 0.95), 1);
  });

  it("rises with prevalence and stays 0 when no one can test positive", () => {
    expect(posterior(0.2, 0.9, 0.95)).toBeGreaterThan(posterior(0.01, 0.9, 0.95));
    expect(posterior(1, 0, 1)).toBe(0);
  });
});
