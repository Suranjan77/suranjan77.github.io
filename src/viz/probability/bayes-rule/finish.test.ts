import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { posterior, sift, town } from "./model";
import { START, checkMet } from "./checks";

describe("bayes-rule finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("bayes-rule")).toBe(true);
  });

  it("the folder hangs together: the model, the checks and the six steps all answer", () => {
    expect(typeof town).toBe("function");
    expect(typeof sift).toBe("function");
    expect(typeof posterior).toBe("function");
    expect(START).toHaveLength(6);
    expect(typeof checkMet).toBe("function");
  });

  it("the design's numbers hold end to end", () => {
    const t = town(0.01); // 1 in 100 — ten ill of a thousand
    expect(t.ill).toBe(10);
    const s = sift(t.lots); // the first test at its defaults: nine ill and fifty well through
    expect(s.ill).toBe(9);
    expect(s.well).toBe(50);
    expect(posterior(0.01, 0.9, 0.95)).toBeCloseTo(0.1538, 3);
    const survivors = t.lots.filter((_, i) => s.inCart[i]); // the cart's fifty-nine
    const second = sift(survivors); // tested again: nine × 0.9 → 8, fifty × 0.05 → 3
    expect(second.ill).toBe(8);
    expect(second.well).toBe(3);
  });
});
