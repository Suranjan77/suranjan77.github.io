import { createRng } from "@/viz/kit/math/rng";

export const side = 48;
export const fixtureIndex = 24 * side + 24;
export const chainSteps = 20;
export const chainStepAt = (t: number) => Math.floor(t * chainSteps + 1e-12);
export const pencil = Array.from({length: side ** 2}, (_, i) => {
  const x = i % side - 23.5, y = Math.floor(i / side) - 23.5;
  const a = Math.atan2(y, x), r = Math.hypot(x, y);
  return Math.abs(r - (13 + 5 * Math.cos(6 * a))) < 0.8 || r < 1 ? 1 : -1;
});

export function noiseField(seed: number, fixture: boolean) {
  const rng = createRng(seed);
  return pencil.map((_, i) => {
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
  let previous = pencil[index], innovation = 0;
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
