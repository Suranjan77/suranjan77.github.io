import { expect, it } from "vitest";
import { getLesson } from "./index";

it("teaches sampling as picking a random place in a line of people sorted by height", () => {
  const lesson = getLesson("distributions-and-sampling")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps?.map(({ title }) => title)).toEqual([
    "Pick one person", "Pick 500", "Small piles are noisy",
    "Equal people, unequal heights", "Women only", "The middle person",
  ]);
  expect(lesson.steps?.[3].observe).toContain("7.2 and 7.6 cm");
  expect(lesson.steps?.[5].observe).toContain("167.9 cm");
  expect(lesson.maths?.[1].tex).toContain("F^{-1}(U)");
  expect(lesson.references?.some((r) => r.href.includes("sr03-050") && r.label.includes("Table 7"))).toBe(true);
  // Inverse transform is one way to sample, not the only one (normals usually use Box–Muller or ziggurat).
  expect(lesson.summary).not.toContain("any distribution");
  expect(lesson.codex?.join(" ")).not.toContain("That is how computers");
});
