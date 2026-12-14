import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("simulated-annealing")!;
const rewritten = [lesson.interaction, ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe])];
const everyString = JSON.stringify(rewritten);

describe("simulated-annealing lesson text", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(/thermal bath|boltzmann glow|walker|slider|webgl|canvas|plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });

  it("names the rail, billet, furnace dial, drip wheel, hammer and scale", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["rail", "billet", "furnace", "drip", "hammer", "scale", "hollow", "ridge"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the step titles and prompts", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Frozen in the shallow trap",
      "Vaulting the barrier",
      "Too hot never settles",
      "The Metropolis rule",
    ]);
    expect(lesson.steps![0].prompt).toBe("Strike the hammer twenty times at heat 0.1 and watch the acceptance scale.");
    expect(lesson.steps![1].prompt).toBe("Raise the furnace dial to 1.6, start the drip wheel, and let the schedule run to the end.");
  });

  it("leaves the question and maths untouched", () => {
    expect(lesson.question).toBe("Why accept a step that makes things worse?");
    expect(lesson.maths).toHaveLength(2);
  });
});