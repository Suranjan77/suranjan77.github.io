import { createRng } from "@/viz/kit/math/rng";

/** A drop with glasses, drawn by hand, 16 by 16. Values run from -1 (paper) to 1 (ink). */
const drawing = [
  "......k.........",
  ".....kk.........",
  ".....klk........",
  "....klltkk......",
  "...kllttttk.....",
  "..kltttttttk....",
  "..kgggtttgggk...",
  ".kgwwwgggwwwgk..",
  ".kgwkwgtgwkwgk..",
  ".kgwkwgtgwkwgk..",
  ".ktgggtttgggtk..",
  ".kttttkkkttttk..",
  "..ktttttttttk...",
  "...kkkkkkkkk....",
  "....kk...kk.....",
  "...kkk...kkk....",
];
const ink: Record<string, number> = { ".": -1, w: -1, g: -.35, l: .1, t: .35, k: 1 };
export const side = 16;
/** The pupil on the right. */
export const fixtureIndex = 8 * side + 10;
export const chainSteps = 20;
export const chainStepAt = (t: number) => Math.floor(t * chainSteps + 1e-12);
export const portrait = drawing.flatMap(row => [...row].map(mark => ink[mark]));

export function noiseField(seed: number, fixture: boolean) {
  const rng = createRng(seed);
  return portrait.map((_, i) => {
    const draw = rng.gaussian();
    return fixture && i === fixtureIndex ? -1 : draw;
  });
}

export function pixelTerms(x: number, eps: number, alpha: number) {
  const a = Math.sqrt(alpha), b = Math.sqrt(1 - alpha);
  return {signal: a * x, noise: b * eps, value: a * x + b * eps, a, b};
}

export function alphaAt(t: number, schedule: number) {
  return schedule ? Math.cos(Math.PI * t / 2) ** 2 * Number(t < 1) : 1 - t;
}

/** Independent Gaussian innovations in a forward Markov chain, returned at a selected knot. */
export function forwardChain(index: number, seed: number, t: number, schedule: number) {
  const rng = createRng(seed * side ** 2 + index);
  let previous = portrait[index], innovation = 0;
  let terms = pixelTerms(previous, innovation, 1);
  const last = chainStepAt(t);
  for (let k = 1; k <= last; k++) {
    const a = alphaAt(k / chainSteps, schedule) / alphaAt((k - 1) / chainSteps, schedule);
    previous = terms.value;
    innovation = rng.gaussian();
    terms = pixelTerms(previous, innovation, a);
  }
  return {...terms, previous, innovation, step: last, time: last / chainSteps};
}
