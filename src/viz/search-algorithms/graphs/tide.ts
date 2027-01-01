import { beginVisit, busMap, shortestPath, visitStop, type Stop, type Visits } from "./model";

const stops = Object.keys(busMap) as Stop[];
export const encode = (order: Stop[]) => Number(order.map(stop => stops.indexOf(stop)).join(""));
const shortest = shortestPath("College", "Harbour");
export const length = (j: Visits, stop: Stop) => (j.paths[stop]?.length ?? 1) - 1;
export const punches = (j: Visits) => length(j, "Harbour");
export const rolls = (j: Visits) => busMap.College.map(first =>
  (Object.keys(j.paths) as Stop[]).filter(stop => j.paths[stop]?.[1] === first));

export function follow(j: Visits, stop: Stop) {
  let next = visitStop(j, stop);
  while (!next.paths.Harbour) {
    const child = next.waiting.find(k => next.paths[k]?.at(-2) === stop);
    if (!child) break;
    next = visitStop(next, child);
    stop = child;
  }
  return next;
}

export function dispatch(replay: number, round: number) {
  const first: Stop = replay % 2 ? "Park" : "Market";
  const seed: Stop[] = round === 2 ? [["Market", "Museum"], ["Market", "Park", "Museum"], ["Park", "Market"], ["Park"]][replay % 4] as Stop[]
    : round === 1 ? [first] : [];
  const start = seed.reduce(visitStop, beginVisit("College"));
  const target: Stop = first === "Market" ? "Museum" : "North";
  const viaQuay = round === 2 && replay % 2 === 1;
  const won = (j: Visits) => {
    if (viaQuay) return punches(j) === 4 && !!j.paths.Harbour?.includes("Quay");
    if (round === 0) return !!j.paths[target];
    if (punches(j) !== shortest.length - 1) return false;
    if (round === 2) return true;
    return nearestFirst(j);
  };
  return { start, seed, target, first, viaQuay, won };
}
export function nearestFirst(j: Visits) {
  let seen = beginVisit("College");
  for (const stop of j.visited.slice(1)) {
    if (seen.waiting.some(k => length(seen, k) < length(seen, stop))) return false;
    seen = visitStop(seen, stop);
  }
  return true;
}
