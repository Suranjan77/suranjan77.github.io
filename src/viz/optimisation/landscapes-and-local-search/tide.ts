import { legalProbes, probeCases, replayProbes, type GridObjective, type ProbeAction } from "./model";

export const letter = (cell: number) => String.fromCharCode(65 + cell);
export const targets = [8, 0, 6, 2];
export const launch = (cell: number) => [17 + cell, ...legalProbes(probeCases[2], cell, 1).map(k => k + 1), 32];

export function search(grid: GridObjective, codes: number[], reach: number) {
  return replayProbes(grid, codes.map((value): ProbeAction => value === 32 ? { type: "move" }
    : value >= 17 ? { type: "restart", cell: value - 17 } : { type: "probe", cell: value - 1 }), reach);
}

export function result(round: number, replay: number, map: ReturnType<typeof search>) {
  if (!round) return map.stopped && map.moves.length === 1;
  if (round === 1) return map.current === 0 && !map.moves.at(-1)?.restarted;
  return map.moves.length > 1 && !map.moves.at(-1)?.restarted && map.current === targets[replay % targets.length];
}

export function shelves(phone: boolean, grid: GridObjective, map: ReturnType<typeof search>, show: number, won: boolean) {
  return [+phone, grid.width, grid.costs.length, map.current, show, +won, ...grid.costs.flatMap((cost, k) => [
    cost, +map.evaluated.includes(k), +map.legal.includes(k), +map.moves.some(m => m.cell === k),
  ])];
}
