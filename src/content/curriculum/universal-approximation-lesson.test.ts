import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("universal-approximation")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
  ...(lesson.codex ?? []),
];
const everyString = JSON.stringify(rewritten);

describe("universal-approximation lesson — slatted gauge copy", () => {
  it("contains no old-picture or forbidden reader-facing words", () => {
    expect(everyString).not.toMatch(/\b(slider|dashed|accent|plate|ink|wash|roundel|station|ruler|mark|burnish|observation)\b|fig\.|engrav/i);
  });

  it("names the slatted gauge, rail, crank, lever, gap column and ledger", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["gauge", "slat", "rail", "crank", "lever", "gap column", "ledger"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the five step prompts from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Drag the single kink along the rail until the bent line follows the curve's main turn.",
      "Press the add-a-hinge crank a few times.",
      "Drag the kinks yourself and watch the gap column.",
      "Pull the 200-steps lever.",
      "On the steepest rise, keep cranking hinges and pulling the lever.",
    ]);
  });

  it("preserves the step titles and opening question", () => {
    expect(lesson.question).toBe("How can stacking simple pieces draw any curve?");
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "One unit is a hinge",
      "A layer is a sum of hinges",
      "Bends belong where the curve bends",
      "Gradient descent places the kinks",
      "Enough hinges approximate anything",
    ]);
  });
});
