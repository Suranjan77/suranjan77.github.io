import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("genetic-algorithm")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("genetic-algorithm lesson text", () => {
  it("uses plain reader-facing words with no forbidden vocabulary", () => {
    expect(everyString).not.toMatch(
      /plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation|webgl|slider|constellation/i,
    );
  });

  it("names the chart, loom, scatter wheel, crank, diversity glass and margin ghosts", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["loom", "scatter", "crank", "diversity glass", "hollow", "ghost"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the four challenges and preserves the opening step titles", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Selection pulls toward deep basins",
      "Too little vs too much mutation",
      "Crossover recombines good coordinates",
      "The exploration–exploitation balance",
    ]);
    expect(lesson.steps![0].prompt).toBe("Crank twelve seasons and follow the ringed four.");
    expect(lesson.steps![1].prompt).toBe("Turn σ to 0.02 and run eight seasons; then turn σ to 0.85 and run eight.");
  });

  it("preserves the opening question and mathematical assumption", () => {
    expect(lesson.question).toBe("Can selection and mutation find good solutions?");
    expect(lesson.assumptions).toEqual([
      "Top 25% elitist selection with coordinate crossover and isotropic Gaussian mutation.",
    ]);
  });
});
