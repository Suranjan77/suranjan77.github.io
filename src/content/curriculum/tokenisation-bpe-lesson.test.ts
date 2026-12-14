import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("tokenisation-bpe")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.title, s.prompt, s.observe]),
];
const everyString = JSON.stringify(rewritten);

describe("tokenisation-bpe lesson text", () => {
  it("uses plain reader-facing words with no forbidden vocabulary", () => {
    expect(everyString).not.toMatch(
      /plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation|webgl|slider|crystal|cyan|amber/i,
    );
  });

  it("names the galley, furnace, ligature, ledger, crank, pegs and count bar", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["galley", "furnace", "ligature", "ledger", "crank", "peg", "count bar", "sort"]) {
      expect(lower).toContain(word);
    }
  });

  it("preserves the opening step titles and pins four steps", () => {
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Start from characters",
      "Fuse frequent pairs",
      "Subwords generalise",
      "Why numbers fracture",
    ]);
    expect(lesson.steps![0].prompt).toBe(
      "Press the return lever or flip a sample peg with merges at 0 to inspect the galley letter by letter.",
    );
    expect(lesson.steps![1].prompt).toBe(
      "Pull the merge crank upward through the merges and watch the galley and the ledger.",
    );
  });

  it("preserves the opening question and mathematical assumption", () => {
    expect(lesson.question).toBe("What does a language model actually read?");
    expect(lesson.assumptions).toEqual([
      "Whitespace acts as a word boundary so merges stay within words.",
    ]);
  });
});
