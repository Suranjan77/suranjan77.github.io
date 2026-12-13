import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("regression")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe]),
  ...(lesson.codex ?? []),
];
const everyString = JSON.stringify(rewritten);

describe("regression lesson copy — bench of tree rounds and nest shelf", () => {
  it("contains no old-picture or forbidden reader-facing words", () => {
    expect(everyString).not.toMatch(
      /\b(slider|fig\.|plate|engrav\w*|ink|wash|roundel|station|ruler|mark|burnish|observation)\b/i,
    );
  });

  it("names the bench, tree rounds, straightedge, weighing pan, inset, nest shelf, and rings", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["bench", "rounds", "straightedge", "weighing pan", "inset", "nest shelf", "rings"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the five step prompts from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Drag the two knobs and tilt the edge across the rounds.",
      "Press Step downhill a few times, then Least squares.",
      "Drag the highlighted round away from the line, further and further.",
      "Drag the arrow's tip to turn the boundary, then lengthen it.",
      "Press Step downhill, then Best fit, and watch the rings.",
    ]);
  });

  it("preserves the opening question and pins the five step titles", () => {
    expect(lesson.question).toBe("What does it mean for a line to fit data?");
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Misses are squares",
      "The smallest pile",
      "The far round",
      "Half and back to none",
      "Surprise rings",
    ]);
  });
});
