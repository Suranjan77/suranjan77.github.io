import { expect, it } from "vitest";
import { getLesson } from "./index";

it("documents the six inverse-sampling examples and distinguishes density from probability", () => {
  const lesson = getLesson("distributions-and-sampling")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps?.map(({ title }) => title)).toEqual([
    "A quarter of the draws", "One percentile", "A narrower footprint",
    "An empty interval", "Seeded samples", "Uniform output",
  ]);
  expect(lesson.steps?.[2].observe).toContain("0.134");
  expect(lesson.steps?.[3].claim).toContain("zero probability");
  expect(lesson.steps?.[4].claim).toContain("bin width");
  expect(lesson.maths?.[1].tex).toContain("\\inf");
});
