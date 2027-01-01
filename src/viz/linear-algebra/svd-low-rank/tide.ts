import { decompose, inspect, size } from "./experiment";

const images = new Map<number, ReturnType<typeof decompose>>();
export function cloth(motif: number, rank: number) {
  if (!images.has(motif)) images.set(motif, decompose(motif));
  const data = images.get(motif)!;
  return { ...data, ...inspect(data, rank) };
}

export function inputFor(motif: number, rank: number, mode: number, picked: number, narrow: boolean, won: boolean) {
  const { before, factors, original } = cloth(motif, rank);
  const empty = new Float64Array(size);
  return [+narrow, rank, mode, picked, +won, motif, factors.sigma[rank - 1] ?? 0,
    ...factors.u[rank - 1] ?? empty, ...factors.v[rank - 1] ?? empty, ...before, ...(mode === 3 ? original.data : [])];
}

export function jobs(replay: number) {
  const i = replay % 4, limit = [1024, 500, 800, 600][i], budget = [150, 160, 140, 180][i];
  const first = [2, 3, 4, 5][i], goal = cloth(0, first).error;
  return [
    { start: { motif: 0, rank: first - 1 }, limit: Math.ceil(goal),
      won: (motif: number, rank: number) => motif === 0 && cloth(motif, rank).error <= Math.ceil(goal) },
    { start: { motif: 1, rank: 16 }, limit: budget,
      won: (motif: number, rank: number) => motif === 1 && cloth(motif, rank).error < 1e-12 && cloth(motif, rank).cost.factored <= budget },
    { start: { motif: 2, rank: 1 }, limit,
      won: (motif: number, rank: number, sent: boolean) => sent && motif === 2 &&
        cloth(motif, rank).cost.factored <= limit && cloth(motif, rank).cost.factored + 65 > limit },
  ];
}
