import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("matrices-as-transformations")!;
const everyString = JSON.stringify([lesson.summary, lesson.interaction, lesson.tags, lesson.maths, lesson.steps, lesson.assumptions, lesson.codex]);
const rewrittenText = JSON.stringify([
  lesson.interaction,
  lesson.steps!.map((s) => [s.prompt, s.observe]),
  lesson.codex,
]);

describe("matrices lesson — describes the cutter's bench", () => {
  it("has no vocabulary from the old optical bench, readout neuron, or old Fig. 2/3 layout", () => {
    expect(everyString).not.toMatch(/star|lens|caustic|cyan|coral|brightness|neuron|optic/i);
    expect(rewrittenText).not.toMatch(/Fig\. 2|Fig\. 3|fifth state|roundel|ruler|engraving|\bplate\b|\bink\b|\bwash\b|burnish/i);
  });

  it("names the cutter's bench, chisel strokes, cradles and footprint plan", () => {
    expect(lesson.interaction).toMatch(/bench rail/i);
    expect(lesson.steps![0].prompt).toBe("Turn the bench a little way, then bring it back.");
    expect(lesson.steps![3].prompt).toBe("Turn the slab and look for the lost depth.");
    expect(lesson.steps![4].observe).toMatch(/cradles/i);
    expect(lesson.steps![5].observe).toMatch(/footprint/i);
  });

  it("has six steps, each with a prompt, an observation and a claim", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
      expect(s.claim?.length).toBeGreaterThan(10);
    }
  });

  it("preserves the step titles", () => {
    expect(lesson.steps![1].title).toBe("A shear keeps the volume");
    expect(lesson.steps![5].title).toBe("Below zero, the solid turns inside out");
    expect(lesson.steps![2].title).toBe("Volume is the determinant");
  });

  it("states line density ∝ 1/|det A| and the 3×3 columns", () => {
    const tex = lesson.maths!.map((m) => m.label + m.tex).join(" ");
    expect(tex).toMatch(/\\frac\{1\}\{\|\\det A\|\}/);
    expect(lesson.codex!.join(" ")).toMatch(/1\/\|det A\|/);
    expect(tex).toMatch(/a_\{33\}|\hat k/);
  });

  it("carries the bench explanation as the one codex text", () => {
    expect(lesson.codex?.length).toBeGreaterThanOrEqual(3);
    expect(lesson.codex!.join(" ")).toContain("the number of lines never changes");
  });
});
