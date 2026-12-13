import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("distributions-and-sampling")!;
const rewritten = [
  lesson.interaction,
  lesson.codex![0],
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("distributions-and-sampling lesson text — P22", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(
      /slider|fig\.\s*1|plate|engrav|ink|wash|roundel|station|\bruler\b|\bmark\b|burnish|observation/i,
    );
  });

  it("names the hopper, gate, u-rule, ramp board and floor bins", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["hopper", "gate", "u-rule", "ramp board", "floor bins", "fig. 3"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins all six step prompts from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Look at the grains: every height is as likely as any other.",
      "Hold the gate and watch where the grains crowd as they fall.",
      "Compare the pile with the density curve.",
      "Find where the steep part of the new board sends the grains.",
      "Find the flat stretch of the board, and the gap it leaves.",
      "Read the panel: equal drops, unequal landings.",
    ]);
  });

  it("keeps all six step titles and the opening question intact", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "The rule",
      "Falling",
      "The pile",
      "Exponential",
      "Two humps",
      "Steep is dense",
    ]);
    expect(lesson.question).toBe("What does it mean to draw a number from a distribution?");
  });

  it("keeps every step prompt and observe substantial", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(20);
    }
  });
});
