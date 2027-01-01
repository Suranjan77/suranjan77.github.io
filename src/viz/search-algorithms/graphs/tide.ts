import { beginVisit, busMap, shortestPath, visitStop, type Stop, type Visits } from "./model";

export const stops = Object.keys(busMap) as Stop[];
export const encode = (order: Stop[]) => Number(order.map(stop => stops.indexOf(stop)).join(""));
const shortest = shortestPath("College", "Harbour");
export const length = (j: Visits, stop: Stop) => (j.paths[stop]?.length ?? 1) - 1;
// Centres of the concentric paving stones. One unit is two plate pixels.
export const squares: Record<Stop, [number, number]> = {
  College: [526.5, 94.5], Market: [355, 127], Park: [674, 151.5],
  Museum: [305.5, 279.5], Quay: [371, 413.5], North: [687.5, 334], Harbour: [535.5, 428],
};

// A check can involve several streets. Retrace to the last common square
// before descending the other branch. Only the destination makes discoveries.
export function itinerary(j: Visits) {
  const walk: number[] = [], arrival = new Map<Stop, number>([["College", 0]]);
  let previous: Stop[] = ["College"];
  for (const stop of j.visited.slice(1)) {
    const path = j.paths[stop]!;
    let fork = 1;
    while (fork < previous.length && path[fork] === previous[fork]) fork++;
    const back = previous.slice(fork - 1, -1).reverse();
    for (const k of back.concat(path.slice(fork))) walk.push(stops.indexOf(k), +(k === stop));
    arrival.set(stop, walk.length / 2);
    previous = path;
  }
  const route = j.paths.Harbour?.slice(1).reverse() ?? [];
  return [route.length, walk.length / 2, ...stops.flatMap(stop => {
    const path = j.paths[stop], parent = path?.at(-2) ?? "College";
    return [...squares[stop], path ? path.length - 1 : -1, stops.indexOf(parent),
      arrival.get(parent)!, arrival.get(stop) ?? -1, route.indexOf(stop)];
  }), ...walk];
}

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
    if (viaQuay) return length(j, "Harbour") === 4 && !!j.paths.Harbour?.includes("Quay");
    if (round === 0) return !!j.paths[target];
    if (length(j, "Harbour") !== shortest.length - 1) return false;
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
