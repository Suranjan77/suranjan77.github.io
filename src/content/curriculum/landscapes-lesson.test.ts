import { expect, it } from "vitest";
import { getLesson } from "./index";

it("explains local improvement using a charged, cached evaluation budget", () => {
  const lesson = getLesson("landscapes-and-local-search")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps!.map(step => step.title)).toEqual(["Probe a neighbour", "At a local stop", "Restart in another basin", "A wider neighbourhood"]);
  expect(lesson.assumptions!.join(" ")).toContain("12 distinct objective evaluations");
  expect(lesson.steps![1].observe).toContain("paid count stay fixed");
});
