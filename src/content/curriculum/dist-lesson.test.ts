import { expect, it } from "vitest";
import { groups } from "@/viz/probability/distributions-and-sampling/model";
import { getLesson } from "./index";

const share = (id: keyof typeof groups, lo: number, hi: number) => groups[id].cdf(hi) - groups[id].cdf(lo);

it("says only what the height curve supports", () => {
  const lesson = getLesson("distributions-and-sampling");
  expect(lesson.steps).toHaveLength(6);
  // Step 1: "about half", step 5: "about a third", step 6: "almost all".
  expect(share("everyone", 164, 180)).toBeCloseTo(.5, 1);
  expect(share("women", 164, 180)).toBeCloseTo(1 / 3, 1);
  expect(share("everyone", 140, 200)).toBeGreaterThan(.99);
  // Steps 3 and 4 use ranges of the same width as step 1.
  expect(share("everyone", 180, 196)).toBeLessThan(share("everyone", 150, 166));
  expect(share("everyone", 150, 166)).toBeLessThan(share("everyone", 164, 180));
  expect(lesson.references?.some(r => r.href.includes("sr03-050") && r.label.includes("Table 7"))).toBe(true);
  // Inverse transform is one way to sample, not the only one.
  expect(lesson.summary).toContain("one of several ways");
});
