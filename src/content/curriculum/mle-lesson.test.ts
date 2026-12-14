import { expect, it } from "vitest";
import { getLesson } from "./index";

it("compares both fits on the same observations and documents the coincident-data limit", () => {
  const lesson = getLesson("maximum-likelihood")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps?.map(({ title }) => title)).toEqual([
    "Point contributions", "Widen the curve", "Add a distant point", "All observations coincide",
  ]);
  expect(lesson.interaction).toContain("both on the same points");
  expect(lesson.steps?.[0].claim).toContain("2/3");
  expect(lesson.steps?.[1].observe).toContain("falls");
  expect(lesson.steps?.[2].observe).toContain("central points lose");
  expect(lesson.steps?.[3].claim).toContain("No Gaussian with finite positive width");
});
