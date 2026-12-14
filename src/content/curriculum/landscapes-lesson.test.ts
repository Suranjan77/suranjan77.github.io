import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("landscapes-and-local-search")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("landscapes-and-local-search lesson text", () => {
  it("uses plain reader-facing words with no forbidden vocabulary", () => {
    expect(everyString).not.toMatch(
      /plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation|webgl|slider/i,
    );
  });

  it("names the survey, lantern, chalk, oil ledger and dashed ring", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["lantern", "chalk", "ledger", "oil", "basin", "ring", "expedition"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the four challenges and preserves the opening step titles", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "One climber gets trapped",
      "Restarts find the global pit",
      "Blind search vs feeling walk",
      "Budget trade-off",
    ]);
    expect(lesson.steps![0].prompt).toBe("Send the single climber and follow its chalk.");
    expect(lesson.steps![1].prompt).toBe("Raise the expeditions lever to 8 and send them.");
  });

  it("preserves the opening question and mathematical assumption", () => {
    expect(lesson.question).toBe("How do you search when you cannot see the slope?");
    expect(lesson.assumptions).toEqual([
      "Fixed budget of 180 function evaluations split evenly across restarts.",
    ]);
  });
});
