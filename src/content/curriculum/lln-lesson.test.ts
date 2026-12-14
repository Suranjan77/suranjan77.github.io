import { expect, it } from "vitest";
import { getLesson } from "./index";

it("documents all six examples and separates row size from number of rows", () => {
  const lesson = getLesson("lln-and-clt")!;
  expect(lesson.technique).toBe("svg");
  expect(lesson.steps?.map(({ title }) => title)).toEqual([
    "One draw per row", "Sixteen draws per row", "Sixty-four draws per row",
    "Standardise the means", "Cauchy parent", "More rows",
  ]);
  expect(lesson.steps?.[1].claim).toContain("0.25");
  expect(lesson.steps?.[2].claim).toContain("halves");
  expect(lesson.steps?.[5].observe).toContain("stays fixed");
  expect(lesson.assumptions?.join(" ")).toContain("no population mean");
});
