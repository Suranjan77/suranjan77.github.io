import { expect, it } from "vitest";
import { getLesson } from "./index";

it("covers the fixed-draw annealing examples and separates current and best cost", () => {
  const lesson = getLesson("simulated-annealing")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps!.map(step => step.title)).toEqual(["Cold proposal", "Warm proposal", "A smaller increase", "A fork between schedules"]);
  expect(lesson.steps![1].observe).toContain("best cost stays at zero");
  expect(lesson.assumptions!.join(" ")).toContain("strict inequality");
  expect(lesson.maths!.map(line => line.label)).toContain("Uphill decision");
});
