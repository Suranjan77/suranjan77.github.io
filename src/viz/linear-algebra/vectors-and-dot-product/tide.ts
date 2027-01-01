import { projection, type Experiment } from "./experiment";
import { words } from "./model";

export const stars = words.flatMap(w => [...w.vector]);
export function challenge(round: number, replay: number) {
  const target = [[1, 1.5, .5], [-1, -.5, -1.5], [-2, 1.5, -1]][round][replay % 3];
  const start: Experiment = { mode: "projection", angle: round === 1 ? 45 : 90, length: 2, base: round === 2 ? 1 : 2 };
  const matches = (state: Experiment) => {
    const p = projection(state);
    return state.mode === "projection" && Math.abs((round === 2 ? p.dot : p.shadow) - target) <= .04;
  };
  return { target, start, matches };
}
