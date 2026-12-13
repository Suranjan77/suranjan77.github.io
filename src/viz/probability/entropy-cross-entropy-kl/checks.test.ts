import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — p61 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("says no to everything until p61 gives it facts", () => {
    const i: CheckInputs = { step: 0, controls: { p: [], q: [], wheel: null, seen: new Set() } };
    expect(checkMet(i)).toBe(false);
  });
});
