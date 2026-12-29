import { expect, it } from "vitest";
import { apply, det } from "@/viz/kit/math/mat2";
import { orderExample } from "@/viz/linear-algebra/matrices-as-transformations/experiment";
import { getLesson } from "./index";

it("gives the right end point for each order of two moves", () => {
  const lesson = getLesson("matrices-as-transformations");
  expect(lesson.steps).toHaveLength(6);
  expect(lesson.steps?.[3].claim).toContain("no inverse");
  expect(lesson.steps?.[4].observe).toContain(`(${apply(orderExample(1), [1, 0]).join()})`);
  expect(lesson.steps?.[5].observe).toContain(`(${apply(orderExample(2), [1, 0]).join()})`);
  expect(det([1, 1, 0, 1])).toBe(1);
  expect(lesson.maths?.[1].tex).toContain("a_{11}a_{22}-a_{12}a_{21}");
});
