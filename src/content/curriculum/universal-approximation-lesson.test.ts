import { expect, test } from "vitest";
import { getLesson } from "./index";

test("the hinge workbook links its comparisons to the same piecewise-linear fit", () => {
  const lesson = getLesson("universal-approximation")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps?.map((step) => step.title)).toEqual([
    "Three straight pieces", "A stronger ramp", "Remove rectification", "Add fitting pieces", "Compare target error",
  ]);
  expect(lesson.steps?.[1].claim).toContain("linearly after the knot");
  expect(lesson.steps?.[2].claim).toContain("both sides");
  expect(lesson.maths?.find((line) => line.label === "One ramp")?.tex).toContain("\\max(0,x-t_i)");
  expect(lesson.assumptions?.join(" ")).toContain("estimate from 121 grid samples");
});
