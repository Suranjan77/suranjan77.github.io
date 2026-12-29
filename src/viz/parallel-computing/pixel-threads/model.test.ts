import { describe, expect, it } from "vitest";
import { mixedWarps } from "./model";

describe("thread groups", () => {
  it("runs both branches only when bright and dim pixels share a group", () => {
    expect(mixedWarps([0, 1, 2, 3], 4)).toBe(0);
    expect(mixedWarps([0, 2, 4, 6], 4)).toBe(2);
    expect(mixedWarps([0, 0, 1, 2, 3], 4)).toBe(0);
  });
});
