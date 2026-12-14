import { expect, it } from "vitest";
import { getLesson } from "./index";

it("describes the shared predictor and five direct regression examples", () => {
  const lesson = getLesson("regression")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps!.map(step => step.title)).toEqual(["Raw scores", "Half probability", "A confident mistake", "Refit after changing the rows", "The gate and the loss"]);
  expect(lesson.maths!.map(line => line.label)).toContain("Decision gate");
  expect(lesson.assumptions!.join(" ")).toContain("0.05(w² + b²)");
  expect(lesson.steps![4].observe).toContain("loss stays near 3.05");
});
