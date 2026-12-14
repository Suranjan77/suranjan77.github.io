import { expect, it } from "vitest";
import { getLesson } from "./index";

it("covers the four genetic examples and their eight-bit objective", () => {
  const lesson = getLesson("genetic-algorithm")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps!.map(step => step.title)).toEqual(["Trace inheritance", "Introduce a missing bit", "Inspect replacement", "Replay a seeded generation"]);
  expect(lesson.assumptions!.join(" ")).toContain("0.15 per selected bit");
  expect(lesson.steps![1].observe).toContain("Only the flip");
  expect(lesson.maths!.at(-1)?.label).toBe("Mutation");
});
