import { describe, expect, test } from "vitest";
import { entries } from "@/content/library";
import { districts, lanterns } from "./worldState";

describe("Tidefall world", () => {
  test("one bit lights one lantern in its own district", () => {
    expect(districts.flat()).toEqual(entries);
    const lights = lanterns({ [entries[0].slug]: 5, [entries.at(-1)!.slug]: 7, retired: 3 });
    expect(lights.counts).toEqual([2, 0, 0, 0, 3]);
    expect(lights.total).toBe(5);
    expect(lights.shares[0]).toBeCloseTo(2/3);
  });
});
