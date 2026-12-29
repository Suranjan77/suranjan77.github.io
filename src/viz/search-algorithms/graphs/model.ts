export const busMap = {
  College: ["Market", "Park"],
  Market: ["College", "Museum"],
  Park: ["College", "North"],
  Museum: ["Market", "Quay"],
  Quay: ["Museum", "Harbour"],
  North: ["Park", "Harbour"],
  Harbour: ["North", "Quay"],
} as const;

export type Stop = keyof typeof busMap;
type Paths = Partial<Record<Stop, Stop[]>>;
export type Visits = { waiting: Stop[]; visited: Stop[]; paths: Paths };

function startVisits(start: Stop): Visits {
  return { waiting: [start], visited: [], paths: { [start]: [start] } };
}

/** Save a stop's predecessor when it is found, so later visits never rewrite its first route. */
export function visitStop(before: Visits, stop: Stop): Visits {
  if (!before.waiting.includes(stop)) return before;
  const paths = { ...before.paths };
  const waiting = before.waiting.filter((name) => name !== stop);
  for (const neighbour of busMap[stop]) {
    if (paths[neighbour]) continue;
    paths[neighbour] = [...paths[stop]!, neighbour];
    waiting.push(neighbour);
  }
  return { waiting, visited: [...before.visited, stop], paths };
}

export function beginVisit(start: Stop) {
  return visitStop(startVisits(start), start);
}

/** All links cost one hop. Visiting waiting stops in arrival order visits them by distance. */
export function shortestPath(start: Stop, end: Stop): Stop[] {
  let order = startVisits(start);
  while (order.waiting.length && !order.paths[end]) order = visitStop(order, order.waiting[0]);
  return order.paths[end] ?? [];
}

/** The first leg where a longer route departs from the shortest one. */
export function firstDetour(route?: Stop[], shortest?: Stop[]): [Stop, Stop] | undefined {
  if (!route || !shortest || route.length <= shortest.length) return undefined;
  const split = route.findIndex((stop, i) => stop !== shortest[i]);
  return split > 0 ? [route[split - 1], route[split]] : undefined;
}
