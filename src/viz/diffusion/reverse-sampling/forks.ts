import { createRng, hashSeed } from "@/viz/kit/math/rng";
import { twoPointPosterior } from "../score-and-denoising/posterior";

const alpha = 0.78;
const cumulative = (t: number) => alpha ** t;

export function predecessor(t: number, xt: number) {
  const a = cumulative(t), before = cumulative(t - 1);
  const c0 = Math.sqrt(before) * (1 - alpha) / (1 - a);
  const ct = Math.sqrt(alpha) * (1 - before) / (1 - a);
  const variance = (1 - alpha) * (1 - before) / (1 - a);
  const left = twoPointPosterior(xt / Math.sqrt(a), Math.sqrt((1 - a) / a)).left;
  const centres = [-c0 + ct * xt, c0 + ct * xt] as const;
  return { c0, ct, variance, left, centres, mean: left * centres[0] + (1 - left) * centres[1] };
}

export function fork(t: number, xt: number, branch: number, componentSeed: number, noiseSeed: number) {
  const p = predecessor(t, xt);
  const u = createRng(hashSeed(`component:${t}:${branch}:${componentSeed}`)).next();
  const component = u < p.left ? 0 : 1;
  const eps = createRng(hashSeed(`offset:${t}:${branch}:${noiseSeed}`)).gaussian();
  const centre = p.centres[component], displacement = Math.sqrt(p.variance) * eps;
  return {component, centre, eps, displacement, value: centre + displacement};
}
