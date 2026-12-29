export function laneLoads(jobs: readonly number[], assignments: readonly number[], lanes: number) {
  const loads = Array<number>(lanes).fill(0);
  for (const [index, lane] of assignments.entries()) loads[lane] += jobs[index];
  return loads;
}
