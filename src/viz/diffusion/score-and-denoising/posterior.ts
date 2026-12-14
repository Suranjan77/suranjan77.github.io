export function twoPointPosterior(y: number, sigma: number) {
  if (!(sigma > 0)) throw new RangeError("Noise scale must be positive.");
  const logLeft = -0.5 * ((y + 1) / sigma) ** 2 - Math.log(2 * sigma * Math.sqrt(2 * Math.PI));
  const logRight = -0.5 * ((y - 1) / sigma) ** 2 - Math.log(2 * sigma * Math.sqrt(2 * Math.PI));
  const max = Math.max(logLeft, logRight);
  const a = Math.exp(logLeft - max), b = Math.exp(logRight - max);
  const left = a / (a + b), right = b / (a + b);
  const mean = right - left;
  return {left, right, mean, score: (mean - y) / sigma ** 2,
    logDensity: max + Math.log(a + b), logLeft, logRight};
}
