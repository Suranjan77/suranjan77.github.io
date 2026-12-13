import { describe, expect, it } from "vitest";
import { CAP, WINDOW, climb, f, grad } from "./model";
import { START, checkMet } from "./checks";

// Note: once "gradients" is added to src/viz/plate-lessons.ts by the coordinator,
// also assert `expect(isPlateLesson("gradients")).toBe(true)`.
describe("gradients finish", () => {
  it("the folder hangs together: the model, the checks and the five steps all answer", () => {
    expect(typeof f).toBe("function");
    expect(typeof grad).toBe("function");
    expect(typeof climb).toBe("function");
    expect(START).toHaveLength(5);
    expect(typeof checkMet).toBe("function");
  });

  it("the design's numbers hold end to end", () => {
    expect(f(1, -1)).toBeCloseTo(4, 12); // the summit stands at 4 — C1's own number
    expect(f(-1, 1)).toBeCloseTo(-4, 12); // and the pit at -4
    expect(Math.hypot(...grad(1, -1))).toBeLessThan(1e-12); // both stand flat — the needle's dot country (C9)
    expect(grad(0, 0)).toEqual([3, -3]); // ∇f at the origin is exact to the double
    expect(Math.hypot(...grad(0, 0))).toBeGreaterThan(CAP); // √18 ≈ 4.24 over the cap of 2 — C9's needle caps here
    for (const s of START) { // every arrival state stands inside the drawn window — the sheet holds every pin
      expect(s.pin.x).toBeGreaterThanOrEqual(WINDOW.x0);
      expect(s.pin.x).toBeLessThanOrEqual(WINDOW.x1);
      expect(s.pin.y).toBeGreaterThanOrEqual(WINDOW.y0);
      expect(s.pin.y).toBeLessThanOrEqual(WINDOW.y1);
    }
  });
});
