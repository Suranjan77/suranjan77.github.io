import { describe, expect, it } from "vitest";
import { checkMet, START, type CheckInputs } from "./checks";

const atStart = (step: number, over: Partial<CheckInputs> = {}): CheckInputs => ({
  step,
  controls: { ...START[step] },
  settled: true,
  seen: { touched: false, maxMerges: 0 },
  ...over,
});

describe("START", () => {
  it("pins the two arrival states at 0 merges on the observatory text", () => {
    expect(START).toHaveLength(2);
    expect(START[0]).toEqual({ merges: 0, sample: "observatory" });
    expect(START[1]).toEqual({ merges: 0, sample: "observatory" });
  });
});

describe("checkMet", () => {
  it("step 1 is not met at START and is met once the reader inspects the galley at 0 merges", () => {
    expect(checkMet(atStart(0))).toBe(false);
    expect(checkMet(atStart(0, { seen: { touched: true, maxMerges: 1 } }))).toBe(true);
    // Moving away from 0 merges closes step 1 until returned to 0.
    expect(
      checkMet(atStart(0, { controls: { merges: 2, sample: "observatory" }, seen: { touched: true, maxMerges: 2 } })),
    ).toBe(false);
    expect(checkMet(atStart(0, { settled: false, seen: { touched: true, maxMerges: 0 } }))).toBe(false);
  });

  it("step 2 is not met at START and is met when the crank is pulled upward through merges", () => {
    expect(checkMet(atStart(1))).toBe(false);
    expect(
      checkMet(atStart(1, { controls: { merges: 3, sample: "observatory" }, seen: { touched: true, maxMerges: 3 } })),
    ).toBe(false);
    expect(
      checkMet(atStart(1, { controls: { merges: 4, sample: "observatory" }, seen: { touched: true, maxMerges: 4 } })),
    ).toBe(true);
    expect(
      checkMet(
        atStart(1, {
          settled: false,
          controls: { merges: 7, sample: "observatory" },
          seen: { touched: true, maxMerges: 7 },
        }),
      ),
    ).toBe(false);
  });

  it("rejects unknown step indices", () => {
    expect(checkMet(atStart(0, { step: -1, seen: { touched: true, maxMerges: 0 } }))).toBe(false);
    expect(checkMet(atStart(0, { step: 2, seen: { touched: true, maxMerges: 7 } }))).toBe(false);
  });
});
