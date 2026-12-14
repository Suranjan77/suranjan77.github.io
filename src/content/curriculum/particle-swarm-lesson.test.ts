import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("particle-swarm")!;
const rewritten = [lesson.interaction, ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe])];
const everyString = JSON.stringify(rewritten);

describe("particle-swarm lesson text", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(/comet|beacon|slider|webgl|canvas|plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });

  it("names the flock, fields, flags, lantern, lever, horn and ledger", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["bird", "field", "flag", "lantern", "lever", "horn", "ledger"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the step titles and prompts", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Flock convergence",
      "Premature collapse",
      "Overshooting with high inertia",
      "Personal memory vs flock lantern",
    ]);
    expect(lesson.steps![0].prompt).toBe("Fly sixty flights and follow the lantern and the tails.");
    expect(lesson.steps![1].prompt).toBe("Drop the momentum lever to 0.2, wind the call horn to 2.8, and fly again.");
  });

  it("leaves the question and maths untouched", () => {
    expect(lesson.question).toBe("How does a flock find the lowest valley?");
    expect(lesson.maths).toHaveLength(1);
  });
});
