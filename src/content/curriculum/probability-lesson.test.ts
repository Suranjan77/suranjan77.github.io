import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("bayes-rule");

describe("Bayes' rule curriculum", () => {
  it("describes the standalone count experiment", () => {
    expect(lesson.technique).toBe("svg");
    expect(lesson.interaction).toMatch(/Switch between people with a positive result and people who are ill.*fixed test rates/);
    expect(lesson.inAI).toContain("Precision");
    expect(lesson.assumptions?.join(" ")).toMatch(/synthetic.*independent given the true class/);
  });

  it("uses exact expected counts in the worked examples", () => {
    expect(lesson.maths?.find(line => line.label === "In expected counts")?.tex).toContain("{9}{58.5}");
    expect(lesson.steps?.[2].claim).toContain("45 divided by 92.5");
    expect(lesson.steps?.[3].claim).toContain("9 divided by 18.9");
    expect(lesson.steps?.[4].claim).toContain("180 divided by 220");
    expect(lesson.steps?.[5].claim).toContain("8.1 divided by 10.575");
  });

  it("keeps the six examples documented", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const step of lesson.steps ?? []) {
      expect(step.prompt.length).toBeGreaterThan(10);
      expect(step.observe.length).toBeGreaterThan(10);
      expect(step.claim?.length).toBeGreaterThan(10);
    }
  });
});
