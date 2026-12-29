import { expect, it } from "vitest";
import { meanSd } from "@/viz/probability/lln-and-clt/experiment";
import { getLesson } from "./index";

it("keeps the length of a row apart from the number of rows", () => {
  const lesson = getLesson("lln-and-clt");
  expect(lesson.steps).toHaveLength(6);
  expect(lesson.steps?.[1].claim).toContain(String(meanSd(16)));
  expect(meanSd(64)).toBe(meanSd(16) / 2);
  expect(lesson.steps?.[2].claim).toContain("halves");
  expect(lesson.steps?.[5].observe).toContain("stays fixed");
  expect(lesson.assumptions?.join(" ")).toContain("no population mean");
});
