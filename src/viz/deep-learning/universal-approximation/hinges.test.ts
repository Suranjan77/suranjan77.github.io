import { expect, test } from "vitest";
import { evaluate } from "./model";
import { curve, interpolation, removeRectifiers, traceHinge } from "./hinges";

test("one extra slope jump contributes its ramp beyond every subsequent hinge", () => {
  const knots = [-3, -1, 1, 3];
  const net = interpolation(knots);
  knots.forEach((x) => expect(evaluate(net, x)).toBeCloseTo(curve(x)));
  const edited = traceHinge(net, 0, -1, 1);
  for (const [x, gap] of [[-2, 0], [-0.75, 0.25], [-0.5, 0.5], [1.5, 2.5]]) {
    expect(evaluate(edited, x) - evaluate(net, x)).toBeCloseTo(gap);
  }
  expect(evaluate(removeRectifiers(edited), -2) - evaluate(removeRectifiers(net), -2)).toBeCloseTo(-1);
});

test("hinges can build an absolute value or cancel at the same knot", () => {
  for (const x of [-2, 0, 2]) {
    expect(evaluate({ kinks: [0], weights: [2], slope: -1, bias: 0 }, x)).toBe(Math.abs(x));
    expect(evaluate({ kinks: [0, 0], weights: [2, -2], slope: 0, bias: 0 }, x)).toBe(0);
  }
});
