import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("vectors-and-dot-product")!;
const rewritten = [
  lesson.interaction,
  ...lesson.steps!.flatMap((s) => [s.prompt, s.observe]),
  ...(lesson.codex ?? []),
];
const everyString = JSON.stringify(rewritten);

describe("vectors-and-dot-product lesson — A3: sundial and word-rose copy", () => {
  it("contains no old-picture or forbidden reader-facing words", () => {
    expect(everyString).not.toMatch(/slider|fig\.|plate|engrav|ink|wash|roundel|station|ruler|burnish|observation/i);
  });

  it("names the sundial, panel, strip, word-rose and ledger", () => {
    const lower = everyString.toLowerCase();
    for (const word of ["sundial", "panel", "strip", "word-rose", "ledger", "pivot", "direction"]) {
      expect(lower).toContain(word);
    }
  });

  it("pins the six step prompts from the design", () => {
    expect(lesson.steps!.map((s) => s.prompt)).toEqual([
      "Compare the two ways of counting the area: the panel and the strip.",
      "Swing a until it casts no shadow on b.",
      "Find where the area turns negative.",
      "Double a and read the numbers.",
      "Turn the query until a different word leads the ledger.",
      "Set every rod to unit length and find a query where length changed the order.",
    ]);
  });

  it("preserves the step titles and opening question", () => {
    expect(lesson.question).toBe("How can a single number say how alike two vectors are?");
    expect(lesson.steps!.map((s) => s.title)).toEqual([
      "Two arrows",
      "Edge on",
      "Behind",
      "Twice as long",
      "The words",
      "Cosine",
    ]);
  });
});
