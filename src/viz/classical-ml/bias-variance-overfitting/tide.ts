import { predictionError } from "./model";

export const hours = [.8, -.5, .4, -.8];
export const challenge = (round: number, replay: number) => ({
  x: hours[(round + replay) % hours.length], degree: [9, 0, 12][round],
});
export function safe(round: number, answers: number[], target: number, open: boolean) {
  const error = predictionError(answers, target);
  return open && (round === 0 || (error.biasSquared <= 1 && error.variance <= 1));
}
export const warmth = (y: number) => 15 + 5 * y;
export const clock = (x: number) => {
  const m = Math.round((12 + 12 * x) * 60);
  return [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2, "0")).join(":");
};
