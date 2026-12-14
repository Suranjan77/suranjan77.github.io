import { expect, it } from "vitest";
import { experimentMatrices, probeDirection, probeImage } from "./model";

it("distinguishes reversal and collapse at the same exact direction", () => {
  const v = probeDirection(90);
  expect(probeImage(experimentMatrices[0], v)).toMatchObject({ along: -1, across: -0, image: [0, -1] });
  expect(probeImage(experimentMatrices[1], v)).toMatchObject({ along: 0, across: 0, image: [0, 0] });
});

it("keeps the miss signed and true through a near alignment", () => {
  expect(probeImage(experimentMatrices[0], probeDirection(89.9)).across).toBeLessThan(0);
  expect(probeImage(experimentMatrices[0], probeDirection(90.1)).across).toBeGreaterThan(0);
  expect(Math.abs(probeImage(experimentMatrices[3], probeDirection(22)).across)).toBeCloseTo(1);
  expect(Math.abs(probeImage(experimentMatrices[4], probeDirection(37)).across)).toBeCloseTo(0);
});

it("checks a fresh tilted probe under each diagonal matrix", () => {
  const v = probeDirection(45);
  expect(probeImage(experimentMatrices[0], v).across).toBeCloseTo(-1.5);
  expect(probeImage(experimentMatrices[1], v).across).toBeCloseTo(-1);
});
