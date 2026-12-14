import { expect, it } from "vitest";
import { getLesson } from "./index";

it("documents all six column-vector examples and the signed area contract", () => {
  const lesson = getLesson("matrices-as-transformations")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps?.map(({ title }) => title)).toEqual([
    "Basis images", "Shear preserves area", "Reflection reverses orientation",
    "Collapse", "Rotate then shear", "Shear then rotate",
  ]);
  expect(lesson.steps?.[3].claim).toContain("no inverse");
  expect(lesson.steps?.[4].observe).toContain("(1,1)");
  expect(lesson.steps?.[5].observe).toContain("(0,1)");
  expect(lesson.maths?.[1].tex).toContain("a_{11}a_{22}-a_{12}a_{21}");
});
