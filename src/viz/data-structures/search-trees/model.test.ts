import { describe, expect, it } from "vitest";
import { levels, makeTree, nodePath } from "./model";

describe("comparing search-tree shapes", () => {
  it("puts the same alarm hours into three levels or seven", () => {
    const hours = [5, 6, 8, 9, 12, 15, 18];
    const balanced = makeTree([9, 6, 15, 5, 8, 12, 18]);
    const chain = makeTree(hours);
    expect(levels(balanced)).toBe(3);
    expect(levels(chain)).toBe(7);
    expect(nodePath(balanced, 18)).toEqual([9, 15, 18]);
    expect(nodePath(chain, 18)).toEqual(hours);
    expect(levels(makeTree([9]))).toBe(1);
  });

  it("keeps every inserted alarm reachable without adding duplicates", () => {
    const hours = [9, 6, 15, 5, 8, 12, 18];
    const tree = makeTree(hours);
    expect(makeTree([...hours, 6])).toEqual(tree);
    for (const hour of hours) expect(nodePath(tree, hour).at(-1)).toBe(hour);
  });
});
