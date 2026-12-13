import { describe, expect, it } from "vitest";
import { HOLLOW_X, SUMMIT_X } from "./model";
import { START, checkMet, freshSeen, isNearHollow, isNearSummit } from "./checks";

describe("derivatives checks", () => {
  it("step 1 (a sight over two staves): not met at START, met by dragging either staff", () => {
    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: freshSeen() })).toBe(false);
    expect(
      checkMet({
        step: 0,
        controls: { ...START[0], x: START[0].x + 0.3 },
        settled: true,
        seen: freshSeen(),
      }),
    ).toBe(true);
    expect(
      checkMet({
        step: 0,
        controls: { ...START[0], h: START[0].h - 0.3 },
        settled: true,
        seen: freshSeen(),
      }),
    ).toBe(true);
  });

  it("step 2 (shorter and shorter runs): not met at START, met once h is walked down to tiny", () => {
    expect(checkMet({ step: 1, controls: START[1], settled: true, seen: freshSeen() })).toBe(false);
    expect(
      checkMet({
        step: 1,
        controls: { ...START[1], h: 0.001 },
        settled: true,
        seen: freshSeen(),
      }),
    ).toBe(true);
  });

  it("step 3 (the level book): not met at START, met once the near staff traces across the pass", () => {
    expect(checkMet({ step: 2, controls: START[2], settled: true, seen: freshSeen() })).toBe(false);
    expect(
      checkMet({
        step: 2,
        controls: { ...START[2], x: 1.5 },
        settled: true,
        seen: { ...freshSeen(), tracedSpan: 2.5 },
      }),
    ).toBe(true);
  });

  it("step 4 (flat at the turning places): not met at START, met after visiting both summit and hollow", () => {
    expect(checkMet({ step: 3, controls: START[3], settled: true, seen: freshSeen() })).toBe(false);
    expect(isNearSummit(SUMMIT_X)).toBe(true);
    expect(isNearHollow(HOLLOW_X)).toBe(true);
    expect(
      checkMet({
        step: 3,
        controls: { ...START[3], x: SUMMIT_X },
        settled: true,
        seen: { ...freshSeen(), summit: true, hollow: false },
      }),
    ).toBe(false);
    expect(
      checkMet({
        step: 3,
        controls: { ...START[3], x: HOLLOW_X },
        settled: true,
        seen: { ...freshSeen(), summit: true, hollow: true },
      }),
    ).toBe(true);
  });

  it("step 5 (the corner that never straightens): not met at START, met after sighting left and right of chainage 900", () => {
    expect(checkMet({ step: 4, controls: START[4], settled: true, seen: freshSeen() })).toBe(false);
    expect(
      checkMet({
        step: 4,
        controls: { ...START[4], x: -0.2 },
        settled: true,
        seen: { ...freshSeen(), leftOfCorner: true, rightOfCorner: false },
      }),
    ).toBe(false);
    expect(
      checkMet({
        step: 4,
        controls: { ...START[4], x: 0.2 },
        settled: true,
        seen: { ...freshSeen(), leftOfCorner: true, rightOfCorner: true },
      }),
    ).toBe(true);
  });
});
