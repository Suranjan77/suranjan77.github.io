import { expect, it } from "vitest";
import { likelihoodComparison } from "@/viz/probability/maximum-likelihood/experiment";
import { getLesson } from "./index";

it("quotes the scores the page shows", () => {
  const lesson = getLesson("maximum-likelihood");
  const buses = [-1, 0, 1, 5], score = (mu: number, width: number) => likelihoodComparison(buses, [mu, width], [0, 1]).total.toFixed(2).replace("-", "−");
  expect(lesson.steps?.[0].observe).toContain(score(0, 1));
  expect(lesson.steps?.[1].observe).toContain(score(0, 2));
  expect(lesson.steps?.[2].observe).toContain(score(1.25, 2.28));
  const { optimum } = likelihoodComparison(buses, [0, 1], [0, 1]);
  expect(optimum.mu).toBe(1.25);
  expect(optimum.sigma).toBeCloseTo(2.28, 2);
  expect(lesson.assumptions?.join(" ")).toContain("no upper limit");
});
