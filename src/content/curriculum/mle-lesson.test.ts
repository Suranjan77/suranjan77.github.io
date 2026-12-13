import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("maximum-likelihood")!;

/* Only the strings P82 rewrites: interaction and each step's title, prompt
   and observe. Summary, question, maths, assumptions, references, tags and
   inAI keep their words on purpose and are not tested here. */
const rewritten = [lesson.interaction, ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe])];
const everyString = JSON.stringify(rewritten);

describe("maximum-likelihood lesson — P82: describes the sieve rack the plate draws", () => {
  it("has no vocabulary from the old scatter-and-curve picture", () => {
    expect(everyString).not.toMatch(/square|shad|grid|slider|circle|fig\.|plate|station|ruler|\bink\b|wash|burnish|observation|engrav|webgl|canvas|curve/i);
  });

  it("names the rack, the sieve, the stems and the scale", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["heap", "sieve", "carriage", "mesh", "stem", "balance", "bellows", "sack"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the four challenges the design names", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Slide the carriage and watch the stems.",
      "Change the mesh in and out.",
      "Drag the star, or pump the bellows downhill.",
      "Weigh the day's heaps and the stray sack.",
    ]);
  });

  it("pins the step titles — heaps vote, not points", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Each heap votes",
      "Spread is a trade-off",
      "A landscape of parameters",
      "Outliers pull",
    ]);
  });

  it("states the coarse-mesh failure honestly — nearly every stem, not every stem", () => {
    expect(lesson.steps![1].observe).toContain("nearly every stem");
    expect(lesson.steps![1].observe).not.toContain("every stem is thin");
  });

  it("gives the outlier's pull in the fixture's own numbers", () => {
    expect(lesson.steps![3].observe).toContain("4.6");
    expect(lesson.steps![3].observe).toContain("0.69");
    expect(lesson.steps![3].observe).toContain("0.92");
  });

  it("leaves the opening question alone", () => {
    expect(lesson.question).toBe("Which parameters make the data least surprising?");
  });

  it("keeps every step substantial", () => {
    expect(lesson.steps).toHaveLength(4);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
    }
  });
});