import { evaluate, type GradientInputs } from "./experiment";

export function lock(round: number, replay: number) {
  const [x, y] = [[1, 1], [-1, .5], [1.5, -.75], [-1.2, -1.2]][replay % 4];
  const start: GradientInputs = { surface: round === 2 ? "saddle" : "bowl", x, y, angle: 0, showGradient: round < 2 };
  const norm = evaluate(start).gradNorm;
  const target = [norm, 0, -norm][round];
  const tolerance = round === 1 ? .06 : .002;
  return { start, target, tolerance, caught: (input: GradientInputs) => {
    const m = evaluate(input).directionalSlope;
    return input.x === x && input.y === y && input.surface === start.surface &&
      Math.abs(m - target) < tolerance;
  } };
}
