import { alphaAt, fixtureIndex, forwardChain, noiseField, pixelTerms, portrait } from "./pixels";

export function bed(t: number, seed: number, fixture: number, schedule: number, chainMode: number) {
  const steps = chainMode ? portrait.map((_, i) => forwardChain(i, seed, t, schedule)) : null;
  const from = steps ? steps.map(c => c.previous) : portrait;
  const draw = steps ? steps.map(c => c.innovation) : noiseField(seed, !!fixture);
  const alpha = steps ? steps[0].a ** 2 : alphaAt(t, schedule);
  return { from, draw, alpha, input: [...portrait, ...from, ...draw] };
}

export function catchPlan(replay: number) {
  const i = replay % 4, time = [.2, .8, .36, .64][i];
  const seed = [19, 23, 29, 31][i], target = [.6, .3, .7, .45][i];
  return { time, target, seed };
}

export const caught = (value: number, cup: number) => Math.abs(value - cup) <= .05;
export const planStart = (replay: number) => replay % 2 ? .18 : .86;
export const pupil = (t: number, noise = -1) => pixelTerms(portrait[fixtureIndex], noise, alphaAt(t, 0));
