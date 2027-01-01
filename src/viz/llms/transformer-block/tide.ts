import { block } from "./experiment";
import type { spec } from "./Explorer";

export type State = Record<keyof typeof spec, number>;
export const words = [["the", "a"], ["cat", "dog"], ["sat", "ran"]];
export const names = (mask: number) => words.flatMap(([w], i) => mask & (1 << i) ? [w] : []).join(", ") || "none";

export function garden(s: State) {
  const trace = (delta: number) => block(s.source, delta, !!s.causal, !!s.att, !!s.mlp);
  const base = trace(0), live = trace(s.delta);
  const changes = (key: "u" | "y") => live.reduce((mask, row, i) =>
    row[key].some((v, j) => Math.abs(v - base[i][key][j]) > 1e-12) ? mask | (1 << i) : mask, 0);
  return { base, live, mixed: changes("u"), blooms: changes("y") };
}

export function water(s: State, small: boolean, target: number, won: boolean) {
  const { base, live } = garden(s);
  return [+small, s.source, s.delta, s.causal, s.att, +won, ...live.flatMap((row, i) =>
    [(target >> i) & 1, ...row.u, ...row.y, ...base[i].u, ...base[i].y])];
}

export function beds(s: State, replay: number) {
  const other = !!(replay % 2);
  const fresh = { source: 2, causal: 1, att: 1, mlp: 1, delta: 0, row: 0 };
  const { blooms } = garden(s);
  return [
    { start: fresh, target: other ? 6 : 4 },
    { start: { ...fresh, delta: 1, causal: +!other }, target: other ? 4 : 7 },
    { start: fresh, target: other ? 1 : 2 },
  ].map(bed => ({ ...bed, won: blooms === bed.target }));
}
