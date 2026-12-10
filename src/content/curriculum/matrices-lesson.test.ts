import { describe, expect, it } from "vitest";
import { getLesson } from "./index";

const lesson = getLesson("matrices-as-transformations")!;
const everyString = JSON.stringify([lesson.summary, lesson.interaction, lesson.tags, lesson.maths, lesson.steps, lesson.assumptions, lesson.codex]);

describe("matrices lesson — A4: describes the cube the plate draws", () => {
  it("has no vocabulary from the old optical bench or the readout neuron", () => {
    expect(everyString).not.toMatch(/star|lens|caustic|cyan|coral|brightness|neuron|optic/i);
  });

  it("has six steps, each with a prompt, an observation and a claim", () => {
    expect(lesson.steps).toHaveLength(6);
    for (const s of lesson.steps!) {
      expect(s.prompt.length).toBeGreaterThan(10);
      expect(s.observe.length).toBeGreaterThan(10);
      expect(s.claim?.length).toBeGreaterThan(10);
    }
  });

  it("retitles states 1 and 5 to what the plate draws (A4-d)", () => {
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

  it("carries the plate's explanation as the one codex text", () => {
    expect(lesson.codex?.length).toBeGreaterThanOrEqual(3);
    expect(lesson.codex!.join(" ")).toContain("the number of lines never changes");
  });
});
