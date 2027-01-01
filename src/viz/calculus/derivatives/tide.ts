import { secant } from "./experiment";

export function pass(round: number, replay: number) {
  const i = replay % 4;
  const target = [[1, -2, 2, -1], [-1, 1, 1, -1], [-1.6, 2.4, -2.8, 1.2]][round][i];
  const corner = +(round === 1);
  const start = { x: round ? 0 : target / 2, corner, precision: 0, tangent: 0 };
  const tolerance = .06;
  return { target, tolerance, start, catches(x: number, precision: number, sharp: number) {
    const h = .5 * 10 ** -precision;
    return sharp === corner && [-h, h].every(step => {
      const m = secant(x, step, !!corner);
      return m !== null && Math.abs(m - target) < tolerance;
    });
  } };
}
