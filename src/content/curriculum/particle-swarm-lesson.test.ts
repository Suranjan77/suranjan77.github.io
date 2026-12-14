import { expect, it } from "vitest";
import { getLesson } from "./index";

it("covers the three velocity terms and separates position clamping from velocity", () => {
  const lesson = getLesson("particle-swarm")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps!.map(step => step.title)).toEqual(["One frozen update", "Inertia overshoot", "Attraction overshoot", "A bounded move"]);
  expect(lesson.maths!.map(line => line.label)).toEqual(["Velocity sum", "Proposed position"]);
  expect(lesson.steps![3].observe).toContain("outward velocity is zeroed");
});
