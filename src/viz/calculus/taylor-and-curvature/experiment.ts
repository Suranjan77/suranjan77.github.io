export const lossAt = (x: number, quadratic: boolean) => quadratic ? x * x : x ** 3 - 3 * x;

export function predictLoss(x: number, h: number, quadratic: boolean) {
  const start = lossAt(x, quadratic);
  const slope = quadratic ? 2 * x : 3 * x * x - 3;
  const halfCurvature = quadratic ? 1 : 3 * x;
  const linear = start + slope * h;
  const curvature = h * h * halfCurvature;
  const second = linear + curvature;
  const residual = quadratic ? 0 : h ** 3;
  return { start, linear, second, curvature, residual, actual: second + residual };
}
