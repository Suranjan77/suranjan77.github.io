import { expect, test } from "vitest";
import { getLesson } from "./index";

test("forward noising distinguishes paired marginals, cancellation and a Markov chain", () => {
  const lesson = getLesson("forward-noising")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps?.map((step) => step.title)).toEqual([
    "Clean drawing", "Pair the terms", "Cancellation", "Change noise schedule", "Resample noise",
  ]);
  expect(lesson.steps?.[2].claim).toContain("equal magnitudes");
  expect(lesson.steps?.[4].claim).toContain("coefficients stay fixed");
  expect(lesson.maths?.find((line) => line.label === "Marginal sample")?.tex).toContain("\\sqrt{1-A_t}");
  expect(lesson.assumptions?.join(" ")).toContain("fresh innovations");
});
