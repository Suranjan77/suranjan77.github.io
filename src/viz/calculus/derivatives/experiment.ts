export const profile = (x: number, corner: boolean) => corner ? Math.abs(x) : x * x;

export function secant(x: number, signedStep: number, corner: boolean) {
  const end = x + signedStep;
  if (end === x) return null;
  return (profile(end, corner) - profile(x, corner)) / signedStep;
}

export const derivative = (x: number, corner: boolean): number | null => corner ? (x === 0 ? null : Math.sign(x)) : 2 * x;
