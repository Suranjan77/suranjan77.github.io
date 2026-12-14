import { createRng } from "@/viz/kit/math/rng";

type Pair = readonly [number, number];
type Coefficients = readonly [number, number, number];
const rng = createRng(714);
export const offsets = Array.from({length: 9}, () => rng.uniform(-0.3, 0.3));
export const locations = (centres: Pair) => centres.flatMap((centre) => offsets.map((offset) => centre + offset));
export const realPoints = locations([-2, 2]);
const features = (x: number) => [1, x / 3, (x / 3) ** 2] as const;
const softplus = (x: number) => Math.max(x, 0) + Math.log1p(Math.exp(-Math.abs(x)));

export function judge(x: number, coeff: Coefficients) {
  const f = features(x);
  const logit = f.reduce((a, v, i) => a + v * coeff[i], 0);
  const probability = 1 / (1 + Math.exp(-logit));
  return { logit, probability, slope: probability * (1 - probability) * (coeff[1] / 3 + coeff[2] * 2 * x / 9) };
}

export function playerSnapshot(centres: Pair, coeff: Coefficients) {
  const fake = locations(centres);
  const dGrad = [0, 0, 0];
  const gGrad = [0, 0];
  let dLoss = 0, gLoss = 0;
  for (const [points, real] of [[realPoints, 1], [fake, 0]] as const) {
    points.forEach((x, i) => {
      const {logit, probability} = judge(x, coeff);
      dLoss += softplus(logit) - real * logit;
      features(x).forEach((v, j) => { dGrad[j] += (probability - real) * v; });
      if (!real) {
        gLoss += softplus(-logit);
        gGrad[Math.floor(i / offsets.length)] += (probability - 1) * (coeff[1] / 3 + coeff[2] * 2 * x / 9);
      }
    });
  }
  return {fake, dLoss: dLoss / (2 * fake.length), gLoss: gLoss / fake.length,
    dGrad: dGrad.map((v) => v / (2 * fake.length)), gGrad: gGrad.map((v) => v / fake.length)};
}

export const optimalJudge = (pData: number, pGen: number) => pData / (pData + pGen);

/** Equal-weight mixture using the illustrative generator's uniform jitter law. */
export function uniformDensity(x: number, centres: Pair) {
  return centres.reduce((sum, c) => sum + Number(Math.abs(x - c) < 0.3) / 1.2, 0);
}
