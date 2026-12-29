import { describe, expect, it } from "vitest";
import { growth, growthTrial, type GrowthRule } from "./array-growth";

describe("dynamic array growth", () => {
  it("copies old items only when an append starts with a full block", () => {
    expect(growth(0, "+16")).toEqual({ copies: 0, capacity: 16 });
    expect(growth(16, "+16")).toEqual({ copies: 0, capacity: 16 });
    expect(growth(17, "+16")).toEqual({ copies: 16, capacity: 32 });
    expect(growth(32, "+16")).toEqual({ copies: 16, capacity: 32 });
    expect(growth(33, "+16")).toEqual({ copies: 48, capacity: 48 });
  });

  it.each<[GrowthRule, number, number, number, number]>([
    ["+16", 31_248, 1_008, 312_450_000, 100_000],
    ["+1000", 16, 1_016, 4_951_600, 100_016],
    ["×2", 1_008, 1_024, 131_056, 131_072],
    ["×3", 640, 1_296, 52_480, 104_976],
    ["+100", 4_660, 1_016, 49_966_000, 100_016],
  ])("gives exact totals for %s at both endpoints", (rule, smallCopies, smallCapacity, largeCopies, largeCapacity) => {
    expect(growth(1_000, rule)).toEqual({ copies: smallCopies, capacity: smallCapacity });
    expect(growth(100_000, rule)).toEqual({ copies: largeCopies, capacity: largeCapacity });
  });

  it("can pass the budget at both endpoints and exceed it immediately after a resize elsewhere", () => {
    for (const n of [1_000, 100_000]) {
      expect(growthTrial(n, "×2")).toMatchObject({ withinCopies: true, withinSpace: true });
      expect(growthTrial(n, "×3")).toMatchObject({ withinCopies: true, withinSpace: true });
    }
    expect(growthTrial(1_000, "+1000")).toMatchObject({ withinCopies: true, withinSpace: true });
    expect(growthTrial(100_000, "+1000")).toMatchObject({ withinCopies: false, withinSpace: true });
    expect(growthTrial(1_297, "×3")).toMatchObject({ empty: 2_591, withinCopies: true, withinSpace: false });
  });

  it("allows exactly half the block to be empty and requires strictly fewer than two copies per append", () => {
    expect(growthTrial(8, "×2").withinSpace).toBe(true);
    expect(growthTrial(7, "×2").withinSpace).toBe(false);
    expect(growthTrial(48, "+16").withinCopies).toBe(true);
    expect(growthTrial(80, "+16").withinCopies).toBe(false);
  });
});
