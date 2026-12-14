import { describe, expect, it } from "vitest";
import { queryAtAngle, leaderByDot, leaderByCosine } from "@/viz/linear-algebra/vectors-and-dot-product/model";
import { getLesson } from "./index";

const lesson = getLesson("vectors-and-dot-product")!;
const copy = JSON.stringify({
  summary: lesson.summary,
  interaction: lesson.interaction,
  maths: lesson.maths,
  steps: lesson.steps,
  codex: lesson.codex,
  assumptions: lesson.assumptions,
});

describe("vectors-and-dot-product standalone experiment", () => {
  it("declares the SVG experiment and immediate controls", () => {
    expect(lesson.technique).toBe("svg");
    expect(lesson.slug).toBe("vectors-and-dot-product");
    expect(lesson.title).toBe("Vectors and dot-product similarity");
    expect(lesson.interaction).toMatch(/drag the tip/i);
    expect(lesson.interaction).toMatch(/angle and length inputs/i);
    expect(lesson.interaction).toMatch(/ranked by dot product and cosine/i);
  });

  it("keeps six example links independently useful", () => {
    expect(lesson.steps).toHaveLength(6);
    const claims = lesson.steps!.map(({ claim }) => claim).join(" ");
    expect(claims).toContain("30°");
    expect(lesson.steps![1].prompt).toContain("90°");
    expect(claims).toContain("130°");
    expect(claims).toContain("from 1 to 2");
    expect(lesson.steps![4].prompt).toContain("120°");
    expect(lesson.steps![5].prompt).toContain("100°");
    for (const step of lesson.steps!) {
      expect(step.prompt).toBeTruthy();
      expect(step.observe).toBeTruthy();
      expect(step.claim).toBeTruthy();
    }
  });

  it("states projection, cosine domain, and the toy ranking contrast", () => {
    expect(copy).toMatch(/Scalar projection of a onto b/);
    expect(copy).toMatch(/Cosine similarity/);
    expect(copy).toMatch(/cosine is defined only for two nonzero vectors/i);
    expect(copy).toMatch(/projection onto b requires b ≠ 0/i);
    const q = queryAtAngle(100);
    const result = `${leaderByDot(q)} wins by dot product and ${leaderByCosine(q)} wins by cosine`;
    expect(lesson.steps?.[5].claim).toContain(result);
    expect(lesson.codex?.join(" ")).toContain(result);
    expect(copy).toMatch(/Word vectors are hand-placed toy embeddings/i);
    expect(copy).not.toMatch(/sundial|word-rose|ledger|plumb line|cross-hatched|area metaphor/i);
  });

  it("retains the external study question, references, and standalone status", () => {
    expect(lesson.question).toBe("How can a single number say how alike two vectors are?");
    expect(lesson.prerequisites).toEqual([]);
    expect(lesson.status).toBe("live");
    expect(lesson.references).toHaveLength(2);
  });
});
