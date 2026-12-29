import { describe, expect, it } from "vitest";
import { advanceGrowth, blockText, freshBlocks, freshGrowth, nextMove, runAssignment } from "./array-blocks";

describe("A bigger block", () => {
  it("copies every occupied slot before switching to either bigger block", () => {
    let growth = freshGrowth();
    const trace = [];
    while (nextMove(growth).kind !== "done" && trace.length < 20) {
      trace.push(nextMove(growth));
      growth = advanceGrowth(growth);
    }

    expect(trace).toEqual([
      { kind: "append", letter: "a" },
      { kind: "append", letter: "b" },
      { kind: "allocate", capacity: 4 },
      { kind: "copy", letter: "a", index: 0 },
      { kind: "copy", letter: "b", index: 1 },
      { kind: "switch", capacity: 4 },
      { kind: "append", letter: "c" },
      { kind: "append", letter: "d" },
      { kind: "allocate", capacity: 8 },
      { kind: "copy", letter: "a", index: 0 },
      { kind: "copy", letter: "b", index: 1 },
      { kind: "copy", letter: "c", index: 2 },
      { kind: "copy", letter: "d", index: 3 },
      { kind: "switch", capacity: 8 },
      { kind: "append", letter: "e" },
    ]);
    expect(growth).toEqual({ size: 5, capacity: 8, copied: null, copies: 6 });
    expect(advanceGrowth(growth)).toBe(growth);
    expect(blockText({ ...freshBlocks(), growth })).toContain("Block of 8: a, b, c, d, e");
  });

  it("saves a partial copy while the old block is still intact", () => {
    const growth = { size: 4, capacity: 4, copied: 1, copies: 3 } as const;
    expect(blockText({ ...freshBlocks(), growth })).toEqual([
      "A bigger block", "Block of 4: a, b, c, d", "New block of 8: a", "4 appends and 3 copies", "",
    ]);
  });
});

describe("Two names, one block", () => {
  it("changes the shared list through b; b's shallow copy has a separate first slot", () => {
    const alias = runAssignment("alias");
    expect(alias.a).toBe(alias.b);
    expect(alias.a).toEqual([9, 7]);
    expect(alias.shared).toBe(true);

    const copy = runAssignment("copy");
    expect(copy.a).not.toBe(copy.b);
    expect(copy.a).toEqual([4, 7]);
    expect(copy.b).toEqual([9, 7]);
    expect(copy.shared).toBe(false);
  });

  it("preserves the prediction even when it differs from the actual result", () => {
    const work = freshBlocks();
    work.predictions.alias = 4;
    expect(blockText(work)).toEqual(["Two names, one block", "b = a: I predicted a[0] = 4", ""]);
    work.predictions.copy = 4;
    work.revealed = true;
    expect(blockText(work)).toContain("b = a: I predicted a[0] = 4");
    expect(blockText(work)).toContain("After b[0] = 9, a = [9, 7] and b = [9, 7] (one list)");
    expect(blockText(work)).toContain("After b[0] = 9, a = [4, 7] and b = [9, 7] (two lists)");
    expect(blockText(freshBlocks())).toEqual([]);
  });
});
