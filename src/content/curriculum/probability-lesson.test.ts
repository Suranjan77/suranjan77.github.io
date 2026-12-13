import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("bayes-rule")!;

/* Only the strings P3 rewrites: summary, interaction, each step's prompt,
   observe and claim, codex item 1 and assumptions[0]. Titles, codex items
   2–3, assumptions[1..2], maths and references keep their old words on
   purpose and are not tested here. */
const rewritten = [
  lesson.summary,
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe, s.claim]),
  lesson.codex![0],
  lesson.assumptions![0],
];
const everyString = JSON.stringify(rewritten);

describe("bayes lesson — P3: describes the sieve and the cart the plate draws", () => {
  it("has no vocabulary from the old grid-of-squares picture", () => {
    expect(everyString).not.toMatch(/square|shad|grid|slider|circle|fig\.|plate|station|ruler|mark|ink|wash|burnish|observation|engrav/i);
  });

  it("names the town, the sieve, the cart and the households", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["town", "sieve", "cart", "household"]) expect(lower).toContain(word);
  });

  it("counts the design's numbers, in plain fractions", () => {
    for (const n of ["1 in 100", "9 of 59", "about 1 in 7", "180 of 220", "about 4 in 5", "8 of 11", "200 ill lots"]) {
      expect(everyString).toContain(n);
    }
  });

  it("pins the six challenges the design names", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Count the ill: how rare is it?",
      "Shake the sieve and find the ill house the mesh let stay.",
      "Keep shaking. Compare the healthy figures in the cart with the ill ones.",
      "Read the chance that a household in the cart is ill.",
      "Turn the wheel up until the sickness is common, and watch what happens to the cart.",
      "Shake the small sieve. How many who test positive twice are ill?",
    ]);
  });

  it("pins the six claims the new picture carries", () => {
    expect(lesson.steps!.map((s) => s.claim)).toEqual([
      "Ten of the thousand household lots are cross-hatched: before any test, the chance that a household is ill is 1 in 100.",
      "Nine of the ten ill households tumble through the mesh and one keeps its place on the plan: a sensitivity of 90% finds nine ill households in ten and misses the tenth.",
      "Fifty healthy households tumble through the mesh against nine ill ones: when the illness is rare, false alarms outnumber true positives more than five to one.",
      "Of the 59 households in the cart, 9 are ill: the chance that a positive household is ill is 9 of 59, about 1 in 7, counted rather than computed.",
      "With the same sieve, a prevalence of 20% makes 180 of the 220 households in the cart ill, about 4 in 5: the evidence did not change, the prior did, and the posterior followed it.",
      "After two positive tests, 8 of the 11 households left in the cart are ill: the first posterior became the second test's prior.",
    ]);
  });

  it("stops the reader at the fifth step with the sickness common", () => {
    expect(lesson.interaction).toContain("1 in 5");
    expect(lesson.steps![4].observe).toContain("200 ill lots");
  });

  it("leaves titles and the opening question alone", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "The population",
      "The test finds the ill",
      "False alarms",
      "The posterior",
      "A commoner illness",
      "Test again",
    ]);
    expect(lesson.question).toBe("How should a piece of evidence change what you believe?");
  });

  it("keeps every step's challenge and observation substantial", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
    }
  });
});
