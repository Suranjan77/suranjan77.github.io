import { logDensity, mle } from "./model";

export function likelihoodComparison(data: readonly number[], current: readonly [number, number], pinned: readonly [number, number]) {
  const rows = data.map((x) => {
    const currentLog = logDensity(x, ...current);
    const pinnedLog = logDensity(x, ...pinned);
    return { x, current: currentLog, pinned: pinnedLog, delta: currentLog - pinnedLog };
  });
  const total = rows.reduce((a, b) => a + b.current, 0);
  const delta = rows.reduce((a, b) => a + b.delta, 0);
  return { rows, total, delta, optimum: mle(data) };
}
