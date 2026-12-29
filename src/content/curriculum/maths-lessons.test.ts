import { expect, it } from "vitest";
import { evaluate, readInputs } from "@/viz/calculus/gradients/experiment";
import { stampPoint } from "@/viz/calculus/jacobians/experiment";
import { experimentMatrices, probeDirection, probeImage } from "@/viz/linear-algebra/eigenvectors/model";
import { lineContacts } from "@/viz/linear-algebra/norms-and-projections/model";
import { projection, examples } from "@/viz/linear-algebra/vectors-and-dot-product/experiment";
import { storage } from "@/viz/linear-algebra/svd-low-rank/model";
import { compareModels, dividedModel } from "@/viz/probability/entropy-cross-entropy-kl/experiment";
import { getLesson } from "./index";

const say = (n: number, digits = 2) => String(Number(n.toFixed(digits))).replace("-", "−");
const step = (slug: Parameters<typeof getLesson>[0], n: number) => { const s = getLesson(slug).steps![n - 1]; return `${s.observe} ${s.claim}`; };

it("quotes slopes, misses and walks that match the pictures", () => {
  expect(step("gradients", 2)).toContain(say(evaluate(readInputs("?step=2")).directionalSlope));
  expect(evaluate(readInputs("?step=3")).directionalSlope).toBeCloseTo(0, 10);
  expect(step("gradients", 4)).toContain(say(evaluate(readInputs("?step=4")).directionalSlope));
  for (const [n, half] of [[1, .5], [2, .25], [3, .0625]]) expect(step("jacobians", n)).toContain(say(stampPoint([.5, 0], [half, 0], false).error, 4));
  const home = [2, 2] as const;
  expect(step("norms-and-projections", 2)).toContain(say(lineContacts(home, .5, -.5, 1).radius));
  expect(step("norms-and-projections", 3)).toContain(say(lineContacts(home, .5, -.5, Infinity).radius));
  expect(step("norms-and-projections", 4)).toContain(say(lineContacts(home, .5, -.5, 2).radius));
  for (const norm of [1, 2, Infinity] as const) expect(lineContacts(home, 0, -.5, norm).radius).toBeCloseTo(2.5, 10);
});

it("quotes shadows, turns, layers and codes that match the pictures", () => {
  expect(step("vectors-and-dot-product", 1)).toContain(say(projection(examples[0]).dot));
  expect(step("vectors-and-dot-product", 3)).toContain(say(projection(examples[2]).dot));
  const { along, across } = probeImage(experimentMatrices[0], probeDirection(25));
  expect(step("eigenvectors", 1)).toContain(`${Math.round(Math.abs(Math.atan2(across, along)) * 180 / Math.PI)}°`);
  for (const [n, layers] of [[1, 1], [2, 2], [5, 6]]) expect(step("svd-low-rank", n)).toContain(`${storage(32, 32, layers).factored} numbers`);
  expect(step("svd-low-rank", 6)).toContain("1,040 numbers");
  expect(storage(32, 32, 16).factored).toBe(1040);
  expect(step("entropy-cross-entropy-kl", 3)).toContain(say(compareModels([.75, .25], dividedModel(150, 300, true)).entropy));
  expect(compareModels([.5, .5], dividedModel(300, 300, true)).kl).toBe(Infinity);
});
