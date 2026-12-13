import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("forward-noising")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
  ...(lesson.codex ?? []),
];
const everyString = JSON.stringify(rewritten);

describe("forward-noising lesson — weathering rack copy", () => {
  it("contains no old-picture or forbidden reader-facing words", () => {
    expect(everyString).not.toMatch(/slider|fig\.|plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });

  it("names the weathering rack, rose window, sample beds, century crank, ledger and tag ring", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["rose window", "sample beds", "century crank", "ledger", "tag ring", "cosine", "linear"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the five step prompts from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Turn the crank a little and look along the window's petals and the beds' edges.",
      "Turn the crank to 0.5 in one motion, then back to 0.",
      "Push the crank to 1.",
      "Flip the ledger lever to cosine and compare the two curves at the middle of the dial.",
      "Sweep the crank slowly while watching one tagged grain.",
    ]);
  });

  it("preserves the step titles and opening question", () => {
    expect(lesson.question).toBe("What happens to data when you keep adding noise?");
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "A pinch of noise",
      "Jump straight to any t",
      "Nothing left",
      "Schedules differ",
      "Follow single points",
    ]);
  });
});
