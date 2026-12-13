import { describe, expect, it } from "vitest";
import { arrivalBase, land, passengers, rateFor, reveal } from "./shake";

describe("rateFor", () => {
  it("fresh steps read the wheel; fixed states stand at 1 in 100", () => {
    expect(rateFor(0, 0.2)).toBe(0.2);
    expect(rateFor(1, 0.35)).toBe(0.35);
    expect(rateFor(4, 0.2)).toBe(0.2);
    expect(rateFor(2, 0.4)).toBe(0.01);
    expect(rateFor(3, 0.005)).toBe(0.01);
    expect(rateFor(5, 0.2)).toBe(0.01);
  });
});

describe("passengers", () => {
  it("steps one and two carry the ill alone — nine at 1 in 100", () => {
    const a = passengers(1, 0.01);
    expect(a.length).toBe(9);
    expect(a.every((ill) => ill)).toBe(true);
    expect(passengers(0, 0.01)).toHaveLength(9);
  });

  it("later steps carry the full sift, ill first — fifty-nine at 1 in 100", () => {
    const a = passengers(2, 0.01);
    expect(a.length).toBe(59); // 9 true positives + 50 false alarms
    expect(a.filter((ill) => ill)).toHaveLength(9);
    for (let i = 9; i < a.length; i++) expect(a[i]).toBe(false); // the well join only after all nine
  });

  it("a commoner illness re-lays by the same rule — 220 at 20 in 100", () => {
    const a = passengers(4, 0.2);
    expect(a.length).toBe(220); // 180 ill through + 40 well through
    expect(a.filter((ill) => ill)).toHaveLength(180);
  });

  it("step six tests the cart's survivors again — eight ill, three well", () => {
    const a = passengers(5, 0.01);
    expect(a.length).toBe(11); // 9 × 0.9 → 8, 50 × 0.05 → 3, halves up
    expect(a.filter((ill) => ill)).toHaveLength(8);
    for (let i = 8; i < a.length; i++) expect(a[i]).toBe(false);
  });

  it("the seeded model never moves", () => {
    expect(passengers(2, 0.01)).toEqual(passengers(2, 0.01));
  });
});

describe("reveal", () => {
  it("a full hold lands the whole list", () => {
    expect(reveal(1, 0.01, 1)).toEqual({ ill: 9, well: 0 });
    expect(reveal(2, 0.01, 1)).toEqual({ ill: 9, well: 50 });
    expect(reveal(4, 0.2, 1)).toEqual({ ill: 180, well: 40 });
    expect(reveal(5, 0.01, 1)).toEqual({ ill: 8, well: 3 });
  });

  it("nothing held, nothing fallen", () => {
    expect(reveal(2, 0.01, 0)).toEqual({ ill: 0, well: 0 });
  });

  it("halves go up, and the ill fall before any well", () => {
    expect(reveal(1, 0.01, 0.5)).toEqual({ ill: 5, well: 0 }); // round(4.5) = 5
    expect(reveal(2, 0.01, 0.5)).toEqual({ ill: 9, well: 21 }); // round(29.5) = 30: nine ill, 21 well
  });

  it("a hold past the list still lands only the list", () => {
    expect(reveal(5, 0.01, 1.4)).toEqual({ ill: 8, well: 3 });
  });
});

describe("arrivalBase", () => {
  it("fresh and cart towns land nothing", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(arrivalBase(0)).toEqual(zero);
    expect(arrivalBase(1)).toEqual(zero);
    expect(arrivalBase(4)).toEqual(zero);
    expect(arrivalBase(5)).toEqual(zero);
  });

  it("the ill-done town holds nine; the sifted town holds all fifty-nine", () => {
    expect(arrivalBase(2)).toEqual({ cartIll: 9, cartWell: 0, secondIll: 0, secondWell: 0 });
    expect(arrivalBase(3)).toEqual({ cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 });
  });
});

describe("land", () => {
  it("writes the cart's counts on every step but six, idempotently", () => {
    const seen = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    land(seen, 2, { ill: 9, well: 50 });
    expect(seen).toEqual({ cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 });
    land(seen, 3, { ill: 9, well: 50 }); // the same shake again
    expect(seen.cartIll).toBe(9);
    expect(seen.cartWell).toBe(50);
  });

  it("never goes backwards", () => {
    const seen = { cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 };
    land(seen, 1, { ill: 5, well: 0 }); // a partial shake after a full one
    expect(seen.cartIll).toBe(9);
    expect(seen.cartWell).toBe(50);
  });

  it("step six writes the second test and leaves the cart where the arrival put it", () => {
    const seen = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    land(seen, 5, { ill: 8, well: 3 });
    expect(seen).toEqual({ cartIll: 0, cartWell: 0, secondIll: 8, secondWell: 3 });
  });
});
