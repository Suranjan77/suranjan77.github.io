import { describe, expect, it } from "vitest";
import {
  MIN_GRAINS,
  START,
  checkMet,
  scoopsAt,
  snapCrankIndex,
  type CheckInputs,
} from "./checks";

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { scoops: 1, grain: "skewed" },
  settled: true,
  seen: { grainsCount: 1 },
  ...over,
});

describe("START and crank snapping", () => {
  it("pins the six step arrival states", () => {
    expect(START).toHaveLength(6);
    expect(START.map((s) => scoopsAt(s.crankIndex))).toEqual([1, 1, 2, 5, 30, 30]);
    expect(START.map((s) => s.wallOpen)).toEqual([false, true, true, true, true, true]);
    expect(START.map((s) => s.shelfLive)).toEqual([false, false, false, false, false, true]);
    for (const s of START) expect(s.grain).toBe("skewed");
  });

  it("snaps continuous crank values to the four detent indices", () => {
    expect(snapCrankIndex(-1)).toBe(0);
    expect(snapCrankIndex(0.4)).toBe(0);
    expect(snapCrankIndex(0.6)).toBe(1);
    expect(snapCrankIndex(2.4)).toBe(2);
    expect(snapCrankIndex(2.6)).toBe(3);
    expect(snapCrankIndex(9)).toBe(3);
    expect([0, 1, 2, 3].map(scoopsAt)).toEqual([1, 2, 5, 30]);
  });
});

describe("checkMet", () => {
  it("step 1 passes when the exponential parent is loaded", () => {
    expect(checkMet(at({ step: 0 }))).toBe(true);
    expect(checkMet(at({ step: 0, settled: false }))).toBe(true);
    expect(checkMet(at({ step: 0, controls: { scoops: 1, grain: "uniform" } }))).toBe(false);
  });

  it("steps 2–5 require the crank settled at 1, 2, 5, then 30 scoops", () => {
    expect(checkMet(at({ step: 1, controls: { scoops: 1, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 1, settled: false, controls: { scoops: 1, grain: "skewed" } }))).toBe(false);
    expect(checkMet(at({ step: 1, controls: { scoops: 2, grain: "skewed" } }))).toBe(false);

    expect(checkMet(at({ step: 2, controls: { scoops: 2, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 2, controls: { scoops: 5, grain: "skewed" } }))).toBe(false);

    expect(checkMet(at({ step: 3, controls: { scoops: 5, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 3, controls: { scoops: 2, grain: "skewed" } }))).toBe(false);

    expect(checkMet(at({ step: 4, controls: { scoops: 30, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 4, settled: false, controls: { scoops: 30, grain: "skewed" } }))).toBe(false);
    expect(checkMet(at({ step: 4, controls: { scoops: 5, grain: "skewed" } }))).toBe(false);
  });

  it("step 6 requires n = 30, settled, and at least two grains tried", () => {
    expect(MIN_GRAINS).toBe(2);
    expect(
      checkMet(at({ step: 5, controls: { scoops: 30, grain: "skewed" }, seen: { grainsCount: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 5, controls: { scoops: 30, grain: "bimodal" }, seen: { grainsCount: 2 } })),
    ).toBe(true);
    expect(
      checkMet(at({ step: 5, settled: false, controls: { scoops: 30, grain: "bimodal" }, seen: { grainsCount: 2 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 5, controls: { scoops: 5, grain: "bimodal" }, seen: { grainsCount: 3 } })),
    ).toBe(false);
  });

  it("rejects out-of-range steps", () => {
    expect(checkMet(at({ step: -1 }))).toBe(false);
    expect(checkMet(at({ step: 6, controls: { scoops: 30, grain: "bimodal" }, seen: { grainsCount: 3 } }))).toBe(false);
  });
});
