import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("lln-and-clt")!;

const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
  lesson.codex![0],
  lesson.assumptions![0],
  lesson.assumptions![2],
];
const everyString = JSON.stringify(rewritten);

describe("lln-and-clt lesson — P42: describes the weighbridge and chalk wall", () => {
  it("contains no forbidden or old-picture vocabulary", () => {
    expect(everyString).not.toMatch(
      /\b(plate|engraving|ink|wash|roundel|station|ruler|mark|burnish|observation|slider|pile|buttons?)\b|fig\./i,
    );
  });

  it("names the weighbridge, crank, scoops, sack, tally and chalk wall", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["weighbridge", "crank", "scoop", "sack", "tally", "chalk", "shelf"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the six challenges from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Look how lopsided the parent is.",
      "Compare the tally with the parent.",
      "Find the corner that disappeared.",
      "Check the tally against the bell.",
      "Read how much narrower the tally is.",
      "Find a grain that does not make a bell.",
    ]);
  });

  it("leaves the step titles, question and summary untouched", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "The parent",
      "n = 1",
      "n = 2",
      "n = 5",
      "n = 30",
      "Any parent",
    ]);
    expect(lesson.question).toBe("Why do averages behave so well, whatever you average?");
    expect(lesson.summary).toContain("central limit theorem");
  });

  it("keeps every step substantial", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(20);
    }
  });
});
